export const TERMS_OF_SERVICE_VERSION = '1.0';
export const TERMS_OF_SERVICE_EFFECTIVE_AT = '2026-11-05T00:00:00.000Z';

export function isValidTermsAcceptance(value: unknown, now = Date.now()) {
  if (typeof value !== 'string') return false;
  const acceptedAt = Date.parse(value);
  return Number.isFinite(acceptedAt)
    && acceptedAt >= Date.parse(TERMS_OF_SERVICE_EFFECTIVE_AT)
    && acceptedAt <= now + 24 * 60 * 60 * 1_000;
}
