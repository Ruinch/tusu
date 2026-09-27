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

type Action = 'contextual_chat' | 'comparison_verdict' | 'diagnostic_explanation' | 'document_review' | 'profile_intake' | 'comparison_research';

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
  if (action === 'contextual_chat' || action === 'comparison_verdict') {
    return {
      version: 1,
      language: 'en',
      action,
      messages: [{ role: 'user', text: 'How should I choose a university?' }],
      context: action === 'comparison_verdict'
        ? { profile: validProfile, recommendations: [{ id: 'nu-cs' }, { id: 'aitu-se' }] }
        : {},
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
  if (action === 'comparison_research') {
    return {
      version: 1,
      language: 'en',
      action,
      context: {
        profile: validProfile,
        recommendations: [{ id: 'nu-cs' }],
      },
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
  requestBodyOverride: Record<string, unknown> = requestBody(action),
) {
  const originalFetch = globalThis.fetch;
  const originalConsoleError = console.error;
  const originalConsoleWarn = console.warn;
  const logs: unknown[][] = [];
  const warnings: unknown[][] = [];
  let openAIPayload: Record<string, unknown> | undefined;
  console.error = (...values: unknown[]) => { logs.push(values); };
  console.warn = (...values: unknown[]) => { warnings.push(values); };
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
      body: JSON.stringify(requestBodyOverride),
    }), {
      SUPABASE_URL: 'https://project.supabase.co',
      SUPABASE_ANON_KEY: 'public-test-key',
      OPENAI_API_KEY: 'private-test-key',
    });
    const body = await response.json() as Record<string, unknown>;
    assert.ok(openAIPayload, 'the request must reach OpenAI');
    return { response, body, openAIPayload, logs, warnings };
  } finally {
    globalThis.fetch = originalFetch;
    console.error = originalConsoleError;
    console.warn = originalConsoleWarn;
  }
}

test('keeps the fixed Luna-none Responses API contract', async () => {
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
  assert.equal(result.openAIPayload.max_output_tokens, 1_200);
  assert.match(String(result.openAIPayload.safety_identifier), /^chach_[a-f\d]{58}$/u);
  assert.deepEqual(result.openAIPayload.text, { verbosity: 'low' });
  assert.match(String(result.openAIPayload.instructions), /finish the entire response within the available output budget/u);
  assert.match(String(result.openAIPayload.instructions), /For a roadmap review/u);
  assert.equal(result.logs.length, 0);
  assert.equal(result.warnings.length, 0);
});

test('researches comparison gaps with Luna-none web search and returns only provider-backed links', async () => {
  const sourceUrl = 'https://nu.edu.kz/admissions/fees';
  const fields = {
    tuition: { basis: 'web_source', value: 'Published fee reference for the latest cycle', sourceUrl, sourceYear: 2026 },
    funding: { basis: 'forecast', value: 'Funding competition must be checked for the target cycle', sourceUrl: null, sourceYear: null },
    livingCost: { basis: 'forecast', value: 'Use a broad planning range until a current source is published', sourceUrl: null, sourceYear: null },
    requirements: { basis: 'forecast', value: 'Requirements can change by intake and route', sourceUrl: null, sourceYear: null },
    deadline: { basis: 'forecast', value: 'Expected application window; verify before applying', sourceUrl: null, sourceYear: null },
  };
  const result = await invoke('comparison_research', () => Response.json({
    status: 'completed',
    output: [
      {
        type: 'web_search_call',
        action: { sources: [{ title: 'NU admissions fees', url: sourceUrl }] },
      },
      {
        type: 'message',
        content: [{
          type: 'output_text',
          text: JSON.stringify({ universities: [{ id: 'nu-cs', ...fields }] }),
        }],
      },
    ],
  }));

  assert.equal(result.response.status, 200);
  assert.equal(result.openAIPayload.model, 'gpt-6-luna');
  assert.deepEqual(result.openAIPayload.reasoning, { effort: 'none' });
  assert.equal(result.openAIPayload.store, false);
  assert.equal('max_output_tokens' in result.openAIPayload, false);
  assert.equal(result.openAIPayload.tool_choice, 'required');
  assert.deepEqual(result.openAIPayload.include, ['web_search_call.action.sources']);
  assert.equal((result.openAIPayload.tools as Array<Record<string, unknown>>)[0]?.type, 'web_search');
  assert.equal((result.openAIPayload.tools as Array<Record<string, unknown>>)[0]?.search_context_size, 'low');
  assert.equal(
    ((result.openAIPayload.text as Record<string, unknown>).format as Record<string, unknown>).name,
    'comparison_research',
  );
  const research = result.body.comparisonResearch as Array<Record<string, unknown>>;
  const tuition = research[0]?.tuition as Record<string, unknown>;
  assert.equal(tuition.sourceUrl, sourceUrl);
  assert.equal(tuition.sourceTitle, 'NU admissions fees');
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
      assert.equal('max_output_tokens' in result.openAIPayload, false);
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
  assert.equal('max_output_tokens' in result.openAIPayload, false);
  assert.deepEqual(result.openAIPayload.text, { verbosity: 'low' });
  const safeLog = result.logs.at(-1)?.[1] as Record<string, unknown>;
  assert.equal(safeLog.providerRequestId, 'req_bad_request');
});

