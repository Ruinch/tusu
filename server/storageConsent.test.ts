import assert from 'node:assert/strict';
import test from 'node:test';
import { parseStoragePreferences, STORAGE_PREFERENCES_VERSION } from '../src/config/storageConsentConstants.ts';

const now = Date.parse('2026-11-05T12:00:00.000Z');
const record = { version: STORAGE_PREFERENCES_VERSION, savedAt: '2026-11-05T11:00:00.000Z', necessary: true, optional: false };

test('storage settings require an explicit necessary-only record', () => {
  assert.deepEqual(parseStoragePreferences(JSON.stringify(record), now), record);
  assert.equal(parseStoragePreferences(null, now), null);
  assert.equal(parseStoragePreferences('{invalid', now), null);
  assert.equal(parseStoragePreferences('null', now), null);
});

test('stored preferences cannot enable optional tracking or disable necessary storage', () => {
  assert.equal(parseStoragePreferences(JSON.stringify({ ...record, optional: true }), now), null);
  assert.equal(parseStoragePreferences(JSON.stringify({ ...record, necessary: false }), now), null);
  assert.equal(parseStoragePreferences(JSON.stringify({ ...record, optional: undefined }), now), null);
});

test('expired versions and invalid timestamps do not count as a recorded choice', () => {
  assert.equal(parseStoragePreferences(JSON.stringify({ ...record, version: 'old' }), now), null);
  assert.equal(parseStoragePreferences(JSON.stringify({ ...record, savedAt: 'not-a-date' }), now), null);
  assert.equal(parseStoragePreferences(JSON.stringify({ ...record, savedAt: '2030-01-01T00:00:00.000Z' }), now), null);
});
