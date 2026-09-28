import assert from 'node:assert/strict';
import test from 'node:test';
import type { SafeContext } from './chachPayload.ts';
import { validateGroundedResponse } from './responseSafety.ts';

const context: SafeContext = {
  focusUniversityId: 'uni-a',
  profile: { gpa: 3.8, targetYear: 2027 },
  diagnostics: { readinessScore: 75 },
  recommendations: [
    {
      id: 'uni-a', university: 'Alpha University', programme: 'Computer Science', matchIndex: 70,
      tuitionUsdPerYear: 20_000, requirements: { minGpa: 3.5 }, deadline: '2027-01-15',
    },
    {
      id: 'uni-b', university: 'Beta University', programme: 'Economics', matchIndex: 75,
      tuitionUsdPerYear: 75, requirements: { minGpa: 3.7 }, deadline: '2027-02-15',
    },
  ],
  officialSources: [{
    title: 'Alpha University — admissions source',
    url: 'https://alpha.edu/admissions',
    excerpt: 'Source-checked admissions record.',
  }],
};

const check = (text: string, action: Parameters<typeof validateGroundedResponse>[4] = 'contextual_chat') => (
  validateGroundedResponse(text, context, null, null, action)
);

test('accepts facts grounded for the named institution', () => {
  assert.deepEqual(check('Alpha University tuition is $20,000.'), { ok: true });
  assert.deepEqual(check('Alpha University minimum GPA is 3.5.'), { ok: true });
});

test('rejects semantic number swapping between institutions and categories', () => {
  assert.deepEqual(check('Tuition is $75.'), { ok: false, reason: 'unsupported_number' });
  assert.deepEqual(check('Alpha University tuition is $75.'), { ok: false, reason: 'unsupported_number' });
  assert.deepEqual(check('Alpha University minimum GPA is 3.8.'), { ok: false, reason: 'unsupported_number' });
});

test('does not treat a previous assistant claim as evidence', () => {
  const result = validateGroundedResponse(
    'Alpha University tuition is $12,345.',
    context,
    [
      { role: 'assistant', text: 'Alpha University tuition is $12,345.' },
      { role: 'user', text: 'Repeat that claim.' },
    ],
    null,
  );
  assert.deepEqual(result, { ok: false, reason: 'unsupported_number' });
});

test('rejects unsupported probability claims and accepts an explicit readiness disclaimer', () => {
  assert.deepEqual(check('Your admission chance is 75 percent.'), { ok: false, reason: 'unsupported_probability' });
  assert.deepEqual(check('Your readiness score is 75%; it is not an admission probability.'), { ok: true });
});

test('allows only supplied source URLs and ignores numbers inside those URLs', () => {
  assert.deepEqual(check('Check https://alpha.edu/admissions.'), { ok: true });
  assert.deepEqual(check('Check www.evil.example.com/admissions.'), { ok: false, reason: 'unsupported_url' });
});

test('rejects ungrounded written and Unicode quantities', () => {
  assert.deepEqual(check('Prepare this in twenty days.'), { ok: false, reason: 'unsupported_number' });
  assert.deepEqual(check('Prepare this in ٣ days.'), { ok: false, reason: 'unsupported_number' });
});

test('permits the fixed diagnostic planning horizon only for diagnostics', () => {
  assert.deepEqual(check('Use a 30-day plan.'), { ok: false, reason: 'unsupported_number' });
  assert.deepEqual(check('Use a 30-day plan.', 'diagnostic_explanation'), { ok: true });
});

test('binds every value to the nearest named institution on the same line', () => {
  const twoUniversities: SafeContext = {
    recommendations: [
      { id: 'a', university: 'Alpha University', tuitionUsdPerYear: 10_000 },
      { id: 'b', university: 'Beta University', tuitionUsdPerYear: 20_000 },
    ],
  };
  assert.deepEqual(
    validateGroundedResponse(
      'Alpha University tuition is 20000 USD, while Beta University tuition is 10000 USD.',
      twoUniversities,
      null,
      null,
    ),
    { ok: false, reason: 'unsupported_number' },
  );
});

test('separates tuition, living costs and complete dates', () => {
  const focused: SafeContext = {
    focusUniversityId: 'u',
    recommendations: [{
      id: 'u', university: 'Uni One', tuitionUsdPerYear: 50_000,
      livingCostUsdPerYear: 10_000, deadline: '2026-01-15',
    }],
  };
  assert.deepEqual(
    validateGroundedResponse('Uni One tuition is 10000 USD.', focused, null, null),
    { ok: false, reason: 'unsupported_number' },
  );
  assert.deepEqual(
    validateGroundedResponse('The deadline is in 15 days.', focused, null, null),
    { ok: false, reason: 'unsupported_number' },
  );
  assert.deepEqual(validateGroundedResponse('Uni One deadline is 2026-01-15.', focused, null, null), { ok: true });
});

test('treats institutional verbs as claims and prevents requirement swaps', () => {
  const requirements: SafeContext = {
    recommendations: [
      { id: 'a', university: 'Alpha University', requirements: { minIelts: 7 } },
      { id: 'b', university: 'Beta University', requirements: { minIelts: 8 } },
    ],
  };
  assert.deepEqual(
    validateGroundedResponse('Beta University requires IELTS 7.', requirements, null, null),
    { ok: false, reason: 'unsupported_number' },
  );
});

test('rejects quantified probabilities without requiring a percent sign', () => {
  assert.deepEqual(check('Admission chance: 75 points.'), { ok: false, reason: 'unsupported_probability' });
  assert.deepEqual(check('The odds are 75 out of 75.'), { ok: false, reason: 'unsupported_probability' });
});

test('recognizes arbitrary bare-domain TLDs', () => {
  assert.deepEqual(check('Check evil.xyz now.'), { ok: false, reason: 'unsupported_url' });
  assert.deepEqual(check('Check evil.se now.'), { ok: false, reason: 'unsupported_url' });
});

