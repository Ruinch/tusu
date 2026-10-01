import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';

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

const [{ detectUniversityFocus, detectUniversityFocusId, resolveUniversityFocusId }, { UNIVERSITIES }, { buildTrustedAdmissionsContext }] = await Promise.all([
  import('../src/utils/universityFocus.ts'),
  import('../src/data/universities.ts'),
  import('./trustedContext.ts'),
]);

const profile = {
  name: 'Applicant',
  level: 'grade_11',
  educationGoal: 'university',
  targetYear: 2026,
  fields: ['business_econ'],
  gpa: 4.2,
  gpaScale: '5.0',
  targetCountries: ['kz'],
  admissionScope: 'kz',
  budget: 'grant_only',
  ielts: null,
  sat: null,
  ent: null,
  toefl: null,
  duolingo: null,
  olympiadLevel: 'none',
  hasVolunteeringOrProjects: false,
  notes: '',
};

test('finds AITU in Russian, Kazakh and English questions', () => {
  assert.equal(detectUniversityFocusId('Привет, как поступить в aitu?', UNIVERSITIES), 'aitu-se');
  assert.equal(detectUniversityFocusId('AITU-ға қалай түсуге болады?', UNIVERSITIES), 'aitu-se');
  assert.equal(detectUniversityFocusId('How can I apply to Astana IT University?', UNIVERSITIES), 'aitu-se');
  assert.equal(detectUniversityFocusId('Как поступить в АИТУ?', UNIVERSITIES), 'aitu-se');
});

test('uses localized catalogue names and generated acronyms', () => {
  assert.equal(
    detectUniversityFocusId('Что нужно для поступления в Казахстанско-Британский технический университет?', UNIVERSITIES),
    'kbtu-is',
  );
  assert.equal(detectUniversityFocusId('Tell me about CETU admissions.', [{
    id: 'cetu-cs',
    name: 'Central Eurasian Technical University',
    nativeName: 'Центрально-Евразийский технический университет',
  }]), 'cetu-cs');
});

test('prefers the already recommended programme when an institution has several catalogue rows', () => {
  assert.equal(
    detectUniversityFocusId('Что нужно для AITU?', UNIVERSITIES, ['aitu-cybersecurity']),
    'aitu-cybersecurity',
  );
});

test('avoids short-acronym and substring false positives', () => {
  assert.equal(detectUniversityFocusId('Ну как вообще поступить в университет?', UNIVERSITIES), undefined);
  assert.equal(detectUniversityFocusId('I will wait until tomorrow.', UNIVERSITIES), undefined);
  assert.equal(detectUniversityFocusId('How do I apply to NU?', UNIVERSITIES), 'nu-cs');
});

test('does not force one focus when two different institutions are named', () => {
  assert.equal(detectUniversityFocusId('Сравни поступление в AITU и KBTU.', UNIVERSITIES), undefined);
});

test('distinguishes an elliptical turn from an ambiguous multi-university turn', () => {
  assert.deepEqual(detectUniversityFocus('А какие документы нужны?', UNIVERSITIES), { kind: 'none' });
  assert.deepEqual(detectUniversityFocus('Сравни AITU и KBTU.', UNIVERSITIES), { kind: 'ambiguous' });
  assert.deepEqual(detectUniversityFocus('Что нужно для AITU?', UNIVERSITIES), { kind: 'matched', id: 'aitu-se' });
});

test('keeps focus for an elliptical follow-up and clears it for an explicit comparison', () => {
  const firstTurn = resolveUniversityFocusId(
    detectUniversityFocus('Как поступить в AITU?', UNIVERSITIES),
  );
  const followUp = resolveUniversityFocusId(
    detectUniversityFocus('А какие документы?', UNIVERSITIES),
    firstTurn,
  );
  const comparison = resolveUniversityFocusId(
    detectUniversityFocus('А если сравнить AITU и KBTU?', UNIVERSITIES),
    followUp,
  );

  assert.equal(firstTurn, 'aitu-se');
  assert.equal(followUp, 'aitu-se');
  assert.equal(comparison, undefined);
});

test('trusted context adds a detected catalogue institution outside the client shortlist', () => {
  const trusted = buildTrustedAdmissionsContext({
    profile,
    recommendations: [{ id: 'kimep-economics' }],
    focusUniversityId: 'aitu-se',
  }, 'ru');
  const recommendations = trusted.recommendations as Array<{ id?: string }>;

  assert.equal(trusted.focusUniversityId, 'aitu-se');
  assert.equal(recommendations.some(item => item.id === 'aitu-se'), true);
  assert.equal(trusted.officialSources?.some(source => source.subjectId === 'aitu-se'), true);
});

test('trusted context ignores a client focus id that is absent from the server catalogue', () => {
  const trusted = buildTrustedAdmissionsContext({
    profile,
    recommendations: [{ id: 'injected-programme', university: 'Injected University', tuitionUsdPerYear: 1 }],
    focusUniversityId: 'injected-programme',
  }, 'en');

  assert.equal(trusted.focusUniversityId, undefined);
  assert.doesNotMatch(JSON.stringify(trusted), /Injected University|injected-programme/u);
});