test('uses the grounded diagnostic when a provider-side output limit still interrupts a focused analysis', async () => {
  const result = await invoke('diagnostic_explanation', () => Response.json({
    status: 'incomplete',
    incomplete_details: { reason: 'max_output_tokens' },
    output: [{
      type: 'message',
      content: [{ type: 'output_text', text: 'Partial diagnostic answer.' }],
    }],
  }, { headers: { 'x-request-id': 'req_output_limit' } }));

  assert.equal(result.response.status, 200);
  assert.equal(result.body.groundingFallback, true);
  assert.equal(result.body.partial, true);
  assert.equal(result.body.incompleteReason, 'max_output_tokens');
  assert.match(String(result.body.text), /planning review/iu);
  assert.match(String(result.body.text), /what currently limits the route/iu);
  assert.match(String(result.body.text), /recommended strategy/iu);
  assert.equal('max_output_tokens' in result.openAIPayload, false);
  assert.equal(result.openAIPayload.model, 'gpt-6-luna');
  assert.deepEqual(result.openAIPayload.reasoning, { effort: 'none' });
  assert.equal(result.openAIPayload.store, false);
  assert.deepEqual(result.openAIPayload.text, { verbosity: 'low' });
  assert.equal(result.logs.length, 0);
});

test('returns a validated, clearly marked contextual partial without a second model call', async () => {
  let openAICalls = 0;
  const partialText = 'Your roadmap is incomplete. Start with the closest unfinished task and finish it before moving on. Keep the next step small, clear, and easy to verify.';
  const result = await invoke('contextual_chat', () => {
    openAICalls += 1;
    return Response.json({
      status: 'incomplete',
      incomplete_details: { reason: 'max_output_tokens' },
      output: [{
        type: 'message',
        content: [{ type: 'output_text', text: partialText }],
      }],
    }, { headers: { 'x-request-id': 'req_safe_partial' } });
  }, {
    version: 1,
    language: 'ru',
    action: 'contextual_chat',
    messages: [{
      role: 'user',
      text: 'Review my admissions roadmap and explain the most important unfinished work.',
    }],
    context: { roadmap: [] },
  });

  assert.equal(result.response.status, 200);
  assert.equal(result.body.partial, true);
  assert.equal(result.body.incompleteReason, 'max_output_tokens');
  assert.equal(result.body.text, `${partialText}\n\nThis answer was shortened by the response limit. Ask a narrower follow-up if you need more detail.`);
  assert.equal(openAICalls, 1);
  assert.equal(result.openAIPayload.max_output_tokens, 1_200);
  assert.equal(result.openAIPayload.model, 'gpt-6-luna');
  assert.deepEqual(result.openAIPayload.reasoning, { effort: 'none' });
  assert.deepEqual(result.openAIPayload.text, { verbosity: 'low' });
  assert.equal(result.openAIPayload.store, false);
  assert.equal(result.logs.length, 0);
  assert.equal(result.warnings.length, 1);
  const safeWarning = result.warnings[0]?.[1] as Record<string, unknown>;
  assert.equal(safeWarning.providerRequestId, 'req_safe_partial');
  assert.equal(JSON.stringify(safeWarning).includes(partialText), false);
});

