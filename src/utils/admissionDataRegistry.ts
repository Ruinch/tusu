import type { UniversityProgram } from '../types/index.js';
import type {
  AdmissionDataField,
  AdmissionDataTrust,
  AdmissionFieldEvidence,
  AdmissionRefreshItem,
  AdmissionRefreshQueueItem,
  AdmissionRegistryValue,
  AdmissionSourceRegistryRecord,
  AdmissionUpdateStage,
} from '../types/admissionSourceRegistry.js';

export const ADMISSION_DATA_FIELDS: readonly AdmissionDataField[] = [
  'tuition',
  'admission_requirements',
  'language_requirements',
  'deadlines',
  'scholarships',
  'living_costs',
] as const;

const CRITICAL_FIELDS = new Set<AdmissionDataField>([
  'admission_requirements',
  'language_requirements',
  'deadlines',
]);

const ACTIVE_CRITICAL_INTERVAL_DAYS = 7;
const ACTIVE_FINANCIAL_INTERVAL_DAYS = 14;
const OFF_SEASON_CRITICAL_INTERVAL_DAYS = 30;
const OFF_SEASON_FINANCIAL_INTERVAL_DAYS = 60;
const DEFAULT_ACTIVE_SEASON_LEAD_DAYS = 150;
const DEFAULT_ACTIVE_SEASON_TAIL_DAYS = 21;
const DAY_MS = 86_400_000;

function validDate(value?: string): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function isoDate(value: Date) {
  return value.toISOString();
}

function shiftDays(value: Date, days: number) {
  return new Date(value.getTime() + days * DAY_MS);
}

function deadlineFromRecord(record: AdmissionSourceRegistryRecord) {
  const deadline = record.fields.deadlines.value;
  if (!deadline || typeof deadline !== 'object' || Array.isArray(deadline)) return null;
  const raw = deadline.applicationDeadline;
  return typeof raw === 'string' ? validDate(raw) : null;
}

export function getAdmissionSeason(
  record: AdmissionSourceRegistryRecord,
): { startsAt: string; endsAt: string } | null {
  const explicitStart = validDate(record.activeSeason?.startsAt);
  const explicitEnd = validDate(record.activeSeason?.endsAt);
  if (explicitStart && explicitEnd && explicitStart <= explicitEnd) {
    return { startsAt: isoDate(explicitStart), endsAt: isoDate(explicitEnd) };
  }

  const deadline = deadlineFromRecord(record);
  if (!deadline) return null;
  return {
    startsAt: isoDate(shiftDays(deadline, -DEFAULT_ACTIVE_SEASON_LEAD_DAYS)),
    endsAt: isoDate(shiftDays(deadline, DEFAULT_ACTIVE_SEASON_TAIL_DAYS)),
  };
}

export function isAdmissionSeasonActive(
  record: AdmissionSourceRegistryRecord,
  now: Date = new Date(),
) {
  const season = getAdmissionSeason(record);
  if (!season) return false;
  return now >= new Date(season.startsAt) && now <= new Date(season.endsAt);
}

export function admissionRefreshIntervalDays(field: AdmissionDataField, activeSeason: boolean) {
  if (activeSeason) {
    return CRITICAL_FIELDS.has(field)
      ? ACTIVE_CRITICAL_INTERVAL_DAYS
      : ACTIVE_FINANCIAL_INTERVAL_DAYS;
  }
  return CRITICAL_FIELDS.has(field)
    ? OFF_SEASON_CRITICAL_INTERVAL_DAYS
    : OFF_SEASON_FINANCIAL_INTERVAL_DAYS;
}

export function getAdmissionRefreshPlan(
  record: AdmissionSourceRegistryRecord,
  now: Date = new Date(),
): AdmissionRefreshItem[] {
  const activeSeason = isAdmissionSeasonActive(record, now);
  return ADMISSION_DATA_FIELDS.map(field => {
    const intervalDays = admissionRefreshIntervalDays(field, activeSeason);
    const checkedAt = validDate(record.fields[field].lastCheckedAt ?? record.lastCheckedAt);
    const dueAt = checkedAt ? shiftDays(checkedAt, intervalDays) : null;
    return {
      field,
      intervalDays,
      dueAt: dueAt ? isoDate(dueAt) : null,
      dueNow: dueAt ? now >= dueAt : true,
    };
  });
}

/**
 * Produces deterministic work for a cron job or a manual review queue. Records
 * already being checked or awaiting verification are intentionally not queued a
 * second time.
 */