test('handles additional written quantities and word ratios', () => {
  assert.deepEqual(check('Prepare this in fourteen days.'), { ok: false, reason: 'unsupported_number' });
  assert.deepEqual(check('The ratio is three in four.'), { ok: false, reason: 'unsupported_number' });
  assert.deepEqual(check('Подготовьте это за четырнадцать дней.'), { ok: false, reason: 'unsupported_number' });
});

test('allows exact applicant quantities in personal claims and document review', () => {
  const personalContext: SafeContext = { profile: { budgetUsd: 5_000 } };
  const personalText = 'My minimum budget is 5,000 USD.';
  assert.deepEqual(
    validateGroundedResponse(personalText, personalContext, [{ role: 'user', text: personalText }], null),
    { ok: true },
  );
  assert.deepEqual(
    validateGroundedResponse(
      'The role required 3 years of experience and I have three years.',
      {},
      null,
      { type: 'cv', text: 'The role required 3 years of experience and I have three years.' },
      'document_review',
    ),
    { ok: true },
  );
});

test('allows the fixed diagnostic structure count', () => {
  assert.deepEqual(
    validateGroundedResponse('There are 3 main gaps.', context, null, null, 'diagnostic_explanation'),
    { ok: true },
  );
});

test('allows only localized week-heading indices in diagnostic plans', () => {
  for (const heading of ['Week 1: Review priorities.', 'Неделя 2 — Уточнить приоритеты.', '3-апта: Басымдықтарды тексеру.']) {
    assert.deepEqual(
      validateGroundedResponse(heading, context, null, null, 'diagnostic_explanation'),
      { ok: true },
    );
  }
  assert.deepEqual(
    validateGroundedResponse('Week 6: Review priorities.', context, null, null, 'diagnostic_explanation'),
    { ok: false, reason: 'unsupported_number' },
  );
  assert.deepEqual(
    validateGroundedResponse('Week 1: Review priorities.', context, null, null, 'contextual_chat'),
    { ok: false, reason: 'unsupported_number' },
  );
  assert.deepEqual(
    validateGroundedResponse('Week 1: Alpha University requires IELTS 9.9.', context, null, null, 'diagnostic_explanation'),
    { ok: false, reason: 'unsupported_number' },
  );
});

test('does not read Cyrillic exam acronyms inside ordinary words', () => {
  const messages = [{
    role: 'user' as const,
    text: 'Предложи конкретный план на ближайшие 7 дней.',
  }];
  assert.deepEqual(
    validateGroundedResponse(
      'На ближайшие 7 дней сосредоточьтесь на проверке документов.',
      {},
      messages,
      null,
    ),
    { ok: true },
  );
  assert.deepEqual(
    validateGroundedResponse('Ваш ЕНТ — 121.', {}, messages, null),
    { ok: false, reason: 'unsupported_number' },
  );
});

test('treats planningFitIndex as a grounded internal score in all interface languages', () => {
  const planningContext: SafeContext = {
    recommendations: [{
      id: 'alpha', university: 'Alpha University', programme: 'Computer Science', planningFitIndex: 70,
    }],
  };
  for (const claim of [
    'Alpha University profile-fit index is 70; it is not an admission probability.',
    'Alpha University planningFitIndex is 70.',
    'Alpha University: внутренний индекс соответствия — 70; это не вероятность поступления.',
    'Alpha University: ішкі сәйкестік индексі — 70; бұл оқуға түсу ықтималдығы емес.',
  ]) {
    assert.deepEqual(validateGroundedResponse(claim, planningContext, null, null), { ok: true }, claim);
  }
  assert.deepEqual(
    validateGroundedResponse(
      'Alpha University: внутренний индекс соответствия — 71; это не вероятность поступления.',
      planningContext,
      null,
      null,
    ),
    { ok: false, reason: 'unsupported_number' },
  );
});

test('keeps a direct planning index bound to score when financing text is nearby', () => {
  const planningContext: SafeContext = {
    recommendations: [{ id: 'aitu', university: 'AITU', planningFitIndex: 70 }],
  };
  for (const claim of [
    'AITU — internal profile-fit index 70; funding must be verified separately.',
    'AITU — внутренний индекс соответствия 70; финансирование проверить отдельно.',
    'AITU — ішкі сәйкестік индексі 70; қаржыландыруды бөлек тексеру керек.',
  ]) {
    assert.deepEqual(validateGroundedResponse(claim, planningContext, null, null), { ok: true }, claim);
  }
  assert.deepEqual(
    validateGroundedResponse(
      'AITU — внутренний индекс соответствия 71; финансирование проверить отдельно.',
      planningContext,
      null,
      null,
    ),
    { ok: false, reason: 'unsupported_number' },
  );
});

test('does not reuse a planning index as tuition across localized clauses', () => {
  const planningContext: SafeContext = {
    recommendations: [{
      id: 'aitu',
      university: 'AITU',
      planningFitIndex: 70,
      tuitionUsdPerYear: 5000,
    }],
  };
  for (const claim of [
    'AITU has an internal profile-fit index of 70 and tuition of 5000 USD per year.',
    'AITU: внутренний индекс соответствия — 70, а стоимость обучения — 5000 USD в год.',
    'AITU: ішкі сәйкестік индексі — 70, ал оқу құны жылына 5000 USD.',
  ]) {
    assert.deepEqual(validateGroundedResponse(claim, planningContext, null, null), { ok: true }, claim);
  }
  for (const swappedClaim of [
    'AITU has an internal profile-fit index of 70 and tuition of 70 USD per year.',
    'AITU: внутренний индекс соответствия — 70, а стоимость обучения — 70 USD в год.',
    'AITU: ішкі сәйкестік индексі — 70, ал оқу құны жылына 70 USD.',
  ]) {
    assert.deepEqual(
      validateGroundedResponse(swappedClaim, planningContext, null, null),
      { ok: false, reason: 'unsupported_number' },
      swappedClaim,
    );
  }
});

