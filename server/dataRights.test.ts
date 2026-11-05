import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { handleDataRightsRequest } from './dataRights.ts';

const environment = { SUPABASE_URL: 'https://project.supabase.co', SUPABASE_ANON_KEY: 'public-test-key' };
const otherUser = '11111111-1111-4111-8111-111111111111';
let userSequence = 0;
const userId = () => `22222222-2222-4222-8222-${String(++userSequence).padStart(12, '0')}`;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: {
  'Content-Type': 'application/json',
  ...(Array.isArray(body) ? { 'Content-Range': body.length ? `0-${body.length - 1}/${body.length}` : '*/0' } : {}),
} });
function request(action = 'status', extra: Record<string, unknown> = {}, headers: Record<string, string> = {}) {
  return new Request('https://tysu.example/api/data-rights', {
    method: 'POST',
    headers: { Origin: 'https://tysu.example', 'Content-Type': 'application/json', Authorization: 'Bearer real-user-jwt', ...headers },
    body: JSON.stringify({ action, ...extra }),
  });
}
type RecordedCall = { url: URL; init: RequestInit | undefined };
type RightsBody = {
  request: { id: string };
  requests: Record<string, unknown>[];
  export: {
    account: { id: string; email: string; consents: Record<string, string> };
    profiles: { display_name: string }[];
    admissionRoutes: { profile: { notes: string } }[];
    portfolios: { content: { skills: string } }[];
    admissionDataReports: { message: string }[];
    privacyRequests: { status: string }[];
  };
};
const apiBody = async (response: Response) => await response.json() as RightsBody;
function mock(id: string, handler: (call: RecordedCall) => Response | Promise<Response>) {
  const calls: RecordedCall[] = [];
  const fetcher: typeof fetch = async (input, init) => {
    const url = new URL(String(input));
    calls.push({ url, init });
    if (url.pathname === '/auth/v1/user') return json({
      id, email: 'student@example.test',
      user_metadata: {
        access_token: 'private-auth-metadata', password: 'never-export',
        privacy_policy_version: 'old-version', privacy_accepted_at: '2026-10-01T00:00:00.000Z',
        terms_of_service_version: '1.0', terms_accepted_at: '2026-11-05T00:00:00.000Z',
      },
      app_metadata: { provider: 'email' },
    });
    return handler({ url, init });
  };
  return { fetcher, calls };
}
function deletionRow(id: string, values: Record<string, unknown> = {}) {
  return {
    id: '33333333-3333-4333-8333-333333333333', user_id: id, kind: 'deletion', status: 'pending',
    requested_at: '2026-11-05T00:00:00.000Z', completed_at: null, ...values,
  };
}

test('requires a verified session and does not call a backend for missing credentials', async () => {
  let called = false;
  const response = await handleDataRightsRequest(request('export', {}, { Authorization: '' }), environment, async () => {
    called = true;
    return json({});
  });
  assert.equal(response.status, 401);
  assert.equal(called, false);
});

test('rejects expired tokens without attempting database access', async () => {
  const paths: string[] = [];
  const response = await handleDataRightsRequest(request('export'), environment, async input => {
    paths.push(new URL(String(input)).pathname);
    return json({ message: 'JWT expired', access_token: 'do-not-expose' }, 401);
  });
  assert.equal(response.status, 401);
  assert.deepEqual(paths, ['/auth/v1/user']);
  assert.doesNotMatch(await response.text(), /JWT|do-not-expose/u);
});

test('rejects cross-origin, opaque-origin and cross-site browser submissions', async () => {
  const attacks: Record<string, string>[] = [
    { Origin: 'https://attacker.example' },
    { Origin: 'null' },
    { Referer: 'https://attacker.example/form' },
    { 'Sec-Fetch-Site': 'cross-site' },
    { 'Sec-Fetch-Site': 'same-site', Origin: '' },
  ];
  for (const headers of attacks) {
    const response = await handleDataRightsRequest(request('request_deletion', {}, headers), environment, async () => {
      assert.fail('cross-origin request must not contact Supabase');
    });
    assert.equal(response.status, 403);
    assert.equal(response.headers.has('access-control-allow-origin'), false);
  }
});

test('never accepts a supplied user ID, email, status or arbitrary request text', async () => {
  for (const extra of [{ userId: otherUser }, { user_id: otherUser }, { email: 'other@example.test' }, { status: 'completed' }, { details: 'secret' }]) {
    const response = await handleDataRightsRequest(request('request_deletion', extra), environment, async () => {
      assert.fail('invalid body must be rejected before authentication');
    });
    assert.equal(response.status, 400);
  }
});