export function buildAdmissionRefreshQueue(
  records: readonly AdmissionSourceRegistryRecord[],
  now: Date = new Date(),
): AdmissionRefreshQueueItem[] {
  const blockedStages: AdmissionUpdateStage[] = [
    'checking',
    'change_detected',
    'verification',
    'database_update',
  ];
  return records
    .flatMap(record => {
      if (blockedStages.includes(record.workflow.stage)) return [];
      const plan = getAdmissionRefreshPlan(record, now);
      const due = plan.filter(item => item.dueNow);
      if (due.length === 0 && record.workflow.stage !== 'check_failed') return [];
      const activeSeason = isAdmissionSeasonActive(record, now);
      const neverChecked = !validDate(record.lastCheckedAt);
      const failed = record.workflow.stage === 'check_failed';
      const dueTimestamps = due
        .map(item => item.dueAt)
        .filter((value): value is string => Boolean(value));
      return [{
        recordId: record.id,
        programmeId: record.programmeId,
        sourceUrl: record.source.url,
        method: record.checkMethod,
        fields: due.map(item => item.field),
        priority: failed || neverChecked || (activeSeason && due.some(item => CRITICAL_FIELDS.has(item.field)))
          ? 'urgent' as const
          : 'standard' as const,
        reason: failed
          ? 'retry_after_failure' as const
          : neverChecked
            ? 'never_checked' as const
            : 'overdue' as const,
        activeSeason,
        dueAt: dueTimestamps.length > 0 ? dueTimestamps.sort()[0] : null,
      }];
    })
    .sort((left, right) => {
      if (left.priority !== right.priority) return left.priority === 'urgent' ? -1 : 1;
      if (left.dueAt === right.dueAt) return left.programmeId.localeCompare(right.programmeId);
      if (!left.dueAt) return -1;
      if (!right.dueAt) return 1;
      return left.dueAt.localeCompare(right.dueAt);
    });
}

export function evaluateAdmissionDataTrust(
  record: AdmissionSourceRegistryRecord,
  targetCycle: number,
  now: Date = new Date(),
): AdmissionDataTrust {
  const refreshPlan = getAdmissionRefreshPlan(record, now);
  const isActiveSeason = isAdmissionSeasonActive(record, now);
  const warnings: AdmissionDataTrust['warnings'] = [];
  const unverifiedFields = ADMISSION_DATA_FIELDS.filter(
    field => record.fields[field].verification !== 'verified',
  );
  const overdueFields = refreshPlan.filter(item => item.dueNow).map(item => item.field);
  const cycleMismatch = record.targetCycle !== targetCycle;
  const pendingChange = ['change_detected', 'verification', 'database_update'].includes(
    record.workflow.stage,
  );
  const hasPublishedSnapshot = Boolean(validDate(record.workflow.publishedAt));

  if (cycleMismatch) {
    warnings.push({
      code: 'target_cycle_mismatch',
      severity: 'critical',
      fields: [...ADMISSION_DATA_FIELDS],
    });
  }
  if (!validDate(record.lastCheckedAt)) {
    warnings.push({
      code: 'source_never_checked',
      severity: 'critical',
      fields: [...ADMISSION_DATA_FIELDS],
    });
  } else if (overdueFields.length > 0) {
    warnings.push({
      code: 'source_check_overdue',
      severity: 'warning',
      fields: overdueFields,
    });
  }
  if (unverifiedFields.length > 0) {
    warnings.push({
      code: 'field_unverified',
      severity: 'warning',
      fields: unverifiedFields,
    });
  }
  if (pendingChange) {
    warnings.push({
      code: 'change_pending_verification',
      severity: 'critical',
      fields: record.workflow.changedFields ?? [...ADMISSION_DATA_FIELDS],
    });
  }
  if (record.workflow.stage === 'check_failed') {
    warnings.push({
      code: 'source_check_failed',
      severity: 'critical',
      fields: [...ADMISSION_DATA_FIELDS],
    });
  }

  let status: AdmissionDataTrust['status'] = 'confirmed';
  if (record.workflow.stage === 'check_failed') status = 'check_failed';
  else if (pendingChange) status = 'pending_verification';
  else if (
    cycleMismatch
    || unverifiedFields.length > 0
    || !validDate(record.lastCheckedAt)
    || !hasPublishedSnapshot
  ) {
    status = 'unverified';
  } else if (overdueFields.length > 0) status = 'stale';

  const nextCheckTimestamps = refreshPlan
    .map(item => item.dueAt)
    .filter((value): value is string => Boolean(value))
    .map(value => new Date(value).getTime());
  const nextCheckAt = nextCheckTimestamps.length > 0
    ? isoDate(new Date(Math.min(...nextCheckTimestamps)))
    : null;

  return {
    status,
    // A previously published snapshot remains usable while an unchanged-source
    // check is running. Once a change is detected, it immediately loses the
    // confirmed label until verification and publication finish.
    canPresentAsConfirmed: status === 'confirmed' && hasPublishedSnapshot,
    isActiveSeason,
    lastCheckedAt: validDate(record.lastCheckedAt)?.toISOString() ?? null,
    nextCheckAt,
    warnings,
    refreshPlan,
  };
}

