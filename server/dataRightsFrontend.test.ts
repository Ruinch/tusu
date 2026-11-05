import assert from 'node:assert/strict';
import test from 'node:test';
import { buildLocalDataExport, clearLocalTysuData, sanitizeDataRightsExport } from '../src/utils/dataRights.ts';

function storage(values: Record<string, string> = {}) {
  const entries = new Map(Object.entries(values));
  return {
    get length() { return entries.size; },
    key(index: number) { return [...entries.keys()][index] ?? null; },
    getItem(key: string) { return entries.get(key) ?? null; },
    removeItem(key: string) { entries.delete(key); },
  };
}

test('local export whitelists product data and excludes all sessions, account caches and unrelated origin data', () => {
  const result = buildLocalDataExport(storage({
    tysu_profile_v1: '{"name":"Student","notes":"Physics"}',
    tysu_portfolio_v1: '{"skills":"Math"}',
    tysu_language_v1: 'ru',
    tysu_account_v1: '{"email":"private@example.test","password":"secret"}',
    tysu_supabase_session_v1: '{"access_token":"secret","user":{"id":"private-id"}}',
    tusu_supabase_session_v1: '{"refresh_token":"legacy-secret"}',
    tysu_route_owner_v1: 'private-id',
    unrelated_app: 'unrelated-secret',
    tysu_unknown_future_key: 'not-audited',
  }), storage({ tysu_discovery_draft_v2_thinking: '{"answers":["a"],"step":1}', unrelated_app: 'other' }), '2026-11-05T00:00:00Z');
  assert.deepEqual(Object.keys(result.local), ['tysu_profile_v1', 'tysu_portfolio_v1', 'tysu_language_v1']);
  assert.deepEqual(result.local.tysu_profile_v1, { name: 'Student', notes: 'Physics' });
  assert.deepEqual(result.session.tysu_discovery_draft_v2_thinking, { answers: ['a'], step: 1 });
  assert.doesNotMatch(JSON.stringify(result), /private@example|secret|private-id|not-audited|unrelated_app/u);
});

test('structured credential keys are removed recursively regardless of separators or case', () => {
  assert.deepEqual(sanitizeDataRightsExport({
    cvText: 'My experience', nested: [{ accessToken: 'secret', refresh_token: 'secret', skills: 'Research' }],
    user_metadata: { name: 'private' }, Password: 'secret', API_KEY: 'secret',
    private_key: 'secret', openaiApiKey: 'secret', sessionId: 'secret', secret: 'secret',
  }), { cvText: 'My experience', nested: [{ skills: 'Research' }] });
});

test('clearing removes only explicitly owned TYSU storage and keeps unrelated apps intact', () => {
  const local = storage({
    tysu_profile_v1: '{}', tysu_supabase_session_v1: '{}', tusu_account_v1: '{}',
    'tysu:comparison-research:v1:ru:2027:tum': '{}', unrelated: 'keep', tysu_unknown_future_key: 'keep',
  });
  const session = storage({ tysu_discovery_draft_v2_career: '{}', unrelated: 'keep' });
  assert.equal(clearLocalTysuData(local, session), 5);
  assert.equal(local.getItem('tysu_profile_v1'), null);
  assert.equal(local.getItem('tysu_supabase_session_v1'), null);
  assert.equal(local.getItem('unrelated'), 'keep');
  assert.equal(local.getItem('tysu_unknown_future_key'), 'keep');
  assert.equal(session.getItem('unrelated'), 'keep');
});

test('legacy route and portfolio data remain accessible without exposing legacy account records', () => {
  const result = buildLocalDataExport(storage({
    admitroute_profile_v1: '{"name":"Legacy student"}', tusu_portfolio_v1: '{"achievements":"Olympiad"}',
    tusu_account_v1: '{"email":"private@example.test"}',
  }), storage());
  assert.deepEqual(result.local.admitroute_profile_v1, { name: 'Legacy student' });
  assert.deepEqual(result.local.tusu_portfolio_v1, { achievements: 'Olympiad' });
  assert.equal(Object.hasOwn(result.local, 'tusu_account_v1'), false);
});
