// This structural cache type intentionally mirrors ComparisonResearchUniversity
// from ../lib/supabase.ts without importing that browser module. Keeping this
// utility dependency-free makes it safe in SSR and in the Node test build.
export type CachedComparisonResearchField = {
  basis: 'web_source' | 'forecast' | 'unknown';
  value: string;
  sourceUrl?: string;
  sourceTitle?: string;
  sourceYear?: number;
};

export type CachedComparisonResearchUniversity = {
  id: string;
  tuition: CachedComparisonResearchField;
  funding: CachedComparisonResearchField;
  livingCost: CachedComparisonResearchField;
  requirements: CachedComparisonResearchField;
  deadline: CachedComparisonResearchField;
};

export const COMPARISON_RESEARCH_CACHE_VERSION = 1;
export const COMPARISON_RESEARCH_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1_000;

const CACHE_NAMESPACE = 'tysu:comparison-research';
const RESEARCH_FIELDS = ['tuition', 'funding', 'livingCost', 'requirements', 'deadline'] as const;
const ALLOWED_BASES = new Set(['web_source', 'forecast', 'unknown']);
const SAFE_ID = /^[a-z0-9][a-z0-9_.-]{0,79}$/i;
const PUBLIC_KEY = /^(ru|kk|en):(20\d{2}):(.+)$/;
const MAX_VALUE_CHARS = 240;
const MAX_TITLE_CHARS = 160;
const MAX_URL_CHARS = 2_000;

type ResearchFieldName = (typeof RESEARCH_FIELDS)[number];
type CacheEnvelope = {
  namespace: typeof CACHE_NAMESPACE;
  version: typeof COMPARISON_RESEARCH_CACHE_VERSION;
  writtenAt: number;
  expiresAt: number;
  data: CachedComparisonResearchUniversity[];
};

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function hasOnlyKeys(value: Record<string, unknown>, allowed: ReadonlySet<string>) {
  return Object.keys(value).every(key => allowed.has(key));
}

function plainText(value: unknown, maxCharacters: number) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  const characters = Array.from(trimmed);
  const hasUnsafeControl = characters.some(character => {
    const code = character.charCodeAt(0);
    return code <= 31 || code === 127;
  });
  if (
    !trimmed
    || characters.length > maxCharacters
    || hasUnsafeControl
    || /[<>]/u.test(trimmed)
    || /(?:https?:\/\/|javascript:|data:)/iu.test(trimmed)
  ) return null;
  return trimmed;
}

function safeHttpsUrl(value: unknown) {
  if (typeof value !== 'string' || value.length > MAX_URL_CHARS) return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password || !parsed.hostname) return null;
    return parsed.href;
  } catch {
    return null;
  }
}

function safeSourceYear(value: unknown) {
  return Number.isInteger(value) && Number(value) >= 2000 && Number(value) <= 2045
    ? Number(value)
    : null;
}

function validateField(value: unknown) {
  if (!isPlainRecord(value)) return null;
  const allowedKeys = new Set(['basis', 'value', 'sourceUrl', 'sourceTitle', 'sourceYear']);
  if (!hasOnlyKeys(value, allowedKeys) || !ALLOWED_BASES.has(String(value.basis))) return null;
  const text = plainText(value.value, MAX_VALUE_CHARS);
  if (!text) return null;

  const basis = value.basis as 'web_source' | 'forecast' | 'unknown';
  const hasSourceMetadata = value.sourceUrl !== undefined
    || value.sourceTitle !== undefined
    || value.sourceYear !== undefined;
  if (basis !== 'web_source') {
    if (hasSourceMetadata) return null;
    return { basis, value: text };
  }

  // A cached web-sourced claim must keep its citation. Otherwise a corrupted
  // entry could look more authoritative than the forecast fallback.
  const sourceUrl = safeHttpsUrl(value.sourceUrl);
  const sourceTitle = plainText(value.sourceTitle, MAX_TITLE_CHARS);
  if (!sourceUrl || !sourceTitle) return null;
  const sourceYear = value.sourceYear === undefined ? null : safeSourceYear(value.sourceYear);
  if (value.sourceYear !== undefined && sourceYear === null) return null;
  return {
    basis,
    value: text,
    sourceUrl,
    sourceTitle,
    ...(sourceYear === null ? {} : { sourceYear }),
  };
}

/** Strictly revalidates data before it crosses the local-storage boundary. */
export function validateComparisonResearchCacheData(
  value: unknown,
): CachedComparisonResearchUniversity[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 8) return null;
  const universityKeys = new Set(['id', ...RESEARCH_FIELDS]);
  const seen = new Set<string>();
  const validated: CachedComparisonResearchUniversity[] = [];

  for (const item of value) {
    if (!isPlainRecord(item) || !hasOnlyKeys(item, universityKeys)) return null;
    if (typeof item.id !== 'string' || !SAFE_ID.test(item.id) || seen.has(item.id)) return null;
    const fields = Object.fromEntries(RESEARCH_FIELDS.map(field => [
      field,
      validateField(item[field]),
    ])) as Record<ResearchFieldName, ReturnType<typeof validateField>>;
    if (RESEARCH_FIELDS.some(field => !fields[field])) return null;
    validated.push({
      id: item.id,
      tuition: fields.tuition as CachedComparisonResearchUniversity['tuition'],
      funding: fields.funding as CachedComparisonResearchUniversity['funding'],
      livingCost: fields.livingCost as CachedComparisonResearchUniversity['livingCost'],
      requirements: fields.requirements as CachedComparisonResearchUniversity['requirements'],
      deadline: fields.deadline as CachedComparisonResearchUniversity['deadline'],
    });
    seen.add(item.id);
  }
  return validated;
}

