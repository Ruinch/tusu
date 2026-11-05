import assert from 'node:assert/strict';
import test from 'node:test';

import { withAtlasGrounding } from './atlasGrounding.ts';
import type { SafeContext } from './chachPayload.ts';


test('grounds Atlas evidence through the same deployment by default', async () => {
  const originalFetch = globalThis.fetch;
  const requests: string[] = [];
  const options: Array<RequestInit | undefined> = [];
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    requests.push(url);
    options.push(init);
    if (url.includes('/api/search/suggest')) {
      return Response.json({
        results: [{
          ror_id: '052bx8q98',
          name: 'Nazarbayev University',
          city: 'Astana',
          country_name: 'Kazakhstan',
        }],
      });
    }
    if (url.includes('/api/profiles/052bx8q98/evidence')) {
      return Response.json({
        found: true,
        answer: 'The registry lists the university in Astana.',
        sources: [{
          kind: 'institution page',
          authority: 'institution',
          evidence_kind: 'institution_description',
          excerpt: 'Official campus information from the institution.',
          url: 'https://nu.edu.kz/about/campus',
        }],
      });
    }
    return new Response(null, { status: 404 });
  };

  const context: SafeContext = {
    recommendations: [{ university: 'Nazarbayev University' }],
  };
  try {
    const grounded = await withAtlasGrounding(
      context,
      'diagnostic_explanation',
      null,
      'en',
      {},
      'https://tysu.kz',
    );
    assert.equal(requests.length, 2);
    assert.ok(requests.every(url => url.startsWith('https://tysu.kz/api/')));
    assert.match(requests[1], /\/evidence\?/);
    assert.equal(new URL(requests[1]).searchParams.has('q'), false);
    assert.equal(options[1]?.method, 'POST');
    assert.equal(new Headers(options[1]?.headers).get('content-type'), 'application/json');
    assert.equal(new Headers(options[1]?.headers).get('origin'), 'https://tysu.kz');
    assert.equal(options[1]?.cache, 'no-store');
    assert.match(JSON.parse(String(options[1]?.body)).question, /verified information/);
    assert.ok(grounded.officialSources?.some(source => source.url === 'https://ror.org/052bx8q98'));
    const campusSource = grounded.officialSources?.find(source => source.url === 'https://nu.edu.kz/about/campus');
    assert.equal(campusSource?.excerpt, 'Official campus information from the institution.');
    assert.equal(campusSource?.subjectId, '052bx8q98');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('grounds only the institution explicitly named in the latest message', async () => {
  const originalFetch = globalThis.fetch;
  const requests: string[] = [];
  globalThis.fetch = async (input) => {
    const url = String(input);
    requests.push(url);
    if (url.includes('/api/search/suggest')) {
      const query = new URL(url).searchParams.get('q');
      return Response.json({
        results: query?.includes('Astana IT University') ? [{
          ror_id: '05jnvbc31',
          name: 'Astana IT University',
          city: 'Astana',
          country_name: 'Kazakhstan',
        }] : [{
          ror_id: '052bx8q98',
          name: 'Nazarbayev University',
          city: 'Astana',
          country_name: 'Kazakhstan',
        }],
      });
    }
    if (url.includes('/api/profiles/05jnvbc31/evidence')) {
      return Response.json({ found: false, answer: '', sources: [] });
    }
    return new Response(null, { status: 404 });
  };

  try {
    await withAtlasGrounding(
      {
        recommendations: [
          { id: 'nu-cs', university: 'Nazarbayev University' },
          { id: 'aitu-se', university: 'Astana IT University (AITU)' },
        ],
      },
      'contextual_chat',
      [{ role: 'user', text: 'Привет, как поступить в AITU?' }],
      'ru',
      {},
      'https://tysu.kz',
    );

    assert.equal(requests.length, 2);
    assert.equal(new URL(requests[0]).searchParams.get('q'), 'Astana IT University (AITU)');
    assert.match(requests[1], /\/api\/profiles\/05jnvbc31\/evidence/u);
    assert.ok(requests.every(url => !url.includes('Nazarbayev')));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('puts a redacted applicant question only in the bounded POST body', async () => {
  const originalFetch = globalThis.fetch;
  const requests: Array<{ url: string; init?: RequestInit }> = [];
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    requests.push({ url, init });
    if (url.includes('/api/search/suggest')) {
      return Response.json({ results: [{ ror_id: '052bx8q98', name: 'Nazarbayev University' }] });
    }
    return Response.json({ found: false, answer: '', sources: [] });
  };
  try {
    await withAtlasGrounding(
      { recommendations: [{ university: 'Nazarbayev University' }] },
      'contextual_chat',
      [{ role: 'user', text: 'My email is private@example.test. Is there a dormitory?' }],
      'en', {}, 'https://tysu.kz',
    );
    assert.equal(requests.length, 2);
    assert.ok(requests.every(item => !item.url.includes('private') && !item.url.includes('dormitory')));
    const evidence = requests[1];
    assert.equal(evidence.init?.method, 'POST');
    assert.equal(new URL(evidence.url).searchParams.has('q'), false);
    const body = JSON.parse(String(evidence.init?.body));
    assert.deepEqual(Object.keys(body), ['question']);
    assert.match(body.question, /\[redacted\].*dormitory/);
    assert.doesNotMatch(body.question, /private@example/);
    assert.ok(body.question.length <= 300);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('grounds only the focused institution for an elliptical follow-up', async () => {
  const originalFetch = globalThis.fetch;
  const requests: string[] = [];
  globalThis.fetch = async (input) => {
    const url = String(input);
    requests.push(url);
    if (url.includes('/api/search/suggest')) {
      return Response.json({
        results: [{
          ror_id: '05jnvbc31',
          name: 'Astana IT University',
          city: 'Astana',
          country_name: 'Kazakhstan',
        }],
      });
    }
    if (url.includes('/api/profiles/05jnvbc31/evidence')) {
      return Response.json({ found: false, answer: '', sources: [] });
    }
    return new Response(null, { status: 404 });
  };

  try {
    await withAtlasGrounding(
      {
        focusUniversityId: 'aitu-se',
        recommendations: [
          { id: 'nu-cs', university: 'Nazarbayev University' },
          { id: 'aitu-se', university: 'Astana IT University (AITU)' },
        ],
      },
      'contextual_chat',
      [{ role: 'user', text: 'А какие документы нужно подготовить?' }],
      'ru',
      {},
      'https://tysu.kz',
    );

    assert.equal(requests.length, 2);
    assert.equal(new URL(requests[0]).searchParams.get('q'), 'Astana IT University (AITU)');
    assert.match(requests[1], /\/api\/profiles\/05jnvbc31\/evidence/u);
    assert.ok(requests.every(url => !url.includes('Nazarbayev')));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('does not send applicant profile data to Atlas', async () => {
  const originalFetch = globalThis.fetch;
  const requests: string[] = [];
  globalThis.fetch = async (input) => {
    requests.push(String(input));
    return Response.json({ results: [] });
  };
  try {
    await withAtlasGrounding(
      {
        profile: { name: 'Private Applicant', gpa: 4.9 },
        recommendations: [{ university: 'Nazarbayev University' }],
      },
      'diagnostic_explanation',
      null,
      'en',
      {},
      'https://tysu.kz',
    );
    assert.equal(requests.length, 1);
    assert.doesNotMatch(requests[0], /Private|Applicant|4\.9/i);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('keeps focused Compass analysis independent from Atlas web lookups', async () => {
  const originalFetch = globalThis.fetch;
  let requested = false;
  globalThis.fetch = async () => {
    requested = true;
    return Response.json({ results: [] });
  };
  const context: SafeContext = {
    profile: { personalization: { personality: 'Big Five self-report data' } },
    recommendations: [{ university: 'Nazarbayev University' }],
  };
  try {
    const grounded = await withAtlasGrounding(
      context,
      'compass_analysis',
      [{ role: 'user', text: 'Review my Compass profile.' }],
      'en',
      {},
      'https://tysu.kz',
    );
    assert.equal(requested, false);
    assert.equal(grounded, context);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('prefers the public request origin over protected Vercel and local override URLs', async () => {
  const originalFetch = globalThis.fetch;
  const requests: string[] = [];
  const cookies: Array<string | null> = [];
  const internalHeaders: Array<string | null> = [];
  globalThis.fetch = async (input, init) => {
    requests.push(String(input));
    cookies.push(new Headers(init?.headers).get('cookie'));
    internalHeaders.push(new Headers(init?.headers).get('x-tysu-atlas-internal'));
    return Response.json({ results: [] });
  };
  try {
    await withAtlasGrounding(
      { recommendations: [{ university: 'Nazarbayev University' }] },
      'diagnostic_explanation',
      null,
      'en',
      {
        VERCEL: '1',
        VERCEL_ENV: 'production',
        VERCEL_URL: 'protected-deployment.vercel.app',
        TYSU_ATLAS_LOCAL_URL: 'http://127.0.0.1:8765',
        OPENAI_API_KEY: 'test-atlas-signing-secret',
      },
      'https://tysu.kz',
      '_vercel_jwt=preview-session',
      'private-supabase-user-id',
    );
    assert.equal(requests.length, 1);
    assert.ok(requests[0].startsWith('https://tysu.kz/api/'));
    assert.equal(cookies[0], '_vercel_jwt=preview-session');
    assert.match(internalHeaders[0] || '', /^v1:\d+:[a-f\d]{32}:[a-f\d]{64}$/);
    assert.doesNotMatch(internalHeaders[0] || '', /private-supabase-user-id/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
