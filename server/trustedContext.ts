import { UNIVERSITIES } from '../src/data/universities.js';
import type { AdditionalExamKey, RoadmapTask, UserProfile } from '../src/types/index.js';
import { buildAdmissionsAiContext } from '../src/utils/aiContext.js';
import { isSourceCheckedForTargetCycle } from '../src/utils/catalogEvidence.js';
import { generatePersonalRoadmap } from '../src/utils/roadmapGenerator.js';
import { computeRecommendations, generateDiagnostics } from '../src/utils/recommendationEngine.js';
import { computeCollegeRecommendations, generateCollegeDiagnostics, generateGrade9DecisionDiagnostics, generateTipoDiagnostics } from '../src/utils/collegeEngine.js';
import type { SafeContext } from './chachPayload.js';

type AppLanguage = 'ru' | 'kk' | 'en';

const levels = new Set(['grade_9', 'grade_10', 'grade_11', 'graduate', 'gap_year', 'college_student', 'college_graduate']);
const educationGoals = new Set(['university', 'college', 'decide_after_grade_9']);
const universityRoutes = new Set(['full', 'shortened_grant', 'shortened_paid']);
const collegeFunding = new Set(['state_order', 'paid', 'either']);
const fields = new Set(['cs_it', 'engineering', 'business_econ', 'medicine_bio', 'design_media', 'humanities_law', 'creative_arts', 'sports_tourism', 'military_security', 'agriculture_environment', 'aviation_transport']);
const countries = new Set(['kz', 'eu_germany', 'eu_italy', 'eu_france', 'eu_netherlands', 'eu_uk', 'eu_finland', 'eu_sweden', 'eu_poland', 'eu_czech', 'eu_hungary', 'canada', 'australia', 'turkey', 'uae', 'china', 'japan', 'singapore', 'malaysia', 'hong_kong', 'usa', 'asia_korea']);
const scopes = new Set(['kz', 'international', 'both']);
const entCombinations = new Set(['math_physics', 'math_informatics', 'math_geography', 'biology_chemistry', 'biology_geography', 'foreign_world_history', 'geography_foreign', 'world_history_law', 'world_history_geography', 'language_literature', 'chemistry_physics', 'creative_exams']);
const budgets = new Set(['grant_only', 'low_5k', 'mid_15k', 'high_30k_plus']);
const olympiadLevels = new Set(['none', 'school', 'city', 'republic', 'international']);
const achievementLevels = new Set(['none', 'school', 'city', 'regional', 'national', 'international']);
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
  const achievements = isRecord(value.achievements) ? value.achievements : null;
  const sportsAchievement = achievements && isRecord(achievements.sports) ? achievements.sports : null;
  const musicAchievement = achievements && isRecord(achievements.music) ? achievements.music : null;
  const sportsAchievementLevel = sportsAchievement?.level ?? value.sportsAchievementLevel ?? 'none';
  const sportsAchievementDetails = sportsAchievement?.details ?? value.sportsAchievementDetails ?? '';
  const musicAchievementLevel = musicAchievement?.level ?? value.musicAchievementLevel ?? 'none';
  const musicAchievementDetails = musicAchievement?.details ?? value.musicAchievementDetails ?? '';
  if (
    typeof value.name !== 'string' || value.name.length > 100
    || (value.age !== undefined && (!Number.isInteger(value.age) || !isBoundedNumber(value.age, 10, 100)))
    || !isEnum(levels, value.level)
    || !Number.isInteger(value.targetYear) || !isBoundedNumber(value.targetYear, 2020, 2045)
    || !isEnumList(fields, value.fields, 6) || value.fields.length === 0
    || !isBoundedNumber(value.gpa, 0, 5)
    || (value.gpaScale !== '4.0' && value.gpaScale !== '5.0')
    || !isEnumList(countries, value.targetCountries, 24)
    || (value.gpaScale === '4.0' && value.gpa > 4)
    || (value.admissionScope !== undefined && !isEnum(scopes, value.admissionScope))
    || (value.educationGoal !== undefined && !isEnum(educationGoals, value.educationGoal))
    || (value.universityRouteVariant !== undefined && !isEnum(universityRoutes, value.universityRouteVariant))
    || (value.tvetField !== undefined && !isEnum(fields, value.tvetField))
    || (value.tvetSpecialty !== undefined && (typeof value.tvetSpecialty !== 'string' || value.tvetSpecialty.length > 160))
    || (value.collegeFundingIntent !== undefined && !isEnum(collegeFunding, value.collegeFundingIntent))
    || (value.entCombination !== undefined && !isEnum(entCombinations, value.entCombination))
    || !isEnum(budgets, value.budget)
    || !isNullableScore(exams.ielts, 0, 9)
    || !isNullableScore(exams.sat, 400, 1600)
    || !isNullableScore(exams.ent, 0, 140)
    || (exams.tvetUnt !== undefined && !isNullableScore(exams.tvetUnt, 0, 70))
    || !isNullableScore(exams.toefl, 0, 120)
    || !isNullableScore(exams.duolingo, 10, 160)
    || additionalExams === null
    || !isEnum(olympiadLevels, value.olympiadLevel)
    || typeof value.hasVolunteeringOrProjects !== 'boolean'
    || !isEnum(achievementLevels, sportsAchievementLevel)
    || typeof sportsAchievementDetails !== 'string' || sportsAchievementDetails.length > 240
    || !isEnum(achievementLevels, musicAchievementLevel)
    || typeof musicAchievementDetails !== 'string' || musicAchievementDetails.length > 240
    || (value.notes !== undefined && typeof value.notes !== 'string')
  ) return null;

  return {
    name: value.name,
    age: value.age as number | undefined,
    level: value.level as UserProfile['level'],
    educationGoal: value.educationGoal as UserProfile['educationGoal'],
    universityRouteVariant: value.universityRouteVariant as UserProfile['universityRouteVariant'],
    tvetField: value.tvetField as UserProfile['tvetField'],
    tvetSpecialty: typeof value.tvetSpecialty === 'string' ? value.tvetSpecialty : '',
    collegeFundingIntent: value.collegeFundingIntent as UserProfile['collegeFundingIntent'],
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
    tvetUntScore: exams.tvetUnt as number | null | undefined,
    toefl: exams.toefl as number | null,
    duolingo: exams.duolingo as number | null,
    additionalExams,
    olympiadLevel: value.olympiadLevel as UserProfile['olympiadLevel'],
    hasVolunteeringOrProjects: value.hasVolunteeringOrProjects,
    sportsAchievementLevel: sportsAchievementLevel as UserProfile['sportsAchievementLevel'],
    sportsAchievementDetails: sportsAchievementLevel === 'none' ? '' : sportsAchievementDetails.trim(),
    musicAchievementLevel: musicAchievementLevel as UserProfile['musicAchievementLevel'],
    musicAchievementDetails: musicAchievementLevel === 'none' ? '' : musicAchievementDetails.trim(),
    notes: typeof value.notes === 'string' ? value.notes : '',
  };
}

