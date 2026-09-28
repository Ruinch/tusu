export type PrivacyConsentOperator = {
  name: string;
  id: string;
};

type PrivacyConsentResponse = {
  version?: unknown;
  operator?: {
    name?: unknown;
    id?: unknown;
  };
};

export async function loadPrivacyConsentOperator(signal?: AbortSignal): Promise<PrivacyConsentOperator> {
  const response = await fetch('/api/privacy-consent', {
    method: 'POST',
    headers: { Accept: 'application/json' },
    credentials: 'same-origin',
    cache: 'no-store',
    signal,
  });
  const data = await response.json().catch(() => null) as PrivacyConsentResponse | null;
  const name = typeof data?.operator?.name === 'string' ? data.operator.name.trim() : '';
  const id = typeof data?.operator?.id === 'string' ? data.operator.id.trim() : '';

  if (!response.ok || data?.version !== 1 || name.length < 2 || !/^\d{12}$/u.test(id)) {
    throw new Error('Privacy consent identity is unavailable');
  }

  return { name, id };
}