type ParsedPublicKey = {
  language: 'ru' | 'kk' | 'en';
  targetYear: number;
  ids: string[];
};

function parsePublicKey(key: string): ParsedPublicKey | null {
  if (typeof key !== 'string' || key.length > 700) return null;
  const match = PUBLIC_KEY.exec(key);
  if (!match) return null;
  const targetYear = Number(match[2]);
  const ids = match[3].split(',');
  if (
    targetYear < 2020
    || targetYear > 2045
    || ids.length === 0
    || ids.length > 8
    || ids.some(id => !SAFE_ID.test(id))
    || new Set(ids).size !== ids.length
  ) return null;
  const canonicalIds = [...ids].sort((left, right) => left.localeCompare(right, 'en'));
  if (canonicalIds.join(',') !== ids.join(',')) return null;
  return {
    language: match[1] as ParsedPublicKey['language'],
    targetYear,
    ids,
  };
}

/** Builds the only supported cache key: locale, public target year and programme IDs. */
export function buildComparisonResearchCacheKey(
  language: 'ru' | 'kk' | 'en',
  targetYear: number,
  ids: readonly string[],
) {
  const uniqueIds = [...new Set(ids)];
  if (
    (language !== 'ru' && language !== 'kk' && language !== 'en')
    || !Number.isInteger(targetYear)
    || targetYear < 2020
    || targetYear > 2045
    || uniqueIds.length === 0
    || uniqueIds.length > 8
    || uniqueIds.length !== ids.length
    || uniqueIds.some(id => typeof id !== 'string' || !SAFE_ID.test(id))
  ) return null;
  return `${language}:${targetYear}:${uniqueIds.sort((left, right) => left.localeCompare(right, 'en')).join(',')}`;
}

function storageKey(publicKey: string) {
  return `${CACHE_NAMESPACE}:v${COMPARISON_RESEARCH_CACHE_VERSION}:${publicKey}`;
}

function availableStorage(): Storage | null {
  try {
    return typeof globalThis.localStorage === 'undefined' ? null : globalThis.localStorage;
  } catch {
    return null;
  }
}

function safeRemove(storage: Storage, key: string) {
  try { storage.removeItem(key); } catch { /* A blocked storage backend is a cache miss. */ }
}

function safeNow(value: number) {
  return Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function idsMatchKey(data: readonly CachedComparisonResearchUniversity[], key: ParsedPublicKey) {
  if (data.length !== key.ids.length) return false;
  const expected = new Set(key.ids);
  return data.every(item => expected.has(item.id));
}

function validateEnvelope(value: unknown, now: number, key: ParsedPublicKey) {
  if (!isPlainRecord(value)) return null;
  const envelopeKeys = new Set(['namespace', 'version', 'writtenAt', 'expiresAt', 'data']);
  if (!hasOnlyKeys(value, envelopeKeys)) return null;
  if (value.namespace !== CACHE_NAMESPACE || value.version !== COMPARISON_RESEARCH_CACHE_VERSION) return null;
  if (!Number.isSafeInteger(value.writtenAt) || !Number.isSafeInteger(value.expiresAt)) return null;
  const writtenAt = Number(value.writtenAt);
  const expiresAt = Number(value.expiresAt);
  if (
    writtenAt < 0
    || expiresAt !== writtenAt + COMPARISON_RESEARCH_CACHE_TTL_MS
    || writtenAt > now + 5 * 60 * 1_000
    || now >= expiresAt
  ) return null;
  const data = validateComparisonResearchCacheData(value.data);
  return data && idsMatchKey(data, key) ? data : null;
}

export function readComparisonResearchCache(
  key: string,
  now: number = Date.now(),
): CachedComparisonResearchUniversity[] | null {
  const parsedKey = parsePublicKey(key);
  const checkedNow = safeNow(now);
  const storage = availableStorage();
  if (!parsedKey || checkedNow === null || !storage) return null;
  const fullKey = storageKey(key);
  let raw: string | null;
  try {
    raw = storage.getItem(fullKey);
  } catch {
    return null;
  }
  if (raw === null) return null;
  try {
    const data = validateEnvelope(JSON.parse(raw) as unknown, checkedNow, parsedKey);
    if (data) return data;
  } catch {
    // Invalid JSON is handled like every other corrupt cache entry below.
  }
  safeRemove(storage, fullKey);
  return null;
}

export function writeComparisonResearchCache(
  key: string,
  data: CachedComparisonResearchUniversity[],
  now: number = Date.now(),
) {
  const parsedKey = parsePublicKey(key);
  const checkedNow = safeNow(now);
  const storage = availableStorage();
  const validated = validateComparisonResearchCacheData(data);
  if (!parsedKey || checkedNow === null || !storage || !validated || !idsMatchKey(validated, parsedKey)) {
    return false;
  }
  const envelope: CacheEnvelope = {
    namespace: CACHE_NAMESPACE,
    version: COMPARISON_RESEARCH_CACHE_VERSION,
    writtenAt: checkedNow,
    expiresAt: checkedNow + COMPARISON_RESEARCH_CACHE_TTL_MS,
    data: validated,
  };
  try {
    storage.setItem(storageKey(key), JSON.stringify(envelope));
    return true;
  } catch {
    return false;
  }
}
