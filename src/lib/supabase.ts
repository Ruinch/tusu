import { clearPrivacyConsent, isValidPrivacyAcceptance, PRIVACY_POLICY_VERSION } from '../config/privacy';
import { clearTermsConsent, TERMS_OF_SERVICE_VERSION } from '../config/terms';
import { isValidTermsAcceptance } from '../config/termsConstants';
import { accountConsentMetadata } from '../utils/accountPrivacy';
import type { UserProfile } from '../types';
import { parseRetryAfterSeconds } from '../utils/chachError';

declare const __TYSU_SUPABASE_URL__: string;
declare const __TYSU_SUPABASE_PUBLIC_KEY__: string;

const url = __TYSU_SUPABASE_URL__ || import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = __TYSU_SUPABASE_PUBLIC_KEY__ || import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const SESSION_KEY = 'tysu_supabase_session_v1';
const LEGACY_SESSION_KEY = 'tusu_supabase_session_v1';
const kzPublicLaunchConfigured = import.meta.env.VITE_TYSU_PERSONAL_DATA_RESIDENCY === 'KZ'
  && Boolean(import.meta.env.VITE_TYSU_PRIVACY_EMAIL?.trim());

// Local development can use a test project. A public build must not send personal
// data to the remote backend before the operator confirms its KZ publication setup.
export const isSupabaseConnectionConfigured = Boolean(url && anonKey);
export const isSupabaseConfigured = isSupabaseConnectionConfigured && (!import.meta.env.PROD || kzPublicLaunchConfigured);

export type ChachTraceStage =
  | 'session'
  | 'request'
  | 'runtime'
  | 'validation'
  | 'authentication'
  | 'configuration'
  | 'rate_limit'
  | 'openai'
  | 'response';

export type ChachTraceEvent = {
  stage: ChachTraceStage;
  status: 'active' | 'complete' | 'failed';
};

type ChachErrorDetails = {
  stage?: ChachTraceStage;
  requestId?: string;
  providerStatus?: number;
  providerCode?: string;
  providerRequestId?: string;
  retryAfterSeconds?: number;
  trace?: ChachTraceEvent[];
};

export class SupabaseRequestError extends Error {
  readonly stage?: ChachTraceStage;
  readonly requestId?: string;
  readonly providerStatus?: number;
  readonly providerCode?: string;
  readonly providerRequestId?: string;
  readonly retryAfterSeconds?: number;
  readonly trace: ChachTraceEvent[];

  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    readonly retryable = false,
    details: ChachErrorDetails = {},
  ) {
    super(message);
    this.name = 'SupabaseRequestError';
    this.stage = details.stage;
    this.requestId = details.requestId;
    this.providerStatus = details.providerStatus;
    this.providerCode = details.providerCode;
    this.providerRequestId = details.providerRequestId;
    this.retryAfterSeconds = details.retryAfterSeconds;
    this.trace = details.trace ?? [];
  }
}

