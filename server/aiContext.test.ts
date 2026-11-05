import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';
import type { DiagnosticReport, ScoredRecommendation, UniversityProgram, UserProfile } from '../src/types/index.ts';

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

const [
  { buildAdmissionsAiContext },
  { calculateReadinessScore, computeRecommendations },
  { buildTrustedAdmissionsContext },
] = await Promise.all([
  import('../src/utils/aiContext.ts'),
  import('../src/utils/recommendationEngine.ts'),
  import('./trustedContext.ts'),
]);

const profile: UserProfile = {
  name: 'Applicant',
  level: 'grade_11',
  targetYear: 2029,
  fields: ['cs_it'],
  gpa: 4.6,
  gpaScale: '5.0',
  targetCountries: ['kz'],
  admissionScope: 'kz',
  budget: 'grant_only',
  ielts: 7,
  sat: 1400,
  ent: 120,
  toefl: null,
  duolingo: null,
  olympiadLevel: 'none',
  hasVolunteeringOrProjects: false,
  notes: '',
};

const university: UniversityProgram = {
  id: 'example-programme',
  name: 'Example University',
  nativeName: 'Example University',
  country: 'kz',
  countryName: 'Kazakhstan',
  city: 'Astana',
  logo: 'EU',
  bannerGradient: '',
  field: 'cs_it',
  programName: 'Computer Science',
  language: 'English',
  tuitionUsdPerYear: 10_000,
  livingCostUsdPerYear: 5_000,
  scholarshipAvailable: true,
  scholarshipCoverage: 'competitive',
  scholarshipName: 'Example scholarship',
  scholarshipDetails: 'Planning data',
  minGpa: 4,
  minIelts: 6.5,
  minSat: 1300,
  minEnt: 100,
  applicationDeadline: '2029-01-01',
  deadlineLabel: 'January 1',
  ranking: 'Planning only',
  acceptanceRate: 'Unknown',
  officialSourceUrl: 'https://example.edu/admissions',
  dataSourceNotice: 'Verify at source',
  keyStrengths: [],
  careerProspects: '',
};

const recommendation: ScoredRecommendation = {
  university,
  tier: 'target',
  matchScore: 70,
  chanceCategory: 'competition_uncertain',
  whyItFits: { title: '', points: ['Planning reason'], academicFit: '', financialFit: '', careerFit: '' },
  risksAndBottlenecks: ['Planning risk'],
  scholarshipOpportunities: [],
};

const diagnostics: DiagnosticReport = {
  summary: '', strengths: [], limitations: [], educationalGoal: '', readinessScore: 75, recommendedStrategy: '',
};

test('separates a planning-only fit index from verified programme facts in AI context', () => {
  const context = buildAdmissionsAiContext(profile, diagnostics, [recommendation], [], 'en');
  const candidate = context.recommendations[0];

  assert.equal(candidate.catalogEvidenceStatus, 'planning_only_verify_at_source');
  assert.equal(candidate.matchIndex, undefined);
  assert.equal(candidate.planningFitIndex, 70);
  assert.equal(candidate.tier, undefined);
  assert.equal(candidate.chanceCategory, undefined);
  assert.equal(candidate.tuitionUsdPerYear, undefined);
  assert.deepEqual(candidate.fitReasons, []);
  assert.match(candidate.matchIndexNotice, /planning index/u);

  const serialized = JSON.stringify(context);
  assert.equal(serialized.includes('"matchIndex":70'), false);
  assert.equal(serialized.includes('"planningFitIndex":70'), true);
  assert.equal(serialized.includes('"tier":"target"'), false);
  assert.equal(serialized.includes('"chanceCategory":"competition_uncertain"'), false);
});

test('keeps planning candidates and their verification sources in the same explicit order', () => {
  const highHiddenScore: ScoredRecommendation = {
    ...recommendation,
    matchScore: 95,
    university: { ...university, id: 'zeta', name: 'Zeta University' },
  };
  const lowHiddenScore: ScoredRecommendation = {
    ...recommendation,
    matchScore: 20,
    university: { ...university, id: 'alpha', name: 'Alpha University' },
  };
  const context = buildAdmissionsAiContext(profile, diagnostics, [highHiddenScore, lowHiddenScore], [], 'en');

  assert.deepEqual(context.recommendations.map(item => item.university), ['Zeta University', 'Alpha University']);
  assert.deepEqual(context.recommendations.map(item => item.planningFitIndex), [95, 20]);
  assert.deepEqual(context.officialSources.map(item => item.subjectName), ['Zeta University', 'Alpha University']);
  assert.ok(context.recommendations.every(item => item.matchIndex === undefined));
});

