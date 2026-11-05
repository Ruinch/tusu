export type MinimalAccount = { displayName: string; email: string };

export function isValidAccountEmail(value: string) {
  const email = value.trim();
  if (email.length > 254 || /[\s\p{Cc}]/u.test(email)) return false;
  const [local, domain, ...extra] = email.split('@');
  if (extra.length || !local || local.length > 64 || !domain || local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;
  return /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/iu.test(local)
    && domain.length <= 253
    && domain.includes('.')
    && domain.split('.').every(part => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/iu.test(part));
}

/** Keep only the details needed for sign-in and an optional on-screen alias. */
export function minimizeAccount(value: unknown): MinimalAccount | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const email = typeof record.email === 'string' ? record.email.trim() : '';
  if (!isValidAccountEmail(email)) return null;
  const alias = typeof record.displayName === 'string' ? record.displayName
    : typeof record.firstName === 'string' ? record.firstName : '';
  return { displayName: alias.replace(/\p{Cc}/gu, '').trim().slice(0, 80), email };
}

export function accountConsentMetadata(acceptedAt: string, privacyVersion: string, termsVersion: string) {
  return {
    privacy_policy_version: privacyVersion,
    privacy_accepted_at: acceptedAt,
    terms_of_service_version: termsVersion,
    terms_accepted_at: acceptedAt,
  };
}