async function request(path: string, init: RequestInit = {}) {
  if (!url || !anonKey) throw new Error('Supabase is not configured');
  const response = await fetch(`${url}${path}`, {
    ...init,
    headers: { apikey: anonKey, 'Content-Type': 'application/json', ...(init.headers || {}) }
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new SupabaseRequestError(
      data?.error || data?.msg || data?.message || 'Supabase request failed',
      response.status,
      data?.code,
      Boolean(data?.retryable),
    );
  }
  return data;
}

export const supabaseAuth = {
  signUp: (email: string, password: string, privacyAcceptedAt: string, displayName = '') => request('/auth/v1/signup', {
    method: 'POST',
    body: JSON.stringify({
      email,
      password,
      data: { ...accountConsentMetadata(privacyAcceptedAt, PRIVACY_POLICY_VERSION, TERMS_OF_SERVICE_VERSION), ...(displayName ? { display_name: displayName.slice(0, 80) } : {}) }
    })
  }),
  signIn: (email: string, password: string) => request('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) }),
  updatePrivacyConsent: (accessToken: string, privacyAcceptedAt: string) => request('/auth/v1/user', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({
      data: accountConsentMetadata(privacyAcceptedAt, PRIVACY_POLICY_VERSION, TERMS_OF_SERVICE_VERSION),
    }),
  }),
};

export type SupabaseSession = {
  access_token: string;
  refresh_token?: string;
  expires_at?: number;
  expires_in?: number;
  user: {
    id: string;
    email?: string;
    user_metadata?: {
      privacy_policy_version?: string;
      privacy_accepted_at?: string;
      terms_of_service_version?: string;
      terms_accepted_at?: string;
      [key: string]: unknown;
    };
  };
};
export type ChachMessage = { role: 'user' | 'assistant'; text: string };
export type ChachOfficialSource = {
  title: string;
  url: string;
  excerpt?: string;
  authority?: string;
  kind?: string;
  subjectId?: string;
  subjectName?: string;
};
export type ChachContext = {
  focusUniversityId?: string;
  profile?: unknown;
  diagnostics?: unknown;
  recommendations?: unknown;
  roadmap?: unknown;
  portfolio?: unknown;
  officialSources?: ChachOfficialSource[];
};
export type ChachTextResult = {
  text: string;
  sources: Array<Pick<ChachOfficialSource, 'title' | 'url' | 'authority' | 'kind'>>;
  partial?: boolean;
  groundingFallback?: boolean;
  incompleteReason?: string;
};
export type AiDiagnosticResult = ChachTextResult;
export type DocumentReviewInput = { type: 'cv' | 'motivation_letter'; text: string };
export type DocumentReviewResult = ChachTextResult;
export type ProfileIntakeResult = {
  profile: Partial<UserProfile>;
  missingQuestions: string[];
  summary: string;
};
export type ComparisonResearchBasis = 'web_source' | 'forecast' | 'unknown';
export type ComparisonResearchField = {
  basis: ComparisonResearchBasis;
  value: string;
  sourceUrl?: string;
  sourceTitle?: string;
  sourceYear?: number;
};
export type ComparisonResearchUniversity = {
  id: string;
  tuition: ComparisonResearchField;
  funding: ComparisonResearchField;
  livingCost: ComparisonResearchField;
  requirements: ComparisonResearchField;
  deadline: ComparisonResearchField;
};
export type ComparisonResearchResult = {
  research: ComparisonResearchUniversity[];
  sources: ChachTextResult['sources'];
};
type ChachAction =
  | 'contextual_chat'
  | 'compass_analysis'
  | 'comparison_verdict'
  | 'diagnostic_explanation'
  | 'document_review'
  | 'profile_intake'
  | 'comparison_research';
type ChachRequestOptions = {
  action: ChachAction;
  context?: ChachContext;
  document?: DocumentReviewInput;
};
type StoredRoute = { profile: unknown; completed_task_ids: string[]; compared_uni_ids: string[] };

const CHACH_MAX_MESSAGES = 12;
const CHACH_MAX_MESSAGE_CHARS = 2_000;
const CHACH_MAX_TOTAL_MESSAGE_CHARS = 12_000;

function compactChachMessages(messages: ChachMessage[]) {
  const sanitized = messages.slice(-CHACH_MAX_MESSAGES).map(message => ({
    role: message.role,
    text: message.text.trim().slice(0, CHACH_MAX_MESSAGE_CHARS),
  })).filter(message => message.text.length > 0);

  const compacted: ChachMessage[] = [];
  let totalChars = 0;
  for (let index = sanitized.length - 1; index >= 0; index -= 1) {
    const remaining = CHACH_MAX_TOTAL_MESSAGE_CHARS - totalChars;
    if (remaining <= 0) break;
    const message = sanitized[index];
    const text = message.text.slice(0, remaining);
    if (!text) continue;
    compacted.unshift({ role: message.role, text });
    totalChars += text.length;
  }
  return compacted;
}

const CHACH_TRACE_STAGES = new Set<ChachTraceStage>([
  'session',
  'request',
  'runtime',
  'validation',
  'authentication',
  'configuration',
  'rate_limit',
  'openai',
  'response',
]);

function readChachStage(value: unknown): ChachTraceStage | undefined {
  return typeof value === 'string' && CHACH_TRACE_STAGES.has(value as ChachTraceStage)
    ? value as ChachTraceStage
    : undefined;
}

function readChachTrace(value: unknown): ChachTraceEvent[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap(item => {
    if (!item || typeof item !== 'object') return [];
    const stage = readChachStage((item as { stage?: unknown }).stage);
    const status = (item as { status?: unknown }).status;
    if (!stage || (status !== 'complete' && status !== 'failed')) return [];
    return [{ stage, status } as ChachTraceEvent];
  });
}

function readSafeString(value: unknown) {
  return typeof value === 'string' && /^[a-z0-9_.-]{1,80}$/i.test(value) ? value : undefined;
}

function readDiagnosticId(value: unknown) {
  if (typeof value !== 'string') return undefined;
  const normalized = value.trim();
  return /^[a-z0-9_:.-]{1,160}$/i.test(normalized) ? normalized : undefined;
}

function readProviderRequestId(value: unknown) {
  return typeof value === 'string' && /^[a-z0-9_-]{1,128}$/i.test(value) ? value : undefined;
}

function readVercelErrorCode(value: unknown) {
  if (typeof value !== 'string') return undefined;
  const normalized = value.trim().toUpperCase();
  return /^(?:INTERNAL_)?(?:EDGE_)?(?:FUNCTION|NO_RESPONSE|BODY|MIDDLEWARE|ROUTER)_[A-Z0-9_]{1,72}$/.test(normalized)
    ? normalized.toLowerCase()
    : undefined;
}

export function getStoredSession(): SupabaseSession | null {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) ?? localStorage.getItem(LEGACY_SESSION_KEY) ?? 'null'); } catch { return null; }
}