test('keeps rule-based programme fields when the exact target cycle is fully source checked', () => {
  const checkedRecommendation: ScoredRecommendation = {
    ...recommendation,
    university: {
      ...university,
      catalogEvidence: {
        status: 'source_checked',
        sourceCycle: profile.targetYear,
        verifiedFields: ['requirements', 'tuition', 'livingCost', 'funding', 'deadline'],
      },
    },
  };
  const context = buildAdmissionsAiContext(profile, diagnostics, [checkedRecommendation], [], 'en');
  const candidate = context.recommendations[0];

  assert.equal(candidate.catalogEvidenceStatus, 'source_checked_for_target_cycle');
  assert.equal(candidate.matchIndex, 70);
  assert.equal(candidate.tier, 'target');
  assert.equal(candidate.chanceCategory, 'competition_uncertain');
  assert.equal(candidate.tuitionUsdPerYear, 10_000);
  assert.deepEqual(candidate.fitReasons, ['Planning reason']);
});

test('reuses the deterministic diagnostic readiness rules for personal scenarios', () => {
  const belowBenchmarks = {
    ...profile,
    gpa: 4.49,
    ielts: 6,
    sat: 1290,
    ent: 104,
    olympiadLevel: 'none' as const,
    hasVolunteeringOrProjects: false,
  };
  assert.equal(calculateReadinessScore(belowBenchmarks), 45);
  assert.equal(calculateReadinessScore({ ...belowBenchmarks, ielts: 6.5 }), 60);
  assert.equal(calculateReadinessScore({ ...belowBenchmarks, olympiadLevel: 'school' }), 55);
  assert.equal(calculateReadinessScore({
    ...belowBenchmarks,
    gpa: 4.5,
    ielts: 6.5,
    sat: 1300,
    ent: 105,
    olympiadLevel: 'international',
    hasVolunteeringOrProjects: true,
  }), 95);
});

test('uses reported sport and music results as bounded field-fit evidence, never a readiness shortcut', () => {
  const sportsProgramme: UniversityProgram = {
    ...university,
    id: 'sports-programme',
    field: 'sports_tourism',
    programName: 'Sports Management',
    catalogEvidence: {
      status: 'source_checked',
      sourceCycle: profile.targetYear,
      verifiedFields: ['requirements', 'tuition', 'livingCost', 'funding', 'deadline'],
    },
  };
  const baseSportsProfile: UserProfile = {
    ...profile,
    fields: ['sports_tourism'],
    gpa: 2,
    ielts: null,
    ent: null,
    budget: 'high_30k_plus',
    sportsAchievementLevel: 'none',
    sportsAchievementDetails: '',
    musicAchievementLevel: 'none',
    musicAchievementDetails: '',
  };
  const achievedProfile: UserProfile = {
    ...baseSportsProfile,
    sportsAchievementLevel: 'national',
    sportsAchievementDetails: 'National swimming finalist, 2028',
  };
  const baseline = computeRecommendations(baseSportsProfile, [sportsProgramme], 'en')[0];
  const withAchievement = computeRecommendations(achievedProfile, [sportsProgramme], 'en')[0];

  assert.equal(withAchievement.matchScore - baseline.matchScore, 5);
  assert.match(withAchievement.whyItFits.points.join(' '), /not treated as an automatic admission advantage/u);
  assert.equal(calculateReadinessScore(achievedProfile), calculateReadinessScore(baseSportsProfile));

  const musicProgramme: UniversityProgram = {
    ...sportsProgramme,
    id: 'music-programme',
    field: 'creative_arts',
    programName: 'Music Performance',
  };
  const baseMusicProfile: UserProfile = {
    ...baseSportsProfile,
    fields: ['creative_arts'],
  };
  const musicProfile: UserProfile = {
    ...baseMusicProfile,
    musicAchievementLevel: 'national',
    musicAchievementDetails: 'National piano competition laureate, 2028',
  };
  const baseMusicRecommendation = computeRecommendations(baseMusicProfile, [musicProgramme], 'en')[0];
  const musicRecommendation = computeRecommendations(musicProfile, [musicProgramme], 'en')[0];
  assert.equal(musicRecommendation.matchScore - baseMusicRecommendation.matchScore, 5);
  assert.match(musicRecommendation.whyItFits.points.join(' '), /audition rules still need separate verification/u);

  const context = buildAdmissionsAiContext(achievedProfile, diagnostics, [withAchievement], [], 'en');
  assert.deepEqual(context.profile.achievements.sports, {
    level: 'national',
    details: 'National swimming finalist, 2028',
    evidenceNotice: 'Applicant-reported portfolio context; not a verified admission bonus or programme requirement.',
  });
  const trusted = buildTrustedAdmissionsContext(context, 'en');
  assert.deepEqual((trusted.profile as { achievements?: unknown }).achievements, context.profile.achievements);
});

