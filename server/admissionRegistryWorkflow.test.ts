import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { handleAdmissionRegistryRequest } from './admissionRegistryWorkflow.ts';

const REGISTRY_ID = '10000000-0000-4000-8000-000000000001';
const WORKFLOW_ID = '20000000-0000-4000-8000-000000000002';
const REVIEWER_SECRET = 'reviewer-secret-at-least-24-characters';
const CRON_SECRET = 'cron-secret-at-least-24-characters-long';
const SERVICE_KEY = 'service-role-key-at-least-20-characters';

const environment = {
  SUPABASE_URL: 'https://project.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY,
  CRON_SECRET,
  ADMISSION_REVIEWER_SECRET: REVIEWER_SECRET,
  ADMISSION_AUTO_HOST_ALLOWLIST: 'admissions.example.edu',
} as const;

function fields(checkedAt = '2026-01-01T00:00:00.000Z') {
  return Object.fromEntries([
    'tuition',
    'admission_requirements',
    'language_requirements',
    'deadlines',
    'scholarships',
    'living_costs',
  ].map(field => [field, {
    value: field === 'deadlines' ? { applicationDeadline: '2026-12-01T00:00:00.000Z' } : field,
    verification: 'verified',
    sourceUrl: 'https://admissions.example.edu/programme',
    lastCheckedAt: checkedAt,
  }]));
}

function registryRow(overrides: Record<string, unknown> = {}) {
  return {
    id: REGISTRY_ID,
    programme_id: 'programme-one',
    institution_name: 'Example University',
    programme_name: 'Example Programme',
    target_cycle: 2026,
    official_source_title: 'Official admissions page',
    official_source_url: 'https://admissions.example.edu/programme',
    check_method: 'hybrid',
    workflow_stage: 'published',
    fields: fields(),
    active_season_starts_at: null,
    active_season_ends_at: null,
    last_checked_at: '2026-01-01T00:00:00.000Z',
    source_fingerprint: `sha256:${'a'.repeat(64)}`,
    ...overrides,
  };
}

function json(value: unknown, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('rejects unauthenticated queue reads before any service-role request', async () => {
  let calls = 0;
  const response = await handleAdmissionRegistryRequest(
    new Request('https://tysu.kz/api/admission-data?action=due'),
    environment,
    { fetch: async () => { calls += 1; return json([]); } },
  );

  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { code: 'unauthorized' });
  assert.equal(calls, 0);
});

test('builds the due queue through server-only Supabase REST credentials', async () => {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const response = await handleAdmissionRegistryRequest(
    new Request('https://tysu.kz/api/admission-data?action=due&limit=10', {
      headers: { Authorization: `Bearer ${REVIEWER_SECRET}` },
    }),
    environment,
    {
      now: () => new Date('2026-10-03T00:00:00.000Z'),
      fetch: async (input, init) => {
        calls.push({ url: String(input), init });
        return json([registryRow()]);
      },
    },
  );

  assert.equal(response.status, 200);
  const payload = await response.json() as {
    count: number;
    queue: Array<{ registryId: string; automaticEligible: boolean; reason: string }>;
  };
  assert.equal(payload.count, 1);
  assert.equal(payload.queue[0]?.registryId, REGISTRY_ID);
  assert.equal(payload.queue[0]?.automaticEligible, true);
  assert.equal(payload.queue[0]?.reason, 'overdue');
  assert.equal(calls.length, 1);
  assert.match(calls[0]?.url ?? '', /\/rest\/v1\/admission_source_registry\?/u);
  const headers = new Headers(calls[0]?.init?.headers);
  assert.equal(headers.get('apikey'), SERVICE_KEY);
  assert.equal(headers.get('authorization'), `Bearer ${SERVICE_KEY}`);
});

test('sends reviewer transitions to the atomic RPC and requires complete candidates', async () => {
  const rpcBodies: Record<string, unknown>[] = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    assert.match(String(input), /\/rest\/v1\/rpc\/admission_registry_transition$/u);
    rpcBodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
    return json({ registryId: REGISTRY_ID, workflowId: WORKFLOW_ID, stage: 'checking' });
  };
  const begin = await handleAdmissionRegistryRequest(
    new Request('https://tysu.kz/api/admission-data', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${REVIEWER_SECRET}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ action: 'begin', registryId: REGISTRY_ID, notes: 'manual review' }),
    }),
    environment,
    { fetch: fetchImpl },
  );

  assert.equal(begin.status, 200);
  assert.equal(rpcBodies[0]?.p_action, 'begin');
  assert.equal(rpcBodies[0]?.p_actor, 'reviewer');
  assert.equal(rpcBodies[0]?.p_registry_id, REGISTRY_ID);

  let incompleteCandidateCalls = 0;
  const incompleteCandidate = await handleAdmissionRegistryRequest(
    new Request('https://tysu.kz/api/admission-data', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${REVIEWER_SECRET}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action: 'candidate',
        registryId: REGISTRY_ID,
        workflowId: WORKFLOW_ID,
        candidateSnapshot: { tuition: 'only one field' },
      }),
    }),
    environment,
    { fetch: async () => { incompleteCandidateCalls += 1; return json({}); } },
  );
  assert.equal(incompleteCandidate.status, 400);
  assert.deepEqual(await incompleteCandidate.json(), { code: 'candidate_snapshot_requires_all_fields' });
  assert.equal(incompleteCandidateCalls, 0);
});

