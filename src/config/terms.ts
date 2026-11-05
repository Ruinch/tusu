import { isValidTermsAcceptance, TERMS_OF_SERVICE_VERSION } from './termsConstants';
export { TERMS_OF_SERVICE_VERSION, TERMS_OF_SERVICE_EFFECTIVE_AT } from './termsConstants';

export const TERMS_CONSENT_KEY = 'tysu_terms_consent_v1';
export const TERMS_CONSENT_EVENT = 'tysu-terms-consent-changed';

export type TermsConsent = { version: string; acceptedAt: string };

export function readTermsConsent(): TermsConsent | null {
  if (typeof window === 'undefined') return null;
  try {
    const value = JSON.parse(window.localStorage.getItem(TERMS_CONSENT_KEY) || 'null') as Partial<TermsConsent> | null;
    if (value?.version !== TERMS_OF_SERVICE_VERSION || !isValidTermsAcceptance(value?.acceptedAt)) return null;
    return { version: value.version, acceptedAt: value.acceptedAt as string };
  } catch {
    return null;
  }
}

export function hasCurrentTermsConsent() {
  return readTermsConsent()?.version === TERMS_OF_SERVICE_VERSION;
}

export function storeTermsConsent(acceptedAt = new Date().toISOString()): TermsConsent {
  const value = { version: TERMS_OF_SERVICE_VERSION, acceptedAt };
  window.localStorage.setItem(TERMS_CONSENT_KEY, JSON.stringify(value));
  window.dispatchEvent(new Event(TERMS_CONSENT_EVENT));
  return value;
}

export function clearTermsConsent() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(TERMS_CONSENT_KEY);
  window.dispatchEvent(new Event(TERMS_CONSENT_EVENT));
}
