import assert from 'node:assert/strict';
import test from 'node:test';

import { handlePrivacyConsentRequest } from './privacyConsent.ts';

const configuredEnvironment = {
  TYSU_OPERATOR_NAME: 'ИП Абилев',
  TYSU_OPERATOR_ID: '123456789012',
};

test('returns the consent identity with private no-store headers', async () => {
  const response = handlePrivacyConsentRequest(
    new Request('https://tysu.example/api/privacy-consent', {
      method: 'POST',
      headers: {
        Origin: 'https://tysu.example',
        Referer: 'https://tysu.example/register',
        'Sec-Fetch-Site': 'same-origin',
      },
    }),
    configuredEnvironment,
  );

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    version: 1,
    operator: { name: 'ИП Абилев', id: '123456789012' },
  });
  assert.match(response.headers.get('cache-control') ?? '', /no-store/u);
  assert.equal(response.headers.get('cross-origin-resource-policy'), 'same-origin');
  assert.equal(response.headers.has('access-control-allow-origin'), false);
});

test('rejects cross-site browser requests', () => {
  const response = handlePrivacyConsentRequest(
    new Request('https://tysu.example/api/privacy-consent', {
      method: 'POST',
      headers: {
        Origin: 'https://attacker.example',
        'Sec-Fetch-Site': 'cross-site',
      },
    }),
    configuredEnvironment,
  );

  assert.equal(response.status, 403);
});

test('fails closed when the server identity is missing or malformed', async () => {
  const response = handlePrivacyConsentRequest(
    new Request('http://localhost:5173/api/privacy-consent', { method: 'POST' }),
    { TYSU_OPERATOR_NAME: 'ИП Абилев', TYSU_OPERATOR_ID: 'placeholder' },
  );

  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {
    code: 'service_not_configured',
    retryable: false,
  });
});

test('allows only POST', () => {
  const response = handlePrivacyConsentRequest(
    new Request('https://tysu.example/api/privacy-consent'),
    configuredEnvironment,
  );

  assert.equal(response.status, 405);
  assert.equal(response.headers.get('allow'), 'POST');
});
