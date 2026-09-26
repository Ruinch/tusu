import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractWebResearchSources,
  validateComparisonResearch,
} from './comparisonResearch.ts';

type ResearchFieldInput = {
  basis: 'web_source' | 'forecast' | 'unknown';
  value: string;
  sourceUrl: string | null;
  sourceYear: number | null;
  sourceTitle?: string;
};

const field = (overrides: Partial<ResearchFieldInput> = {}): ResearchFieldInput => ({
  basis: 'unknown',
  value: 'Verify separately',
  sourceUrl: null,
  sourceYear: null,
  ...overrides,
});

const university = (
  id: unknown = 'allowed-university',
  overrides: Partial<Record<'tuition' | 'funding' | 'livingCost' | 'requirements' | 'deadline', ResearchFieldInput>> = {},
) => ({
  id,
  tuition: overrides.tuition ?? field(),
  funding: overrides.funding ?? field(),
  livingCost: overrides.livingCost ?? field(),
  requirements: overrides.requirements ?? field(),
  deadline: overrides.deadline ?? field(),
});

const researchJson = (...universities: ReturnType<typeof university>[]) => (
  JSON.stringify({ universities })
);

test('accepts a web-source URL only when the provider returned it and trusts the provider title', () => {
  const sources = extractWebResearchSources({
    output: [{
      type: 'web_search_call',
      action: {
        sources: [{
          title: 'Official admissions fees — provider metadata',
          url: 'https://university.example/admissions/fees',
        }],
      },
    }],
  });
  const raw = researchJson(university('allowed-university', {
    tuition: field({
      basis: 'web_source',
      value: '₸1.2–1.5 million per year',
      sourceUrl: 'https://university.example/admissions/fees',
      sourceYear: 2029,
      sourceTitle: 'Model-authored title must not win',
    }),
  }));

  const result = validateComparisonResearch(raw, ['allowed-university'], 2029, sources);

  assert.ok(result);
  assert.deepEqual(result[0].tuition, {
    basis: 'web_source',
    value: '₸1.2–1.5 million per year',
    sourceUrl: 'https://university.example/admissions/fees',
    sourceTitle: 'Official admissions fees — provider metadata',
    sourceYear: 2029,
  });
});

test('downgrades a model-only URL to forecast and removes all source metadata', () => {
  const raw = researchJson(university('allowed-university', {
    deadline: field({
      basis: 'web_source',
      value: 'Applications are expected in July',
      sourceUrl: 'https://model-invented.example/deadlines',
      sourceYear: 2029,
      sourceTitle: 'Invented citation',
    }),
  }));

  const result = validateComparisonResearch(raw, ['allowed-university'], 2029, []);

  assert.ok(result);
  assert.deepEqual(result[0].deadline, {
    basis: 'forecast',
    value: 'Applications are expected in July',
  });
  assert.equal('sourceUrl' in result[0].deadline, false);
  assert.equal('sourceTitle' in result[0].deadline, false);
  assert.equal('sourceYear' in result[0].deadline, false);
});

test('extracts provider URLs and titles from response annotations', () => {
  const sources = extractWebResearchSources({
    output: [{
      type: 'message',
      content: [{
        type: 'output_text',
        text: 'Source-backed answer',
        annotations: [{
          type: 'url_citation',
          title: 'University admissions calendar',
          url: 'https://university.example/admissions/calendar',
          start_index: 0,
          end_index: 20,
        }],
      }],
    }],
  });

  assert.deepEqual(sources, [{
    title: 'University admissions calendar',
    url: 'https://university.example/admissions/calendar',
  }]);
});

test('rejects invalid, duplicate, and non-allowlisted university IDs', async (t) => {
  await t.test('invalid ID type', () => {
    assert.equal(
      validateComparisonResearch(researchJson(university(42)), ['allowed-university'], 2029, []),
      null,
    );
  });

  await t.test('duplicate ID', () => {
    assert.equal(
      validateComparisonResearch(
        researchJson(university('allowed-university'), university('allowed-university')),
        ['allowed-university'],
        2029,
        [],
      ),
      null,
    );
  });

  await t.test('ID outside the allowlist', () => {
    assert.equal(
      validateComparisonResearch(researchJson(university('other-university')), ['allowed-university'], 2029, []),
      null,
    );
  });
});

test('preserves Russian, Kazakh, and English Unicode field values', () => {
  const expected = {
    tuition: 'Ориентир: ₸1,2–1,5 млн в год',
    funding: 'Мемлекеттік грант конкурсы болуы мүмкін',
    livingCost: 'Шамамен ₸120–180 мың айына',
    requirements: 'ҰБТ 70+; IELTS талабын бөлек тексеріңіз',
    deadline: 'Expected June–August; verify the target cycle',
  };
  const raw = researchJson(university('allowed-university', {
    tuition: field({ basis: 'forecast', value: expected.tuition }),
    funding: field({ basis: 'forecast', value: expected.funding }),
    livingCost: field({ basis: 'forecast', value: expected.livingCost }),
    requirements: field({ basis: 'forecast', value: expected.requirements }),
    deadline: field({ basis: 'forecast', value: expected.deadline }),
  }));

  const result = validateComparisonResearch(raw, ['allowed-university'], 2029, []);

  assert.ok(result);
  assert.deepEqual({
    tuition: result[0].tuition.value,
    funding: result[0].funding.value,
    livingCost: result[0].livingCost.value,
    requirements: result[0].requirements.value,
    deadline: result[0].deadline.value,
  }, expected);
});
