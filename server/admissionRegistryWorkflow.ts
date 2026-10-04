import { createHash, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';

export type AdmissionRegistryEnvironment = Readonly<Record<string, string | undefined>>;

export type AdmissionRegistryWorkflowDependencies = Readonly<{
  fetch?: typeof fetch;
  now?: () => Date;
  seedRecords?: readonly AdmissionSeedSourceRecord[];
}>;

const ADMISSION_FIELDS = [
  'tuition',
  'admission_requirements',
  'language_requirements',
  'deadlines',
  'scholarships',
  'living_costs',
] as const;

type AdmissionField = (typeof ADMISSION_FIELDS)[number];
type AuthRole = 'cron' | 'reviewer';

type AdmissionSeedSourceRecord = {
  programmeId: string;
  institutionName: string;
  programmeName: string;
  targetCycle: number;
  source: {
    title: string;
    url: string;
    authority: string;
  };
  fields: Record<string, {
    value: unknown;
    sourceUrl?: string;
  }>;
  activeSeason?: {
    startsAt: string;
    endsAt: string;
  };
};

type RegistryRow = {
  id: string;
  programme_id: string;
  institution_name: string;
  programme_name: string;
  target_cycle: number;
  official_source_title: string;
  official_source_url: string;
  check_method: 'automatic' | 'manual' | 'hybrid';
  workflow_stage: string;
  fields: Record<string, unknown>;
  active_season_starts_at: string | null;
  active_season_ends_at: string | null;
  last_checked_at: string | null;
  source_fingerprint: string | null;
};

type DueQueueEntry = {
  registryId: string;
  programmeId: string;
  institutionName: string;
  programmeName: string;
  targetCycle: number;
  sourceTitle: string;
  sourceUrl: string;
  method: RegistryRow['check_method'];
  workflowStage: string;
  fields: AdmissionField[];
  priority: 'urgent' | 'standard';
  reason: 'never_checked' | 'overdue' | 'retry_after_failure';
  activeSeason: boolean;
  dueAt: string | null;
  automaticEligible: boolean;
};

const RESPONSE_HEADERS = {
  'Cache-Control': 'private, no-store, max-age=0, must-revalidate',
  'CDN-Cache-Control': 'no-store',
  'Vercel-CDN-Cache-Control': 'no-store',
  'Content-Type': 'application/json; charset=utf-8',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow, noarchive, nosnippet',
} as const;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;
const SHA256_PATTERN = /^sha256:[0-9a-f]{64}$/u;
const DAY_MS = 86_400_000;
const MAX_REQUEST_BYTES = 64 * 1024;
const MAX_SOURCE_BYTES = 512 * 1024;
const SOURCE_TIMEOUT_MS = 5_000;
const STORE_TIMEOUT_MS = 8_000;
const MAX_QUEUE_LIMIT = 50;
const MAX_AUTOMATIC_BATCH = 5;
const REGISTRY_QUERY_LIMIT = 200;

class WorkflowError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string) {
    super(code);
    this.name = 'WorkflowError';
    this.status = status;
    this.code = code;
  }
}

function jsonResponse(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: RESPONSE_HEADERS,
  });
}

function parsedOrigin(value: string) {
  try {
    return new URL(value).origin;
  } catch {
    return '';
  }
}

function isCrossOriginBrowserRequest(request: Request) {
  const requestOrigin = new URL(request.url).origin;
  const origin = request.headers.get('origin');
  const referer = request.headers.get('referer');
  if (origin && parsedOrigin(origin) !== requestOrigin) return true;
  if (referer && parsedOrigin(referer) !== requestOrigin) return true;
  return request.headers.get('sec-fetch-site')?.toLowerCase() === 'cross-site';
}

function normalizedSecret(value: string | undefined) {
  const secret = value?.trim() ?? '';
  return secret.length >= 24 ? secret : '';
}

function bearerToken(request: Request) {
  const value = request.headers.get('authorization') ?? '';
  const match = /^Bearer ([^\s]+)$/iu.exec(value);
  return match?.[1] ?? '';
}

