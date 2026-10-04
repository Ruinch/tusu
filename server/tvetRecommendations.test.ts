import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { register } from 'node:module';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import type { DiagnosticReport, UserProfile } from '../src/types/index.ts';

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

// Keep the imported Node helpers live so --experimental-strip-types does not
// treat them as an accidental dead import on older Node 22 patch releases.
void access;
void fileURLToPath;

const [{ UNIVERSITIES }, { computeRecommendations }, { buildAdmissionsAiContext }, { generatePersonalRoadmap }] = await Promise.all([
  import('../src/data/universities.ts'),
  import('../src/utils/recommendationEngine.ts'),
  import('../src/utils/aiContext.ts'),
  import('../src/utils/roadmapGenerator.ts'),
]);

const tipoProfile: UserProfile = {
  name: 'College graduate',
  level: 'college_graduate',
  educationGoal: 'university',
  universityRouteVariant: 'shortened_grant',
  tvetField: 'cs_it',
  tvetSpecialty: '06130100 — Software',
  targetYear: 2027,
  fields: ['cs_it'],
  gpa: 4.4,
  gpaScale: '5.0',
  targetCountries: ['kz'],
  admissionScope: 'kz',
  budget: 'grant_only',
  ielts: 5.5,
  sat: null,
  ent: null,
  tvetUntScore: 45,
  toefl: null,
  duolingo: null,
  olympiadLevel: 'none',
  hasVolunteeringOrProjects: false,
  notes: '',
};

const diagnostics: DiagnosticReport = {
  summary: '', strengths: [], limitations: [], educationalGoal: '', readinessScore: 60, recommendedStrategy: '',
};

test('college graduates receive actual Kazakhstan university candidates', () => {
  const recommendations = computeRecommendations(tipoProfile, UNIVERSITIES, 'ru');
  assert.ok(recommendations.length >= 3);
  assert.ok(recommendations.every(item => item.university.country === 'kz'));
  assert.ok(recommendations.every(item => item.university.field === 'cs_it'));
  assert.ok(recommendations.every(item => item.tvetPathway));
});

test('AITU models IELTS as an AET English exemption, never as grant probability', () => {
  const recommendation = computeRecommendations(tipoProfile, UNIVERSITIES, 'ru')
    .find(item => item.university.id === 'aitu-se');

  assert.ok(recommendation?.tvetPathway);
  assert.equal(recommendation.tvetPathway.routeStatus, 'source_backed');
  assert.equal(recommendation.tvetPathway.programmeGroup, 'B057 · Information Technology');
  assert.equal(recommendation.tvetPathway.requiredTvetUntScore, 45);
  assert.match(recommendation.tvetPathway.languageBenefit ?? '', /освобождает от английского модуля AET/u);
  assert.match(recommendation.tvetPathway.languageBenefit ?? '', /не гарантирует грант/u);
  assert.equal(recommendation.chanceCategory, 'competition_uncertain');
});

test('missing IELTS keeps the AET route open and does not become a failed requirement', () => {
  const recommendation = computeRecommendations({ ...tipoProfile, ielts: null }, UNIVERSITIES, 'ru')
    .find(item => item.university.id === 'aitu-se');

  assert.match(recommendation?.tvetPathway?.languageBenefit ?? '', /можно пройти сам модуль AET/u);
  assert.equal(recommendation?.risksAndBottlenecks.some(item => /IELTS.*не сдан/u.test(item)), false);
});

test('a different diploma field falls back to the full route instead of claiming relatedness', () => {
  const recommendations = computeRecommendations({ ...tipoProfile, tvetField: 'business_econ' }, UNIVERSITIES, 'en');
  assert.ok(recommendations.length > 0);
  assert.ok(recommendations.every(item => item.tvetPathway?.relatedness === 'different_field'));
  assert.ok(recommendations.every(item => item.tvetPathway?.routeStatus === 'full_route_only'));
  assert.ok(recommendations.every(item => item.matchScore <= 55));
});