function requestedRecommendationIds(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.flatMap(item => isRecord(item) && typeof item.id === 'string' ? [item.id] : []).slice(0, 8);
}

const roadmapCategories = new Set(['exams', 'documents', 'finance', 'activities']);
const roadmapPriorities = new Set(['critical', 'important', 'recommended']);
const strictDate = (value: unknown): value is string => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return year >= 2020 && year <= 2045 && date.toISOString().slice(0, 10) === value;
};

function requestedRoadmapState(value: unknown) {
  if (!Array.isArray(value)) return { universityIds: [] as string[], completedTaskIds: new Set<string>(), userTasks: [] as RoadmapTask[] };
  const universityIds: string[] = [];
  const completedTaskIds = new Set<string>();
  const userTasks: RoadmapTask[] = [];
  value.slice(0, 80).forEach(item => {
    if (!isRecord(item)) return;
    if (typeof item.relatedUniversityId === 'string' && item.relatedUniversityId.length <= 100) {
      universityIds.push(item.relatedUniversityId);
    }
    if (item.isCompleted === true && typeof item.id === 'string' && item.id.length <= 160) {
      completedTaskIds.add(item.id);
    }
    if (userTasks.length < 8
      && item.origin === 'user'
      && typeof item.id === 'string' && /^user-roadmap-[a-z0-9-]{8,90}$/i.test(item.id)
      && typeof item.title === 'string' && item.title.trim().length > 0 && item.title.length <= 120
      && (item.description === undefined || (typeof item.description === 'string' && item.description.length <= 600))
      && strictDate(item.dueDate)
      && isEnum(roadmapCategories, item.category)
      && isEnum(roadmapPriorities, item.priority)) {
      const month = Number(item.dueDate.slice(5, 7));
      const quarter = month >= 9 && month <= 11 ? 'Q1' : month === 12 || month <= 2 ? 'Q2' : month <= 5 ? 'Q3' : 'Q4';
      userTasks.push({
        id: item.id,
        title: item.title.trim(),
        description: typeof item.description === 'string' ? item.description.trim() : '',
        dueDate: item.dueDate,
        dueLabel: item.dueDate,
        quarter,
        quarterTitle: quarter,
        category: item.category as RoadmapTask['category'],
        priority: item.priority as RoadmapTask['priority'],
        dateKind: 'planning_target',
        origin: 'user',
        isEditable: true,
        isCompleted: item.isCompleted === true,
      });
    }
  });
  return { universityIds: [...new Set(universityIds)], completedTaskIds, userTasks };
}