test('matches a safe partial note to the response language rather than the interface locale', async (context) => {
  const cases = [
    {
      name: 'English response containing the name Jane',
      language: 'ru',
      userText: 'Please review my application roadmap.',
      partialText: 'Jane reviewed the roadmap with you. Start with the nearest unfinished application task, verify the available source, and complete that task before moving forward.',
      note: 'This answer was shortened by the response limit.',
    },
    {
      name: 'Russian response in an English interface',
      language: 'en',
      userText: 'Разбери мой план поступления и подскажи, с чего начать.',
      partialText: 'В вашем плане есть незавершённые задачи. Начните с ближайшего обязательного шага, затем проверьте результат и только после этого переходите к следующей задаче.',
      note: 'Ответ сокращён из-за лимита длины.',
    },
    {
      name: 'Kazakh response in a Russian interface',
      language: 'ru',
      userText: 'Түсу жоспарымды талдап, неден бастау керегін айтшы.',
      partialText: 'Жоспарыңызда аяқталмаған міндеттер бар. Ең жақын міндетті қадамнан бастаңыз, нәтижесін тексеріңіз және содан кейін ғана келесі тапсырмаға өтіңіз.',
      note: 'Жауап ұзындық шегіне байланысты қысқартылды.',
    },
    {
      name: 'Kazakh Latin response in a Russian interface',
      language: 'ru',
      userText: 'Qazaqstanda universitetke qalai tusuge bolady?',
      partialText: 'Qazaqstanda universitetke qalai tusuge bolady degen suraqty josparmen qarastyrynyz. Aldymen qajet qujattardy anyqtap, sodan keyin ar tapsyrmany retteimen oryndanyz.',
      note: 'Жауап ұзындық шегіне байланысты қысқартылды.',
    },
  ] as const;

  for (const item of cases) {
    await context.test(item.name, async () => {
      const result = await invoke('contextual_chat', () => Response.json({
        status: 'incomplete',
        incomplete_details: { reason: 'max_output_tokens' },
        output: [{ type: 'message', content: [{ type: 'output_text', text: item.partialText }] }],
      }), {
        version: 1,
        language: item.language,
        action: 'contextual_chat',
        messages: [{ role: 'user', text: item.userText }],
        context: { roadmap: [] },
      });

      assert.equal(result.response.status, 200);
      assert.equal(result.body.partial, true);
      assert.match(String(result.body.text), new RegExp(item.note, 'u'));
    });
  }
});

test('does not expose an unsafe or visibly unfinished contextual partial', async (context) => {
  await context.test('unsupported numeric claim', async () => {
    const result = await invoke('contextual_chat', () => Response.json({
      status: 'incomplete',
      incomplete_details: { reason: 'max_output_tokens' },
      output: [{
        type: 'message',
        content: [{
          type: 'output_text',
          text: 'Your roadmap is generally useful, but Example University requires an unsupported score of 9.9 before you can continue with the application.',
        }],
      }],
    }));

    assert.equal(result.response.status, 502);
    assert.equal(result.body.code, 'output_limit_reached');
    assert.equal(result.body.retryable, false);
    assert.equal(result.warnings.length, 0);
  });

  await context.test('unfinished sentence', async () => {
    const result = await invoke('contextual_chat', () => Response.json({
      status: 'incomplete',
      incomplete_details: { reason: 'max_output_tokens' },
      output: [{
        type: 'message',
        content: [{
          type: 'output_text',
          text: 'Your roadmap has useful unfinished work. Start with the nearest incomplete task, verify its requirements, and then continue by',
        }],
      }],
    }));

    assert.equal(result.response.status, 502);
    assert.equal(result.body.code, 'output_limit_reached');
    assert.equal(result.body.retryable, false);
    assert.equal(result.warnings.length, 0);
  });

  await context.test('trailing ellipsis', async () => {
    const result = await invoke('contextual_chat', () => Response.json({
      status: 'incomplete',
      incomplete_details: { reason: 'max_output_tokens' },
      output: [{
        type: 'message',
        content: [{
          type: 'output_text',
          text: 'Your roadmap has useful unfinished work. Start with the nearest incomplete task, verify its requirements, and then continue with the next step...',
        }],
      }],
    }));

    assert.equal(result.response.status, 502);
    assert.equal(result.body.code, 'output_limit_reached');
    assert.equal(result.body.retryable, false);
    assert.equal(result.warnings.length, 0);
  });
});

