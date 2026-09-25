import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';

// Production imports use emitted `.js` specifiers. The repository tests run
// TypeScript directly, so resolve those specifiers to their source `.ts` files
// only inside this test worker.
const sourceResolver = `
import { access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('.') && specifier.endsWith('.js') && context.parentURL?.startsWith('file:')) {
    const candidate = new URL(specifier.slice(0, -3) + '.ts', context.parentURL);
    try {
      await access(fileURLToPath(candidate));
      return { url: candidate.href, shortCircuit: true };
    } catch {}
  }
  return nextResolve(specifier, context);
}`;
register(`data:text/javascript,${encodeURIComponent(sourceResolver)}`, import.meta.url);

const [{ handleChachRequest }, { PRIVACY_POLICY_VERSION }] = await Promise.all([
  import('./chach.ts'),
  import('../src/config/privacyConstants.ts'),
]);

type Action = 'contextual_chat' | 'diagnostic_explanation' | 'document_review' | 'profile_intake';

const validProfile = {
  name: 'Test Applicant',
  level: 'grade_11',
  targetYear: 2028,
  fields: ['cs_it'],
  gpa: 4.5,
  gpaScale: '5.0',
  targetCountries: ['kz'],
  admissionScope: 'kz',
  entCombination: 'math_informatics',
  budget: 'grant_only',
  ielts: null,
  sat: null,
  ent: null,
  toefl: null,
  duolingo: null,
  additionalExams: {},
  olympiadLevel: 'none',
  hasVolunteeringOrProjects: false,
  notes: '',
};

function requestBody(action: Action) {
  if (action === 'contextual_chat') {
    return {
      version: 1,
      language: 'en',
      action,
      messages: [{ role: 'user', text: 'How should I choose a university?' }],
      context: {},
    };
  }
  if (action === 'diagnostic_explanation') {
    return {
      version: 1,
      language: 'en',
      action,
      context: { profile: validProfile },
    };
  }
  if (action === 'document_review') {
    return {
      version: 1,
      language: 'en',
      action,
      context: {},
      document: { type: 'cv', text: 'Applicant-authored CV draft for review.' },
    };
  }
  return {
    version: 1,
    language: 'en',
    action,
    messages: [{ role: 'user', text: 'I am in grade eleven.' }],
    context: {},
  };
}

let userSequence = 0;

async function invoke(
  action: Action,
  openAIResponse: (payload: Record<string, unknown>) => Response,
) {
  const originalFetch = globalThis.fetch;
  const originalConsoleError = console.error;
  const logs: unknown[][] = [];
  let openAIPayload: Record<string, unknown> | undefined;
  console.error = (...values: unknown[]) => { logs.push(values); };
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    if (url === 'https://project.supabase.co/auth/v1/user') {
      return Response.json({
        id: `test-user-${userSequence += 1}`,
        user_metadata: {
          privacy_policy_version: PRIVACY_POLICY_VERSION,
          privacy_accepted_at: new Date().toISOString(),
        },
      });
    }
    if (url === 'https://api.openai.com/v1/responses') {
      openAIPayload = JSON.parse(String(init?.body)) as Record<string, unknown>;
      return openAIResponse(openAIPayload);
    }
    if (url.startsWith('https://tysu.test/api/')) {
      return Response.json({ results: [] });
    }
    throw new Error(`Unexpected test URL: ${url}`);
  };

  try {
    const response = await handleChachRequest(new Request('https://tysu.test/api/chach', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer test-session-token',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody(action)),
    }), {
      SUPABASE_URL: 'https://project.supabase.co',
      SUPABASE_ANON_KEY: 'public-test-key',
      OPENAI_API_KEY: 'private-test-key',
    });
    const body = await response.json() as Record<string, unknown>;
    assert.ok(openAIPayload, 'the request must reach OpenAI');
    return { response, body, openAIPayload, logs };
  } finally {
    globalThis.fetch = originalFetch;
    console.error = originalConsoleError;
  }
}

test('keeps the fixed low-cost Responses API contract', async () => {
  const result = await invoke('contextual_chat', () => Response.json({
    status: 'completed',
    output: [{
      type: 'message',
      content: [{ type: 'output_text', text: 'I can help with university applications.' }],
    }],
  }, { headers: { 'x-request-id': 'req_success_contract' } }));

  assert.equal(result.response.status, 200);
  assert.equal(result.body.text, 'I can help with university applications.');
  assert.equal(result.openAIPayload.model, 'gpt-6-luna');
  assert.deepEqual(result.openAIPayload.reasoning, { effort: 'none' });
  assert.equal(result.openAIPayload.store, false);
  assert.equal(result.openAIPayload.max_output_tokens, 500);
  assert.match(String(result.openAIPayload.safety_identifier), /^chach_[a-f\d]{58}$/u);
  assert.deepEqual(result.openAIPayload.text, { verbosity: 'low' });
  assert.equal(result.logs.length, 0);
});