const ALLOWED_STAGE_TRANSITIONS: Record<AdmissionUpdateStage, readonly AdmissionUpdateStage[]> = {
  official_source: ['checking'],
  checking: ['change_detected', 'published', 'check_failed'],
  change_detected: ['verification'],
  verification: ['database_update'],
  database_update: ['published', 'check_failed'],
  published: ['checking'],
  check_failed: ['checking'],
};

export function moveAdmissionUpdateStage(
  record: AdmissionSourceRegistryRecord,
  stage: AdmissionUpdateStage,
  occurredAt: string,
  changedFields?: AdmissionDataField[],
): AdmissionSourceRegistryRecord {
  const timestamp = validDate(occurredAt);
  if (!timestamp) throw new Error('A valid ISO timestamp is required for an admission-data transition.');
  if (!ALLOWED_STAGE_TRANSITIONS[record.workflow.stage].includes(stage)) {
    throw new Error(`Invalid admission-data transition: ${record.workflow.stage} -> ${stage}`);
  }
  if (stage === 'change_detected' && (!changedFields || changedFields.length === 0)) {
    throw new Error('Changed fields are required when an admission-data change is detected.');
  }

  const workflow = { ...record.workflow, stage };
  if (stage === 'checking') workflow.lastAttemptAt = isoDate(timestamp);
  if (stage === 'change_detected') {
    workflow.changeDetectedAt = isoDate(timestamp);
    workflow.changedFields = [...new Set(changedFields)];
  }
  if (stage === 'verification') workflow.verifiedAt = undefined;
  if (stage === 'check_failed') workflow.failedAt = isoDate(timestamp);
  return { ...record, workflow };
}

export function detectAdmissionDataChanges(
  record: AdmissionSourceRegistryRecord,
  candidate: Partial<Record<AdmissionDataField, AdmissionRegistryValue>>,
) {
  return ADMISSION_DATA_FIELDS.filter(field => (
    Object.hasOwn(candidate, field)
    && JSON.stringify(record.fields[field].value) !== JSON.stringify(candidate[field])
  ));
}

export function applyVerifiedAdmissionUpdate(
  record: AdmissionSourceRegistryRecord,
  changes: Partial<Record<AdmissionDataField, AdmissionRegistryValue>>,
  verifiedAt: string,
): AdmissionSourceRegistryRecord {
  const timestamp = validDate(verifiedAt);
  if (!timestamp) throw new Error('A valid verification timestamp is required.');
  if (record.workflow.stage !== 'verification') {
    throw new Error('Admission-data changes can only be applied during verification.');
  }
  const changedFields = record.workflow.changedFields ?? [];
  if (changedFields.length === 0 || changedFields.some(field => !Object.hasOwn(changes, field))) {
    throw new Error('Every detected admission-data field must have a verified replacement value.');
  }

  const fields = { ...record.fields };
  for (const field of changedFields) {
    fields[field] = {
      ...fields[field],
      value: changes[field] ?? null,
      verification: 'verified',
      verifiedAt: isoDate(timestamp),
    };
  }
  return {
    ...record,
    fields,
    workflow: {
      ...record.workflow,
      stage: 'database_update',
      verifiedAt: isoDate(timestamp),
    },
  };
}

export function rejectAdmissionSourceChange(
  record: AdmissionSourceRegistryRecord,
  reviewedAt: string,
): AdmissionSourceRegistryRecord {
  const timestamp = validDate(reviewedAt);
  if (!timestamp) throw new Error('A valid review timestamp is required.');
  if (record.workflow.stage !== 'verification') {
    throw new Error('Only a change under verification can be rejected.');
  }

  const hadPublishedSnapshot = Boolean(validDate(record.workflow.publishedAt));
  if (!hadPublishedSnapshot) {
    return {
      ...record,
      workflow: {
        ...record.workflow,
        stage: 'official_source',
        verifiedAt: isoDate(timestamp),
        changeDetectedAt: undefined,
        changedFields: undefined,
      },
    };
  }

  const normalizedTimestamp = isoDate(timestamp);
  const fields = Object.fromEntries(ADMISSION_DATA_FIELDS.map(field => [
    field,
    record.fields[field].verification === 'verified'
      ? { ...record.fields[field], lastCheckedAt: normalizedTimestamp }
      : record.fields[field],
  ])) as Record<AdmissionDataField, AdmissionFieldEvidence>;
  return {
    ...record,
    lastCheckedAt: normalizedTimestamp,
    fields,
    workflow: {
      ...record.workflow,
      stage: 'published',
      verifiedAt: normalizedTimestamp,
      changeDetectedAt: undefined,
      changedFields: undefined,
    },
  };
}

