import type { DiagnosticReport, RoadmapTask, ScoredCollegePathway, ScoredRecommendation, UserProfile } from '../types/index.js';
import { getLocalizedUniversityData } from '../i18n/localizedData.js';
import { isSourceCheckedForTargetCycle } from './catalogEvidence.js';

type AppLanguage = 'ru' | 'kk' | 'en';

const compactText = (value: string | undefined, limit = 900) => value?.trim().slice(0, limit) || undefined;
const hasTargetCycleEvidence = (recommendation: ScoredRecommendation, targetYear: number) => (
  isSourceCheckedForTargetCycle(recommendation.university, targetYear)
);

/**
 * Builds the bounded, fact-only context shared by Chach and the focused AI tools.
 * The server applies its own allowlist and size limits as a second boundary.
 */
export function buildAdmissionsAiContext(
  profile: UserProfile,
  diagnostics: DiagnosticReport,
  recommendations: ScoredRecommendation[],
  roadmap: RoadmapTask[],
  language: AppLanguage = 'ru',
  personalization?: { personality?: string | null; mbti?: string | null; career?: string | null },
  collegeRecommendations: ScoredCollegePathway[] = [],
) {
  const selectedRecommendations = recommendations.slice(0, 8);
  const compactRecommendations = selectedRecommendations.map((recommendation) => {
    const localizedUniversity = getLocalizedUniversityData(recommendation.university, language);
    const sourceCheckedForTargetCycle = hasTargetCycleEvidence(recommendation, profile.targetYear);
    const tvetPathway = recommendation.tvetPathway;
    return {
      id: recommendation.university.id,
      university: recommendation.university.name,
      programme: localizedUniversity.programName,
      city: localizedUniversity.city,
      country: localizedUniversity.countryName,
      tier: sourceCheckedForTargetCycle ? recommendation.tier : undefined,
      matchIndex: sourceCheckedForTargetCycle ? recommendation.matchScore : undefined,
      planningFitIndex: sourceCheckedForTargetCycle ? undefined : recommendation.matchScore,
      matchIndexNotice: sourceCheckedForTargetCycle
        ? 'Profile-fit index built from the server catalogue; it is not an admission probability.'
        : 'Deterministic TYSU planning index from profile preferences and internal rules. Programme thresholds, costs, funding and deadlines are withheld until source-checked; this index is not an admission probability or official ranking.',
      catalogEvidenceStatus: sourceCheckedForTargetCycle
        ? 'source_checked_for_target_cycle'
        : 'planning_only_verify_at_source',
      chanceCategory: sourceCheckedForTargetCycle ? recommendation.chanceCategory : undefined,
      tvetPathway: tvetPathway ? {
        routeStatus: tvetPathway.routeStatus,
        relatedness: tvetPathway.relatedness,
        programmeGroup: tvetPathway.programmeGroup,
        studyMode: tvetPathway.studyMode,
        routeTitle: compactText(tvetPathway.title, 240),
        summary: compactText(tvetPathway.summary, 600),
        requiredTvetUntScore: tvetPathway.requiredTvetUntScore,
        selectionSteps: tvetPathway.selectionSteps.slice(0, 4).map(item => compactText(item, 300)),
        languageBenefit: compactText(tvetPathway.languageBenefit, 400),
        sourceCycle: tvetPathway.sourceCycle,
      } : undefined,
      tuitionUsdPerYear: sourceCheckedForTargetCycle ? recommendation.university.tuitionUsdPerYear : undefined,
      livingCostUsdPerYear: sourceCheckedForTargetCycle ? recommendation.university.livingCostUsdPerYear : undefined,
      scholarship: sourceCheckedForTargetCycle ? recommendation.university.scholarshipName : undefined,
      scholarshipCoverage: sourceCheckedForTargetCycle ? recommendation.university.scholarshipCoverage : undefined,
      deadline: sourceCheckedForTargetCycle
        ? recommendation.university.applicationDeadline
        : undefined,
      deadlineNotice: sourceCheckedForTargetCycle
        ? undefined
        : `No source-checked deadline for target cycle ${profile.targetYear}; verify the current admissions page.`,
      requirements: {
        minGpa: sourceCheckedForTargetCycle ? recommendation.university.minGpa : undefined,
        minIelts: sourceCheckedForTargetCycle ? recommendation.university.minIelts : undefined,
        minSat: sourceCheckedForTargetCycle ? recommendation.university.minSat : undefined,
        minEnt: sourceCheckedForTargetCycle ? recommendation.university.minEnt : undefined,
      },
      fitReasons: (sourceCheckedForTargetCycle || tvetPathway ? recommendation.whyItFits.points : []).slice(0, 3)
        .map((item) => compactText(item, 300)).filter((item): item is string => Boolean(item)),
      risks: (sourceCheckedForTargetCycle || tvetPathway ? recommendation.risksAndBottlenecks : []).slice(0, 3)
        .map((item) => compactText(item, 300)).filter((item): item is string => Boolean(item)),
    };
  });

  const admissionsSourceLabel = language === 'kk'
    ? 'қабылдау жөніндегі дереккөз'
    : language === 'en'
      ? 'admissions source'
      : 'источник о поступлении';
  const officialSources = selectedRecommendations.map((recommendation) => ({
    title: `${recommendation.university.name} — ${admissionsSourceLabel}`,
    url: recommendation.tvetPathway?.sourceUrl ?? recommendation.university.officialSourceUrl,
    excerpt: recommendation.tvetPathway
      ? `Published/verification route context for TVET applicants: ${recommendation.tvetPathway.sourceLabel}. Exact diploma relatedness still requires university confirmation.`
      : hasTargetCycleEvidence(recommendation, profile.targetYear)
      ? 'The catalogue fields supplied to AI were source-checked for the applicant target cycle.'
      : 'Planning catalogue link only. Numeric requirements, costs, funding and deadlines are not supplied as facts for this target cycle.',
    authority: 'institution' as const,
    kind: 'admissions' as const,
    subjectId: recommendation.university.id,
    subjectName: recommendation.university.name,
  }));

  const compactCollegePathways = collegeRecommendations.slice(0, 8).map(({ pathway, matchScore, reasons, cautions }) => ({
    id: pathway.id,
    pathwayType: 'college_specialty_direction',
    specialtyCode: pathway.specialtyCode,
    qualificationCode: pathway.qualificationCode,
    specialty: pathway.title[language],
    qualification: pathway.qualification[language],
    summary: pathway.summary[language],
    workFormat: pathway.workFormat[language],
    nextEducation: pathway.nextEducation[language],
    admissionRule: pathway.admissionRule,
    entryBases: pathway.entryBases,
    planningFitIndex: matchScore,
    matchIndexNotice: 'Internal profile-fit index for planning; not an admission probability, cut-off score or official ranking.',
    reasons: reasons.slice(0, 3),
    cautions: cautions.slice(0, 2),
  }));
  const collegeSources = collegeRecommendations.length ? [
    { title: language === 'kk' ? 'ТжКБ мамандықтар жіктеуіші' : language === 'en' ? 'Official TVET specialty classifier' : 'Классификатор специальностей ТиПО', url: 'https://adilet.zan.kz/rus/docs/V1800017564', excerpt: 'Official specialty and qualification classifier.', authority: 'government' as const, kind: 'college-classifier' as const },
    { title: language === 'kk' ? 'ТжКБ ұйымдарының картасы' : language === 'en' ? 'Official TVET institution map' : 'Официальная карта организаций ТиПО', url: 'https://map.talap.edu.kz/map/', excerpt: 'Use the map to verify actual colleges and offerings.', authority: 'government' as const, kind: 'college-map' as const },
  ] : [];
  // The public context contract historically exposes recommendations through the
  // university-shaped slot. SafeContext treats it as unknown on the wire; keep
  // the static return type stable for existing university consumers.
  const contextualRecommendations = (compactCollegePathways.length ? compactCollegePathways : compactRecommendations) as typeof compactRecommendations;
  const contextualOfficialSources = [...collegeSources, ...officialSources].slice(0, 12) as typeof officialSources;

  const mbti = compactText(personalization?.mbti ?? undefined, 120);
  const personality = compactText(personalization?.personality ?? undefined, 800);
  const career = compactText(personalization?.career ?? undefined, 800);

  return {
    profile: {
      level: profile.level,
      educationGoal: profile.educationGoal,
      universityRouteVariant: profile.universityRouteVariant,
      tvetField: profile.tvetField,
      tvetSpecialty: compactText(profile.tvetSpecialty, 160),
      collegeFundingIntent: profile.collegeFundingIntent,
      targetYear: profile.targetYear,
      fields: profile.fields,
      gpa: profile.gpa,
      gpaScale: profile.gpaScale,
      targetCountries: profile.targetCountries,
      admissionScope: profile.admissionScope,
      entCombination: profile.entCombination,
      budget: profile.budget,
      exams: {
        ielts: profile.ielts,
        toefl: profile.toefl,
        duolingo: profile.duolingo,
        sat: profile.sat,
        ent: profile.ent,
        tvetUnt: profile.tvetUntScore,
        additional: profile.additionalExams,
      },
      olympiadLevel: profile.olympiadLevel,
      hasVolunteeringOrProjects: profile.hasVolunteeringOrProjects,
      achievements: {
        sports: {
          level: profile.sportsAchievementLevel ?? 'none',
          details: compactText(profile.sportsAchievementDetails, 240),
          evidenceNotice: 'Applicant-reported portfolio context; not a verified admission bonus or programme requirement.',
        },
        music: {
          level: profile.musicAchievementLevel ?? 'none',
          details: compactText(profile.musicAchievementDetails, 240),
          evidenceNotice: 'Applicant-reported portfolio context; not a verified admission bonus or programme requirement.',
        },
      },
      notes: compactText(profile.notes),
      ...((personality || mbti || career) ? { personalization: { personality, mbti, career } } : {}),
    },
    diagnostics: {
      // Generated summaries interpolate the on-screen alias. The remaining
      // diagnostic fields describe preparation and do not need that identity.
      strengths: diagnostics.strengths,
      limitations: diagnostics.limitations,
      educationalGoal: diagnostics.educationalGoal,
      readinessScore: diagnostics.readinessScore,
      recommendedStrategy: diagnostics.recommendedStrategy,
      readinessNotice: 'Rule-based preparation index; it is not an admission probability.',
    },
    recommendations: contextualRecommendations,
    roadmap: (() => {
      const incompleteFirst = (items: RoadmapTask[]) => [...items].sort((a, b) => Number(a.isCompleted) - Number(b.isCompleted) || a.dueDate.localeCompare(b.dueDate));
      const userTasks = incompleteFirst(roadmap.filter(task => task.origin === 'user')).slice(0, 8);
      const generatedTasks = incompleteFirst(roadmap.filter(task => task.origin !== 'user')).slice(0, 16 - userTasks.length);
      return [...userTasks, ...generatedTasks];
    })().map((task) => ({
      id: task.id,
      title: task.title,
      description: compactText(task.description, 500),
      dueDate: task.dueDate,
      dateKind: task.dateKind,
      origin: task.origin ?? (task.dateKind === 'source_deadline' ? 'official' : 'system'),
      isUserAuthored: task.origin === 'user',
      dateNotice: task.origin === 'user'
        ? 'User-authored personal planning date; not an official or source-checked deadline.'
        : task.dateKind === 'source_deadline'
        ? 'Source-checked application deadline for the target cycle.'
        : 'Internal planning target generated by TYSU; not an exam, scholarship or university deadline.',
      priority: task.priority,
      category: task.category,
      isCompleted: task.isCompleted,
      relatedUniversityId: task.relatedUniversityId,
    })),
    officialSources: contextualOfficialSources,
  };
}