export function hasStoredSessionPrivacyConsent() {
  const metadata = getStoredSession()?.user?.user_metadata;
  return metadata?.privacy_policy_version === PRIVACY_POLICY_VERSION
    && isValidPrivacyAcceptance(metadata.privacy_accepted_at);
}

export function hasStoredSessionTermsConsent() {
  const metadata = getStoredSession()?.user?.user_metadata;
  return metadata?.terms_of_service_version === TERMS_OF_SERVICE_VERSION
    && isValidTermsAcceptance(metadata.terms_accepted_at);
}

export function storeSession(session: SupabaseSession) {
  const expiresAt = session.expires_at
    ?? (session.expires_in ? Math.floor(Date.now() / 1000) + session.expires_in : undefined);
  localStorage.setItem(SESSION_KEY, JSON.stringify({ ...session, expires_at: expiresAt }));
}

export function clearStoredSession() {
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(LEGACY_SESSION_KEY);
}

function invalidateStoredPrivacyConsent() {
  clearPrivacyConsent();
  clearTermsConsent();
  const session = getStoredSession();
  if (session?.user?.user_metadata) {
    const metadata = { ...session.user.user_metadata };
    delete metadata.privacy_policy_version;
    delete metadata.privacy_accepted_at;
    delete metadata.terms_of_service_version;
    delete metadata.terms_accepted_at;
    storeSession({ ...session, user: { ...session.user, user_metadata: metadata } });
  }
  window.dispatchEvent(new Event('tysu-auth-changed'));
}

async function refreshStoredSession(session: SupabaseSession): Promise<SupabaseSession | null> {
  if (!session.refresh_token) return null;
  try {
    const refreshed = await request('/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: session.refresh_token }),
    }) as Partial<SupabaseSession>;
    if (!refreshed.access_token) return null;
    const nextSession = { ...session, ...refreshed, user: refreshed.user ?? session.user } as SupabaseSession;
    storeSession(nextSession);
    window.dispatchEvent(new Event('tysu-auth-changed'));
    return nextSession;
  } catch (error) {
    if (error instanceof SupabaseRequestError && (error.status === 400 || error.status === 401)) {
      clearStoredSession();
      window.dispatchEvent(new Event('tysu-auth-changed'));
      return null;
    }
    throw error;
  }
}

