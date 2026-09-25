import { UNIVERSITIES } from '../src/data/universities.js';
import type { AdditionalExamKey, UserProfile } from '../src/types/index.js';
import { buildAdmissionsAiContext } from '../src/utils/aiContext.js';
import { isSourceCheckedForTargetCycle } from '../src/utils/catalogEvidence.js';
import { generatePersonalRoadmap } from '../src/utils/roadmapGenerator.js';
import { computeRecommendations, generateDiagnostics } from '../src/utils/recommendationEngine.js';
import type { SafeContext } from './chachPayload.js';

type AppLanguage = 'ru' | 'kk' | 'en';

const levels = new Set(['grade_9', 'grade_10', 'grade_11', 'graduate', 'gap_year']);
const fields = new Set(['cs_it', 'engineering', 'business_econ', 'medicine_bio', 'design_media', 'humanities_law', 'creative_arts', 'sports_tourism', 'military_security', 'agriculture_environment', 'aviation_transport']);
const countries = new Set(['kz', 'eu_germany', 'eu_italy', 'eu_france', 'eu_netherlands', 'eu_uk', 'eu_finland', 'eu_sweden', 'eu_poland', 'eu_czech', 'eu_hungary', 'canada', 'australia', 'turkey', 'uae', 'china', 'japan', 'singapore', 'malaysia', 'hong_kong', 'usa', 'asia_korea']);
const scopes = new Set(['kz', 'international', 'both']);
const entCombinations = new Set(['math_physics', 'math_informatics', 'math_geography', 'biology_chemistry', 'biology_geography', 'foreign_world_history', 'geography_foreign', 'world_history_law', 'world_history_geography', 'language_literature', 'chemistry_physics', 'creative_exams']);
const budgets = new Set(['grant_only', 'low_5k', 'mid_15k', 'high_30k_plus']);
const olympiadLevels = new Set(['none', 'school', 'city', 'republic', 'international']);
const additionalExamLimits: Record<AdditionalExamKey, [number, number]> = {
  nuet: [0, 250],
  ib: [0, 45],
  a_level_ucas: [0, 168],
  gre: [260, 340],
  gmat: [205, 805],
};

const isRecord = (value: unknown): value is Record<string, unknown> => (
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)
);
const isBoundedNumber = (value: unknown, min: number, max: number): value is number => (
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
);
const isNullableScore = (value: unknown, min: number, max: number) => value === null || isBoundedNumber(value, min, max);
const isEnum = (set: Set<string>, value: unknown): value is string => typeof value === 'string' && set.has(value);
const isEnumList = (set: Set<string>, value: unknown, max: number): value is string[] => (
  Array.isArray(value) && value.length <= max && value.every(item => isEnum(set, item))
);

function parseAdditionalExams(value: unknown) {
  if (value === undefined) return {};
  if (!isRecord(value)) return null;
  const exams: Partial<Record<AdditionalExamKey, number>> = {};
  for (const [key, limits] of Object.entries(additionalExamLimits) as Array<[AdditionalExamKey, [number, number]]>) {
    const score = value[key];
    if (score === undefined) continue;
    if (!isBoundedNumber(score, limits[0], limits[1])) return null;
    exams[key] = score;
  }
  return exams;
}

