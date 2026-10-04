import type {
  AdmissionCheckMethod,
  AdmissionDataField,
  AdmissionFieldEvidence,
  AdmissionRegistryValue,
  AdmissionSourceAuthority,
  AdmissionSourceRegistryRecord,
  AdmissionUpdateStage,
} from '../types/admissionSourceRegistry.js';

declare const __TYSU_SUPABASE_URL__: string | undefined;
declare const __TYSU_SUPABASE_PUBLIC_KEY__: string | undefined;

export const ADMISSION_REGISTRY_FIELDS: readonly AdmissionDataField[] = [
  'tuition',
  'admission_requirements',
  'language_requirements',
  'deadlines',
  'scholarships',
  'living_costs',
] as const;

const SOURCE_AUTHORITIES = new Set<AdmissionSourceAuthority>([
  'official_institution',
  'government',
  'official_registry',
  'official_testing_body',
]);
const CHECK_METHODS = new Set<AdmissionCheckMethod>(['automatic', 'manual', 'hybrid']);
const WORKFLOW_STAGES = new Set<AdmissionUpdateStage>([
  'official_source',
  'checking',
  'change_detected',
  'verification',
  'database_update',
  'published',
  'check_failed',
]);
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_JSON_DEPTH = 12;

export type AdmissionRegistryLoadResult = {
  records: AdmissionSourceRegistryRecord[];
  rejectedCount: number;
};

export type AdmissionRegistryClientOptions = {
  url?: string;
  anonKey?: string;
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
};

export type AdmissionDataReportInput = {
  registryId?: string | null;
  programmeId: string;
  field: AdmissionDataField;
  message: string;
  sourceUrl?: string | null;
};

export type AdmissionReportSession = {
  access_token: string;
  user: { id: string };
};

type JsonObject = Record<string, unknown>;

function asObject(value: unknown): JsonObject | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as JsonObject
    : null;
}

function hasControlCharacter(value: string) {
  return Array.from(value).some(character => {
    const code = character.charCodeAt(0);
    return code <= 8 || code === 11 || code === 12 || (code >= 14 && code <= 31) || code === 127;
  });
}

function readText(value: unknown, maximumLength: number): string | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim();
  if (!normalized || normalized.length > maximumLength || hasControlCharacter(normalized)) return null;
  return normalized;
}

function readHttpsUrl(value: unknown): string | null {
  const raw = readText(value, 2_000);
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return null;
    return parsed.href;
  } catch {
    return null;
  }
}

function readTimestamp(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function readOptionalTimestamp(value: unknown): string | undefined | null {
  if (value === null || value === undefined) return undefined;
  return readTimestamp(value);
}

function isRegistryValue(value: unknown, depth = 0): value is AdmissionRegistryValue {
  if (depth > MAX_JSON_DEPTH) return false;
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return true;
  if (typeof value === 'number') return Number.isFinite(value);
  if (Array.isArray(value)) return value.every(item => isRegistryValue(item, depth + 1));
  const object = asObject(value);
  return Boolean(object) && Object.entries(object as JsonObject).every(([key, item]) => (
    key.length <= 120
    && !hasControlCharacter(key)
    && isRegistryValue(item, depth + 1)
  ));
}

function readEvidence(value: unknown, officialSourceUrl: string): AdmissionFieldEvidence | null {
  const raw = asObject(value);
  if (!raw || !Object.hasOwn(raw, 'value') || !isRegistryValue(raw.value)) return null;
  if (raw.verification !== 'verified' && raw.verification !== 'unverified') return null;
  const sourceUrl = readHttpsUrl(raw.sourceUrl ?? raw.source_url ?? officialSourceUrl);
  const lastCheckedAt = readOptionalTimestamp(raw.lastCheckedAt ?? raw.last_checked_at);
  const verifiedAt = readOptionalTimestamp(raw.verifiedAt ?? raw.verified_at);
  if (!sourceUrl || lastCheckedAt === null || verifiedAt === null) return null;
  return {
    value: raw.value,
    verification: raw.verification,
    sourceUrl,
    ...(lastCheckedAt ? { lastCheckedAt } : {}),
    ...(verifiedAt ? { verifiedAt } : {}),
  };
}

function readChangedFields(value: unknown): AdmissionDataField[] | null {
  if (value === null || value === undefined) return [];
  if (!Array.isArray(value)) return null;
  const fields: AdmissionDataField[] = [];
  for (const item of value) {
    if (typeof item !== 'string' || !ADMISSION_REGISTRY_FIELDS.includes(item as AdmissionDataField)) return null;
    if (!fields.includes(item as AdmissionDataField)) fields.push(item as AdmissionDataField);
  }
  return fields;
}

export function isAdmissionRegistryUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_PATTERN.test(value);
}

