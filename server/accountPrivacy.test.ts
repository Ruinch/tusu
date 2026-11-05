import assert from 'node:assert/strict';
import test from 'node:test';
import { accountConsentMetadata, isValidAccountEmail, minimizeAccount } from '../src/utils/accountPrivacy.ts';

test('account migration drops unnecessary legacy fields and never retains passwords', () => {
  assert.deepEqual(minimizeAccount({
    firstName: '  Alex ', lastName: 'Family', middleName: 'Middle', age: '16',
    nickname: 'old-handle', email: ' applicant@school.edu.kz ', password: 'secret', access_token: 'secret',
  }), { displayName: 'Alex', email: 'applicant@school.edu.kz' });
});

test('a display name is optional and untrusted account records are rejected', () => {
  assert.deepEqual(minimizeAccount({ email: 'a@custom-domain.example' }), { displayName: '', email: 'a@custom-domain.example' });
  assert.deepEqual(minimizeAccount({ displayName: ' A\u0000lias ', email: 'a@school.kz' }), { displayName: 'Alias', email: 'a@school.kz' });
  assert.equal(minimizeAccount(null), null);
  assert.equal(minimizeAccount([]), null);
  assert.equal(minimizeAccount({ email: 'missing-domain' }), null);
});

test('email validation accepts school and custom domains without a provider whitelist', () => {
  assert.equal(isValidAccountEmail('a+route@students.university.edu.kz'), true);
  assert.equal(isValidAccountEmail('a@custom-domain.example'), true);
  for (const email of ['a@@school.kz', '.a@school.kz', 'a..b@school.kz', 'a b@school.kz', 'a@-school.kz', 'a@school', 'a@school..kz']) {
    assert.equal(isValidAccountEmail(email), false, email);
  }
});

test('legal acceptance metadata records both documents without user content', () => {
  assert.deepEqual(accountConsentMetadata('2026-11-05T12:00:00.000Z', '3.0', '1.0'), {
    privacy_policy_version: '3.0', privacy_accepted_at: '2026-11-05T12:00:00.000Z',
    terms_of_service_version: '1.0', terms_accepted_at: '2026-11-05T12:00:00.000Z',
  });
});
