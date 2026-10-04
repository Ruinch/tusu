export type AdmissionDataField =
  | 'tuition'
  | 'admission_requirements'
  | 'language_requirements'
  | 'deadlines'
  | 'scholarships'
  | 'living_costs';

export type AdmissionSourceAuthority =
  | 'official_institution'
  | 'government'
  | 'official_registry'
  | 'official_testing_body';

export type AdmissionCheckMethod = 'automatic' | 'manual' | 'hybrid';

/**
 * The stages deliberately mirror the operational pipeline. A detected change is
 * never published directly: it must pass verification and a database update.
 */
export type AdmissionUpdateStage =
  | 'official_source'
  | 'checking'
  | 'change_detected'
  | 'verification'
  | 'database_update'
  | 'published'
  | 'check_failed';

export type AdmissionRegistryValue =
  | string
  | number
  | boolean
  | null
  | AdmissionRegistryValue[]
  | { [key: string]: AdmissionRegistryValue };

export interface AdmissionFieldEvidence {
  value: AdmissionRegistryValue;
  verification: 'verified' | 'unverified';
  sourceUrl: string;
  /** ISO timestamp of the field-level source check, when one exists. */
  lastCheckedAt?: string;
  /** ISO timestamp of the most recent human or trusted-rule verification. */
  verifiedAt?: string;
}

export interface AdmissionSourceRegistryRecord {
  id: string;
  programmeId: string;
  institutionName: string;
  programmeName: string;
  targetCycle: number;
  source: {
    title: string;
    url: string;
    authority: AdmissionSourceAuthority;
  };
  checkMethod: AdmissionCheckMethod;
  workflow: {
    stage: AdmissionUpdateStage;
    lastAttemptAt?: string;
    changeDetectedAt?: string;
    verifiedAt?: string;
    publishedAt?: string;
    failedAt?: string;
    changedFields?: AdmissionDataField[];
  };
  /** Optional explicit season. If absent, the deadline-derived season is used. */
  activeSeason?: {
    startsAt: string;
    endsAt: string;
  };
  lastCheckedAt?: string;
  fields: Record<AdmissionDataField, AdmissionFieldEvidence>;
}

export type AdmissionTrustStatus =
  | 'confirmed'
  | 'stale'
  | 'unverified'
  | 'pending_verification'
  | 'check_failed';

export type AdmissionDataWarningCode =
  | 'target_cycle_mismatch'
  | 'source_never_checked'
  | 'source_check_overdue'
  | 'field_unverified'
  | 'change_pending_verification'
  | 'source_check_failed';

export interface AdmissionDataWarning {
  code: AdmissionDataWarningCode;
  severity: 'info' | 'warning' | 'critical';
  fields: AdmissionDataField[];
}

export interface AdmissionRefreshItem {
  field: AdmissionDataField;
  intervalDays: number;
  dueAt: string | null;
  dueNow: boolean;
}

export interface AdmissionRefreshQueueItem {
  recordId: string;
  programmeId: string;
  sourceUrl: string;
  method: AdmissionCheckMethod;
  fields: AdmissionDataField[];
  priority: 'urgent' | 'standard';
  reason: 'never_checked' | 'overdue' | 'retry_after_failure';
  activeSeason: boolean;
  dueAt: string | null;
}

export interface AdmissionDataTrust {
  status: AdmissionTrustStatus;
  canPresentAsConfirmed: boolean;
  isActiveSeason: boolean;
  lastCheckedAt: string | null;
  nextCheckAt: string | null;
  warnings: AdmissionDataWarning[];
  refreshPlan: AdmissionRefreshItem[];
}