function tokensMatch(received: string, expected: string) {
  if (!received || !expected) return false;
  const receivedHash = createHash('sha256').update(received, 'utf8').digest();
  const expectedHash = createHash('sha256').update(expected, 'utf8').digest();
  return timingSafeEqual(receivedHash, expectedHash);
}

function authorize(
  request: Request,
  environment: AdmissionRegistryEnvironment,
  acceptedRoles: readonly AuthRole[],
) {
  const secrets: Record<AuthRole, string> = {
    cron: normalizedSecret(environment.CRON_SECRET),
    reviewer: normalizedSecret(environment.ADMISSION_REVIEWER_SECRET),
  };
  if (!acceptedRoles.some(role => secrets[role])) {
    throw new WorkflowError(503, 'workflow_auth_not_configured');
  }
  const received = bearerToken(request);
  const role = acceptedRoles.find(candidate => tokensMatch(received, secrets[candidate]));
  if (!role) throw new WorkflowError(401, 'unauthorized');
  return role;
}

function readSupabaseConfig(environment: AdmissionRegistryEnvironment) {
  const serviceRoleKey = environment.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? '';
  const rawUrl = environment.SUPABASE_URL?.trim() ?? '';
  if (serviceRoleKey.length < 20 || !rawUrl) {
    throw new WorkflowError(503, 'registry_store_not_configured');
  }
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new WorkflowError(503, 'registry_store_not_configured');
  }
  const local = ['localhost', '127.0.0.1', '::1'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) {
    throw new WorkflowError(503, 'registry_store_not_configured');
  }
  url.pathname = url.pathname.replace(/\/$/u, '');
  url.search = '';
  url.hash = '';
  return { baseUrl: url.toString().replace(/\/$/u, ''), serviceRoleKey };
}

function parseAutomaticHostAllowlist(environment: AdmissionRegistryEnvironment) {
  const rawEntries = environment.ADMISSION_AUTO_HOST_ALLOWLIST?.split(',') ?? [];
  const hosts = new Set<string>();
  for (const rawEntry of rawEntries) {
    const entry = rawEntry.trim().toLowerCase().replace(/\.$/u, '');
    if (!entry) continue;
    if (
      entry.includes('://')
      || entry.includes('/')
      || entry.includes('*')
      || entry.includes(':')
      || entry === 'localhost'
      || isIP(entry) !== 0
      || !/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/u.test(entry)
    ) {
      throw new WorkflowError(503, 'automatic_host_allowlist_invalid');
    }
    hosts.add(entry);
  }
  return hosts;
}

function safeOfficialSourceUrl(value: string, allowedHosts: ReadonlySet<string>) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  const hostname = url.hostname.toLowerCase().replace(/\.$/u, '');
  if (
    url.protocol !== 'https:'
    || Boolean(url.username || url.password)
    || (url.port !== '' && url.port !== '443')
    || isIP(hostname) !== 0
    || !allowedHosts.has(hostname)
  ) {
    return null;
  }
  url.hash = '';
  return url;
}

async function fetchWithTimeout(
  fetchImpl: typeof fetch,
  input: string,
  init: RequestInit,
  timeoutMs: number,
) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImpl(input, { ...init, signal: controller.signal });
  } catch {
    throw new WorkflowError(502, 'upstream_unavailable');
  } finally {
    clearTimeout(timeout);
  }
}