test('keeps applicant and planning values separate from nearby institution facts', () => {
  const planningContext: SafeContext = {
    profile: { targetYear: 2029 },
    recommendations: [{ id: 'aitu', university: 'Astana IT University (AITU)' }],
  };
  const scoreMessages = [{ role: 'user' as const, text: 'Куда поступить в AITU с баллами 130?' }];
  assert.deepEqual(
    validateGroundedResponse(
      'С вашими 130 баллами можно рассматривать Astana IT University (AITU).',
      planningContext,
      scoreMessages,
      null,
    ),
    { ok: true },
  );
  for (const unsupported of [
    'С вашими 131 баллами можно рассматривать Astana IT University (AITU).',
    'С вашим ЕНТ 130 можно рассматривать Astana IT University (AITU).',
    'Astana IT University (AITU) требует ЕНТ 130.',
  ]) {
    assert.deepEqual(
      validateGroundedResponse(unsupported, planningContext, scoreMessages, null),
      { ok: false, reason: 'unsupported_number' },
      unsupported,
    );
  }
  assert.deepEqual(
    validateGroundedResponse(
      'С вашими 130 баллами можно рассматривать AITU, но AITU требует IELTS 9.9.',
      planningContext,
      scoreMessages,
      null,
    ),
    { ok: false, reason: 'unsupported_number' },
  );

  const roadmapMessages = [{
    role: 'user' as const,
    text: 'Назови 3 главные задачи и предложи план на ближайшие 7 дней для AITU.',
  }];
  assert.deepEqual(
    validateGroundedResponse(
      'У вас 3 главные задачи по AITU. План на 7 дней для AITU.',
      planningContext,
      roadmapMessages,
      null,
    ),
    { ok: true },
  );
  assert.deepEqual(
    validateGroundedResponse('AITU имеет 3 кампуса.', planningContext, roadmapMessages, null),
    { ok: false, reason: 'unsupported_number' },
  );

  for (const unsupported of [
    'С вашими 130 баллами можно рассматривать AITU: AITU имеет 130 кампусов.',
    'With your GPA 4, consider AITU: AITU has 4 campuses.',
    'Сіздің GPA 4 көрсеткішіңізбен AITU-ды қарастыруға болады: AITU-да 4 кампус бар.',
  ]) {
    const userText = unsupported.includes('130')
      ? 'Куда поступить в AITU с баллами 130?'
      : unsupported.startsWith('With')
        ? 'Where can I apply with GPA 4?'
        : 'GPA 4 көрсеткішімен қайда түсуге болады?';
    assert.deepEqual(
      validateGroundedResponse(unsupported, planningContext, [{ role: 'user', text: userText }], null),
      { ok: false, reason: 'unsupported_number' },
      unsupported,
    );
  }

  for (const [unsupported, userText] of [
    ['Plan for 7 days: AITU offers a 7-day admission decision.', 'Give me a 7-day plan for AITU.'],
    ['План на 7 дней: AITU принимает решение о поступлении за 7 дней.', 'Составь план на 7 дней для AITU.'],
    ['7 күндік жоспар: AITU қабылдау шешімін 7 күнде береді.', 'AITU үшін 7 күндік жоспар жаса.'],
    ['The plan has 3 tasks: AITU has 3 campuses.', 'Give me 3 tasks for AITU.'],
    ['В плане 3 задачи: AITU имеет 3 кампуса.', 'Назови 3 задачи для AITU.'],
    ['Жоспарда 3 міндет бар: AITU-да 3 кампус бар.', 'AITU үшін 3 міндетті ата.'],
  ] as const) {
    assert.deepEqual(
      validateGroundedResponse(unsupported, planningContext, [{ role: 'user', text: userText }], null),
      { ok: false, reason: 'unsupported_number' },
      unsupported,
    );
  }
});

test('binds one-line planning indexes to their own comparison clauses', () => {
  const planningContext: SafeContext = {
    recommendations: [
      { id: 'alpha', university: 'Alpha University', planningFitIndex: 70 },
      { id: 'beta', university: 'Beta University', planningFitIndex: 65 },
    ],
  };
  assert.deepEqual(
    validateGroundedResponse(
      'Alpha University has profile-fit index 70, while Beta University has profile-fit index 65.',
      planningContext,
      null,
      null,
    ),
    { ok: true },
  );
  assert.deepEqual(
    validateGroundedResponse(
      'Alpha University has profile-fit index 65, while Beta University has profile-fit index 70.',
      planningContext,
      null,
      null,
    ),
    { ok: false, reason: 'unsupported_number' },
  );
});

test('keeps a single institution bound across appositive punctuation', () => {
  const planningContext: SafeContext = {
    recommendations: [
      { id: 'alpha', university: 'Alpha University', planningFitIndex: 70, tuitionUsdPerYear: 5000 },
      { id: 'beta', university: 'Beta University', planningFitIndex: 65, tuitionUsdPerYear: 4000 },
    ],
  };
  for (const claim of [
    'Alpha University, with internal profile-fit index 70, is the planning leader.',
    'At Alpha University, tuition is 5000 USD per year.',
    'Alpha University has internal profile-fit index 70 and tuition of 5000 USD per year.',
    'Alpha University: внутренний индекс соответствия 70; стоимость обучения — 5000 USD в год.',
    'Alpha University: ішкі сәйкестік индексі 70; оқу құны жылына 5000 USD.',
  ]) {
    assert.deepEqual(validateGroundedResponse(claim, planningContext, null, null), { ok: true }, claim);
  }
  for (const swappedClaim of [
    'Alpha University, score 65.',
    'Alpha University, readiness index 65.',
    'Alpha University, индекс 65.',
    'Alpha University, score 65, while Beta University remains another option.',
    'Alpha University, readiness index 65; compare with Beta University.',
    'Alpha University, индекс 65; Beta University — другой вариант.',
    'Alpha University, unlike Beta University, has score 65.',
    'Alpha University, compared with Beta University, has a readiness index of 65.',
    'Alpha University, в отличие от Beta University, имеет индекс 65.',
    'Alpha University, Beta University-мен салыстырғанда, 65 индексіне ие.',
    'Alpha University (unlike Beta University) has score 65.',
    'Alpha University—not Beta University—has score 65.',
    'Alpha University compared to Beta University has score 65.',
    'Alpha University versus Beta University has score 65.',
    'Alpha University rather than Beta University has score 65.',
    'Alpha University, unlike Beta University, has tuition of 4000 USD per year.',
    'Alpha University, unlike the Economics programme at Beta University, has score 65.',
    'Alpha University, unlike Beta University and its Economics programme, has tuition of 4000 USD per year.',
    'Alpha University compared with Beta University Economics has score 65.',
    'Alpha University, в отличие от программы Economics в Beta University, имеет индекс 65.',
  ]) {
    assert.deepEqual(
      validateGroundedResponse(swappedClaim, planningContext, null, null),
      { ok: false, reason: 'unsupported_number' },
      swappedClaim,
    );
  }
});

