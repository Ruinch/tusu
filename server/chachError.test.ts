import assert from 'node:assert/strict';
import test from 'node:test';
import {
  describeChachError,
  parseRetryAfterSeconds,
  sanitizeChachRequestId,
  type ChachErrorLanguage,
} from '../src/utils/chachError.ts';

test('explains provider unavailability and appends only a validated request id', () => {
  const result = describeChachError({
    status: 503,
    code: 'provider_unavailable',
    retryable: true,
    requestId: 'chach_abc-123',
  }, 'ru');

  assert.equal(result.category, 'provider_unavailable');
  assert.equal(result.retryable, true);
  assert.equal(result.action, 'retry');
  assert.match(result.message, /OpenAI временно не ответил/i);
  assert.match(result.message, /Код запроса: chach_abc-123\./);
});

test('keeps authentication and consent actions distinct in every language', () => {
  const expected = {
    ru: ['Сессия истекла', 'Политика конфиденциальности обновилась'],
    kk: ['Сессияның мерзімі аяқталды', 'Құпиялылық саясаты жаңартылды'],
    en: ['Your session expired', 'The Privacy Policy changed'],
  } as const;

  for (const language of Object.keys(expected) as ChachErrorLanguage[]) {
    const auth = describeChachError({ status: 401, code: 'unauthorized' }, language);
    const consent = describeChachError({ status: 403, code: 'privacy_consent_required' }, language);
    assert.equal(auth.category, 'authentication');
    assert.equal(auth.action, 'sign_in');
    assert.match(auth.message, new RegExp(expected[language][0], 'i'));
    assert.equal(consent.category, 'privacy_consent');
    assert.equal(consent.action, 'accept_privacy');
    assert.match(consent.message, new RegExp(expected[language][1], 'i'));
  }
});

test('distinguishes project quota exhaustion from a temporary rate limit', () => {
  const quotaCopy = {
    ru: /баланс.*бюджет.*квоту/is,
    kk: /баланс.*бюджеті.*квотасын/is,
    en: /credit.*budget.*quota/is,
  } as const;

  for (const language of Object.keys(quotaCopy) as ChachErrorLanguage[]) {
    const result = describeChachError({
      status: 429,
      code: 'provider_quota_exhausted',
      retryable: false,
    }, language);
    assert.equal(result.category, 'provider_quota');
    assert.equal(result.retryable, false);
    assert.equal(result.action, 'contact_support');
    assert.match(result.message, quotaCopy[language]);
  }
});

test('maps output limits to an edit-request action in every language', () => {
  const phrases = {
    ru: /лимита длины/i,
    kk: /ұзындық шегіне/i,
    en: /length limit/i,
  } as const;

  for (const language of Object.keys(phrases) as ChachErrorLanguage[]) {
    const result = describeChachError({
      status: 502,
      code: 'output_limit_reached',
      retryable: false,
    }, language);
    assert.equal(result.category, 'output_limit');
    assert.equal(result.retryable, false);
    assert.equal(result.action, 'edit_request');
    assert.match(result.message, phrases[language]);
  }
});

test('uses a bounded Retry-After value for localized rate-limit messages', () => {
  const result = describeChachError({
    status: 429,
    code: 'rate_limited',
    retryable: true,
    retryAfterSeconds: 17,
    requestId: 'request:17',
  }, 'en');

  assert.equal(result.category, 'rate_limit');
  assert.equal(result.retryAfterSeconds, 17);
  assert.match(result.message, /17s/);
  assert.match(result.message, /Request ID: request:17\./);
});

test('parses Retry-After seconds and dates without allowing unbounded waits', () => {
  const now = Date.parse('2026-09-26T00:00:00.000Z');
  assert.equal(parseRetryAfterSeconds('15', now), 15);
  assert.equal(parseRetryAfterSeconds('999999', now), 300);
  assert.equal(parseRetryAfterSeconds('Sat, 26 Sep 2026 00:00:42 GMT', now), 42);
  assert.equal(parseRetryAfterSeconds('not-a-delay', now), undefined);
  assert.equal(parseRetryAfterSeconds(null, now), undefined);
});