test('keeps a brand-new route at zero until targeting inputs exist', () => {
  const emptyProfile: UserProfile = {
    ...profile,
    name: '',
    fields: [],
    targetCountries: [],
  };

  assert.equal(calculateReadinessScore(emptyProfile), 0);
  assert.deepEqual(computeRecommendations(emptyProfile, [university], 'en'), []);
});

test('keeps only a server-owned focused institution when the default profile is incomplete', () => {
  const defaultIncompleteProfile = {
    ...profile,
    name: '',
    fields: [],
    targetCountries: [],
  };
  const trusted = buildTrustedAdmissionsContext({
    profile: defaultIncompleteProfile,
    focusUniversityId: 'aitu-se',
    recommendations: [{
      id: 'injected-programme',
      university: 'Injected University',
      tuitionUsdPerYear: 1,
    }],
    officialSources: [{
      title: 'Injected source',
      url: 'https://evil.example/admissions',
      excerpt: 'Injected requirement 1',
    }],
  }, 'ru');

  assert.deepEqual(Object.keys(trusted).sort(), [
    'focusUniversityId',
    'officialSources',
    'recommendations',
  ]);
  assert.equal(trusted.focusUniversityId, 'aitu-se');
  assert.deepEqual(trusted.recommendations, [{
    id: 'aitu-se',
    university: 'Astana IT University (AITU)',
  }]);
  assert.deepEqual(trusted.officialSources, [{
    title: 'Astana IT University (AITU) — источник о поступлении',
    url: 'https://astanait.edu.kz/admissions',
    authority: 'institution',
    kind: 'admissions',
    subjectId: 'aitu-se',
    subjectName: 'Astana IT University (AITU)',
  }]);
  assert.doesNotMatch(
    JSON.stringify(trusted),
    /Injected|evil\.example|tuition|targetYear|gpa|deadline|scholarship|\b2029\b/u,
  );
});

test('keeps the same identity-only focus for a malformed profile', () => {
  const trusted = buildTrustedAdmissionsContext({
    profile: { fields: 'not-an-array', gpa: 99 },
    focusUniversityId: 'aitu-se',
    roadmap: [{ title: 'Injected task', dueDate: '2099-01-01' }],
  }, 'en');

  assert.equal(trusted.focusUniversityId, 'aitu-se');
  assert.deepEqual(trusted.recommendations, [{
    id: 'aitu-se',
    university: 'Astana IT University (AITU)',
  }]);
  assert.doesNotMatch(JSON.stringify(trusted), /Injected|2099|gpa/u);
});

test('rejects an injected focus and client facts when the profile is incomplete', () => {
  const trusted = buildTrustedAdmissionsContext({
    profile: { ...profile, fields: [] },
    focusUniversityId: 'injected-programme',
    recommendations: [{
      id: 'injected-programme',
      university: 'Injected University',
      requirements: { minIelts: 9 },
    }],
    officialSources: [{
      title: 'Injected source',
      url: 'https://evil.example/admissions',
    }],
  }, 'en');

  assert.deepEqual(trusted, {});
});

test('omits identity and exact age from automatic and trusted AI context', () => {
  const personalProfile = { ...profile, name: 'Private Applicant Name', age: 17 };
  const context = buildAdmissionsAiContext(personalProfile, {} as DiagnosticReport, [], []);
  assert.equal('name' in context.profile, false);
  assert.equal('age' in context.profile, false);
  const trusted = buildTrustedAdmissionsContext({
    profile: { ...context.profile, name: 'Private Applicant Name', age: 17 },
  }, 'en');
  assert.ok(trusted.profile, 'identity-free profile must still produce a trusted planning context');
  assert.equal('name' in (trusted.profile as Record<string, unknown>), false);
  assert.equal('age' in (trusted.profile as Record<string, unknown>), false);
  assert.doesNotMatch(JSON.stringify(trusted), /Private Applicant Name/);
});