test('accepts an uncapped focused comparison verdict built from the server planning index', async () => {
  const result = await invoke('comparison_verdict', (payload) => {
    const input = payload.input as Array<{ content?: unknown }>;
    const contextMessage = String(input[0]?.content ?? '');
    const serialized = contextMessage.match(/<context_json>\n([\s\S]+)\n<\/context_json>/u)?.[1] ?? '{}';
    const grounded = JSON.parse(serialized) as {
      profile?: { targetYear?: number };
      recommendations?: Array<Record<string, unknown>>;
    };
    const recommendation = grounded.recommendations?.[0] ?? {};
    const university = String(recommendation.university ?? 'Selected university');
    const score = Number(recommendation.planningFitIndex ?? recommendation.matchIndex);
    const targetYear = Number(grounded.profile?.targetYear);
    return Response.json({
      status: 'completed',
      output: [{
        type: 'message',
        content: [{
          type: 'output_text',
          text: `${university}: внутренний индекс соответствия — ${score}; это не вероятность поступления.\nПо финансированию нет проверенных данных для целевого цикла ${targetYear}.\nЭтот вердикт не предсказывает поступление.`,
        }],
      }],
    });
  }, {
    version: 1,
    language: 'ru',
    action: 'comparison_verdict',
    messages: [{
      role: 'user',
      text: 'Сравни варианты и дай ненумерованный практический порядок выбора.',
    }],
    context: {
      profile: validProfile,
      recommendations: [{ id: 'nu-cs' }, { id: 'aitu-se' }],
    },
  });

  assert.equal(result.response.status, 200);
  assert.equal('max_output_tokens' in result.openAIPayload, false);
  assert.match(String(result.body.text), /внутренний индекс соответствия/u);
  assert.equal(result.warnings.length, 0);
});

test('accepts the built-in roadmap structure end to end', async () => {
  const result = await invoke('contextual_chat', () => Response.json({
    status: 'completed',
    output: [{
      type: 'message',
      content: [{
        type: 'output_text',
        text: 'Главный вывод: сосредоточьтесь на 3 незавершённых задачах.\n- Проверить документы.\n- Уточнить источники.\n- Закрыть ближайший шаг.\nДень 1: начните с документов.\nДень 4: проверьте результат.\nДень 7: обновите roadmap.',
      }],
    }],
  }), {
    version: 1,
    language: 'ru',
    action: 'contextual_chat',
    messages: [{
      role: 'user',
      text: 'Назови 3 важные незакрытые задачи и предложи конкретный план на ближайшие 7 дней.',
    }],
    context: {
      profile: validProfile,
      recommendations: [{ id: 'nu-cs' }, { id: 'aitu-se' }],
      roadmap: [{ id: 'verify-cycle-nu-cs', relatedUniversityId: 'nu-cs', isCompleted: false }],
    },
  });

  assert.equal(result.response.status, 200);
  assert.match(String(result.body.text), /День 7/u);
  assert.equal(result.warnings.length, 0);
});

test('replaces an invented programme requirement with a grounded fallback', async () => {
  const result = await invoke('contextual_chat', () => Response.json({
    status: 'completed',
    output: [{
      type: 'message',
      content: [{
        type: 'output_text',
        text: 'Nazarbayev University (NU) requires IELTS 9.9.',
      }],
    }],
  }), {
    version: 1,
    language: 'en',
    action: 'contextual_chat',
    messages: [{ role: 'user', text: 'Compare my options.' }],
    context: {
      profile: validProfile,
      recommendations: [{ id: 'nu-cs' }, { id: 'aitu-se' }],
    },
  });

  assert.equal(result.response.status, 200);
  assert.equal(result.body.groundingFallback, true);
  assert.doesNotMatch(String(result.body.text), /IELTS\s+9[.,]9/u);
  assert.match(String(result.body.text), /verify|official sources/iu);
  assert.equal(result.warnings.length, 1);
});