export async function getActiveSession(): Promise<SupabaseSession | null> {
  const session = getStoredSession();
  if (!session) return null;
  const expiresSoon = typeof session.expires_at === 'number'
    && session.expires_at <= Math.floor(Date.now() / 1000) + 60;
  return expiresSoon ? refreshStoredSession(session) : session;
}

async function requestChachResponse(
  messages: ChachMessage[],
  language: 'ru' | 'kk' | 'en',
  onTrace?: (event: ChachTraceEvent) => void,
  options: ChachRequestOptions = { action: 'contextual_chat' },
): Promise<Record<string, unknown>> {
  onTrace?.({ stage: 'session', status: 'active' });
  let session: SupabaseSession | null;
  try {
    session = await getActiveSession();
  } catch (error) {
    const trace: ChachTraceEvent[] = [{ stage: 'session', status: 'failed' }];
    onTrace?.(trace[0]);
    if (error instanceof SupabaseRequestError) {
      throw new SupabaseRequestError(
        error.message,
        error.status,
        error.code,
        error.retryable,
        {
          stage: 'session',
          requestId: error.requestId,
          providerStatus: error.providerStatus,
          providerCode: error.providerCode,
          providerRequestId: error.providerRequestId,
          retryAfterSeconds: error.retryAfterSeconds,
          trace,
        },
      );
    }
    throw new SupabaseRequestError(
      'Could not verify the active session',
      0,
      'session_error',
      true,
      { stage: 'session', trace },
    );
  }
  if (!session) {
    const trace: ChachTraceEvent[] = [{ stage: 'session', status: 'failed' }];
    onTrace?.(trace[0]);
    throw new SupabaseRequestError(
      'Authentication is required',
      401,
      'unauthorized',
      false,
      { stage: 'session', trace },
    );
  }
  onTrace?.({ stage: 'session', status: 'complete' });

  const recentMessages = compactChachMessages(messages);

  const invoke = async (activeSession: SupabaseSession, suppressUnauthorizedTrace = false) => {
    onTrace?.({ stage: 'request', status: 'active' });
    let response: Response;
    try {
      response = await fetch('/api/chach', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${activeSession.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          version: 1,
          action: options.action,
          messages: recentMessages.length ? recentMessages : undefined,
          language,
          context: options.context,
          document: options.document,
        }),
      });
    } catch {
      const trace: ChachTraceEvent[] = [{ stage: 'request', status: 'failed' }];
      onTrace?.(trace[0]);
      throw new SupabaseRequestError(
        'Could not reach the Chach endpoint',
        0,
        'network_error',
        true,
        { stage: 'request', trace },
      );
    }
    onTrace?.({ stage: 'request', status: 'complete' });
    const responseBody = await response.text().catch(() => '');
    let parsedData: unknown = null;
    if (responseBody) {
      try { parsedData = JSON.parse(responseBody); }
      catch { parsedData = null; }
    }
    const data = parsedData && typeof parsedData === 'object' && !Array.isArray(parsedData)
      ? parsedData as Record<string, unknown>
      : null;
    const nestedError = data?.error && typeof data.error === 'object' && !Array.isArray(data.error)
      ? data.error as Record<string, unknown>
      : null;
    const bodyVercelCode = responseBody.slice(0, 2_048).match(/\b(?:INTERNAL_)?(?:EDGE_)?(?:FUNCTION|NO_RESPONSE|BODY|MIDDLEWARE|ROUTER)_[A-Z0-9_]{1,72}\b/)?.[0];
    const vercelCode = readVercelErrorCode(response.headers.get('x-vercel-error'))
      ?? readVercelErrorCode(nestedError?.code)
      ?? readVercelErrorCode(bodyVercelCode);
    const isVercelRuntimeFailure = Boolean(vercelCode)
      || (!data && response.status >= 500 && response.headers.get('server')?.toLowerCase() === 'vercel');
    const responseRequestId = readDiagnosticId(data?.requestId)
      ?? readDiagnosticId(response.headers.get('X-Request-ID'))
      ?? (isVercelRuntimeFailure ? readDiagnosticId(response.headers.get('x-vercel-id')) : undefined);
    const responseStage = readChachStage(data?.stage) ?? (isVercelRuntimeFailure ? 'runtime' : 'response');
    const responseCode = readSafeString(data?.code)
      ?? vercelCode
      ?? (isVercelRuntimeFailure ? 'platform_error' : undefined);
    const responseMessage = typeof data?.error === 'string'
      ? data.error
      : typeof data?.message === 'string'
        ? data.message
        : 'Chach request failed';
    const parsedTrace = readChachTrace(data?.trace);
    if (!response.ok) {
      if (response.status === 403 && responseCode === 'privacy_consent_required') {
        invalidateStoredPrivacyConsent();
      }
      const serverTrace = parsedTrace.length > 0
        ? parsedTrace
        : [{ stage: responseStage, status: 'failed' as const }];
      if (!(suppressUnauthorizedTrace && response.status === 401)) {
        serverTrace.forEach(event => onTrace?.(event));
      }
      throw new SupabaseRequestError(
        responseMessage,
        response.status,
        responseCode,
        Boolean(data?.retryable),
        {
          stage: responseStage,
          requestId: responseRequestId,
          providerStatus: typeof data?.providerStatus === 'number' ? data.providerStatus : undefined,
          providerCode: readSafeString(data?.providerCode),
          providerRequestId: readProviderRequestId(data?.providerRequestId),
          retryAfterSeconds: parseRetryAfterSeconds(response.headers.get('Retry-After')),
          trace: serverTrace,
        },
      );
    }
    parsedTrace.forEach(event => onTrace?.(event));
    return { ...(data ?? {}), requestId: responseRequestId };
  };

  let data: { text?: unknown; requestId?: unknown; trace?: unknown };
  try {
    data = await invoke(session, true) as { text?: unknown; requestId?: unknown; trace?: unknown };
  } catch (error) {
    if (!(error instanceof SupabaseRequestError) || error.status !== 401) throw error;
    onTrace?.({ stage: 'session', status: 'active' });
    let refreshed: SupabaseSession | null;
    try {
      refreshed = await refreshStoredSession(session);
    } catch (refreshError) {
      const trace: ChachTraceEvent[] = [{ stage: 'session', status: 'failed' }];
      onTrace?.(trace[0]);
      if (refreshError instanceof SupabaseRequestError) {
        throw new SupabaseRequestError(
          refreshError.message,
          refreshError.status,
          refreshError.code,
          refreshError.retryable,
          {
            stage: 'session',
            requestId: refreshError.requestId,
            providerStatus: refreshError.providerStatus,
            providerCode: refreshError.providerCode,
            providerRequestId: refreshError.providerRequestId,
            retryAfterSeconds: refreshError.retryAfterSeconds,
            trace,
          },
        );
      }
      throw new SupabaseRequestError(
        'Could not refresh the active session',
        0,
        'session_error',
        true,
        { stage: 'session', trace },
      );
    }
    if (!refreshed) {
      clearStoredSession();
      window.dispatchEvent(new Event('tysu-auth-changed'));
      const trace: ChachTraceEvent[] = [{ stage: 'session', status: 'failed' }];
      onTrace?.(trace[0]);
      throw new SupabaseRequestError(
        'Authentication is required',
        401,
        'unauthorized',
        false,
        { stage: 'session', requestId: error.requestId, trace },
      );
    }
    onTrace?.({ stage: 'session', status: 'complete' });
    session = refreshed;
    data = await invoke(session) as { text?: unknown; requestId?: unknown; trace?: unknown };
  }

  if (typeof data.text !== 'string' || !data.text.trim()) {
    const trace: ChachTraceEvent[] = [{ stage: 'response', status: 'failed' }];
    onTrace?.(trace[0]);
    throw new SupabaseRequestError(
      'Chach returned an invalid response',
      502,
      'invalid_response',
      true,
      {
        stage: 'response',
        requestId: typeof data.requestId === 'string' ? data.requestId : undefined,
        trace,
      },
    );
  }
  return { ...data, text: data.text.trim() };
}

