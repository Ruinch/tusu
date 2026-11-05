import { randomUUID } from 'node:crypto';

export type DataRightsEnvironment = Readonly<Record<string, string | undefined>>;
type Fetcher = typeof fetch;
type RightsAction = 'export' | 'request_deletion' | 'status';
type JsonRecord = Record<string, unknown>;
type Configuration = { url: string; key: string };
type VerifiedAccount = {
  id: string;
  email: string | null;
  consents: {
    privacyPolicyVersion: string | null; privacyAcceptedAt: string | null;
    termsOfServiceVersion: string | null; termsAcceptedAt: string | null;
  };
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;
const BODY_LIMIT = 4 * 1024;
const UPSTREAM_BODY_LIMIT = 5 * 1024 * 1024;
const TIMEOUT_MS = 8_000;
const WINDOW_MS = 60_000;
const MAX_RATE_ENTRIES = 5_000;
// This protects one warm server process. Production also needs an edge/global
// rate limit; it is intentionally not represented as a distributed control.
const rateWindows = new Map<string, { start: number; reads: number; writes: number }>();
const HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'private, no-store, max-age=0, must-revalidate',
  'CDN-Cache-Control': 'no-store',
  'Vercel-CDN-Cache-Control': 'no-store',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow, noarchive, nosnippet',
} as const;

class RightsFailure extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string) {
    super(code);
    this.name = 'RightsFailure';
    this.status = status;
    this.code = code;
  }
}

function json(status: number, body: JsonRecord, extraHeaders: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), { status, headers: { ...HEADERS, ...extraHeaders } });
}

function record(value: unknown): value is JsonRecord {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function crossOrigin(request: Request) {
  const ownOrigin = new URL(request.url).origin;
  for (const name of ['origin', 'referer']) {
    const value = request.headers.get(name);
    if (value === null) continue;
    try {
      if (new URL(value).origin !== ownOrigin) return true;
    } catch {
      return true;
    }
  }
  // A sibling subdomain is not the application's own origin. Reject it even
  // when a browser suppresses Origin and Referer. Headerless native clients
  // still need the explicit bearer credential; cookies are never accepted.
  const fetchSite = request.headers.get('sec-fetch-site')?.toLowerCase();
  return fetchSite === 'cross-site' || fetchSite === 'same-site';
}

async function boundedJson(message: Request | Response, limit: number) {
  const contentLength = message.headers.get('content-length');
  if (contentLength && (!/^\d+$/u.test(contentLength) || Number(contentLength) > limit)) {
    throw new RightsFailure(413, 'payload_too_large');
  }
  const reader = message.body?.getReader();
  if (!reader) throw new RightsFailure(400, 'invalid_json');
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw new RightsFailure(413, 'payload_too_large');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let position = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, position);
    position += chunk.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)) as unknown;
  } catch {
    throw new RightsFailure(400, 'invalid_json');
  }
}