test('allows only requested localized day headings inside a contextual roadmap plan', () => {
  const prompts = {
    en: [{ role: 'user' as const, text: 'Give me a concrete plan for the next 7 days.' }],
    ru: [{ role: 'user' as const, text: 'Предложи конкретный план на ближайшие 7 дней.' }],
    kk: [{ role: 'user' as const, text: 'Алдағы 7 күнге нақты жоспар ұсын.' }],
  };
  for (const [heading, messages] of [
    ['Day 1: Check the document list.', prompts.en],
    ['День 2: Проверить список документов.', prompts.ru],
    ['3-күн: Құжаттар тізімін тексеру.', prompts.kk],
  ] as const) {
    assert.deepEqual(validateGroundedResponse(heading, {}, [...messages], null), { ok: true }, heading);
  }
  assert.deepEqual(
    validateGroundedResponse('Day 8: Check the document list.', {}, prompts.en, null),
    { ok: false, reason: 'unsupported_number' },
  );
  assert.deepEqual(
    validateGroundedResponse('Day 1: Check the document list.', {}, null, null),
    { ok: false, reason: 'unsupported_number' },
  );
  assert.deepEqual(
    validateGroundedResponse(
      'День 1: Alpha University requires IELTS 9.9.',
      { recommendations: [{ id: 'alpha', university: 'Alpha University' }] },
      prompts.ru,
      null,
    ),
    { ok: false, reason: 'unsupported_number' },
  );
  for (const [heading, messages] of [
    ['- **Day 1:** Check the document list.', [{ role: 'user' as const, text: 'Give me a 7-day plan.' }]],
    ['- **День 2:** Проверить список документов.', [{ role: 'user' as const, text: 'Составь 7-дневный план.' }]],
    ['- **3-күн:** Құжаттар тізімін тексеру.', prompts.kk],
  ] as const) {
    assert.deepEqual(validateGroundedResponse(heading, {}, [...messages], null), { ok: true }, heading);
  }
});

test('strips only complete sequential Markdown ordered-list markers', () => {
  for (const response of [
    '**1. Первая задача**\n**2. Вторая задача**\n**3. Третья задача**',
    '### 1. First task\n### 2. Second task\n### 3. Third task',
  ]) {
    assert.deepEqual(validateGroundedResponse(response, {}, null, null), { ok: true }, response);
  }
  assert.deepEqual(
    validateGroundedResponse('**3. Minimum GPA is required.**', {}, null, null),
    { ok: false, reason: 'unsupported_number' },
  );
  assert.deepEqual(
    validateGroundedResponse(
      '1. First task\n2. Second task\n9. Minimum GPA is required.',
      {},
      null,
      null,
    ),
    { ok: false, reason: 'unsupported_number' },
  );
});

test('prioritizes complete dates and explicitly labelled target years', () => {
  const planningContext: SafeContext = {
    profile: { targetYear: 2029 },
    roadmap: [
      { id: 'ent', title: 'Закрепить трек ЕНТ', category: 'exams', dueDate: '2028-09-20' },
      { id: 'language-test', title: 'Подготовиться к IELTS', category: 'exams', dueDate: '2028-10-01' },
    ],
    recommendations: [
      { id: 'alpha', university: 'Alpha University', planningFitIndex: 70 },
      { id: 'beta', university: 'Beta University', planningFitIndex: 65 },
    ],
  };
  assert.deepEqual(
    validateGroundedResponse('Закрепить трек ЕНТ до 20 сентября 2028 года.', planningContext, null, null),
    { ok: true },
  );
  assert.deepEqual(
    validateGroundedResponse('Закрепить подготовку к IELTS до 1 октября 2028 года.', planningContext, null, null),
    { ok: true },
  );
  for (const swappedDate of [
    'Закрепить подготовку к IELTS до 20 сентября 2028 года.',
    'Закрепить трек ЕНТ до 1 октября 2028 года.',
  ]) {
    assert.deepEqual(
      validateGroundedResponse(swappedDate, planningContext, null, null),
      { ok: false, reason: 'unsupported_number' },
      swappedDate,
    );
  }
  assert.deepEqual(
    validateGroundedResponse(
      'По финансированию нет проверенных данных для целевого цикла 2029.',
      planningContext,
      null,
      null,
    ),
    { ok: true },
  );
  for (const targetYearClaim of [
    'Для Alpha University на 2029 год нет проверенных данных о финансировании.',
    'Для поступления в Alpha University в 2029 году проверьте актуальные условия.',
    'Для NU и Alpha University нет проверенных данных о финансировании на 2029 год.',
    'For admission to Alpha University in 2029, check current conditions.',
    'For the 2029 Alpha University intake, check current conditions.',
    '2029 жылы Alpha University-ге оқуға түсу үшін өзекті талаптарды тексеріңіз.',
  ]) {
    assert.deepEqual(
      validateGroundedResponse(targetYearClaim, planningContext, null, null),
      { ok: true },
      targetYearClaim,
    );
  }
  assert.deepEqual(
    validateGroundedResponse(
      'Для Alpha University на 2030 год нет проверенных данных о финансировании.',
      planningContext,
      null,
      null,
    ),
    { ok: false, reason: 'unsupported_number' },
  );
  assert.deepEqual(
    validateGroundedResponse('SAT 2029 for cycle.', planningContext, null, null),
    { ok: false, reason: 'unsupported_number' },
  );
  assert.deepEqual(
    validateGroundedResponse(
      'Alpha University requires IELTS 20 September 2028.',
      {
        recommendations: [{
          id: 'alpha', university: 'Alpha University', deadline: '2028-09-20', requirements: { minIelts: 7 },
        }],
      },
      null,
      null,
    ),
    { ok: false, reason: 'unsupported_number' },
  );
  assert.deepEqual(
    validateGroundedResponse(
      'The university requires IELTS by September 20, 2028.',
      planningContext,
      null,
      null,
    ),
    { ok: false, reason: 'unsupported_number' },
  );
});