async function supabaseRequest(
  environment: AdmissionRegistryEnvironment,
  fetchImpl: typeof fetch,
  path: string,
  init: RequestInit = {},
) {
  const { baseUrl, serviceRoleKey } = readSupabaseConfig(environment);
  const response = await fetchWithTimeout(fetchImpl, `${baseUrl}/rest/v1/${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${serviceRoleKey}`,
      apikey: serviceRoleKey,
      ...(init.body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...init.headers,
    },
  }, STORE_TIMEOUT_MS);
  if (!response.ok) {
    throw new WorkflowError(response.status >= 400 && response.status < 500 ? 409 : 502, 'registry_store_rejected');
  }
  if (response.status === 204) return null;
  try {
    const body = await response.text();
    return body ? JSON.parse(body) as unknown : null;
  } catch {
    throw new WorkflowError(502, 'registry_store_invalid_response');
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function nullableString(value: unknown) {
  return typeof value === 'string' ? value : null;
}

function normalizeRegistryRow(value: unknown): RegistryRow | null {
  if (!isRecord(value)) return null;
  const method = value.check_method;
  if (
    typeof value.id !== 'string'
    || !UUID_PATTERN.test(value.id)
    || typeof value.programme_id !== 'string'
    || typeof value.institution_name !== 'string'
    || typeof value.programme_name !== 'string'
    || typeof value.target_cycle !== 'number'
    || typeof value.official_source_title !== 'string'
    || typeof value.official_source_url !== 'string'
    || !['automatic', 'manual', 'hybrid'].includes(String(method))
    || typeof value.workflow_stage !== 'string'
    || !isRecord(value.fields)
  ) {
    return null;
  }
  return {
    id: value.id,
    programme_id: value.programme_id,
    institution_name: value.institution_name,
    programme_name: value.programme_name,
    target_cycle: value.target_cycle,
    official_source_title: value.official_source_title,
    official_source_url: value.official_source_url,
    check_method: method as RegistryRow['check_method'],
    workflow_stage: value.workflow_stage,
    fields: value.fields,
    active_season_starts_at: nullableString(value.active_season_starts_at),
    active_season_ends_at: nullableString(value.active_season_ends_at),
    last_checked_at: nullableString(value.last_checked_at),
    source_fingerprint: nullableString(value.source_fingerprint),
  };
}

function validDate(value: unknown) {
  if (typeof value !== 'string' || !value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function deadlineFromFields(fields: Record<string, unknown>) {
  const deadlineEvidence = fields.deadlines;
  if (!isRecord(deadlineEvidence) || !isRecord(deadlineEvidence.value)) return null;
  return validDate(deadlineEvidence.value.applicationDeadline ?? deadlineEvidence.value.application_deadline);
}

function activeSeasonFor(row: RegistryRow, now: Date) {
  let startsAt = validDate(row.active_season_starts_at);
  let endsAt = validDate(row.active_season_ends_at);
  if (!startsAt || !endsAt || startsAt > endsAt) {
    const deadline = deadlineFromFields(row.fields);
    if (!deadline) return false;
    startsAt = new Date(deadline.getTime() - 150 * DAY_MS);
    endsAt = new Date(deadline.getTime() + 21 * DAY_MS);
  }
  return now >= startsAt && now <= endsAt;
}

function fieldCheckedAt(row: RegistryRow, field: AdmissionField) {
  const evidence = row.fields[field];
  if (isRecord(evidence)) {
    const timestamp = validDate(evidence.lastCheckedAt ?? evidence.last_checked_at);
    if (timestamp) return timestamp;
  }
  return validDate(row.last_checked_at);
}

function refreshIntervalDays(field: AdmissionField, activeSeason: boolean) {
  const critical = ['admission_requirements', 'language_requirements', 'deadlines'].includes(field);
  if (activeSeason) return critical ? 7 : 14;
  return critical ? 30 : 60;
}

function buildDueQueue(
  rows: readonly RegistryRow[],
  now: Date,
  allowedHosts: ReadonlySet<string>,
) {
  return rows.flatMap(row => {
    if (['checking', 'change_detected', 'verification', 'database_update'].includes(row.workflow_stage)) {
      return [];
    }
    const activeSeason = activeSeasonFor(row, now);
    const dueFields: AdmissionField[] = [];
    const dueTimes: Date[] = [];
    for (const field of ADMISSION_FIELDS) {
      const checkedAt = fieldCheckedAt(row, field);
      if (!checkedAt) {
        dueFields.push(field);
        continue;
      }
      const dueAt = new Date(checkedAt.getTime() + refreshIntervalDays(field, activeSeason) * DAY_MS);
      if (now >= dueAt) {
        dueFields.push(field);
        dueTimes.push(dueAt);
      }
    }
    if (dueFields.length === 0 && row.workflow_stage !== 'check_failed') return [];
    const failed = row.workflow_stage === 'check_failed';
    const neverChecked = !validDate(row.last_checked_at);
    const sourceUrl = safeOfficialSourceUrl(row.official_source_url, allowedHosts);
    const dueAt = dueTimes.length > 0
      ? new Date(Math.min(...dueTimes.map(value => value.getTime()))).toISOString()
      : null;
    const entry: DueQueueEntry = {
      registryId: row.id,
      programmeId: row.programme_id,
      institutionName: row.institution_name,
      programmeName: row.programme_name,
      targetCycle: row.target_cycle,
      sourceTitle: row.official_source_title,
      sourceUrl: row.official_source_url,
      method: row.check_method,
      workflowStage: row.workflow_stage,
      fields: failed && dueFields.length === 0 ? [...ADMISSION_FIELDS] : dueFields,
      priority: failed || neverChecked || (activeSeason && dueFields.some(field => (
        ['admission_requirements', 'language_requirements', 'deadlines'] as AdmissionField[]
      ).includes(field))) ? 'urgent' : 'standard',
      reason: failed ? 'retry_after_failure' : neverChecked ? 'never_checked' : 'overdue',
      activeSeason,
      dueAt,
      automaticEligible: row.check_method !== 'manual' && sourceUrl !== null,
    };
    return [{ entry, row }];
  }).sort((left, right) => {
    if (left.entry.priority !== right.entry.priority) return left.entry.priority === 'urgent' ? -1 : 1;
    if (left.entry.dueAt === right.entry.dueAt) {
      return left.entry.programmeId.localeCompare(right.entry.programmeId);
    }
    if (!left.entry.dueAt) return -1;
    if (!right.entry.dueAt) return 1;
    return left.entry.dueAt.localeCompare(right.entry.dueAt);
  });
}

async function loadDueQueue(
  environment: AdmissionRegistryEnvironment,
  fetchImpl: typeof fetch,
  now: Date,
  automaticOnly = false,
) {
  const select = [
    'id', 'programme_id', 'institution_name', 'programme_name', 'target_cycle',
    'official_source_title', 'official_source_url', 'check_method', 'workflow_stage',
    'fields', 'active_season_starts_at', 'active_season_ends_at', 'last_checked_at',
    'source_fingerprint',
  ].join(',');
  const methodFilter = automaticOnly ? '&check_method=in.(automatic,hybrid)' : '';
  const path = `admission_source_registry?select=${select}&workflow_stage=in.(official_source,published,check_failed)${methodFilter}&order=last_checked_at.asc.nullsfirst&limit=${REGISTRY_QUERY_LIMIT}`;
  const payload = await supabaseRequest(environment, fetchImpl, path);
  if (!Array.isArray(payload)) throw new WorkflowError(502, 'registry_store_invalid_response');
  const rows = payload.map(normalizeRegistryRow).filter((row): row is RegistryRow => row !== null);
  const allowedHosts = parseAutomaticHostAllowlist(environment);
  return {
    queue: buildDueQueue(rows, now, allowedHosts),
    invalidRecordCount: payload.length - rows.length,
    allowedHosts,
  };
}

function boundedLimit(value: string | null, maximum: number, fallback: number) {
  if (value === null || value === '') return fallback;
  if (!/^\d{1,3}$/u.test(value)) throw new WorkflowError(400, 'invalid_limit');
  const parsed = Number(value);
  if (parsed < 1 || parsed > maximum) throw new WorkflowError(400, 'invalid_limit');
  return parsed;
}

async function readJsonBody(request: Request) {
  const contentLength = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
    throw new WorkflowError(413, 'request_too_large');
  }
  const body = await request.text();
  if (Buffer.byteLength(body, 'utf8') > MAX_REQUEST_BYTES) {
    throw new WorkflowError(413, 'request_too_large');
  }
  try {
    const parsed = JSON.parse(body) as unknown;
    if (!isRecord(parsed)) throw new Error('not an object');
    return parsed;
  } catch {
    throw new WorkflowError(400, 'invalid_json');
  }
}

function requiredUuid(value: unknown, field: string) {
  if (typeof value !== 'string' || !UUID_PATTERN.test(value)) {
    throw new WorkflowError(400, `invalid_${field}`);
  }
  return value;
}

function optionalNotes(value: unknown) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string' || value.length > 2_000) {
    throw new WorkflowError(400, 'invalid_notes');
  }
  return value;
}