function readSources(value: unknown): ChachTextResult['sources'] {
  if (!Array.isArray(value)) return [];
  return value.flatMap(item => {
    if (!item || typeof item !== 'object') return [];
    const title = (item as { title?: unknown }).title;
    const url = (item as { url?: unknown }).url;
    const authority = (item as { authority?: unknown }).authority;
    const kind = (item as { kind?: unknown }).kind;
    if (typeof title !== 'string' || typeof url !== 'string') return [];
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'https:' ? [{
        title: title.trim().slice(0, 160),
        url: parsed.href,
        ...(typeof authority === 'string' && authority.trim()
          ? { authority: authority.trim().slice(0, 60) }
          : {}),
        ...(typeof kind === 'string' && kind.trim() ? { kind: kind.trim().slice(0, 80) } : {}),
      }] : [];
    } catch { return []; }
  }).filter(source => source.title);
}

const COMPARISON_RESEARCH_FIELDS = [
  'tuition',
  'funding',
  'livingCost',
  'requirements',
  'deadline',
] as const;
const COMPARISON_RESEARCH_BASES = new Set<ComparisonResearchBasis>([
  'web_source',
  'forecast',
  'unknown',
]);
const COMPARISON_RESEARCH_UNIVERSITY_KEYS = new Set([
  'id',
  ...COMPARISON_RESEARCH_FIELDS,
]);
const COMPARISON_RESEARCH_FIELD_KEYS = new Set([
  'basis',
  'value',
  'sourceUrl',
  'sourceTitle',
  'sourceYear',
]);

