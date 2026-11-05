type ReadableStorage = Pick<Storage, 'length' | 'key' | 'getItem'>;
type RemovableStorage = ReadableStorage & Pick<Storage, 'removeItem'>;

// Deliberate allowlist: never export the account cache, route-owner identifier,
// authentication sessions, provider keys or arbitrary data from this origin.
const EXPORT_KEYS = new Set([
  'tysu_profile_v1', 'tysu_stage_v1', 'tysu_tasks_completed_v1',
  'admitroute_profile_v1', 'admitroute_stage_v1', 'admitroute_tasks_completed_v1',
  'tysu_portfolio_v1', 'tusu_portfolio_v1',
  'tysu_mbti_v1', 'tusu_mbti_v1', 'tysu_career_v1', 'tusu_career_v1',
  'tysu_career_profile_v2', 'tysu_personality_profile_v4', 'tysu_riasec_profile_v4',
  'tysu_personality_profile_v3', 'tysu_riasec_profile_v3',
  'tysu_language_v1', 'tysu_theme_v1',
  'tysu_privacy_consent_v1', 'tysu_terms_consent_v1', 'tysu_storage_preferences_v1',
]);
const CLEAR_KEYS = new Set([
  ...EXPORT_KEYS,
  'tysu_account_v1', 'tusu_account_v1', 'tysu_route_owner_v1',
  'tysu_supabase_session_v1', 'tusu_supabase_session_v1',
  'tysu_discovery_draft_v2_thinking', 'tysu_discovery_draft_v2_career',
]);
const SESSION_EXPORT_KEYS = new Set(['tysu_discovery_draft_v2_thinking', 'tysu_discovery_draft_v2_career']);
const SECRET_KEYS = new Set([
  'accesstoken', 'refreshtoken', 'idtoken', 'token', 'tokens', 'session', 'password',
  'passwordhash', 'encryptedpassword', 'authorization', 'apikey', 'clientsecret',
  'servicerolekey', 'usermetadata', 'appmetadata', 'proto', 'constructor', 'prototype',
  'privatekey', 'secret', 'openaiapikey', 'sessionid', 'sessiontoken',
]);

/** Additional defence for structured credential fields, including legacy caches. */
export function sanitizeDataRightsExport(value: unknown, depth = 0): unknown {
  if (depth > 30) return null;
  if (Array.isArray(value)) return value.map(item => sanitizeDataRightsExport(item, depth + 1));
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value)
    .filter(([key]) => !SECRET_KEYS.has(key.replace(/[^a-z0-9]/giu, '').toLowerCase()))
    .map(([key, item]) => [key, sanitizeDataRightsExport(item, depth + 1)]));
}

function valuesFrom(storage: ReadableStorage, allowed: Set<string>) {
  const result: Record<string, unknown> = {};
  for (const key of allowed) {
    const raw = storage.getItem(key);
    if (raw === null) continue;
    let value: unknown;
    try { value = JSON.parse(raw); } catch { value = raw; }
    result[key] = sanitizeDataRightsExport(value);
  }
  return result;
}

export function buildLocalDataExport(local: ReadableStorage, session: ReadableStorage, generatedAt = new Date().toISOString()) {
  return {
    version: 1,
    generatedAt,
    source: 'TYSU browser storage',
    local: valuesFrom(local, EXPORT_KEYS),
    session: valuesFrom(session, SESSION_EXPORT_KEYS),
    excluded: ['Account cache, authentication credentials and internal authentication metadata'],
  };
}

/** Only known TYSU storage, including its explicitly named public research cache. */
export function clearLocalTysuData(local: RemovableStorage, session: RemovableStorage) {
  let removed = 0;
  for (const storage of [local, session]) {
    const keys: string[] = [];
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (key && (CLEAR_KEYS.has(key) || key.startsWith('tysu:comparison-research:v1:'))) keys.push(key);
    }
    for (const key of keys) {
      storage.removeItem(key);
      removed += 1;
    }
  }
  return removed;
}