export function publishAdmissionSourceRecord(
  record: AdmissionSourceRegistryRecord,
  checkedAt: string,
): AdmissionSourceRegistryRecord {
  const timestamp = validDate(checkedAt);
  if (!timestamp) throw new Error('A valid source-check timestamp is required.');
  if (!['checking', 'database_update'].includes(record.workflow.stage)) {
    throw new Error('Only an unchanged check or verified database update can be published.');
  }
  const normalizedTimestamp = isoDate(timestamp);
  const fields = Object.fromEntries(ADMISSION_DATA_FIELDS.map(field => [
    field,
    record.fields[field].verification === 'verified'
      ? { ...record.fields[field], lastCheckedAt: normalizedTimestamp }
      : record.fields[field],
  ])) as Record<AdmissionDataField, AdmissionFieldEvidence>;
  return {
    ...record,
    lastCheckedAt: normalizedTimestamp,
    fields,
    workflow: {
      ...record.workflow,
      stage: 'published',
      publishedAt: normalizedTimestamp,
      changeDetectedAt: undefined,
      changedFields: undefined,
      failedAt: undefined,
    },
  };
}

function field(
  value: AdmissionRegistryValue,
  sourceUrl: string,
  verified: boolean,
): AdmissionFieldEvidence {
  return {
    value,
    verification: verified ? 'verified' : 'unverified',
    sourceUrl,
  };
}

function cycleFromUniversity(university: UniversityProgram) {
  if (Number.isInteger(university.catalogEvidence?.sourceCycle)) {
    return university.catalogEvidence?.sourceCycle as number;
  }
  const deadline = validDate(university.applicationDeadline);
  return deadline ? deadline.getUTCFullYear() : new Date().getUTCFullYear();
}

/**
 * Adapts the current catalogue into registry records without upgrading trust.
 * Existing catalogue values remain visible as planning data, but are only marked
 * verified when their explicit catalogEvidence says so.
 */
export function createAdmissionSourceRecordFromUniversity(
  university: UniversityProgram,
): AdmissionSourceRegistryRecord {
  const verified = new Set(university.catalogEvidence?.verifiedFields ?? []);
  const sourceChecked = university.catalogEvidence?.status === 'source_checked';
  const sourceUrl = university.officialSourceUrl;
  return {
    id: `${university.id}:${cycleFromUniversity(university)}`,
    programmeId: university.id,
    institutionName: university.name,
    programmeName: university.programName,
    targetCycle: cycleFromUniversity(university),
    source: {
      title: university.dataSourceNotice,
      url: sourceUrl,
      authority: 'official_institution',
    },
    checkMethod: 'manual',
    workflow: {
      stage: sourceChecked ? 'published' : 'official_source',
    },
    fields: {
      tuition: field({
        amount: university.tuitionUsdPerYear,
        currency: 'USD',
        period: 'year',
      }, sourceUrl, sourceChecked && verified.has('tuition')),
      admission_requirements: field({
        route: university.admissionRoute ?? null,
        minGpa: university.minGpa,
        minSat: university.minSat ?? null,
        minEnt: university.minEnt ?? null,
      }, sourceUrl, sourceChecked && verified.has('requirements')),
      language_requirements: field({
        teachingLanguage: university.language,
        minIelts: university.minIelts > 0 ? university.minIelts : null,
      }, sourceUrl, false),
      deadlines: field({
        applicationDeadline: university.applicationDeadline,
        label: university.deadlineLabel,
      }, sourceUrl, sourceChecked && verified.has('deadline')),
      scholarships: field({
        available: university.scholarshipAvailable,
        coverage: university.scholarshipCoverage,
        name: university.scholarshipName,
        details: university.scholarshipDetails,
      }, sourceUrl, sourceChecked && verified.has('funding')),
      living_costs: field({
        amount: university.livingCostUsdPerYear,
        currency: 'USD',
        period: 'year',
      }, sourceUrl, sourceChecked && verified.has('livingCost')),
    },
  };
}