test('reviewer seed inserts only missing static rows as unverified manual records', async () => {
  let unauthorizedCalls = 0;
  const unauthorized = await handleAdmissionRegistryRequest(
    new Request('https://tysu.kz/api/admission-data', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${CRON_SECRET}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ action: 'seed' }),
    }),
    environment,
    { fetch: async () => { unauthorizedCalls += 1; return json({}); } },
  );
  assert.equal(unauthorized.status, 401);
  assert.equal(unauthorizedCalls, 0);

  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const response = await handleAdmissionRegistryRequest(
    new Request('https://tysu.kz/api/admission-data', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${REVIEWER_SECRET}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ action: 'seed' }),
    }),
    environment,
    {
      seedRecords: [{
        programmeId: 'programme-one',
        institutionName: 'Example University',
        programmeName: 'Example Programme',
        targetCycle: 2026,
        source: {
          title: 'Official admissions page',
          url: 'https://admissions.example.edu/programme',
          authority: 'official_institution',
        },
        fields: fields(),
      }],
      fetch: async (input, init) => {
        calls.push({ url: String(input), init });
        return new Response(null, { status: 204 });
      },
    },
  );

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    action: 'seed',
    requested: 1,
    mode: 'insert_missing_only',
  });
  assert.equal(calls.length, 1);
  assert.match(
    calls[0]?.url ?? '',
    /admission_source_registry\?on_conflict=programme_id,target_cycle$/u,
  );
  const headers = new Headers(calls[0]?.init?.headers);
  assert.equal(headers.get('prefer'), 'resolution=ignore-duplicates,return=minimal');
  const rows = JSON.parse(String(calls[0]?.init?.body)) as Array<Record<string, unknown>>;
  assert.equal(rows.length, 1);
  assert.equal(rows[0]?.workflow_stage, 'official_source');
  assert.equal(rows[0]?.check_method, 'manual');
  assert.equal(Object.hasOwn(rows[0] ?? {}, 'id'), false);
  assert.equal(Object.hasOwn(rows[0] ?? {}, 'published_at'), false);
  const seededFields = rows[0]?.fields as Record<string, { verification: string }>;
  assert.ok(Object.values(seededFields).every(field => field.verification === 'unverified'));
});

test('fingerprints only the stored source URL on an exact allowlisted hostname', async () => {
  const fetchedUrls: string[] = [];
  const fingerprintBodies: Record<string, unknown>[] = [];
  const response = await handleAdmissionRegistryRequest(
    new Request('https://tysu.kz/api/admission-data?action=fingerprint&limit=1&sourceUrl=https://evil.example', {
      headers: { Authorization: `Bearer ${CRON_SECRET}` },
    }),
    environment,
    {
      now: () => new Date('2026-10-03T00:00:00.000Z'),
      fetch: async (input, init) => {
        const url = String(input);
        fetchedUrls.push(url);
        if (url.includes('/rest/v1/admission_source_registry?')) return json([registryRow()]);
        if (url === 'https://admissions.example.edu/programme') {
          assert.equal(init?.redirect, 'manual');
          return new Response('<html>official admissions</html>', {
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          });
        }
        assert.match(url, /\/rest\/v1\/rpc\/admission_registry_record_fingerprint$/u);
        fingerprintBodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
        return json({ status: 'unchanged' });
      },
    },
  );

  assert.equal(response.status, 200);
  const payload = await response.json() as { checked: number; failed: number };
  assert.equal(payload.checked, 1);
  assert.equal(payload.failed, 0);
  assert.equal(fetchedUrls.includes('https://evil.example'), false);
  assert.equal(fingerprintBodies[0]?.p_registry_id, REGISTRY_ID);
  assert.match(String(fingerprintBodies[0]?.p_fingerprint), /^sha256:[0-9a-f]{64}$/u);
  assert.equal(fingerprintBodies[0]?.p_actor, 'cron');
});

test('empty hostname allowlist keeps automatic records manual-only without fetching sources', async () => {
  const fetchedUrls: string[] = [];
  const response = await handleAdmissionRegistryRequest(
    new Request('https://tysu.kz/api/admission-data?action=fingerprint&limit=1', {
      headers: { Authorization: `Bearer ${CRON_SECRET}` },
    }),
    { ...environment, ADMISSION_AUTO_HOST_ALLOWLIST: '' },
    {
      now: () => new Date('2026-10-03T00:00:00.000Z'),
      fetch: async input => {
        const url = String(input);
        fetchedUrls.push(url);
        return json([registryRow()]);
      },
    },
  );

  assert.equal(response.status, 200);
  const payload = await response.json() as { checked: number; manualOnly: number };
  assert.equal(payload.checked, 0);
  assert.equal(payload.manualOnly, 1);
  assert.equal(fetchedUrls.length, 1);
});

test('SQL keeps mutations private and appends transitions under row locks', () => {
  const sql = readFileSync('supabase/admission_data_registry.sql', 'utf8');
  assert.match(sql, /security definer/iu);
  assert.match(sql, /for update;/iu);
  assert.match(sql, /revoke all on function public\.admission_registry_transition/iu);
  assert.match(sql, /to service_role;/iu);
  assert.match(sql, /insert into public\.admission_source_checks/iu);
  assert.match(sql, /source_fingerprint is null[\s\S]*published_at is null/iu);
});