function candidateSnapshot(value: unknown) {
  if (!isRecord(value)) throw new WorkflowError(400, 'invalid_candidate_snapshot');
  const keys = Object.keys(value).sort();
  const expected = [...ADMISSION_FIELDS].sort();
  if (keys.length !== expected.length || keys.some((key, index) => key !== expected[index])) {
    throw new WorkflowError(400, 'candidate_snapshot_requires_all_fields');
  }
  return value;
}

function admissionSeedRow(record: AdmissionSeedSourceRecord) {
  if (
    !record.programmeId
    || !record.institutionName
    || !record.programmeName
    || !Number.isInteger(record.targetCycle)
    || record.targetCycle < 2000
    || record.targetCycle > 2200
    || !record.source.title
    || !['official_institution', 'government', 'official_registry', 'official_testing_body']
      .includes(record.source.authority)
  ) {
    throw new WorkflowError(500, 'static_seed_invalid');
  }
  let sourceUrl: URL;
  try {
    sourceUrl = new URL(record.source.url);
  } catch {
    throw new WorkflowError(500, 'static_seed_invalid');
  }
  if (sourceUrl.protocol !== 'https:' || sourceUrl.username || sourceUrl.password) {
    throw new WorkflowError(500, 'static_seed_invalid');
  }
  const fields = Object.fromEntries(ADMISSION_FIELDS.map(field => {
    const evidence = record.fields[field];
    if (!evidence || !Object.hasOwn(evidence, 'value')) {
      throw new WorkflowError(500, 'static_seed_invalid');
    }
    return [field, {
      value: evidence.value,
      verification: 'unverified',
      sourceUrl: sourceUrl.toString(),
    }];
  }));
  return {
    programme_id: record.programmeId,
    institution_name: record.institutionName,
    programme_name: record.programmeName,
    target_cycle: record.targetCycle,
    official_source_title: record.source.title,
    official_source_url: sourceUrl.toString(),
    source_authority: record.source.authority,
    check_method: 'manual',
    workflow_stage: 'official_source',
    fields,
    active_season_starts_at: record.activeSeason?.startsAt ?? null,
    active_season_ends_at: record.activeSeason?.endsAt ?? null,
    changed_fields: [],
  };
}