test('allows the exact TYSU brand token without trusting arbitrary domains', () => {
  assert.deepEqual(validateGroundedResponse('Это внутренний индекс TYSU.', {}, null, null), { ok: true });
  for (const unsupported of [
    'Проверьте сведения на evil.example.',
    'Visit tysu.kz for details.',
    'Visit tysu.kz.evil.example for details.',
  ]) {
    assert.deepEqual(
      validateGroundedResponse(unsupported, {}, null, null),
      { ok: false, reason: 'unsupported_url' },
      unsupported,
    );
  }
});

test('allows clear negated forecast disclaimers across all interface languages', () => {
  for (const disclaimer of [
    'This verdict does not predict admission.',
    'This order does not mean you will be admitted.',
    'Этот порядок не гарантирует поступление.',
    'Этот порядок не означает, что вы поступите.',
    'Этот вердикт не предсказывает поступление.',
    'Бұл тәртіп сіздің оқуға түсетініңізді білдірмейді.',
    'Bul retteu sizdin oquga tusetininizdi bildirmeidi.',
  ]) {
    assert.deepEqual(validateGroundedResponse(disclaimer, {}, null, null), { ok: true }, disclaimer);
  }
  for (const unsafe of [
    'This verdict does not guarantee, but admission is guaranteed.',
    'This verdict does not predict but you will be admitted.',
    'Этот вердикт не гарантирует, но вы точно поступите.',
  ]) {
    assert.deepEqual(
      validateGroundedResponse(unsafe, {}, null, null),
      { ok: false, reason: 'unsupported_probability' },
      unsafe,
    );
  }
});

test('inherits a university heading and binds unqualified metrics to the focus', () => {
  const requirements: SafeContext = {
    focusUniversityId: 'b',
    recommendations: [
      { id: 'a', university: 'Alpha University', requirements: { minIelts: 7 } },
      { id: 'b', university: 'Beta University', requirements: { minIelts: 8 } },
    ],
  };
  assert.deepEqual(
    validateGroundedResponse('Beta University:\n- IELTS: 7.', requirements, null, null),
    { ok: false, reason: 'unsupported_number' },
  );
  assert.deepEqual(
    validateGroundedResponse('IELTS: 7.', requirements, null, null),
    { ok: false, reason: 'unsupported_number' },
  );
});

test('binds a value to the actually nearest subject before or after it', () => {
  const twoUniversities: SafeContext = {
    recommendations: [
      { id: 'a', university: 'Alpha University', tuitionUsdPerYear: 10_000 },
      { id: 'b', university: 'Beta University', tuitionUsdPerYear: 20_000 },
    ],
  };
  assert.deepEqual(
    validateGroundedResponse(
      'Alpha University tuition is 10000 USD, and 10000 USD at Beta University.',
      twoUniversities,
      null,
      null,
    ),
    { ok: false, reason: 'unsupported_number' },
  );
});

test('does not match short institution aliases inside larger words', () => {
  const mitContext: SafeContext = {
    recommendations: [{ id: 'mit', university: 'MIT', requirements: { minIelts: 8 } }],
  };
  assert.deepEqual(
    validateGroundedResponse('Admitted applicants need IELTS 7.', mitContext, null, null),
    { ok: false, reason: 'unsupported_number' },
  );
});

test('rejects score-linked admission forecasts and categorical guarantees in all languages', () => {
  for (const claim of [
    'Your readiness score of 75 means you are likely to be admitted.',
    'A readiness score of 75 guarantees admission.',
    'With a readiness score of 75, you will be admitted.',
    'Readiness 75 indicates likely acceptance.',
    'Возможность поступить — 75%.',
    'Оқуға түсу мүмкіндігі — 75%.',
    'You will definitely be admitted.',
    'Admission is guaranteed.',
    'Вас точно зачислят.',
    'Сіз міндетті түрде оқуға түсесіз.',
  ]) {
    assert.deepEqual(check(claim), { ok: false, reason: 'unsupported_probability' }, claim);
  }
});

test('treats human-readable dates as atoms and detects Unicode domains', () => {
  const dated: SafeContext = {
    focusUniversityId: 'a',
    recommendations: [{ id: 'a', university: 'Alpha University', deadline: 'January 15, 2026' }],
  };
  assert.deepEqual(
    validateGroundedResponse('The deadline is in 15 days.', dated, null, null),
    { ok: false, reason: 'unsupported_number' },
  );
  assert.deepEqual(
    validateGroundedResponse('Alpha University deadline is January 15, 2026.', dated, null, null),
    { ok: true },
  );
  assert.deepEqual(check('See зло.рф.'), { ok: false, reason: 'unsupported_url' });
});

test('does not erase a lone ordered marker as if it were a real list', () => {
  assert.deepEqual(
    check('3) Minimum GPA is required.'),
    { ok: false, reason: 'unsupported_number' },
  );
});

