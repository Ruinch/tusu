export type AppLanguage = 'ru' | 'kk' | 'en';
export type ChachAction =
  | 'contextual_chat'
  | 'compass_analysis'
  | 'comparison_verdict'
  | 'diagnostic_explanation'
  | 'document_review'
  | 'profile_intake'
  | 'comparison_research';

export type ChatMessage = { role: 'user' | 'assistant'; text: string };
export type OfficialSource = {
  title: string;
  url: string;
  excerpt?: string;
  authority?: string;
  kind?: string;
  subjectId?: string;
  subjectName?: string;
};
export type SafeContext = {
  focusUniversityId?: string;
  profile?: unknown;
  diagnostics?: unknown;
  recommendations?: unknown;
  roadmap?: unknown;
  portfolio?: unknown;
  officialSources?: OfficialSource[];
};
export type ReviewDocument = { type: 'cv' | 'motivation_letter'; text: string };

const MAX_MESSAGES = 12;
const MAX_MESSAGE_CHARS = 2_000;
const MAX_TOTAL_MESSAGE_CHARS = 12_000;
const MAX_DOCUMENT_CHARS = 12_000;
const MAX_CONTEXT_CHARS = 48_000;
const MAX_SECTION_CHARS = 24_000;
const MAX_SOURCE_EXCERPT_CHARS = 1_200;
const MAX_SOURCES = 12;
const MAX_DEPTH = 4;
const MAX_ARRAY_ITEMS = 24;
const MAX_OBJECT_KEYS = 40;

const PRIVATE_KEYS = new Set([
  'access_token', 'refreshtoken', 'refresh_token', 'password', 'secret', 'session',
  'cookie', 'authorization', 'userid', 'user_id', 'email', 'phone', 'phonenumber',
  'api_key', 'openai_api_key', 'service_role_key', 'private_key', 'session_id', 'phone_number',
  '__proto__', 'prototype', 'constructor',
]);

function cleanText(value: string, maxChars: number) {
  const withoutUnsafeControls = Array.from(value, character => {
    const code = character.charCodeAt(0);
    return code <= 8 || code === 11 || code === 12 || (code >= 14 && code <= 31) || code === 127
      ? ' '
      : character;
  }).join('');
  return withoutUnsafeControls
    .replace(/\s{3,}/g, '  ')
    .trim()
    .slice(0, maxChars);
}

function isPrivateKey(key: string) {
  const normalized = key.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/[-\s]/g, '_').toLowerCase();
  return PRIVATE_KEYS.has(normalized) || /(?:^|_)(?:password|secret|token|cookie|credential|session)(?:_|$)/.test(normalized)
    || /(?:^|_)(?:api|private|service_role)_?key(?:_|$)/.test(normalized);
}

function sanitizeValue(value: unknown, depth = 0): unknown {
  if (depth > MAX_DEPTH) return undefined;
  if (typeof value === 'string') {
    const text = cleanText(value, 800);
    return text || undefined;
  }
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (typeof value === 'boolean' || value === null) return value;
  if (Array.isArray(value)) {
    return value.slice(0, MAX_ARRAY_ITEMS)
      .map(item => sanitizeValue(item, depth + 1))
      .filter(item => item !== undefined);
  }
  if (!value || typeof value !== 'object') return undefined;

  const result: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value).slice(0, MAX_OBJECT_KEYS)) {
    if (!/^[\p{L}\p{N}_ -]{1,60}$/u.test(key) || isPrivateKey(key)) continue;
    const sanitized = sanitizeValue(item, depth + 1);
    if (sanitized !== undefined) result[key] = sanitized;
  }
  return result;
}

function trimSection(value: unknown) {
  const sanitized = sanitizeValue(value);
  if (sanitized === undefined) return undefined;
  const serialized = JSON.stringify(sanitized);
  return serialized.length <= MAX_SECTION_CHARS ? sanitized : undefined;
}