test('missing Origin cannot let sibling browsers or ambient cookies authorise a request', async () => {
  const sibling = new Request('https://tysu.example/api/data-rights', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-site', Authorization: 'Bearer real-user-jwt' },
    body: '{"action":"request_deletion"}',
  });
  const rejected = await handleDataRightsRequest(sibling, environment, async () => { assert.fail('sibling request must not fetch'); });
  assert.equal(rejected.status, 403);
  const cookiesOnly = new Request('https://tysu.example/api/data-rights', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin', Cookie: 'sb-session=fake-ambient-token' },
    body: '{"action":"export"}',
  });
  const unauthorised = await handleDataRightsRequest(cookiesOnly, environment, async () => { assert.fail('cookies do not authenticate'); });
  assert.equal(unauthorised.status, 401);
});

test('same-origin privacy rights still work if browser referrer settings suppress Origin and Referer', async () => {
  const { fetcher } = mock(userId(), () => json([]));
  const response = await handleDataRightsRequest(new Request('https://tysu.example/api/data-rights', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin', Authorization: 'Bearer real-user-jwt' },
    body: '{"action":"status"}',
  }), environment, fetcher);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { requests: [] });
});

test('requires JSON, a valid action and a bounded body', async () => {
  const fetcher: typeof fetch = async () => { assert.fail('invalid input must not contact Supabase'); };
  const wrongType = await handleDataRightsRequest(request('export', {}, { 'Content-Type': 'text/plain' }), environment, fetcher);
  assert.equal(wrongType.status, 415);
  const unknown = await handleDataRightsRequest(request('delete_everything'), environment, fetcher);
  assert.equal(unknown.status, 400);
  const arrayAction = await handleDataRightsRequest(new Request('https://tysu.example/api/data-rights', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"action":["export"]}',
  }), environment, fetcher);
  assert.equal(arrayAction.status, 400);
  const huge = await handleDataRightsRequest(request('status', { text: 'a'.repeat(5000) }), environment, fetcher);
  assert.equal(huge.status, 413);
  const malformed = await handleDataRightsRequest(new Request('https://tysu.example/api/data-rights', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{',
  }), environment, fetcher);
  assert.equal(malformed.status, 400);
});

test('does not require policy consent to export only the authenticated account data', async () => {
  const id = userId();
  const { fetcher, calls } = mock(id, ({ url }) => {
    if (url.pathname === '/rest/v1/profiles') return json([{ id, display_name: 'Student', password: 'top-level-secret' }]);
    if (url.pathname === '/rest/v1/admission_routes') return json([{ user_id: id, profile: { name: 'Student', notes: 'My route', refresh_token: 'secret' } }]);
    if (url.pathname === '/rest/v1/portfolios') return json([{ user_id: id, content: { skills: 'Physics', access_token: 'secret', passwordHash: 'secret', accessToken: 'secret' } }]);
    if (url.pathname === '/rest/v1/admission_data_reports') return json([{ user_id: id, message: 'I submitted this correction', password: 'secret' }]);
    if (url.pathname === '/rest/v1/privacy_requests') return json([deletionRow(id)]);
    assert.fail(`unexpected endpoint ${url.pathname}`);
  });
  const response = await handleDataRightsRequest(request('export'), environment, fetcher);
  assert.equal(response.status, 200);
  const data = await apiBody(response);
  assert.equal(data.export.account.id, id);
  assert.equal(data.export.account.email, 'student@example.test');
  assert.equal(data.export.profiles[0].display_name, 'Student');
  assert.equal(data.export.admissionRoutes[0].profile.notes, 'My route');
  assert.equal(data.export.portfolios[0].content.skills, 'Physics');
  const serialized = JSON.stringify(data);
  assert.doesNotMatch(serialized, /private-auth-metadata|never-export|top-level-secret|refresh_token|access_token|accessToken|passwordHash|user_metadata|app_metadata|real-user-jwt/u);
  assert.equal(data.export.admissionDataReports[0].message, 'I submitted this correction');
  assert.equal(data.export.privacyRequests[0].status, 'pending');
  assert.deepEqual(data.export.account.consents, {
    privacyPolicyVersion: 'old-version', privacyAcceptedAt: '2026-10-01T00:00:00.000Z',
    termsOfServiceVersion: '1.0', termsAcceptedAt: '2026-11-05T00:00:00.000Z',
  });
  assert.equal(calls.length, 6);
  for (const call of calls.slice(1)) {
    const column = call.url.pathname === '/rest/v1/profiles' ? 'id' : 'user_id';
    assert.equal(call.url.searchParams.get(column), `eq.${id}`);
    assert.notEqual(call.url.searchParams.get('select'), '*');
    assert.equal(new Headers(call.init?.headers).get('authorization'), 'Bearer real-user-jwt');
    assert.equal(new Headers(call.init?.headers).get('apikey'), environment.SUPABASE_ANON_KEY);
    assert.equal(call.init?.cache, 'no-store');
    assert.equal(call.init?.redirect, 'error');
    assert.ok(call.init?.signal instanceof AbortSignal);
  }
  assert.match(response.headers.get('cache-control') ?? '', /no-store/u);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('cross-origin-resource-policy'), 'same-origin');
});

