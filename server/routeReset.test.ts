import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CURRENT_ROUTE_STORAGE_KEYS,
  LEGACY_ROUTE_STORAGE_KEYS,
  ROUTE_OWNER_STORAGE_KEY,
  clearLocalAdmissionRoute,
} from '../src/utils/routeReset.ts';

class MemoryStorage {
  private values = new Map<string, string>();

  constructor(initial: Record<string, string>) {
    Object.entries(initial).forEach(([key, value]) => this.values.set(key, value));
  }

  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
}

test('route reset removes only admissions data and keeps account-owned data', () => {
  const preserved = {
    tysu_supabase_session_v1: 'session',
    tusu_supabase_session_v1: 'legacy-session',
    tysu_account_v1: 'account',
    tysu_privacy_consent_v1: 'consent',
    tysu_portfolio_v1: 'portfolio',
    tysu_mbti_v1: 'psych-test',
    tysu_career_profile_v2: 'career-test',
    tysu_language_v1: 'ru',
    tysu_theme_v1: 'light',
    'tysu:comparison-research:v1:demo': 'public-cache',
    unrelated: 'keep-me',
  };
  const route = Object.fromEntries(
    [...CURRENT_ROUTE_STORAGE_KEYS, ...LEGACY_ROUTE_STORAGE_KEYS]
      .map(key => [key, 'old-route']),
  );
  const storage = new MemoryStorage({ ...preserved, ...route, [ROUTE_OWNER_STORAGE_KEY]: 'old-owner' });

  clearLocalAdmissionRoute(storage, 'current-user');

  [...CURRENT_ROUTE_STORAGE_KEYS, ...LEGACY_ROUTE_STORAGE_KEYS]
    .forEach(key => assert.equal(storage.getItem(key), null));
  Object.entries(preserved)
    .forEach(([key, value]) => assert.equal(storage.getItem(key), value));
  assert.equal(storage.getItem(ROUTE_OWNER_STORAGE_KEY), 'current-user');
});

test('anonymous route reset also clears a stale owner', () => {
  const storage = new MemoryStorage({ [ROUTE_OWNER_STORAGE_KEY]: 'old-owner' });
  clearLocalAdmissionRoute(storage);
  assert.equal(storage.getItem(ROUTE_OWNER_STORAGE_KEY), null);
});