/**
 * Converts the public PostgREST shape into the application shape. Invalid rows
 * are rejected as a whole so a partial database record can never inherit trust
 * from the catalogue fallback.
 */
export function normalizeAdmissionSourceRegistryRow(
  value: unknown,
): AdmissionSourceRegistryRecord | null {
  const row = asObject(value);
  if (!row || !isAdmissionRegistryUuid(row.id)) return null;

  const programmeId = readText(row.programme_id, 160);
  const institutionName = readText(row.institution_name, 240);
  const programmeName = readText(row.programme_name, 240);
  const sourceTitle = readText(row.official_source_title, 240);
  const sourceUrl = readHttpsUrl(row.official_source_url);
  const targetCycle = row.target_cycle;
  const sourceAuthority = row.source_authority;
  const checkMethod = row.check_method;
  const workflowStage = row.workflow_stage;
  const publishedAt = readTimestamp(row.published_at);

  if (!programmeId || !institutionName || !programmeName || !sourceTitle || !sourceUrl
    || !Number.isInteger(targetCycle) || Number(targetCycle) < 2000 || Number(targetCycle) > 2200
    || typeof sourceAuthority !== 'string' || !SOURCE_AUTHORITIES.has(sourceAuthority as AdmissionSourceAuthority)
    || typeof checkMethod !== 'string' || !CHECK_METHODS.has(checkMethod as AdmissionCheckMethod)
    || typeof workflowStage !== 'string' || !WORKFLOW_STAGES.has(workflowStage as AdmissionUpdateStage)
    || !publishedAt) {
    return null;
  }

  const rawFields = asObject(row.fields);
  if (!rawFields) return null;
  const evidenceEntries = ADMISSION_REGISTRY_FIELDS.map(field => [
    field,
    readEvidence(rawFields[field], sourceUrl),
  ] as const);
  if (evidenceEntries.some(([, evidence]) => !evidence)) return null;
  const fields = Object.fromEntries(evidenceEntries) as Record<AdmissionDataField, AdmissionFieldEvidence>;

  const lastAttemptAt = readOptionalTimestamp(row.last_attempt_at);
  const lastCheckedAt = readOptionalTimestamp(row.last_checked_at);
  const changeDetectedAt = readOptionalTimestamp(row.change_detected_at);
  const verifiedAt = readOptionalTimestamp(row.verified_at);
  const failedAt = readOptionalTimestamp(row.failed_at);
  const seasonStart = readOptionalTimestamp(row.active_season_starts_at);
  const seasonEnd = readOptionalTimestamp(row.active_season_ends_at);
  const changedFields = readChangedFields(row.changed_fields);
  if ([lastAttemptAt, lastCheckedAt, changeDetectedAt, verifiedAt, failedAt, seasonStart, seasonEnd]
    .some(timestamp => timestamp === null) || changedFields === null) return null;
  if (Boolean(seasonStart) !== Boolean(seasonEnd)) return null;
  if (seasonStart && seasonEnd && seasonStart > seasonEnd) return null;

  return {
    id: row.id,
    programmeId,
    institutionName,
    programmeName,
    targetCycle: Number(targetCycle),
    source: {
      title: sourceTitle,
      url: sourceUrl,
      authority: sourceAuthority as AdmissionSourceAuthority,
    },
    checkMethod: checkMethod as AdmissionCheckMethod,
    workflow: {
      stage: workflowStage as AdmissionUpdateStage,
      ...(lastAttemptAt ? { lastAttemptAt } : {}),
      ...(changeDetectedAt ? { changeDetectedAt } : {}),
      ...(verifiedAt ? { verifiedAt } : {}),
      publishedAt,
      ...(failedAt ? { failedAt } : {}),
      ...(changedFields.length > 0 ? { changedFields } : {}),
    },
    ...(seasonStart && seasonEnd ? { activeSeason: { startsAt: seasonStart, endsAt: seasonEnd } } : {}),
    ...(lastCheckedAt ? { lastCheckedAt } : {}),
    fields,
  };
}

export function normalizePublishedAdmissionRegistryRows(value: unknown): AdmissionRegistryLoadResult {
  if (!Array.isArray(value)) return { records: [], rejectedCount: 1 };
  const records: AdmissionSourceRegistryRecord[] = [];
  let rejectedCount = 0;
  const seen = new Set<string>();
  for (const row of value) {
    const record = normalizeAdmissionSourceRegistryRow(row);
    const key = record ? `${record.programmeId}\u0000${record.targetCycle}` : '';
    if (!record || seen.has(key)) {
      rejectedCount += 1;
      continue;
    }
    seen.add(key);
    records.push(record);
  }
  return { records, rejectedCount };
}