test('fails closed if a database ever returns another owner despite the owner filter', async () => {
  const { fetcher } = mock(userId(), () => json([{ id: otherUser, user_id: otherUser }]));
  const response = await handleDataRightsRequest(request('export'), environment, fetcher);
  assert.equal(response.status, 503);
  assert.doesNotMatch(await response.text(), new RegExp(otherUser, 'u'));
});

test('fails the complete export when any database is unavailable and leaks no provider details', async () => {
  const id = userId();
  const { fetcher } = mock(id, ({ url }) => url.pathname === '/rest/v1/portfolios'
    ? json({ message: 'secret database endpoint and internal details' }, 500) : json([]));
  const response = await handleDataRightsRequest(request('export'), environment, fetcher);
  assert.equal(response.status, 503);
  assert.doesNotMatch(await response.text(), /database endpoint|internal details/u);
});

test('a database row cap or missing total cannot silently truncate a data-access export', async () => {
  for (const total of ['0-0/2', '0-0/*', null]) {
    const id = userId();
    const { fetcher } = mock(id, ({ url, init }) => {
      assert.equal(new Headers(init?.headers).get('Prefer'), 'count=exact');
      if (url.pathname !== '/rest/v1/profiles') return json([]);
      const headers = new Headers({ 'Content-Type': 'application/json' });
      if (total) headers.set('Content-Range', total);
      return new Response(JSON.stringify([{ id, display_name: 'Student' }]), { headers });
    });
    const response = await handleDataRightsRequest(request('export'), environment, fetcher);
    assert.equal(response.status, 503);
    assert.equal((await response.json() as { code: string }).code, 'export_requires_assistance');
  }
});

test('records a real pending request with server-owned defaults, never a destructive API call', async () => {
  const id = userId();
  const { fetcher, calls } = mock(id, ({ init }) => init?.method === 'POST' ? json([deletionRow(id)], 201) : json([]));
  const response = await handleDataRightsRequest(request('request_deletion'), environment, fetcher);
  assert.equal(response.status, 202);
  assert.deepEqual(await response.json(), {
    request: { id: deletionRow(id).id, status: 'pending', requestedAt: deletionRow(id).requested_at, completedAt: null },
  });
  const insert = calls.find(call => call.init?.method === 'POST');
  assert.ok(insert);
  assert.equal(insert.url.pathname, '/rest/v1/privacy_requests');
  assert.deepEqual(JSON.parse(String(insert.init?.body)), { user_id: id, kind: 'deletion' });
  assert.equal(calls.some(call => call.init?.method === 'DELETE' || call.url.pathname.includes('/admin')), false);
});

test('reuses an existing pending request instead of manufacturing success or inserting duplicates', async () => {
  const id = userId();
  const { fetcher, calls } = mock(id, () => json([deletionRow(id)]));
  const response = await handleDataRightsRequest(request('request_deletion'), environment, fetcher);
  assert.equal(response.status, 200);
  assert.equal((await apiBody(response)).request.id, deletionRow(id).id);
  assert.equal(calls.some(call => call.init?.method === 'POST'), false);
});

test('handles a concurrent duplicate using the actual row recorded by the database', async () => {
  const id = userId();
  let listCount = 0;
  const { fetcher } = mock(id, ({ init }) => {
    if (init?.method === 'POST') return json({ code: '23505' }, 409);
    return json(++listCount === 1 ? [] : [deletionRow(id)]);
  });
  const response = await handleDataRightsRequest(request('request_deletion'), environment, fetcher);
  assert.equal(response.status, 200);
  assert.equal((await apiBody(response)).request.id, deletionRow(id).id);
});