function readComparisonResearchHttpsUrl(value: unknown) {
  if (typeof value !== 'string' || value.length > 2_000) return undefined;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return undefined;
    return parsed.href;
  } catch {
    return undefined;
  }
}

function readComparisonResearchSources(value: unknown): ChachTextResult['sources'] | null {
  if (!Array.isArray(value) || value.length > 32) return null;
  const sources: ChachTextResult['sources'] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
    const raw = item as Record<string, unknown>;
    if (!Object.keys(raw).every(key => key === 'title' || key === 'url')) return null;
    const title = typeof raw.title === 'string' ? raw.title.trim() : '';
    const sourceUrl = readComparisonResearchHttpsUrl(raw.url);
    if (!title || title.length > 160 || !sourceUrl || seen.has(sourceUrl)) return null;
    sources.push({ title, url: sourceUrl });
    seen.add(sourceUrl);
  }
  return sources;
}

function readComparisonResearchField(
  value: unknown,
  sourceUrls: ReadonlySet<string>,
): ComparisonResearchField | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  if (!Object.keys(raw).every(key => COMPARISON_RESEARCH_FIELD_KEYS.has(key))) return null;
  if (typeof raw.basis !== 'string'
    || !COMPARISON_RESEARCH_BASES.has(raw.basis as ComparisonResearchBasis)) return null;
  if (typeof raw.value !== 'string') return null;
  const text = raw.value.trim();
  const characters = Array.from(text);
  if (!text || characters.length > 240 || characters.some(character => {
    const code = character.charCodeAt(0);
    return code <= 8 || code === 11 || code === 12 || (code >= 14 && code <= 31) || code === 127;
  })) return null;

  const basis = raw.basis as ComparisonResearchBasis;
  if (basis !== 'web_source') {
    if (raw.sourceUrl !== undefined || raw.sourceTitle !== undefined || raw.sourceYear !== undefined) return null;
    return { basis, value: text };
  }

  const sourceUrl = readComparisonResearchHttpsUrl(raw.sourceUrl);
  const sourceTitle = typeof raw.sourceTitle === 'string' ? raw.sourceTitle.trim() : '';
  if (!sourceUrl || !sourceUrls.has(sourceUrl) || !sourceTitle || sourceTitle.length > 160) return null;
  if (raw.sourceYear !== undefined
    && (!Number.isInteger(raw.sourceYear) || Number(raw.sourceYear) < 2000 || Number(raw.sourceYear) > 2045)) {
    return null;
  }
  return {
    basis,
    value: text,
    sourceUrl,
    sourceTitle,
    ...(typeof raw.sourceYear === 'number' ? { sourceYear: raw.sourceYear } : {}),
  };
}