async function seedAdmissionRegistry(
  environment: AdmissionRegistryEnvironment,
  fetchImpl: typeof fetch,
  dependencies: AdmissionRegistryWorkflowDependencies,
) {
  const sourceRecords = dependencies.seedRecords ?? (
    await import('../src/data/admissionSourceRegistry.js')
  ).ADMISSION_SOURCE_REGISTRY;
  const rows = sourceRecords.map(admissionSeedRow);
  const uniqueKeys = new Set(rows.map(row => `${row.programme_id}\u0000${row.target_cycle}`));
  if (rows.length === 0 || uniqueKeys.size !== rows.length) {
    throw new WorkflowError(500, 'static_seed_invalid');
  }
  await supabaseRequest(
    environment,
    fetchImpl,
    'admission_source_registry?on_conflict=programme_id,target_cycle',
    {
      method: 'POST',
      headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify(rows),
    },
  );
  return {
    action: 'seed',
    requested: rows.length,
    mode: 'insert_missing_only',
  };
}

async function transitionWorkflow(
  body: Record<string, unknown>,
  environment: AdmissionRegistryEnvironment,
  fetchImpl: typeof fetch,
) {
  const action = body.action;
  if (!['begin', 'candidate', 'approve', 'reject', 'publish'].includes(String(action))) {
    throw new WorkflowError(400, 'invalid_action');
  }
  const registryId = requiredUuid(body.registryId, 'registry_id');
  const workflowId = action === 'begin' ? null : requiredUuid(body.workflowId, 'workflow_id');
  const candidate = action === 'candidate' ? candidateSnapshot(body.candidateSnapshot) : null;
  const notes = optionalNotes(body.notes);
  const result = await supabaseRequest(
    environment,
    fetchImpl,
    'rpc/admission_registry_transition',
    {
      method: 'POST',
      body: JSON.stringify({
        p_action: action,
        p_registry_id: registryId,
        p_workflow_id: workflowId,
        p_candidate_snapshot: candidate,
        p_notes: notes,
        p_actor: 'reviewer',
      }),
    },
  );
  return { action, result };
}

