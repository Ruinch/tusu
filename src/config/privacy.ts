import { isValidPrivacyAcceptance, PRIVACY_POLICY_VERSION } from './privacyConstants.js';

export { isValidPrivacyAcceptance, PRIVACY_POLICY_EFFECTIVE_AT, PRIVACY_POLICY_VERSION } from './privacyConstants.js';
export const PRIVACY_CONSENT_KEY = 'tysu_privacy_consent_v1';
export const PRIVACY_CONSENT_EVENT = 'tysu-privacy-consent-changed';

export type PrivacyConsent = {
  version: string;
  acceptedAt: string;
};

export function readPrivacyConsent(): PrivacyConsent | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PRIVACY_CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PrivacyConsent> | null;
    if (!parsed || typeof parsed.version !== 'string' || typeof parsed.acceptedAt !== 'string') return null;
    if (!isValidPrivacyAcceptance(parsed.acceptedAt)) return null;
    return { version: parsed.version, acceptedAt: parsed.acceptedAt };
  } catch {
    return null;
  }
}

export function hasCurrentPrivacyConsent() {
  return readPrivacyConsent()?.version === PRIVACY_POLICY_VERSION;
}

export function storePrivacyConsent(acceptedAt = new Date().toISOString()): PrivacyConsent {
  const consent = { version: PRIVACY_POLICY_VERSION, acceptedAt };
  window.localStorage.setItem(PRIVACY_CONSENT_KEY, JSON.stringify(consent));
  window.dispatchEvent(new Event(PRIVACY_CONSENT_EVENT));
  return consent;
}

export function clearPrivacyConsent() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(PRIVACY_CONSENT_KEY);
  window.dispatchEvent(new Event(PRIVACY_CONSENT_EVENT));
}
