import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';
import type { UserProfile } from '../src/types/index.ts';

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

const [{ buildAdmissionsAiContext }, { parseContext, parseMessages, parseDocument }, { buildTrustedAdmissionsContext }, { computeRecommendations, generateDiagnostics }, { UNIVERSITIES }] = await Promise.all([
  import('../src/utils/aiContext.ts'),
  import('./chachPayload.ts'),
  import('./trustedContext.ts'),
  import('../src/utils/recommendationEngine.ts'),
  import('../src/data/universities.ts'),
]);

const profile: UserProfile = {
  name: 'IDENTITY_NAME_SHOULD_NOT_TRAVEL',
  age: 17,
  level: 'grade_11',
  educationGoal: 'university',
  targetYear: 2029,
  fields: ['cs_it'],
  gpa: 4.5,
  gpaScale: '5.0',
  targetCountries: ['kz'],
  admissionScope: 'kz',
  entCombination: 'math_informatics',
  budget: 'grant_only',
  ielts: 7,
  sat: 1400,
  ent: 120,
  toefl: null,
  duolingo: null,
  additionalExams: {},
  olympiadLevel: 'none',
  hasVolunteeringOrProjects: false,
  notes: 'Interested in software engineering.',
};

test('default frontend AI context omits identity and exact age without weakening educational context', () => {
  const recommendations = computeRecommendations(profile, UNIVERSITIES, 'en');
  const diagnostics = generateDiagnostics(profile, recommendations, 'en');
  const context = buildAdmissionsAiContext(profile, diagnostics, recommendations, [], 'en');
  assert.equal(Object.hasOwn(context.profile, 'name'), false);
  assert.equal(Object.hasOwn(context.profile, 'age'), false);
  assert.equal(JSON.stringify(context).includes(profile.name), false, 'identity must not reappear inside generated diagnostics');
  assert.equal(context.profile.level, 'grade_11');
  assert.equal(context.profile.gpa, 4.5);
  assert.equal(context.profile.targetYear, 2029);
  assert.deepEqual(context.profile.fields, ['cs_it']);
  const anonymous = computeRecommendations({ ...profile, name: '', age: undefined }, UNIVERSITIES, 'en');
  assert.deepEqual(recommendations.map(item => [item.university.id, item.matchScore]), anonymous.map(item => [item.university.id, item.matchScore]));
});

test('the server removes legacy identity aliases and does not rebuild applicant identity', () => {
  const parsed = parseContext({
    profile: {
      ...profile,
      firstName: 'LEGACY_FIRST',
      last_name: 'LEGACY_LAST',
      displayName: 'LEGACY_DISPLAY',
      nickname: 'LEGACY_NICK',
      birthDate: '2009-01-01',
      dateOfBirth: '2009-01-01',
      email: 'identity@example.invalid',
      phone: '+000000000',
    },
  });
  assert.ok(parsed);
  const parsedProfile = parsed.profile as Record<string, unknown>;
  for (const key of ['name', 'age', 'firstName', 'last_name', 'displayName', 'nickname', 'birthDate', 'dateOfBirth', 'email', 'phone']) {
    assert.equal(Object.hasOwn(parsedProfile, key), false, key);
  }
  const trusted = buildTrustedAdmissionsContext(parsed, 'en');
  assert.ok(trusted.profile, 'a valid educational profile still produces a trusted context');
  assert.doesNotMatch(JSON.stringify(trusted), /IDENTITY_NAME_SHOULD_NOT_TRAVEL|LEGACY_|identity@example/);
  assert.equal(Object.hasOwn(trusted.profile as object, 'name'), false);
  assert.equal(Object.hasOwn(trusted.profile as object, 'age'), false);
});

test('context sanitization excludes camelCase credentials and account identifiers at every depth', () => {
  const privateKeys = [
    'accessToken', 'refreshToken', 'apiKey', 'openaiApiKey', 'OPENAI_API_KEY',
    'clientSecret', 'serviceRoleKey', 'privateKey', 'sessionId', 'phoneNumber',
    'userId', 'authorization', 'cookieJar', 'password',
  ];
  const secrets = Object.fromEntries(privateKeys.map((key, index) => [key, `CREDENTIAL_MARKER_${index}`]));
  const parsed = parseContext({
    profile: { ...secrets, level: 'grade_11', gpa: 4.5 },
    diagnostics: { summary: 'A useful educational summary.', nested: secrets },
    recommendations: [{ id: 'nu-cs', ...secrets }],
    roadmap: [{ title: 'Review admissions requirements', ...secrets }],
    portfolio: { skills: 'TypeScript', nested: [secrets] },
  });
  assert.ok(parsed);
  const text = JSON.stringify(parsed);
  for (let index = 0; index < privateKeys.length; index += 1) {
    assert.equal(text.includes(`CREDENTIAL_MARKER_${index}`), false, privateKeys[index]);
  }
  assert.match(text, /TypeScript|Review admissions requirements/);
  assert.equal((parsed.profile as Record<string, unknown>).gpa, 4.5);
});

test('explicit authored messages and review documents remain user content, not falsely anonymous data', () => {
  const authored = 'My name is Example Applicant. Please review this text I explicitly provided.';
  assert.equal(parseMessages([{ role: 'user', text: authored }])?.[0].text, authored);
  assert.equal(parseDocument({ type: 'cv', text: authored })?.text, authored);
});