function personalization(value: unknown) {
  if (!isRecord(value) || !isRecord(value.personalization)) return undefined;
  const mbti = typeof value.personalization.mbti === 'string' ? value.personalization.mbti.slice(0, 120) : undefined;
  const personality = typeof value.personalization.personality === 'string' ? value.personalization.personality.slice(0, 800) : undefined;
  const career = typeof value.personalization.career === 'string' ? value.personalization.career.slice(0, 800) : undefined;
  return personality || mbti || career ? { personality, mbti, career } : undefined;
}

function localizedAdmissionsSource(name: string, language: AppLanguage) {
  const label = language === 'kk'
    ? 'қабылдау жөніндегі дереккөз'
    : language === 'en'
      ? 'admissions source'
      : 'источник о поступлении';
  return `${name} — ${label}`;
}

function focusedInstitutionIdentityContext(
  focusUniversityId: string | undefined,
  language: AppLanguage,
): SafeContext {
  if (!focusUniversityId) return {};
  const university = UNIVERSITIES.find(item => item.id === focusUniversityId);
  if (!university) return {};
  return {
    focusUniversityId: university.id,
    recommendations: [{
      id: university.id,
      university: university.name,
    }],
    officialSources: [{
      title: localizedAdmissionsSource(university.name, language),
      url: university.officialSourceUrl,
      authority: 'institution',
      kind: 'admissions',
      subjectId: university.id,
      subjectName: university.name,
    }],
  };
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
 * catalogue. Browser context is used only for the applicant's own data,
 * local task completion state and tightly bounded user-authored planning tasks.
 */
export function buildTrustedAdmissionsContext(context: SafeContext, language: AppLanguage): SafeContext {
  const profile = parseProfile(context.profile);
  if (!profile) {
    // Fail closed. A malformed browser profile must never turn arbitrary
    // client fields, roadmap text or numbers into server-grounded evidence.
    // A catalogue-backed focus may still contribute only its server-owned
    // identity and admissions URL so a basic institution question remains
    // answerable before the applicant finishes their profile.
    return focusedInstitutionIdentityContext(context.focusUniversityId, language);
  }

  const goal = profile.educationGoal ?? 'university';
  const isShortenedTipo = (profile.level === 'college_student' || profile.level === 'college_graduate')
    && (profile.universityRouteVariant ?? 'full') !== 'full';
  const roadmapState = requestedRoadmapState(context.roadmap);
  if (goal !== 'university') {
    const computedCollege = computeCollegeRecommendations(profile, language);
    const requestedIds = requestedRecommendationIds(context.recommendations);
    const selectedCollege = requestedIds.length
      ? computedCollege.filter(item => requestedIds.includes(item.pathway.id)).slice(0, 8)
      : computedCollege.slice(0, 8);
    const diagnostics = goal === 'decide_after_grade_9'
        ? generateGrade9DecisionDiagnostics(profile, language)
        : generateCollegeDiagnostics(profile, computedCollege, language);
    const generated = generatePersonalRoadmap(profile, [], [], language, selectedCollege.map(item => item.pathway.id))
      .map(task => ({ ...task, origin: task.dateKind === 'source_deadline' ? 'official' as const : 'system' as const, isCompleted: roadmapState.completedTaskIds.has(task.id) }));
    const trustedRoadmap = [...generated, ...roadmapState.userTasks.map(task => ({ ...task, isCompleted: roadmapState.completedTaskIds.has(task.id) }))];
    return buildAdmissionsAiContext(profile, diagnostics, [], trustedRoadmap, language, personalization(context.profile), selectedCollege);
  }

  const computed = computeRecommendations(profile, UNIVERSITIES, language);
  const byId = new Map(computed.map(recommendation => [recommendation.university.id, recommendation]));
  const requested = [...new Set([
    ...(context.focusUniversityId ? [context.focusUniversityId] : []),
    ...requestedRecommendationIds(context.recommendations),
  ])].slice(0, 8);
  const selected = (requested.length ? requested.map(id => byId.get(id)).filter(Boolean) : computed.slice(0, 8))
    .slice(0, 8) as typeof computed;
  const diagnostics = isShortenedTipo
    ? generateTipoDiagnostics(profile, language, computed)
    : generateDiagnostics(profile, computed, language);
  const roadmapUniversityIds = roadmapState.universityIds.filter(id => byId.has(id)).slice(0, 8);
  const generatedRoadmap = generatePersonalRoadmap(
    profile,
    computed,
    roadmapUniversityIds.length ? roadmapUniversityIds : selected.map(item => item.university.id),
    language,
  ).map(task => ({ ...task, origin: task.dateKind === 'source_deadline' ? 'official' as const : 'system' as const, isCompleted: roadmapState.completedTaskIds.has(task.id) }));
  const trustedRoadmap = [...generatedRoadmap, ...roadmapState.userTasks.map(task => ({ ...task, isCompleted: roadmapState.completedTaskIds.has(task.id) }))];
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