function parseOfficialSources(value: unknown): OfficialSource[] {
  if (!Array.isArray(value)) return [];
  const sources: OfficialSource[] = [];
  const seen = new Set<string>();
  for (const item of value.slice(0, MAX_SOURCES)) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as {
      title?: unknown;
      url?: unknown;
      excerpt?: unknown;
      summary?: unknown;
      authority?: unknown;
      kind?: unknown;
      subjectId?: unknown;
      subjectName?: unknown;
    };
    if (typeof raw.url !== 'string') continue;
    let url: URL;
    try { url = new URL(raw.url); } catch { continue; }
    if (url.protocol !== 'https:' || url.username || url.password || seen.has(url.href)) continue;
    const title = typeof raw.title === 'string' ? cleanText(raw.title, 160) : '';
    if (!title) continue;
    const excerptValue = typeof raw.excerpt === 'string' ? raw.excerpt : raw.summary;
    const excerpt = typeof excerptValue === 'string'
      ? cleanText(excerptValue, MAX_SOURCE_EXCERPT_CHARS)
      : '';
    const authority = typeof raw.authority === 'string' ? cleanText(raw.authority, 60) : '';
    const kind = typeof raw.kind === 'string' ? cleanText(raw.kind, 80) : '';
    const subjectId = typeof raw.subjectId === 'string' ? cleanText(raw.subjectId, 80) : '';
    const subjectName = typeof raw.subjectName === 'string' ? cleanText(raw.subjectName, 160) : '';
    sources.push({
      title,
      url: url.href,
      ...(excerpt ? { excerpt } : {}),
      ...(authority ? { authority } : {}),
      ...(kind ? { kind } : {}),
      ...(subjectId ? { subjectId } : {}),
      ...(subjectName ? { subjectName } : {}),
    });
    seen.add(url.href);
    if (sources.length >= MAX_SOURCES) break;
  }
  return sources;
}

export function parseMessages(value: unknown): ChatMessage[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_MESSAGES) return null;
  let totalChars = 0;
  const messages: ChatMessage[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') return null;
    const role = (item as { role?: unknown }).role;
    const rawText = (item as { text?: unknown }).text;
    if ((role !== 'user' && role !== 'assistant') || typeof rawText !== 'string') return null;
    const text = cleanText(rawText, MAX_MESSAGE_CHARS + 1);
    if (!text || text.length > MAX_MESSAGE_CHARS) return null;
    totalChars += text.length;
    if (totalChars > MAX_TOTAL_MESSAGE_CHARS) return null;
    messages.push({ role, text });
  }
  return messages.at(-1)?.role === 'user' ? messages : null;
}

export function parseAction(value: unknown): ChachAction | null {
  if (value === undefined) return 'contextual_chat';
  return value === 'contextual_chat'
    || value === 'compass_analysis'
    || value === 'comparison_verdict'
    || value === 'diagnostic_explanation'
    || value === 'document_review'
    || value === 'profile_intake'
    || value === 'comparison_research'
    ? value
    : null;
}

export function parseContext(value: unknown): SafeContext | null {
  if (value === undefined) return {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  const context: SafeContext = {};
  if (typeof raw.focusUniversityId === 'string' && /^[a-z0-9-]{1,80}$/i.test(raw.focusUniversityId)) {
    context.focusUniversityId = raw.focusUniversityId;
  }
  for (const key of ['profile', 'diagnostics', 'recommendations', 'roadmap', 'portfolio'] as const) {
    if (!(key in raw)) continue;
    // Identity and exact age are unnecessary for admissions recommendations.
    const value = key === 'profile' && raw[key] && typeof raw[key] === 'object' && !Array.isArray(raw[key])
      ? Object.fromEntries(Object.entries(raw[key] as Record<string, unknown>).filter(([field]) => ![
        'name', 'age', 'firstname', 'first_name', 'lastname', 'last_name', 'middlename', 'middle_name',
        'displayname', 'display_name', 'nickname', 'birthdate', 'dateofbirth', 'date_of_birth',
      ].includes(field.replace(/[-\s]/g, '_').toLowerCase())))
      : raw[key];
    const section = trimSection(value);
    if (section !== undefined) context[key] = section;
  }
  const officialSources = parseOfficialSources(raw.officialSources);
  if (officialSources.length) context.officialSources = officialSources;
  return JSON.stringify(context).length <= MAX_CONTEXT_CHARS ? context : null;
}

export function parseDocument(value: unknown): ReviewDocument | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const raw = value as { type?: unknown; text?: unknown };
  if ((raw.type !== 'cv' && raw.type !== 'motivation_letter') || typeof raw.text !== 'string') return null;
  const text = cleanText(raw.text, MAX_DOCUMENT_CHARS + 1);
  return text && text.length <= MAX_DOCUMENT_CHARS ? { type: raw.type, text } : null;
}

export function serializeContext(context: SafeContext) {
  return JSON.stringify(context, null, 2);
}