async function fetchOfficialSourceFingerprint(
  fetchImpl: typeof fetch,
  url: URL,
) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SOURCE_TIMEOUT_MS);
  try {
    let response: Response;
    try {
      response = await fetchImpl(url.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          Accept: 'text/html,application/xhtml+xml,application/pdf,text/plain;q=0.8',
          'User-Agent': 'TYSU-Admission-Registry/1.0',
        },
      });
    } catch {
      throw new WorkflowError(502, 'source_fetch_failed');
    }
    if (response.status >= 300 && response.status < 400) {
      throw new WorkflowError(502, 'source_redirect_not_followed');
    }
    if (!response.ok) throw new WorkflowError(502, 'source_fetch_failed');
    const contentType = (response.headers.get('content-type') ?? '').toLowerCase();
    if (!['text/html', 'application/xhtml+xml', 'application/pdf', 'text/plain'].some(type => (
      contentType === type || contentType.startsWith(`${type};`)
    ))) {
      throw new WorkflowError(502, 'source_content_type_rejected');
    }
    const declaredLength = Number(response.headers.get('content-length') ?? '0');
    if (Number.isFinite(declaredLength) && declaredLength > MAX_SOURCE_BYTES) {
      throw new WorkflowError(502, 'source_too_large');
    }
    if (!response.body) throw new WorkflowError(502, 'source_empty');
    const reader = response.body.getReader();
    const hash = createHash('sha256');
    let bytesRead = 0;
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytesRead += chunk.value.byteLength;
      if (bytesRead > MAX_SOURCE_BYTES) {
        controller.abort();
        throw new WorkflowError(502, 'source_too_large');
      }
      hash.update(chunk.value);
    }
    if (bytesRead === 0) throw new WorkflowError(502, 'source_empty');
    const fingerprint = `sha256:${hash.digest('hex')}`;
    if (!SHA256_PATTERN.test(fingerprint)) throw new WorkflowError(502, 'source_fingerprint_failed');
    return fingerprint;
  } finally {
    clearTimeout(timeout);
  }
}

async function recordFingerprintFailure(
  environment: AdmissionRegistryEnvironment,
  fetchImpl: typeof fetch,
  registryId: string,
  code: string,
) {
  try {
    await supabaseRequest(environment, fetchImpl, 'rpc/admission_registry_record_failure', {
      method: 'POST',
      body: JSON.stringify({
        p_registry_id: registryId,
        p_notes: `automatic fingerprint failed: ${code}`,
        p_actor: 'cron',
      }),
    });
  } catch {
    // The item-level result remains a failure even if the audit store is temporarily unavailable.
  }
}