function parseProfile(value: unknown): UserProfile | null {
  if (!isRecord(value)) return null;
  const additionalExams = parseAdditionalExams(value.exams && isRecord(value.exams)
    ? value.exams.additional
    : value.additionalExams);
  const exams = isRecord(value.exams) ? value.exams : value;
  if (
    typeof value.name !== 'string' || value.name.length > 100
    || !isEnum(levels, value.level)
    || !Number.isInteger(value.targetYear) || !isBoundedNumber(value.targetYear, 2020, 2045)
    || !isEnumList(fields, value.fields, 6) || value.fields.length === 0
    || !isBoundedNumber(value.gpa, 0, 5)
    || (value.gpaScale !== '4.0' && value.gpaScale !== '5.0')
    || !isEnumList(countries, value.targetCountries, 24)
    || (value.gpaScale === '4.0' && value.gpa > 4)
    || (value.admissionScope !== undefined && !isEnum(scopes, value.admissionScope))
    || (value.entCombination !== undefined && !isEnum(entCombinations, value.entCombination))
    || !isEnum(budgets, value.budget)
    || !isNullableScore(exams.ielts, 0, 9)
    || !isNullableScore(exams.sat, 400, 1600)
    || !isNullableScore(exams.ent, 0, 140)
    || !isNullableScore(exams.toefl, 0, 120)
    || !isNullableScore(exams.duolingo, 10, 160)
    || additionalExams === null
    || !isEnum(olympiadLevels, value.olympiadLevel)
    || typeof value.hasVolunteeringOrProjects !== 'boolean'
    || (value.notes !== undefined && typeof value.notes !== 'string')
  ) return null;

  return {
    name: value.name,
    level: value.level as UserProfile['level'],
    targetYear: value.targetYear,
    fields: value.fields as UserProfile['fields'],
    gpa: value.gpa,
    gpaScale: value.gpaScale,
    targetCountries: value.targetCountries as UserProfile['targetCountries'],
    admissionScope: value.admissionScope as UserProfile['admissionScope'],
    entCombination: value.entCombination as UserProfile['entCombination'],
    budget: value.budget as UserProfile['budget'],
    ielts: exams.ielts as number | null,
    sat: exams.sat as number | null,
    ent: exams.ent as number | null,
    toefl: exams.toefl as number | null,
    duolingo: exams.duolingo as number | null,
    additionalExams,
    olympiadLevel: value.olympiadLevel as UserProfile['olympiadLevel'],
    hasVolunteeringOrProjects: value.hasVolunteeringOrProjects,
    notes: typeof value.notes === 'string' ? value.notes : '',
  };
}

function requestedRecommendationIds(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.flatMap(item => isRecord(item) && typeof item.id === 'string' ? [item.id] : []).slice(0, 8);
}

function requestedRoadmapState(value: unknown) {
  if (!Array.isArray(value)) return { universityIds: [] as string[], completedTaskIds: new Set<string>() };
  const universityIds: string[] = [];
  const completedTaskIds = new Set<string>();
  value.slice(0, 80).forEach(item => {
    if (!isRecord(item)) return;
    if (typeof item.relatedUniversityId === 'string' && item.relatedUniversityId.length <= 100) {
      universityIds.push(item.relatedUniversityId);
    }
    if (item.isCompleted === true && typeof item.id === 'string' && item.id.length <= 160) {
      completedTaskIds.add(item.id);
    }
  });
  return { universityIds: [...new Set(universityIds)], completedTaskIds };
}

function personalization(value: unknown) {
  if (!isRecord(value) || !isRecord(value.personalization)) return undefined;
  const mbti = typeof value.personalization.mbti === 'string' ? value.personalization.mbti.slice(0, 120) : undefined;
  const career = typeof value.personalization.career === 'string' ? value.personalization.career.slice(0, 160) : undefined;
  return mbti || career ? { mbti, career } : undefined;
}

function localizedAdmissionsSource(name: string, language: AppLanguage) {
  const label = language === 'kk'
    ? 'қабылдау жөніндегі дереккөз'
    : language === 'en'
      ? 'admissions source'
      : 'источник о поступлении';
  return `${name} — ${label}`;
}