test('accepts applicant and target-cycle values beside a named university end to end', async () => {
  const result = await invoke('contextual_chat', () => Response.json({
    status: 'completed',
    output: [{
      type: 'message',
      content: [{
        type: 'output_text',
        text: 'С вашими 130 баллами AITU можно рассматривать как вариант для проверки. Для поступления в 2028 году сверьте актуальные условия в официальном источнике.',
      }],
    }],
  }), {
    version: 1,
    language: 'ru',
    action: 'contextual_chat',
    messages: [{ role: 'user', text: 'Куда поступить в AITU с баллами 130?' }],
    context: {
      profile: validProfile,
      recommendations: [{ id: 'aitu-se' }],
    },
  });

  assert.equal(result.response.status, 200);
  assert.equal(result.body.groundingFallback, undefined);
  assert.match(String(result.body.text), /130/u);
  assert.equal(result.warnings.length, 0);
});

test('returns a localized safe fallback without another model call', async () => {
  const cases = [
    { language: 'ru', expected: /официальным источникам/u },
    { language: 'kk', expected: /ресми дереккөздерден/u },
    { language: 'en', expected: /official sources/u },
  ] as const;
  for (const { language, expected } of cases) {
    let modelCalls = 0;
    const result = await invoke('contextual_chat', () => {
      modelCalls += 1;
      return Response.json({
        status: 'completed',
        output: [{
          type: 'message',
          content: [{ type: 'output_text', text: 'AITU requires IELTS 9.9.' }],
        }],
      });
    }, {
      version: 1,
      language,
      action: 'contextual_chat',
      messages: [{ role: 'user', text: language === 'en' ? 'Tell me about AITU.' : language === 'kk' ? 'AITU туралы айт.' : 'Расскажи про AITU.' }],
      context: {
        profile: validProfile,
        recommendations: [{ id: 'aitu-se' }],
      },
    });

    assert.equal(result.response.status, 200);
    assert.equal(result.body.groundingFallback, true);
    assert.match(String(result.body.text), expected);
    assert.doesNotMatch(String(result.body.text), /9[.,]9/u);
    assert.doesNotMatch(
      String(result.body.text),
      /Указанный вами показатель|Сіз көрсеткен мән|value you supplied/iu,
    );
    assert.equal(modelCalls, 1);
  }
});

test('matches fallback language to the latest message instead of the interface locale', async () => {
  for (const testCase of [
    { language: 'ru', message: 'Tell me about AITU.', expected: /official sources/u },
    { language: 'en', message: 'Расскажи про AITU.', expected: /официальным источникам/u },
    { language: 'ru', message: 'AITU туралы айт.', expected: /ресми дереккөздерден/u },
  ] as const) {
    const result = await invoke('contextual_chat', () => Response.json({
      status: 'completed',
      output: [{
        type: 'message',
        content: [{ type: 'output_text', text: 'AITU requires IELTS 9.9.' }],
      }],
    }), {
      version: 1,
      language: testCase.language,
      action: 'contextual_chat',
      messages: [{ role: 'user', text: testCase.message }],
      context: {
        profile: validProfile,
        recommendations: [{ id: 'aitu-se' }],
      },
    });

    assert.equal(result.response.status, 200);
    assert.equal(result.body.groundingFallback, true);
    assert.match(String(result.body.text), testCase.expected);
  }
});

test('returns unfinished roadmap tasks when an advisory number is not grounded', async () => {
  const result = await invoke('contextual_chat', () => Response.json({
    status: 'completed',
    output: [{
      type: 'message',
      content: [{
        type: 'output_text',
        text: 'План: выделяйте по 30 минут на каждую задачу.',
      }],
    }],
  }), {
    version: 1,
    language: 'ru',
    action: 'contextual_chat',
    messages: [{
      role: 'user',
      text: 'Назови 3 важные незакрытые задачи и предложи конкретный план на ближайшие 7 дней.',
    }],
    context: {
      profile: validProfile,
      recommendations: [{ id: 'nu-cs' }, { id: 'aitu-se' }],
      roadmap: [{ id: 'verify-cycle-nu-cs', relatedUniversityId: 'nu-cs', isCompleted: false }],
    },
  });

  assert.equal(result.response.status, 200);
  assert.equal(result.body.groundingFallback, true);
  assert.match(String(result.body.text), /незакрытых задачах/u);
  assert.doesNotMatch(String(result.body.text), /30/u);
  assert.equal(result.warnings.length, 1);
});