function readComparisonResearch(
  value: unknown,
  sourceUrls: ReadonlySet<string>,
): ComparisonResearchUniversity[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 8) return null;
  const seen = new Set<string>();
  const research: ComparisonResearchUniversity[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
    const raw = item as Record<string, unknown>;
    if (!Object.keys(raw).every(key => COMPARISON_RESEARCH_UNIVERSITY_KEYS.has(key))) return null;
    if (typeof raw.id !== 'string' || !/^[a-z0-9][a-z0-9_.-]{0,79}$/i.test(raw.id)
      || seen.has(raw.id)) return null;
    const fields = Object.fromEntries(COMPARISON_RESEARCH_FIELDS.map(name => [
      name,
      readComparisonResearchField(raw[name], sourceUrls),
    ])) as Record<(typeof COMPARISON_RESEARCH_FIELDS)[number], ComparisonResearchField | null>;
    if (COMPARISON_RESEARCH_FIELDS.some(name => !fields[name])) return null;
    research.push({
      id: raw.id,
      tuition: fields.tuition as ComparisonResearchField,
      funding: fields.funding as ComparisonResearchField,
      livingCost: fields.livingCost as ComparisonResearchField,
      requirements: fields.requirements as ComparisonResearchField,
      deadline: fields.deadline as ComparisonResearchField,
    });
    seen.add(raw.id);
  }
  return research;
}

export async function requestChach(
  messages: ChachMessage[],
  language: 'ru' | 'kk' | 'en',
  onTrace?: (event: ChachTraceEvent) => void,
  context?: ChachContext,
): Promise<ChachTextResult> {
  const data = await requestChachResponse(messages, language, onTrace, {
    action: 'contextual_chat',
    context,
  });
  return {
    text: data.text as string,
    sources: readSources(data.sources),
    partial: data.partial === true,
    groundingFallback: data.groundingFallback === true,
    incompleteReason: typeof data.incompleteReason === 'string' ? data.incompleteReason : undefined,
  };
}

export async function requestCompassAnalysis(
  messages: ChachMessage[],
  language: 'ru' | 'kk' | 'en',
  context: ChachContext,
  onTrace?: (event: ChachTraceEvent) => void,
): Promise<ChachTextResult> {
  const data = await requestChachResponse(messages, language, onTrace, {
    action: 'compass_analysis',
    context,
  });
  return {
    text: data.text as string,
    sources: readSources(data.sources),
    partial: data.partial === true,
    groundingFallback: data.groundingFallback === true,
    incompleteReason: typeof data.incompleteReason === 'string' ? data.incompleteReason : undefined,
  };
}

export async function requestComparisonVerdict(
  messages: ChachMessage[],
  language: 'ru' | 'kk' | 'en',
  context: ChachContext,
  onTrace?: (event: ChachTraceEvent) => void,
): Promise<ChachTextResult> {
  const data = await requestChachResponse(messages, language, onTrace, {
    action: 'comparison_verdict',
    context,
  });
  return {
    text: data.text as string,
    sources: readSources(data.sources),
    partial: data.partial === true,
    groundingFallback: data.groundingFallback === true,
    incompleteReason: typeof data.incompleteReason === 'string' ? data.incompleteReason : undefined,
  };
}