function configuration(environment: DataRightsEnvironment): Configuration | null {
  const first = (names: string[]) => names.map(name => environment[name]?.trim()).find(Boolean) ?? '';
  const rawUrl = first(['SUPABASE_URL', 'VITE_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL']);
  const key = first([
    'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_ANON_KEY', 'VITE_SUPABASE_ANON_KEY',
    'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  ]);
  if (!rawUrl || !key || key.startsWith('sb_secret_')) return null;
  // Use the public project key plus the user's JWT, never a service-role key.
  try {
    const jwtPayload = key.split('.')[1];
    if (jwtPayload && JSON.parse(Buffer.from(jwtPayload, 'base64url').toString('utf8'))?.role === 'service_role') {
      return null;
    }
  } catch { /* Publishable keys are not JWTs. */ }
  try {
    const url = new URL(rawUrl);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:'))
      || url.username || url.password || url.search || url.hash || !['', '/'].includes(url.pathname)) return null;
    return { url: url.origin, key };
  } catch {
    return null;
  }
}

async function upstream(
  config: Configuration, authorization: string, path: string, fetcher: Fetcher, init: RequestInit = {},
) {
  try {
    return await fetcher(`${config.url}${path}`, {
      ...init,
      headers: { apikey: config.key, Authorization: authorization, ...init.headers },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new RightsFailure(503, 'service_unavailable');
  }
}

async function authenticate(config: Configuration, authorization: string, fetcher: Fetcher): Promise<VerifiedAccount> {
  const response = await upstream(config, authorization, '/auth/v1/user', fetcher);
  if (response.status === 401 || response.status === 403) throw new RightsFailure(401, 'unauthorized');
  if (!response.ok) throw new RightsFailure(503, 'auth_unavailable');
  let data: unknown;
  try { data = await boundedJson(response, 64 * 1024); } catch { throw new RightsFailure(503, 'auth_unavailable'); }
  if (!record(data) || typeof data.id !== 'string' || !UUID.test(data.id)) {
    throw new RightsFailure(401, 'unauthorized');
  }
  // Exercising a privacy right never depends on accepting the latest policy.
  const metadata = record(data.user_metadata) ? data.user_metadata : {};
  const version = (value: unknown) => typeof value === 'string' && /^[a-z0-9._-]{1,40}$/iu.test(value) ? value : null;
  const acceptedAt = (value: unknown) => typeof value === 'string' && value.length <= 40 && Number.isFinite(Date.parse(value)) ? value : null;
  return {
    id: data.id,
    email: typeof data.email === 'string' && data.email.length <= 320 ? data.email : null,
    consents: {
      privacyPolicyVersion: version(metadata.privacy_policy_version), privacyAcceptedAt: acceptedAt(metadata.privacy_accepted_at),
      termsOfServiceVersion: version(metadata.terms_of_service_version), termsAcceptedAt: acceptedAt(metadata.terms_accepted_at),
    },
  };
}

function limit(account: VerifiedAccount, action: RightsAction) {
  const now = Date.now();
  let window = rateWindows.get(account.id);
  if (!window || now - window.start >= WINDOW_MS) window = { start: now, reads: 0, writes: 0 };
  const property = action === 'status' ? 'reads' : 'writes';
  const maximum = action === 'status' ? 30 : 6;
  if (window[property] >= maximum) throw new RightsFailure(429, 'rate_limited');
  window[property] += 1;
  rateWindows.delete(account.id);
  rateWindows.set(account.id, window);
  while (rateWindows.size > MAX_RATE_ENTRIES) rateWindows.delete(rateWindows.keys().next().value!);
}

async function rows(response: Response): Promise<JsonRecord[]> {
  if (response.status === 401) throw new RightsFailure(401, 'unauthorized');
  if (!response.ok) throw new RightsFailure(503, 'data_store_unavailable');
  let data: unknown;
  try { data = await boundedJson(response, UPSTREAM_BODY_LIMIT); } catch { throw new RightsFailure(503, 'data_store_unavailable'); }
  if (!Array.isArray(data) || data.some(item => !record(item))) throw new RightsFailure(503, 'data_store_unavailable');
  return data as JsonRecord[];
}

function ownRows(data: JsonRecord[], ownerColumn: string, account: VerifiedAccount) {
  if (data.some(item => item[ownerColumn] !== account.id)) throw new RightsFailure(503, 'data_store_unavailable');
  return data;
}

const SECRET_FIELDS = new Set([
  'accesstoken', 'refreshtoken', 'idtoken', 'password', 'passwordhash', 'encryptedpassword', 'authorization',
  'clientsecret', 'apikey', 'servicerolekey', 'usermetadata', 'appmetadata',
  'privatekey', 'secret', 'openaiapikey', 'sessionid', 'sessiontoken',
]);

function withoutCredentials(value: unknown, depth = 0): unknown {
  if (depth > 30) throw new RightsFailure(503, 'data_store_unavailable');
  if (Array.isArray(value)) return value.map(item => withoutCredentials(item, depth + 1));
  if (!record(value)) return value;
  return Object.fromEntries(Object.entries(value)
    .filter(([key]) => !SECRET_FIELDS.has(key.replace(/[^a-z0-9]/giu, '').toLowerCase()))
    .map(([key, item]) => [key, withoutCredentials(item, depth + 1)]));
}

function selectedColumns(data: JsonRecord[], columns: readonly string[]) {
  return data.map(item => Object.fromEntries(columns.filter(key => Object.hasOwn(item, key))
    .map(key => [key, withoutCredentials(item[key])])));
}

async function exportData(config: Configuration, authorization: string, account: VerifiedAccount, fetcher: Fetcher) {
  const queries = [
    ['profiles', 'id', ['id', 'display_name', 'onboarding_complete', 'created_at', 'updated_at']],
    ['admission_routes', 'user_id', ['id', 'user_id', 'profile', 'completed_task_ids', 'compared_uni_ids', 'is_active', 'created_at', 'updated_at']],
    ['portfolios', 'user_id', ['user_id', 'content', 'updated_at']],
    ['admission_data_reports', 'user_id', ['id', 'user_id', 'registry_id', 'programme_id', 'field_name', 'message', 'source_url', 'status', 'created_at', 'resolved_at']],
    ['privacy_requests', 'user_id', ['id', 'user_id', 'kind', 'status', 'requested_at', 'completed_at']],
  ] as const;
  const result = await Promise.all(queries.map(async ([table, ownerColumn, columns]) => {
    const query = new URLSearchParams({ select: columns.join(','), [ownerColumn]: `eq.${account.id}`, limit: '1001' });
    const response = await upstream(config, authorization, `/rest/v1/${table}?${query}`, fetcher, { headers: { Prefer: 'count=exact' } });
    const data = ownRows(await rows(response), ownerColumn, account);
    // Never silently return an incomplete access export if an installation has
    // outgrown these product tables. Operator-assisted access remains required.
    const range = response.headers.get('content-range')?.match(/^(?:\*|\d+-\d+)\/(\d+)$/u);
    if (!range || Number(range[1]) !== data.length || data.length > 1000) {
      throw new RightsFailure(503, 'export_requires_assistance');
    }
    return selectedColumns(data, columns);
  }));
  return json(200, {
    export: {
      version: 1,
      generatedAt: new Date().toISOString(),
      account,
      profiles: result[0],
      admissionRoutes: result[1],
      portfolios: result[2],
      admissionDataReports: result[3],
      privacyRequests: result[4],
      excluded: ['Authentication credentials and internal authentication metadata'],
    },
  });
}

function publicRequest(item: JsonRecord) {
  const statuses = ['pending', 'processing', 'completed', 'rejected'];
  if (typeof item.id !== 'string' || !UUID.test(item.id) || item.kind !== 'deletion'
    || typeof item.status !== 'string' || !statuses.includes(item.status)
    || typeof item.requested_at !== 'string' || !Number.isFinite(Date.parse(item.requested_at))) {
    throw new RightsFailure(503, 'data_store_unavailable');
  }
  return {
    id: item.id,
    status: item.status,
    requestedAt: item.requested_at,
    completedAt: typeof item.completed_at === 'string' ? item.completed_at : null,
  };
}

async function listRequests(config: Configuration, authorization: string, account: VerifiedAccount, fetcher: Fetcher) {
  const query = new URLSearchParams({
    select: 'id,user_id,kind,status,requested_at,completed_at',
    user_id: `eq.${account.id}`, kind: 'eq.deletion', order: 'requested_at.desc', limit: '20',
  });
  return ownRows(await rows(await upstream(config, authorization, `/rest/v1/privacy_requests?${query}`, fetcher)), 'user_id', account)
    .map(publicRequest);
}

async function deletionRequest(config: Configuration, authorization: string, account: VerifiedAccount, fetcher: Fetcher) {
  const existing = (await listRequests(config, authorization, account, fetcher))
    .find(item => item.status === 'pending' || item.status === 'processing');
  if (existing) return json(200, { request: existing });
  const response = await upstream(config, authorization, '/rest/v1/privacy_requests?select=id,user_id,kind,status,requested_at,completed_at', fetcher, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
    // Database defaults own the opaque ID, timestamps and initial status.
    body: JSON.stringify({ user_id: account.id, kind: 'deletion' }),
  });
  if (response.status === 409) {
    const concurrent = (await listRequests(config, authorization, account, fetcher))
      .find(item => item.status === 'pending' || item.status === 'processing');
    if (concurrent) return json(200, { request: concurrent });
    throw new RightsFailure(503, 'data_store_unavailable');
  }
  const created = ownRows(await rows(response), 'user_id', account);
  if (created.length !== 1) throw new RightsFailure(503, 'data_store_unavailable');
  const request = publicRequest(created[0]);
  if (request.status !== 'pending') throw new RightsFailure(503, 'data_store_unavailable');
  return json(202, { request });
}

/** Authenticated access/deletion requests. Does not erase records or contact AI. */
export async function handleDataRightsRequest(
  request: Request,
  environment: DataRightsEnvironment,
  fetcher: Fetcher = fetch,
): Promise<Response> {
  try {
    if (!['GET', 'POST'].includes(request.method)) return json(405, { code: 'method_not_allowed' }, { Allow: 'GET, POST' });
    if (crossOrigin(request)) return json(403, { code: 'forbidden' });
    let action: RightsAction = 'status';
    if (request.method === 'POST') {
      if (!/^application\/json(?:\s*;|$)/iu.test(request.headers.get('content-type') ?? '')) {
        return json(415, { code: 'unsupported_media_type' });
      }
      const data = await boundedJson(request, BODY_LIMIT);
      if (!record(data) || Object.keys(data).some(key => key !== 'action') || typeof data.action !== 'string'
        || !['export', 'request_deletion', 'status'].includes(data.action)) {
        return json(400, { code: 'invalid_request' });
      }
      action = data.action as RightsAction;
    }
    const authorization = request.headers.get('authorization') ?? '';
    if (authorization.length > 8192 || !/^Bearer\s+\S+$/iu.test(authorization)) return json(401, { code: 'unauthorized' });
    const config = configuration(environment);
    if (!config) return json(503, { code: 'service_not_configured', retryable: false });
    const account = await authenticate(config, authorization, fetcher);
    limit(account, action);
    if (action === 'export') return await exportData(config, authorization, account, fetcher);
    if (action === 'request_deletion') return await deletionRequest(config, authorization, account, fetcher);
    return json(200, { requests: await listRequests(config, authorization, account, fetcher) });
  } catch (error) {
    if (error instanceof RightsFailure) {
      return json(error.status, { code: error.code, retryable: error.status === 503 },
        error.status === 429 ? { 'Retry-After': '60' } : {});
    }
    // Do not return exception messages, tokens, database payloads or PII.
    return json(500, { code: 'request_failed', requestId: randomUUID(), retryable: false });
  }
}
