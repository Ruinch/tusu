import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';
import type { UniversityProgram } from '../src/types/index.ts';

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

const { buildComparisonEstimates } = await import('../src/utils/comparisonEstimates.ts');

const programme: UniversityProgram = {
  id: 'example-medicine',
  name: 'Example Medical University',
  nativeName: 'Example Medical University',
  country: 'kz',
  countryName: 'Kazakhstan',
  city: 'Karaganda',
  logo: 'EM',
  bannerGradient: '',
  field: 'medicine_bio',
  programName: 'Medicine',
  language: 'Russian and Kazakh',
  tuitionUsdPerYear: 2_400,
  livingCostUsdPerYear: 2_500,
  scholarshipAvailable: true,
  scholarshipCoverage: 'competitive',
  scholarshipName: 'State grant competition',
  scholarshipDetails: 'Planning-only catalogue copy.',
  minGpa: 3.5,
  minIelts: 6.5,
  minSat: 1_200,
  minEnt: 80,
  applicationDeadline: '2026-07-20',
  deadlineLabel: '20 July 2026',
  ranking: 'Planning only',
  acceptanceRate: 'Not published',
  officialSourceUrl: 'https://example.edu/admissions',
  dataSourceNotice: 'Verify for the current cycle.',
  keyStrengths: [],
  careerProspects: '',
};

test('builds explicit rounded catalogue estimates without changing the programme', () => {
  const before = structuredClone(programme);
  const result = buildComparisonEstimates(programme, 2029, 'en');

  assert.equal(result.exactForTargetCycle, false);
  assert.equal(result.tuition.kind, 'catalog_estimate');
  assert.equal(result.tuition.minimumUsd, 2_000);
  assert.equal(result.tuition.maximumUsd, 2_800);
  assert.equal(result.living.minimumUsd, 2_000);
  assert.equal(result.living.maximumUsd, 3_000);
  assert.match(result.tuition.notice, /not a confirmed amount for 2029/u);
  assert.deepEqual(programme, before);
});

test('uses bounded test guide ranges and never labels them as official minimums', () => {
  const result = buildComparisonEstimates(programme, 2029, 'en');

  assert.deepEqual(result.tests.bands.map(({ code, minimum, maximum }) => ({ code, minimum, maximum })), [
    { code: 'ent', minimum: 75, maximum: 85 },
    { code: 'ielts', minimum: 6, maximum: 7 },
    { code: 'sat', minimum: 1_150, maximum: 1_250 },
  ]);
  assert.match(result.tests.display, /Catalogue guide ranges/u);
  assert.match(result.tests.notice, /not official minimums/u);
});

test('moves only the catalogue month into the target year deadline window', () => {
  const result = buildComparisonEstimates(programme, 2029, 'en');

  assert.equal(result.deadline.kind, 'catalog_estimate');
  assert.equal(result.deadline.month, 7);
  assert.equal(result.deadline.windowStart, '2029-07-01');
  assert.equal(result.deadline.windowEnd, '2029-07-31');
  assert.match(result.deadline.display, /July 2029/u);
  assert.match(result.deadline.notice, /not an official deadline/u);
});

test('describes funding as a possible route in all three interface languages', () => {
  const english = buildComparisonEstimates(programme, 2029, 'en').funding;
  const russian = buildComparisonEstimates(programme, 2029, 'ru').funding;
  const kazakh = buildComparisonEstimates(programme, 2029, 'kk').funding;

  assert.equal(english.kind, 'catalog_estimate');
  assert.match(english.display, /may be available/u);
  assert.match(english.notice, /must be checked separately/u);
  assert.match(russian.display, /Возможно/u);
  assert.match(russian.notice, /проверить отдельно/u);
  assert.match(kazakh.display, /болуы мүмкін/u);
  assert.match(kazakh.notice, /тексеру керек/u);
});

test('marks every field exact only for a fully source-checked matching cycle', () => {
  const checked: UniversityProgram = {
    ...programme,
    applicationDeadline: '2029-07-20',
    catalogEvidence: {
      status: 'source_checked',
      sourceCycle: 2029,
      verifiedFields: ['requirements', 'tuition', 'livingCost', 'funding', 'deadline'],
    },
  };
  const result = buildComparisonEstimates(checked, 2029, 'en');

  assert.equal(result.exactForTargetCycle, true);
  assert.deepEqual(
    [result.tuition, result.living, result.tests, result.deadline, result.funding].map(item => item.kind),
    ['exact', 'exact', 'exact', 'exact', 'exact'],
  );
  assert.equal(result.tuition.minimumUsd, 2_400);
  assert.equal(result.tuition.maximumUsd, 2_400);
  assert.equal(result.deadline.windowStart, '2029-07-20');
  assert.equal(result.deadline.windowEnd, '2029-07-20');
  assert.match(result.tuition.notice, /source-checked for the 2029 cycle/u);
});

test('does not promote an older or incomplete catalogue record to exact', () => {
  const oldCycle: UniversityProgram = {
    ...programme,
    catalogEvidence: {
      status: 'source_checked',
      sourceCycle: 2026,
      verifiedFields: ['requirements', 'tuition', 'livingCost', 'funding', 'deadline'],
    },
  };
  const incomplete: UniversityProgram = {
    ...programme,
    catalogEvidence: {
      status: 'source_checked',
      sourceCycle: 2029,
      verifiedFields: ['requirements', 'tuition'],
    },
  };

  assert.equal(buildComparisonEstimates(oldCycle, 2029, 'ru').tuition.kind, 'catalog_estimate');
  assert.equal(buildComparisonEstimates(incomplete, 2029, 'kk').deadline.kind, 'catalog_estimate');
});

test('does not present a zero catalogue value as a confirmed zero price', () => {
  const zeroCost: UniversityProgram = {
    ...programme,
    tuitionUsdPerYear: 0,
    livingCostUsdPerYear: 0,
    scholarshipCoverage: 'full',
  };
  const result = buildComparisonEstimates(zeroCost, 2029, 'en');

  assert.equal(result.tuition.kind, 'catalog_estimate');
  assert.equal(result.tuition.minimumUsd, 0);
  assert.equal(result.tuition.maximumUsd, 0);
  assert.match(result.tuition.display, /possible zero-tuition route/u);
  assert.doesNotMatch(result.tuition.display, /confirmed/u);
  assert.match(result.living.display, /possible living-cost coverage/u);
});