export async function requestAiDiagnostic(
  context: ChachContext & { diagnostics: unknown },
  language: 'ru' | 'kk' | 'en',
  onTrace?: (event: ChachTraceEvent) => void,
): Promise<AiDiagnosticResult> {
  const data = await requestChachResponse([], language, onTrace, {
    action: 'diagnostic_explanation',
    context,
  });
  return {
    text: data.text as string,
    sources: readSources(data.sources),
    partial: data.partial === true,
    groundingFallback: data.groundingFallback === true,
    incompleteReason: typeof data.incompleteReason === 'string' ? data.incompleteReason : undefined,
  };
}

export async function requestComparisonResearch(
  context: ChachContext,
  language: 'ru' | 'kk' | 'en',
  onTrace?: (event: ChachTraceEvent) => void,
): Promise<ComparisonResearchResult> {
  const data = await requestChachResponse([], language, onTrace, {
    action: 'comparison_research',
    context,
  });
  const sources = readComparisonResearchSources(data.sources);
  const research = sources
    ? readComparisonResearch(data.comparisonResearch, new Set(sources.map(source => source.url)))
    : null;
  if (!sources || !research) {
    throw new SupabaseRequestError(
      'Chach returned invalid comparison research',
      502,
      'invalid_structured_response',
      true,
      {
        stage: 'response',
        requestId: readDiagnosticId(data.requestId),
      },
    );
  }
  return { research, sources };
}

export async function requestDocumentReview(
  document: DocumentReviewInput,
  language: 'ru' | 'kk' | 'en',
  context?: ChachContext,
  onTrace?: (event: ChachTraceEvent) => void,
): Promise<DocumentReviewResult> {
  const data = await requestChachResponse([], language, onTrace, {
    action: 'document_review',
    context,
    document,
  });
  return { text: data.text as string, sources: readSources(data.sources) };
}

export async function requestProfileIntake(
  text: string,
  language: 'ru' | 'kk' | 'en',
  onTrace?: (event: ChachTraceEvent) => void,
): Promise<ProfileIntakeResult> {
  const data = await requestChachResponse([{ role: 'user', text }], language, onTrace, {
    action: 'profile_intake',
  });
  const profile = data.profile;
  const missingQuestions = data.missingQuestions;
  const summary = data.summary;
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)
    || !Array.isArray(missingQuestions) || !missingQuestions.every(item => typeof item === 'string')
    || typeof summary !== 'string' || !summary.trim()) {
    throw new SupabaseRequestError(
      'Chach returned an invalid profile extraction',
      502,
      'invalid_structured_response',
      true,
      { stage: 'response' },
    );
  }
  return {
    profile: profile as Partial<UserProfile>,
    missingQuestions: missingQuestions.slice(0, 8),
    summary: summary.trim(),
  };
}

export async function saveUserProfile(session: SupabaseSession, displayName: string) {
  return request('/rest/v1/profiles?on_conflict=id', {
    method: 'POST',
    headers: { Authorization: `Bearer ${session.access_token}`, Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ id: session.user.id, display_name: displayName, onboarding_complete: true, updated_at: new Date().toISOString() })
  });
}

export async function saveUserRoute(session: SupabaseSession, profile: unknown, completedTaskIds: string[], comparedUniIds: string[]) {
  return request('/rest/v1/admission_routes?on_conflict=user_id,is_active', {
    method: 'POST',
    headers: { Authorization: `Bearer ${session.access_token}`, Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ user_id: session.user.id, profile, completed_task_ids: completedTaskIds, compared_uni_ids: comparedUniIds, is_active: true, updated_at: new Date().toISOString() })
  });
}

export async function loadUserRoute(session: SupabaseSession): Promise<StoredRoute | null> {
  const query = `/rest/v1/admission_routes?user_id=eq.${encodeURIComponent(session.user.id)}&is_active=eq.true&select=profile,completed_task_ids,compared_uni_ids&order=updated_at.desc&limit=1`;
  const routes = await request(query, { headers: { Authorization: `Bearer ${session.access_token}` } }) as StoredRoute[];
  return routes[0] ?? null;
}