test('maps current and legacy quota errors to a stable non-retryable code', async (context) => {
  const quotaErrors = [
    { code: 'credit_balance_exhausted', type: 'insufficient_quota' },
    { code: 'organization_spend_limit_exceeded', type: 'insufficient_quota' },
    { code: 'project_spend_limit_exceeded', type: 'insufficient_quota' },
    { code: 'organization_usage_limit_exceeded', type: 'insufficient_quota' },
    { type: 'insufficient_quota' },
  ];
  for (const [index, error] of quotaErrors.entries()) {
    await context.test(error.code ?? error.type, async () => {
      const result = await invoke('profile_intake', () => Response.json(
        { error },
        {
          status: 429,
          headers: {
            'Retry-After': '120',
            'x-request-id': `req_quota_${index}`,
          },
        },
      ));
      assert.equal(result.response.status, 502);
      assert.equal(result.response.headers.get('Retry-After'), null);
      assert.equal(result.body.code, 'provider_quota_exhausted');
      assert.equal(result.body.retryable, false);
      assert.equal(result.body.providerStatus, 429);
      assert.equal(result.body.providerCode, error.code ?? error.type);
      assert.equal(result.body.providerRequestId, undefined);
      assert.equal(result.openAIPayload.max_output_tokens, 900);
      assert.deepEqual(
        (result.openAIPayload.text as Record<string, unknown>).verbosity,
        'low',
      );
      assert.equal(
        ((result.openAIPayload.text as Record<string, unknown>).format as Record<string, unknown>).type,
        'json_schema',
      );
      const safeLog = result.logs.at(-1)?.[1] as Record<string, unknown>;
      assert.equal(safeLog.code, 'provider_quota_exhausted');
      assert.equal(safeLog.providerRequestId, `req_quota_${index}`);
      assert.equal(JSON.stringify(safeLog).includes('private-test-key'), false);
      assert.equal(JSON.stringify(safeLog).includes('grade eleven'), false);
    });
  }
});

test('keeps true rate and ramp limits retryable and sanitizes Retry-After', async () => {
  const result = await invoke('profile_intake', () => Response.json({
    error: { type: 'rate_limit_error', code: 'slow_down' },
  }, {
    status: 429,
    headers: { 'Retry-After': '2.2', 'x-request-id': 'req_rate_limit' },
  }));

  assert.equal(result.response.status, 429);
  assert.equal(result.response.headers.get('Retry-After'), '3');
  assert.equal(result.body.code, 'rate_limited');
  assert.equal(result.body.retryable, true);
  assert.equal(result.body.providerCode, 'slow_down');
  assert.equal(result.body.providerRequestId, undefined);
  const safeLog = result.logs.at(-1)?.[1] as Record<string, unknown>;
  assert.equal(safeLog.providerRequestId, 'req_rate_limit');
});

test('preserves provider diagnostics for a non-retryable OpenAI 400', async () => {
  const result = await invoke('document_review', () => Response.json({
    error: { type: 'invalid_request_error', code: 'invalid_request_error' },
  }, {
    status: 400,
    headers: { 'x-request-id': 'req_bad_request' },
  }));

  assert.equal(result.response.status, 502);
  assert.equal(result.body.code, 'provider_error');
  assert.equal(result.body.retryable, false);
  assert.equal(result.body.providerStatus, 400);
  assert.equal(result.body.providerCode, 'invalid_request_error');
  assert.equal(result.body.providerRequestId, undefined);
  assert.equal(result.openAIPayload.max_output_tokens, 800);
  assert.deepEqual(result.openAIPayload.text, { verbosity: 'low' });
  const safeLog = result.logs.at(-1)?.[1] as Record<string, unknown>;
  assert.equal(safeLog.providerRequestId, 'req_bad_request');
});

test('reports max-output incompletes distinctly and gives diagnostics enough room', async () => {
  const result = await invoke('diagnostic_explanation', () => Response.json({
    status: 'incomplete',
    incomplete_details: { reason: 'max_output_tokens' },
    output: [{
      type: 'message',
      content: [{ type: 'output_text', text: 'Partial diagnostic answer.' }],
    }],
  }, { headers: { 'x-request-id': 'req_output_limit' } }));

  assert.equal(result.response.status, 502);
  assert.equal(result.body.code, 'output_limit_reached');
  assert.equal(result.body.retryable, false);
  assert.equal(result.body.providerStatus, 200);
  assert.equal(result.body.providerCode, 'max_output_tokens');
  assert.equal(result.body.providerRequestId, undefined);
  assert.equal(result.openAIPayload.max_output_tokens, 900);
  assert.equal(result.openAIPayload.model, 'gpt-6-luna');
  assert.deepEqual(result.openAIPayload.reasoning, { effort: 'none' });
  assert.equal(result.openAIPayload.store, false);
  assert.deepEqual(result.openAIPayload.text, { verbosity: 'low' });
  const safeLog = result.logs.at(-1)?.[1] as Record<string, unknown>;
  assert.equal(safeLog.providerRequestId, 'req_output_limit');
});