function catalogOnlyRecommendation(university: (typeof UNIVERSITIES)[number], targetYear: number) {
  const sourceCheckedForTargetCycle = isSourceCheckedForTargetCycle(university, targetYear);
  return {
    id: university.id,
    university: university.name,
    programme: university.programName,
    country: university.countryName,
    catalogOnly: true,
    catalogOnlyNotice: 'Server catalogue facts only; no fit score was calculated for this focus programme.',
    catalogEvidenceStatus: sourceCheckedForTargetCycle
      ? 'source_checked_for_target_cycle'
      : 'planning_only_verify_at_source',
    tuitionUsdPerYear: sourceCheckedForTargetCycle ? university.tuitionUsdPerYear : undefined,
    livingCostUsdPerYear: sourceCheckedForTargetCycle ? university.livingCostUsdPerYear : undefined,
    scholarship: sourceCheckedForTargetCycle ? university.scholarshipName : undefined,
    scholarshipCoverage: sourceCheckedForTargetCycle ? university.scholarshipCoverage : undefined,
    deadline: sourceCheckedForTargetCycle ? university.applicationDeadline : undefined,
    deadlineNotice: sourceCheckedForTargetCycle
      ? undefined
      : `No source-checked deadline for target cycle ${targetYear}; verify the current admissions page.`,
    requirements: {
      minGpa: sourceCheckedForTargetCycle ? university.minGpa : undefined,
      minIelts: sourceCheckedForTargetCycle ? university.minIelts : undefined,
      minSat: sourceCheckedForTargetCycle ? university.minSat : undefined,
      minEnt: sourceCheckedForTargetCycle ? university.minEnt : undefined,
    },
  };
}

/**
 * Rebuilds every institution fact, score and source from the server-owned
 * catalogue. Browser context is used only for the applicant's own data and
 * local task completion state.
 */
export function buildTrustedAdmissionsContext(context: SafeContext, language: AppLanguage): SafeContext {
  const profile = parseProfile(context.profile);
  if (!profile) {
    // Fail closed. A malformed browser profile must never turn arbitrary
    // client fields, roadmap text or numbers into server-grounded evidence.
    return {};
  }

  const computed = computeRecommendations(profile, UNIVERSITIES, language);
  const byId = new Map(computed.map(recommendation => [recommendation.university.id, recommendation]));
  const requested = [...new Set([
    ...(context.focusUniversityId ? [context.focusUniversityId] : []),
    ...requestedRecommendationIds(context.recommendations),
  ])].slice(0, 8);
  const selected = (requested.length ? requested.map(id => byId.get(id)).filter(Boolean) : computed.slice(0, 8))
    .slice(0, 8) as typeof computed;
  const diagnostics = generateDiagnostics(profile, computed, language);
  const roadmapState = requestedRoadmapState(context.roadmap);
  const roadmapUniversityIds = roadmapState.universityIds.filter(id => byId.has(id)).slice(0, 8);
  const trustedRoadmap = generatePersonalRoadmap(
    profile,
    computed,
    roadmapUniversityIds.length ? roadmapUniversityIds : selected.map(item => item.university.id),
    language,
  ).map(task => ({ ...task, isCompleted: roadmapState.completedTaskIds.has(task.id) }));
  const trusted = buildAdmissionsAiContext(profile, diagnostics, selected, trustedRoadmap, language, personalization(context.profile));
  const focusUniversity = context.focusUniversityId
    ? UNIVERSITIES.find(university => university.id === context.focusUniversityId)
    : undefined;
  const focusNeedsCatalogEntry = focusUniversity
    && !selected.some(recommendation => recommendation.university.id === focusUniversity.id);

  if (focusNeedsCatalogEntry) {
    trusted.recommendations = [catalogOnlyRecommendation(focusUniversity, profile.targetYear), ...trusted.recommendations].slice(0, 8) as typeof trusted.recommendations;
    trusted.officialSources = [{
      title: localizedAdmissionsSource(focusUniversity.name, language),
      url: focusUniversity.officialSourceUrl,
      excerpt: isSourceCheckedForTargetCycle(focusUniversity, profile.targetYear)
        ? 'The catalogue fields supplied to AI were source-checked for the applicant target cycle.'
        : 'Planning catalogue link only. Numeric requirements, costs, funding and deadlines are not supplied as facts for this target cycle.',
      authority: 'institution',
      kind: 'admissions',
      subjectId: focusUniversity.id,
      subjectName: focusUniversity.name,
    }, ...trusted.officialSources].filter((source, index, sources) => (
      sources.findIndex(candidate => candidate.url === source.url) === index
    )).slice(0, 12) as typeof trusted.officialSources;
  }

  return {
    ...trusted,
    ...(focusUniversity ? { focusUniversityId: focusUniversity.id } : {}),
  };
}