async function runFingerprintChecks(
  requestUrl: URL,
  environment: AdmissionRegistryEnvironment,
  fetchImpl: typeof fetch,
  now: Date,
) {
  const limit = boundedLimit(requestUrl.searchParams.get('limit'), MAX_AUTOMATIC_BATCH, MAX_AUTOMATIC_BATCH);
  const { queue, invalidRecordCount, allowedHosts } = await loadDueQueue(
    environment,
    fetchImpl,
    now,
    true,
  );
  // Manual rows must not starve automatic work: a project will normally start
  // with many manual-only records, while only a small allowlisted subset is safe
  // for the cron fetcher.
  const automaticQueue = queue.filter(({ entry }) => entry.automaticEligible);
  const selected = automaticQueue.slice(0, limit);
  const results = await Promise.all(selected.map(async ({ row }) => {
    if (row.check_method === 'manual') {
      return { registryId: row.id, status: 'manual_only' as const, reason: 'check_method_manual' };
    }
    const url = safeOfficialSourceUrl(row.official_source_url, allowedHosts);
    if (!url) {
      return { registryId: row.id, status: 'manual_only' as const, reason: 'hostname_not_allowlisted' };
    }
    try {
      const fingerprint = await fetchOfficialSourceFingerprint(fetchImpl, url);
      const result = await supabaseRequest(
        environment,
        fetchImpl,
        'rpc/admission_registry_record_fingerprint',
        {
          method: 'POST',
          body: JSON.stringify({
            p_registry_id: row.id,
            p_fingerprint: fingerprint,
            p_notes: 'bounded automatic fingerprint check',
            p_actor: 'cron',
          }),
        },
      );
      return { registryId: row.id, status: 'recorded' as const, result };
    } catch (error) {
      const code = error instanceof WorkflowError ? error.code : 'source_fetch_failed';
      await recordFingerprintFailure(environment, fetchImpl, row.id, code);
      return { registryId: row.id, status: 'failed' as const, code };
    }
  }));
  return {
    checked: results.filter(result => result.status === 'recorded').length,
    manualOnly: queue.length - automaticQueue.length,
    failed: results.filter(result => result.status === 'failed').length,
    invalidRecordCount,
    truncated: automaticQueue.length > selected.length,
    results,
  };
}

/**
 * Server-only admission source workflow. All reads and writes use the service
 * role after an independent cron/reviewer bearer check; browser credentials are
 * never accepted for registry mutation.
 */
export async function handleAdmissionRegistryRequest(
  request: Request,
  environment: AdmissionRegistryEnvironment,
  dependencies: AdmissionRegistryWorkflowDependencies = {},
) {
  const fetchImpl = dependencies.fetch ?? fetch;
  const now = dependencies.now?.() ?? new Date();
  try {
    if (isCrossOriginBrowserRequest(request)) throw new WorkflowError(403, 'forbidden');
    const requestUrl = new URL(request.url);
    if (request.method === 'GET') {
      const action = requestUrl.searchParams.get('action') ?? 'due';
      if (action === 'due') {
        authorize(request, environment, ['reviewer', 'cron']);
        const limit = boundedLimit(requestUrl.searchParams.get('limit'), MAX_QUEUE_LIMIT, 25);
        const { queue, invalidRecordCount } = await loadDueQueue(environment, fetchImpl, now);
        return jsonResponse(200, {
          action,
          count: Math.min(queue.length, limit),
          totalDue: queue.length,
          invalidRecordCount,
          queue: queue.slice(0, limit).map(item => item.entry),
        });
      }
      if (action === 'fingerprint') {
        authorize(request, environment, ['cron']);
        const result = await runFingerprintChecks(requestUrl, environment, fetchImpl, now);
        return jsonResponse(200, { action, ...result });
      }
      throw new WorkflowError(400, 'invalid_action');
    }
    if (request.method === 'POST') {
      authorize(request, environment, ['reviewer']);
      const body = await readJsonBody(request);
      if (body.action === 'seed') {
        const result = await seedAdmissionRegistry(environment, fetchImpl, dependencies);
        return jsonResponse(200, result);
      }
      const result = await transitionWorkflow(body, environment, fetchImpl);
      return jsonResponse(200, result);
    }
    return jsonResponse(405, { code: 'method_not_allowed' });
  } catch (error) {
    if (error instanceof WorkflowError) return jsonResponse(error.status, { code: error.code });
    return jsonResponse(500, { code: 'server_error' });
  }
}
