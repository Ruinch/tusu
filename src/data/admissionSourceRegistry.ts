import { UNIVERSITIES } from './universities.js';
import { createAdmissionSourceRecordFromUniversity } from '../utils/admissionDataRegistry.js';
import type { AdmissionSourceRegistryRecord } from '../types/admissionSourceRegistry.js';

/**
 * Catalogue values are a continuity fallback only. Even if legacy catalogue
 * metadata says that a field was once checked, it is deliberately stripped
 * here: only a persisted, published registry row may carry live trust.
 */
export const STATIC_ADMISSION_SOURCE_REGISTRY = UNIVERSITIES.map(university => {
  const record = createAdmissionSourceRecordFromUniversity(university);
  return {
    ...record,
    workflow: { stage: 'official_source' as const },
    lastCheckedAt: undefined,
    fields: Object.fromEntries(Object.entries(record.fields).map(([field, evidence]) => [
      field,
      {
        value: evidence.value,
        verification: 'unverified' as const,
        sourceUrl: evidence.sourceUrl,
      },
    ])) as AdmissionSourceRegistryRecord['fields'],
  };
});

/** Backwards-compatible name for server utilities that intentionally use fallback data. */
export const ADMISSION_SOURCE_REGISTRY = STATIC_ADMISSION_SOURCE_REGISTRY;

function recordRecency(record: AdmissionSourceRegistryRecord) {
  return record.workflow.publishedAt ?? record.lastCheckedAt ?? '';
}

/** Live rows replace only the matching programme/cycle fallback. */
export function mergeAdmissionSourceRegistry(
  liveRecords: readonly AdmissionSourceRegistryRecord[],
): AdmissionSourceRegistryRecord[] {
  const liveKeys = new Set(liveRecords.map(record => `${record.programmeId}\u0000${record.targetCycle}`));
  return [
    ...liveRecords,
    ...STATIC_ADMISSION_SOURCE_REGISTRY.filter(record => (
      !liveKeys.has(`${record.programmeId}\u0000${record.targetCycle}`)
    )),
  ];
}

export function getAdmissionSourceRecord(
  programmeId: string,
  targetCycle?: number,
  records: readonly AdmissionSourceRegistryRecord[] = ADMISSION_SOURCE_REGISTRY,
) {
  const candidates = records.filter(record => record.programmeId === programmeId);
  if (candidates.length === 0) return null;
  const exactCycle = Number.isInteger(targetCycle)
    ? candidates.filter(record => record.targetCycle === targetCycle)
    : [];
  return [...(exactCycle.length > 0 ? exactCycle : candidates)].sort((left, right) => (
    right.targetCycle - left.targetCycle
    || recordRecency(right).localeCompare(recordRecency(left))
  ))[0] ?? null;
}