function runtimeConfig(options: AdmissionRegistryClientOptions) {
  const env = (import.meta as ImportMeta & {
    env?: Record<string, string | boolean | undefined>;
  }).env;
  const definedUrl = typeof __TYSU_SUPABASE_URL__ !== 'undefined' ? __TYSU_SUPABASE_URL__ : undefined;
  const definedKey = typeof __TYSU_SUPABASE_PUBLIC_KEY__ !== 'undefined' ? __TYSU_SUPABASE_PUBLIC_KEY__ : undefined;
  return {
    url: (options.url ?? definedUrl ?? (env?.VITE_SUPABASE_URL as string | undefined) ?? '').replace(/\/+$/u, ''),
    anonKey: options.anonKey ?? definedKey ?? (env?.VITE_SUPABASE_ANON_KEY as string | undefined) ?? '',
    fetchImpl: options.fetchImpl ?? fetch,
  };
}

export function isAdmissionRegistryRemoteConfigured(options: AdmissionRegistryClientOptions = {}) {
  const config = runtimeConfig(options);
  return Boolean(config.url && config.anonKey);
}

export async function loadPublishedAdmissionRegistry(
  options: AdmissionRegistryClientOptions = {},
): Promise<AdmissionRegistryLoadResult> {
  const config = runtimeConfig(options);
  if (!config.url || !config.anonKey) throw new Error('Admission registry is not configured');
  const columns = [
    'id', 'programme_id', 'institution_name', 'programme_name', 'target_cycle',
    'official_source_title', 'official_source_url', 'source_authority', 'check_method',
    'workflow_stage', 'fields', 'active_season_starts_at', 'active_season_ends_at',
    'last_attempt_at', 'last_checked_at', 'change_detected_at', 'verified_at',
    'published_at', 'failed_at', 'changed_fields',
  ].join(',');
  const response = await config.fetchImpl(
    `${config.url}/rest/v1/admission_source_registry?select=${columns}&published_at=not.is.null&order=target_cycle.desc,published_at.desc`,
    {
      headers: {
        apikey: config.anonKey,
        Authorization: `Bearer ${config.anonKey}`,
        Accept: 'application/json',
      },
      signal: options.signal,
    },
  );
  if (!response.ok) throw new Error(`Admission registry request failed (${response.status})`);
  const payload: unknown = await response.json().catch(() => null);
  if (!Array.isArray(payload)) throw new Error('Admission registry returned an invalid response');
  return normalizePublishedAdmissionRegistryRows(payload);
}

function validateReportInput(input: AdmissionDataReportInput) {
  const programmeId = readText(input.programmeId, 160);
  const message = readText(input.message, 2_000);
  const sourceUrl = input.sourceUrl ? readHttpsUrl(input.sourceUrl) : null;
  if (!programmeId) throw new Error('A valid programme is required');
  if (!ADMISSION_REGISTRY_FIELDS.includes(input.field)) throw new Error('A valid admission field is required');
  if (!message || message.length < 10) throw new Error('The report must contain at least 10 characters');
  if (input.sourceUrl && !sourceUrl) throw new Error('The report source URL is invalid');
  if (input.registryId && !isAdmissionRegistryUuid(input.registryId)) {
    throw new Error('The admission registry reference is invalid');
  }
  return { programmeId, message, sourceUrl };
}

export async function submitAdmissionDataReport(
  input: AdmissionDataReportInput,
  session: AdmissionReportSession,
  options: AdmissionRegistryClientOptions = {},
): Promise<void> {
  const config = runtimeConfig(options);
  if (!config.url || !config.anonKey) throw new Error('Admission reporting is not configured');
  if (!readText(session.access_token, 8_000) || !isAdmissionRegistryUuid(session.user.id)) {
    throw new Error('An authenticated session is required');
  }
  const normalized = validateReportInput(input);
  const response = await config.fetchImpl(`${config.url}/rest/v1/admission_data_reports`, {
    method: 'POST',
    headers: {
      apikey: config.anonKey,
      Authorization: `Bearer ${session.access_token}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({
      user_id: session.user.id,
      registry_id: input.registryId ?? null,
      programme_id: normalized.programmeId,
      field_name: input.field,
      message: normalized.message,
      source_url: normalized.sourceUrl,
    }),
    signal: options.signal,
  });
  if (!response.ok) throw new Error(`Admission report request failed (${response.status})`);
}

export function readAdmissionFieldObject(
  record: AdmissionSourceRegistryRecord,
  field: AdmissionDataField,
): Readonly<Record<string, AdmissionRegistryValue>> | null {
  const value = record.fields[field].value;
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, AdmissionRegistryValue>
    : null;
}

export function readAdmissionNumber(
  record: AdmissionSourceRegistryRecord,
  field: AdmissionDataField,
  key: string,
): number | null {
  const value = readAdmissionFieldObject(record, field)?.[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export function readAdmissionString(
  record: AdmissionSourceRegistryRecord,
  field: AdmissionDataField,
  key: string,
): string | null {
  const value = readAdmissionFieldObject(record, field)?.[key];
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}