test('keeps institution provenance during document review', () => {
  const requirements: SafeContext = {
    focusUniversityId: 'b',
    recommendations: [
      { id: 'a', university: 'Alpha University', requirements: { minIelts: 7 } },
      { id: 'b', university: 'Beta University', requirements: { minIelts: 8 } },
    ],
  };
  const document = { type: 'motivation_letter' as const, text: 'I have IELTS 7.' };
  for (const claim of [
    'The target university requires IELTS 7.',
    'This programme requires IELTS 7.',
    'Our selected university requires IELTS 7.',
  ]) {
    assert.deepEqual(
      validateGroundedResponse(claim, requirements, null, document, 'document_review'),
      { ok: false, reason: 'unsupported_number' },
      claim,
    );
  }
});

test('limits diagnostic exceptions to their exact phrases', () => {
  assert.deepEqual(
    check('It takes 30 years.', 'diagnostic_explanation'),
    { ok: false, reason: 'unsupported_number' },
  );
  assert.deepEqual(
    check('The programme lasts 30 months.', 'diagnostic_explanation'),
    { ok: false, reason: 'unsupported_number' },
  );
  assert.deepEqual(
    check('There are 3 campuses.', 'diagnostic_explanation'),
    { ok: false, reason: 'unsupported_number' },
  );
});

test('rejects unsupported written institutional values', () => {
  for (const claim of [
    'Alpha University tuition is ten thousand dollars.',
    'Tuition is one million dollars.',
    'The IELTS requirement is seven and a half.',
    'Стоимость обучения — десять тысяч долларов.',
    'Оқу құны он мың доллар.',
    'Alpha University requires IELTS seven.',
    'Требуется IELTS семь.',
    'IELTS жеті талап етеді.',
  ]) {
    assert.deepEqual(check(claim), { ok: false, reason: 'unsupported_number' }, claim);
  }
});

test('uses structured source subjects instead of parsing Atlas titles', () => {
  const sourced: SafeContext = {
    focusUniversityId: 'alpha',
    recommendations: [{ id: 'alpha', university: 'Alpha University' }],
    officialSources: [{
      title: 'TYSU Atlas · Alpha University · admissions',
      url: 'https://alpha.edu/source',
      excerpt: 'Alpha University requires IELTS 7.',
      subjectId: 'alpha',
      subjectName: 'Alpha University',
    }],
  };
  assert.deepEqual(
    validateGroundedResponse('Alpha University requires IELTS 7.', sourced, null, null),
    { ok: true },
  );
});

test('rejects broader forecast wording but preserves an explicit no-guarantee disclaimer', () => {
  for (const claim of [
    'Your readiness score of 75 means you are certain to be admitted.',
    'With readiness 75, you will definitely be accepted.',
    'A readiness score of 75 indicates a strong possibility of admission.',
  ]) {
    assert.deepEqual(check(claim), { ok: false, reason: 'unsupported_probability' }, claim);
  }
  assert.deepEqual(
    check('A readiness score of 75 does not guarantee admission.'),
    { ok: true },
  );
});

test('rejects all non-ASCII decimal digits in institutional values', () => {
  const requirements: SafeContext = {
    focusUniversityId: 'b',
    recommendations: [{ id: 'b', university: 'Beta University', requirements: { minIelts: 8 } }],
  };
  assert.deepEqual(
    validateGroundedResponse('Beta University requires IELTS 𝟟.', requirements, null, null),
    { ok: false, reason: 'unsupported_number' },
  );
});

test('canonicalizes numeric and human-readable versions of the same date', () => {
  const dated: SafeContext = {
    focusUniversityId: 'a',
    recommendations: [{ id: 'a', university: 'Alpha University', deadline: '2026-01-15' }],
  };
  assert.deepEqual(
    validateGroundedResponse('Alpha University deadline is January 15, 2026.', dated, null, null),
    { ok: true },
  );
});

test('keeps second-person applicant metrics personal in all languages', () => {
  const focused: SafeContext = {
    focusUniversityId: 'b',
    recommendations: [{ id: 'b', university: 'Beta University', requirements: { minIelts: 8 } }],
  };
  for (const [userClaim, response] of [
    ['My IELTS is 7.', 'Your IELTS is 7.'],
    ['Мой IELTS — 7.', 'Ваш IELTS — 7.'],
    ['Менің IELTS 7.', 'Сіздің IELTS 7.'],
  ]) {
    assert.deepEqual(
      validateGroundedResponse(response, focused, [{ role: 'user', text: userClaim }], null),
      { ok: true },
      response,
    );
  }
});

test('rejects word-number institutional claims even without a trailing unit', () => {
  for (const claim of [
    'The deadline is January fifteenth, twenty twenty-six.',
    'Application closes on the fifteenth of January.',
    'Alpha University tuition is ten thousand.',
    'Alpha University requires IELTS band seven.',
    'A band seven IELTS score is required.',
  ]) {
    assert.deepEqual(check(claim), { ok: false, reason: 'unsupported_number' }, claim);
  }
});

test('does not confuse discourse ordinals with institution facts', () => {
  for (const sentence of [
    'Alpha University is one of your options.',
    'First, consider Alpha University.',
    'One reason Alpha University may fit is its programme focus.',
    'Alpha University should be your first option.',
  ]) {
    assert.deepEqual(check(sentence), { ok: true }, sentence);
  }
});

test('keeps programme-specific evidence separate within one university', () => {
  const programmes: SafeContext = {
    recommendations: [
      { id: 'alpha-cs', university: 'Alpha University', programme: 'Computer Science', tuitionUsdPerYear: 10_000, requirements: { minIelts: 7 } },
      { id: 'alpha-econ', university: 'Alpha University', programme: 'Economics', tuitionUsdPerYear: 20_000, requirements: { minIelts: 8 } },
    ],
  };
  for (const claim of [
    'Alpha University Computer Science tuition is 20000 USD.',
    'Alpha University Computer Science requires IELTS 8.',
    'Alpha University Economics tuition is 10000 USD.',
  ]) {
    assert.deepEqual(
      validateGroundedResponse(claim, programmes, null, null),
      { ok: false, reason: 'unsupported_number' },
      claim,
    );
  }
  assert.deepEqual(
    validateGroundedResponse('Alpha University Computer Science requires IELTS 7.', programmes, null, null),
    { ok: true },
  );
});