test('never exposes raw error messages, provider details, secrets, or invalid ids', () => {
  const result = describeChachError({
    status: 502,
    code: 'provider_error',
    retryable: false,
    requestId: 'bad id containing spaces',
    providerStatus: 401,
    providerCode: 'invalid_api_key',
    providerRequestId: 'provider_internal_123',
    message: 'sk-secret-key prompt profile document raw provider body',
  }, 'en');

  assert.equal(result.category, 'provider_rejected');
  assert.equal(result.requestId, undefined);
  assert.doesNotMatch(result.message, /sk-secret|prompt|profile|document|invalid_api_key|provider_internal|401/i);
  assert.equal(sanitizeChachRequestId(' safe:id-1 '), 'safe:id-1');
  assert.equal(sanitizeChachRequestId('unsafe id'), undefined);
});

test('labels rejected unsafe output as a blocked unverified answer', () => {
  const result = describeChachError({
    status: 502,
    code: 'unsafe_grounded_response',
    retryable: true,
  }, 'kk');

  assert.equal(result.category, 'unsafe_response');
  assert.equal(result.retryable, true);
  assert.match(result.message, /растау мүмкін болмады.*жауап бұғатталды/);
});

test('gives every temporary and response-validation cause distinct localized copy', () => {
  const cases = [
    { code: 'timeout', category: 'timeout' },
    { code: 'provider_unavailable', category: 'provider_unavailable' },
    { code: 'auth_unavailable', category: 'session_unavailable' },
    { code: 'unsafe_grounded_response', category: 'unsafe_response' },
    { code: 'incomplete_response', category: 'incomplete_response' },
    { code: 'empty_response', category: 'empty_response' },
    { code: 'invalid_structured_response', category: 'invalid_response' },
  ] as const;
  const phrases = {
    ru: [
      /не успел ответить/,
      /OpenAI временно не ответил/,
      /проверить активную сессию/,
      /утверждения.*не удалось подтвердить/,
      /начал ответ, но не завершил/,
      /вернул пустой ответ/,
      /неожиданном формате/,
    ],
    kk: [
      /белгіленген уақыт ішінде жауап бермеді/,
      /OpenAI сұрауға уақытша жауап бермеді/,
      /белсенді сессияны тексеру мүмкін болмады/,
      /тұжырымдарды.*растау мүмкін болмады/,
      /жауапты бастады, бірақ аяқтамады/,
      /бос жауап қайтарды/,
      /күтпеген форматта/,
    ],
    en: [
      /did not answer within the allowed time/,
      /OpenAI temporarily did not respond/,
      /active session could not be verified/,
      /claims.*could not be verified/,
      /started an answer but did not finish/,
      /returned an empty answer/,
      /unexpected format/,
    ],
  } as const;

  for (const language of Object.keys(phrases) as ChachErrorLanguage[]) {
    const messages = cases.map(({ code, category }, index) => {
      const result = describeChachError({ status: 502, code, retryable: true }, language);
      assert.equal(result.category, category);
      assert.equal(result.retryable, true);
      assert.equal(result.action, 'retry');
      assert.match(result.message, phrases[language][index]);
      return result.message;
    });
    assert.equal(new Set(messages).size, cases.length);

    const invalidResponse = describeChachError({ status: 502, code: 'invalid_response' }, language);
    assert.equal(invalidResponse.category, 'invalid_response');
    assert.equal(invalidResponse.message, messages.at(-1));
  }
});

test('explains a client-side session error without telling the user to sign in again', () => {
  const result = describeChachError({
    status: 0,
    code: 'session_error',
    retryable: true,
  }, 'en');

  assert.equal(result.category, 'session_unavailable');
  assert.equal(result.action, 'retry');
  assert.match(result.message, /do not need to sign in again yet/);
});