test('does not report a recorded deletion request when the migration or insert is unavailable', async () => {
  const id = userId();
  const { fetcher } = mock(id, ({ init }) => init?.method === 'POST' ? json({ message: 'permission denied' }, 403) : json([]));
  const response = await handleDataRightsRequest(request('request_deletion'), environment, fetcher);
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { code: 'data_store_unavailable', retryable: true });
});

test('GET and POST status use only verified ownership and remove internal row fields', async () => {
  for (const method of ['GET', 'POST']) {
    const id = userId();
    const { fetcher, calls } = mock(id, () => json([deletionRow(id)]));
    const incoming = method === 'GET' ? new Request('https://tysu.example/api/data-rights', { headers: { Authorization: 'Bearer real-user-jwt' } }) : request();
    const response = await handleDataRightsRequest(incoming, environment, fetcher);
    assert.equal(response.status, 200);
    assert.deepEqual(Object.keys((await apiBody(response)).requests[0]), ['id', 'status', 'requestedAt', 'completedAt']);
    assert.equal(calls[1].url.searchParams.get('user_id'), `eq.${id}`);
  }
});

test('a short local rate limit bounds repeated expensive requests', async () => {
  const id = userId();
  const { fetcher } = mock(id, () => json([]));
  for (let index = 0; index < 6; index += 1) {
    assert.equal((await handleDataRightsRequest(request('export'), environment, fetcher)).status, 200);
  }
  const limited = await handleDataRightsRequest(request('export'), environment, fetcher);
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get('retry-after'), '60');
});

test('configuration never uses a secret project key or redirects credentials elsewhere', async () => {
  const serviceRoleJwt = `header.${Buffer.from('{"role":"service_role"}').toString('base64url')}.signature`;
  for (const config of [
    {},
    { ...environment, SUPABASE_ANON_KEY: 'sb_secret_this-is-not-a-public-key' },
    { ...environment, SUPABASE_ANON_KEY: serviceRoleJwt },
    { ...environment, SUPABASE_URL: 'https://user:password@project.supabase.co' },
    { ...environment, SUPABASE_URL: 'http://project.supabase.co' },
  ]) {
    const response = await handleDataRightsRequest(request(), config, async () => { assert.fail('invalid config must not fetch'); });
    assert.equal(response.status, 503);
  }
});

test('malformed auth identity and network failures do not become anonymous data access', async () => {
  const malformed = await handleDataRightsRequest(request('export'), environment, async () => json({ id: 'not-a-uuid' }));
  assert.equal(malformed.status, 401);
  const network = await handleDataRightsRequest(request('export'), environment, async () => { throw new Error('private upstream secret'); });
  assert.equal(network.status, 503);
  assert.doesNotMatch(await network.text(), /private upstream secret/u);
});

test('SQL enables own-only read/insert and keeps status changes privileged', () => {
  const migration = readFileSync(new URL('../supabase/data_rights.sql', import.meta.url), 'utf8');
  assert.match(migration, /enable row level security/iu);
  assert.match(migration, /revoke all on public\.privacy_requests from public, anon, authenticated/iu);
  assert.match(migration, /grant insert \(user_id, kind\)/iu);
  assert.match(migration, /using \(\(select auth\.uid\(\)\) = user_id\)/iu);
  assert.match(migration, /with check \(\(select auth\.uid\(\)\) = user_id and kind = 'deletion' and status = 'pending'/iu);
  assert.match(migration, /create unique index if not exists privacy_requests_one_open_deletion/iu);
  assert.doesNotMatch(migration, /grant\s+(?:update|delete)\b[^;]*\bto authenticated/iu);
});

test('report SQL preserves the submitted payload while preventing forged moderation states', () => {
  const migration = readFileSync(new URL('../supabase/admission_data_registry.sql', import.meta.url), 'utf8');
  assert.match(migration, /on public\.admission_data_reports for insert to authenticated\s+with check \(auth\.uid\(\) = user_id and status = 'new' and resolved_at is null\)/iu);
  assert.match(migration, /revoke all on table public\.admission_data_reports from public, anon, authenticated/iu);
  const insertGrant = migration.match(/grant insert \(([^)]+)\)\s+on table public\.admission_data_reports to authenticated/iu);
  assert.ok(insertGrant);
  assert.deepEqual(insertGrant[1].split(',').map(column => column.trim()), [
    'user_id', 'registry_id', 'programme_id', 'field_name', 'message', 'source_url',
  ]);
  assert.doesNotMatch(migration, /grant select, insert on table public\.admission_data_reports to authenticated/iu);
  assert.doesNotMatch(migration, /grant\s+(?:update|delete)\b[^;]*public\.admission_data_reports[^;]*to authenticated/iu);
});