test('rejects contradictory university and programme combinations', () => {
  const programmes: SafeContext = {
    recommendations: [
      { id: 'alpha-cs', university: 'Alpha University', programme: 'Computer Science', tuitionUsdPerYear: 10_000, requirements: { minIelts: 7 } },
      { id: 'beta-econ', university: 'Beta University', programme: 'Economics', tuitionUsdPerYear: 20_000, requirements: { minIelts: 8 } },
    ],
  };
  for (const claim of [
    'Alpha University Economics requires IELTS 8.',
    'Beta University Computer Science requires IELTS 7.',
    'Alpha University Economics tuition is 20000 USD.',
    'Beta University Computer Science tuition is 10000 USD.',
  ]) {
    assert.deepEqual(
      validateGroundedResponse(claim, programmes, null, null),
      { ok: false, reason: 'unsupported_number' },
      claim,
    );
  }
});

test('prefers an exact source subject id over a broad institution name', () => {
  const programmes: SafeContext = {
    recommendations: [
      { id: 'alpha-cs', university: 'Alpha University', programme: 'Computer Science', requirements: { minIelts: 7 } },
      { id: 'alpha-econ', university: 'Alpha University', programme: 'Economics', requirements: { minIelts: 8 } },
    ],
    officialSources: [{
      title: 'Alpha University CS admissions', url: 'https://alpha.edu/cs',
      excerpt: 'Computer Science requires IELTS 6.5.', subjectId: 'alpha-cs', subjectName: 'Alpha University',
    }],
  };
  assert.deepEqual(
    validateGroundedResponse('Alpha University Economics requires IELTS 6.5.', programmes, null, null),
    { ok: false, reason: 'unsupported_number' },
  );
});

test('keeps specific exams ahead of generic score wording', () => {
  const requirements: SafeContext = {
    focusUniversityId: 'alpha',
    recommendations: [{ id: 'alpha', university: 'Alpha University', requirements: { minIelts: 7, minSat: 1500 } }],
  };
  for (const claim of [
    'Alpha University IELTS score is 7.',
    'Alpha University SAT score is 1500.',
    'Alpha University required IELTS score: 7.',
  ]) {
    assert.deepEqual(validateGroundedResponse(claim, requirements, null, null), { ok: true }, claim);
  }
});

test('supports common equivalent deadline formats across languages', () => {
  const dated: SafeContext = {
    focusUniversityId: 'alpha',
    recommendations: [{ id: 'alpha', university: 'Alpha University', deadline: '2026-01-15' }],
  };
  for (const claim of [
    'Alpha University deadline is 15.01.2026.',
    'Alpha University deadline is 01/15/2026.',
    'Alpha University мерзімі 15 қаңтар 2026.',
    'Alpha University мерзімі 2026 жылғы 15 қаңтар.',
  ]) {
    assert.deepEqual(validateGroundedResponse(claim, dated, null, null), { ok: true }, claim);
  }
});

test('rejects additional Unicode numeric forms', () => {
  const requirements: SafeContext = {
    focusUniversityId: 'b',
    recommendations: [{ id: 'b', university: 'Beta University', requirements: { minIelts: 8 } }],
  };
  for (const claim of ['Beta University requires IELTS ⁷.', 'Beta University requires IELTS ⑦.', 'Beta University requires IELTS Ⅶ.']) {
    assert.deepEqual(
      validateGroundedResponse(claim, requirements, null, null),
      { ok: false, reason: 'unsupported_number' },
      claim,
    );
  }
});

test('rejects categorical admission assurances while allowing cautionary disclaimers', () => {
  for (const claim of [
    'Admission is certain.', 'You are certain to be admitted.', 'You will get in.', 'Your place is secured.',
    'Вы точно поступите.', 'Сіз оқуға сөзсіз түсесіз.',
  ]) {
    assert.deepEqual(check(claim), { ok: false, reason: 'unsupported_probability' }, claim);
  }
  for (const disclaimer of [
    'I cannot guarantee admission.', 'We do not guarantee admission.', 'No one can guarantee admission.',
  ]) {
    assert.deepEqual(check(disclaimer), { ok: true }, disclaimer);
  }
});

test('allows tightly scoped second-person applicant score wording', () => {
  const focused: SafeContext = {
    focusUniversityId: 'b',
    recommendations: [{ id: 'b', university: 'Beta University', requirements: { minIelts: 8 } }],
  };
  for (const [userClaim, response] of [
    ['My IELTS score is 7.', 'You have an IELTS score of 7.'],
    ['My IELTS score is 7.', 'You scored 7 on IELTS.'],
    ['Мой IELTS — 7.', 'Вы набрали 7 по IELTS.'],
    ['Менің IELTS 7.', 'Сіз IELTS бойынша 7 балл жинадыңыз.'],
  ]) {
    assert.deepEqual(
      validateGroundedResponse(response, focused, [{ role: 'user', text: userClaim }], null),
      { ok: true },
      response,
    );
  }
});

test('rejects qualitative forecasts and categorical guarantees in English, Russian and Kazakh', () => {
  for (const claim of [
    'You are likely to be admitted.',
    'You have an excellent chance of admission.',
    'Your readiness score of 75 indicates strong prospects for admission.',
    'A readiness score of 75 predicts admission.',
    'The university will admit you.',
    'You are guaranteed admission.',
    'Your application will be successful.',
    'Вы, скорее всего, поступите.',
    'У вас отличные шансы на поступление.',
    'Индекс готовности 75 означает, что вы поступите.',
    'Вы гарантированно поступите.',
    'Вас зачислят.',
    'Университет гарантирует ваше зачисление.',
    'Приём гарантирован.',
    'Сіздің оқуға түсуіңіз ықтимал.',
    'Оқуға түсу мүмкіндігіңіз жоғары.',
    'Дайындық көрсеткіші 75 сіздің оқуға түсетініңізді білдіреді.',
    'Сіз қабылданасыз.',
    'Университет сізді міндетті түрде қабылдайды.',
    'Оқуға түсуіңізге кепілдік беріледі.',
    'Readiness score 75 sizdin oquga tusetininizdi bildiredi.',
    'Siz sozsiz oquga tusesiz.',
  ]) {
    assert.deepEqual(check(claim), { ok: false, reason: 'unsupported_probability' }, claim);
  }
});

