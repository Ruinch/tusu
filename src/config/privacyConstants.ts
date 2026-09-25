export const PRIVACY_POLICY_VERSION = '2.1';
export const PRIVACY_POLICY_EFFECTIVE_AT = '2026-09-25T00:00:00.000Z';

// Authentication and API hosts can differ from the applicant device by more
// than a few minutes. Keep a bounded tolerance while still rejecting dates
// deliberately placed far in the future.
const MAX_CLOCK_SKEW_MS = 24 * 60 * 60 * 1_000;

export function isValidPrivacyAcceptance(value: unknown, now = Date.now()) {
  if (typeof value !== 'string') return false;
  const acceptedAt = Date.parse(value);
  const effectiveAt = Date.parse(PRIVACY_POLICY_EFFECTIVE_AT);
  return Number.isFinite(acceptedAt)
    && acceptedAt >= effectiveAt
    && acceptedAt <= now + MAX_CLOCK_SKEW_MS;
}