test('trusted AI context keeps the source-backed TVET route and its verification source', () => {
  const recommendations = computeRecommendations(tipoProfile, UNIVERSITIES, 'en');
  const aitu = recommendations.find(item => item.university.id === 'aitu-se');
  assert.ok(aitu);
  const context = buildAdmissionsAiContext(tipoProfile, diagnostics, [aitu], [], 'en');
  const candidate = context.recommendations[0];

  assert.equal(candidate.tvetPathway?.routeStatus, 'source_backed');
  assert.equal(candidate.tvetPathway?.requiredTvetUntScore, 45);
  assert.match(context.officialSources[0]?.url ?? '', /admission-after-college/u);
  assert.equal(candidate.matchIndex, undefined);
  assert.equal(candidate.planningFitIndex, aitu.matchScore);
});

test('the roadmap becomes university-specific after a TVET candidate is selected', () => {
  const recommendations = computeRecommendations(tipoProfile, UNIVERSITIES, 'ru');
  const tasks = generatePersonalRoadmap(tipoProfile, recommendations, ['aitu-se'], 'ru');
  const verification = tasks.find(task => task.id === 'tipo-related-aitu-se');

  assert.ok(verification);
  assert.match(verification.title, /AITU/u);
  assert.match(verification.sourceUrl ?? '', /admission-after-college/u);
  assert.ok(tasks.some(task => task.id === 'tipo-ent-prep'));
});

test('AITU IELTS benefit is visible on the regular Kazakhstan route too', () => {
  const schoolProfile: UserProfile = {
    ...tipoProfile,
    level: 'grade_11',
    universityRouteVariant: 'full',
    entCombination: 'math_informatics',
    ent: 110,
    tvetUntScore: null,
    tvetField: undefined,
    tvetSpecialty: '',
  };
  const recommendation = computeRecommendations(schoolProfile, UNIVERSITIES, 'ru')
    .find(item => item.university.id === 'aitu-se');
  assert.ok(recommendation);
  assert.ok(recommendation.whyItFits.points.some(item => /освобождает от английского модуля AET/u.test(item)));
});

test('an undated catalogue source creates a programme-specific verification task, not an official deadline', () => {
  const schoolProfile: UserProfile = {
    ...tipoProfile,
    level: 'grade_11',
    universityRouteVariant: 'full',
    targetYear: 2026,
    entCombination: 'math_informatics',
    ent: 110,
    tvetUntScore: null,
    tvetField: undefined,
    tvetSpecialty: '',
  };
  const recommendations = computeRecommendations(schoolProfile, UNIVERSITIES, 'ru');
  const tasks = generatePersonalRoadmap(schoolProfile, recommendations, ['aitu-se'], 'ru');
  const verification = tasks.find(task => task.id === 'verify-cycle-aitu-se');

  assert.ok(verification);
  assert.equal(verification.dateKind, 'planning_target');
  assert.equal(verification.relatedUniversityId, 'aitu-se');
  assert.equal(verification.sourceUrl, 'https://astanait.edu.kz/admissions');
  assert.match(verification.actionGuide ?? '', /стоимость/u);
  assert.match(verification.actionGuide ?? '', /язык/u);
  assert.match(verification.actionGuide ?? '', /дедлайн/u);
  assert.equal(tasks.some(task => task.id === 'apply-aitu-se'), false);
});

test('reported sports or music results create a neutral evidence-pack task on a domestic route', () => {
  const schoolProfile: UserProfile = {
    ...tipoProfile,
    level: 'grade_11',
    universityRouteVariant: 'full',
    entCombination: 'math_informatics',
    ent: 110,
    tvetUntScore: null,
    tvetField: undefined,
    tvetSpecialty: '',
    sportsAchievementLevel: 'national',
    sportsAchievementDetails: 'National youth tournament, 2025',
    musicAchievementLevel: 'none',
    musicAchievementDetails: '',
  };
  const tasks = generatePersonalRoadmap(schoolProfile, computeRecommendations(schoolProfile, UNIVERSITIES, 'ru'), [], 'ru');
  const evidenceTask = tasks.find(task => task.id === 'portfolio');

  assert.ok(evidenceTask);
  assert.match(evidenceTask.title, /спортивных и музыкальных достижений/u);
  assert.match(evidenceTask.description, /диплом|протокол/u);
  assert.match(evidenceTask.description, /не обещание льготы/u);
  assert.match(evidenceTask.actionGuide ?? '', /каждой выбранной программы/u);
});