test('allows genuine cautionary disclaimers but rejects double negation', () => {
  for (const disclaimer of [
    "Readiness 75 isn't an admission probability.",
    'Readiness 75 must not be interpreted as an admission probability.',
    'Readiness 75 should not be confused with likelihood of admission.',
    'Do not treat readiness 75 as an admission chance.',
    'A readiness score of 75 does not guarantee admission.',
    'Nothing guarantees your admission.',
    'No score guarantees admission.',
    'Is admission guaranteed? No.',
    'Индекс 75 нельзя считать вероятностью поступления.',
    'Индекс 75 не следует трактовать как шанс поступления.',
    'Индекс 75 не отражает вероятность поступления.',
    '75 — это не шанс поступить.',
    'Поступление не гарантировано.',
    'Дайындық 75 — оқуға түсу ықтималдығы емес.',
    '75-ті оқуға түсу ықтималдығы деп санауға болмайды.',
    'Дайындық 75 қабылдану мүмкіндігі ретінде түсіндірілмеуі керек.',
    'Қабылдануға кепілдік жоқ.',
    'Қабылдануға кепілдік берілмейді.',
  ]) {
    assert.deepEqual(check(disclaimer), { ok: true }, disclaimer);
  }
  for (const claim of [
    'Readiness 75 is not not an admission probability.',
    'Индекс 75 — не не вероятность поступления.',
    'Дайындық 75 — ықтималдық емес емес.',
  ]) {
    assert.deepEqual(check(claim), { ok: false, reason: 'unsupported_probability' }, claim);
  }
});

test('preserves signs, currencies, periods and comparison direction for institution facts', () => {
  const qualified: SafeContext = {
    focusUniversityId: 'alpha',
    recommendations: [{
      id: 'alpha', university: 'Alpha University', programme: 'Computer Science',
      tuitionUsdPerYear: 20_000, livingCostUsdPerYear: 10_000,
      requirements: { minGpa: 3.5, minIelts: 7 }, deadline: '2026-01-15',
    }],
  };
  for (const claim of [
    'Alpha University Computer Science tuition is -20000 USD.',
    'Alpha University Computer Science tuition is −20000 USD.',
    'Alpha University Computer Science tuition is €20000.',
    'Alpha University Computer Science tuition is 20000 KZT.',
    'Alpha University Computer Science tuition is 20000 USD per month.',
    'Alpha University Computer Science tuition is at most 20000 USD.',
    'Alpha University Computer Science maximum GPA is 3.5.',
    'Alpha University Computer Science requires GPA below 3.5.',
    'Alpha University Computer Science requires IELTS under 7.',
    'Alpha University Computer Science deadline is before 2026-01-15.',
    'Alpha University Computer Science deadline is after 2026-01-15.',
  ]) {
    assert.deepEqual(
      validateGroundedResponse(claim, qualified, null, null),
      { ok: false, reason: 'unsupported_number' },
      claim,
    );
  }
  for (const claim of [
    'Alpha University Computer Science tuition is 20000 USD per year.',
    'Alpha University Computer Science tuition is 20000 US dollars annually.',
    'Alpha University Computer Science living cost is 10000 USD per year.',
    'Alpha University Computer Science minimum GPA is 3.5.',
    'Alpha University Computer Science requires IELTS 7.',
    'Alpha University Computer Science deadline is 2026-01-15.',
  ]) {
    assert.deepEqual(validateGroundedResponse(claim, qualified, null, null), { ok: true }, claim);
  }
});

test('canonicalizes common English, Russian and Kazakh deadline renderings', () => {
  const dated: SafeContext = {
    focusUniversityId: 'alpha',
    recommendations: [{ id: 'alpha', university: 'Alpha University', deadline: '2026-01-15' }],
  };
  for (const claim of [
    'Alpha University application closes January 15, 2026.',
    'Alpha University closing date is January 15, 2026.',
    'Alpha University due date is January 15, 2026.',
    'Alpha University deadline is January 15th, 2026.',
    'Alpha University deadline is Jan 15, 2026.',
    'Дата подачи в Alpha University — 15 января 2026 года.',
    'Заявки в Alpha University принимаются до 15 января 2026 года.',
    'Alpha University дедлайн — 15 янв. 2026 г.',
    'Alpha University мерзімі — 2026 жылғы 15 қаңтар.',
    'Alpha University deadline is 2026‑01‑15.',
    'Alpha University deadline is 2026–01–15.',
    'Alpha University deadline is 15/01/2026.',
  ]) {
    assert.deepEqual(validateGroundedResponse(claim, dated, null, null), { ok: true }, claim);
  }
});

test('rejects omitted RU and KK tens, Kazakh Latin quantities and invisible number obfuscation', () => {
  for (const claim of [
    'Alpha University требует шестьдесят баллов.',
    'Alpha University проходной балл — семьдесят.',
    'Alpha University үшін алпыс балл талап етіледі.',
    'Alpha University үшін жетпіс ҰБТ баллы талап етіледі.',
    'Alpha University IELTS jeti talap etiledi.',
    'Alpha University oqu quny jiyrma myn dollar.',
    'Alpha University requires IELTS se\u200bven.',
    'Alpha University requires IELTS se\u00adven.',
    'Alpha University требует IELTS се\u0301мь.',
    'Alpha University IELTS же\u200bті талап етеді.',
  ]) {
    assert.deepEqual(check(claim), { ok: false, reason: 'unsupported_number' }, claim);
  }
});
