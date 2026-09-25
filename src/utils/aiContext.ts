import type { DiagnosticReport, RoadmapTask, ScoredRecommendation, UserProfile } from '../types/index.js';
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
  personalization?: { mbti?: string | null; career?: string | null },
) {
  const selectedRecommendations = recommendations.slice(0, 8);
  const compactRecommendations = selectedRecommendations.map((recommendation) => {
    const localizedUniversity = getLocalizedUniversityData(recommendation.university, language);
    const sourceCheckedForTargetCycle = hasTargetCycleEvidence(recommendation, profile.targetYear);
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
        : 'Deterministic TYSU.AI planning index from profile preferences and internal rules. Programme thresholds, costs, funding and deadlines are withheld until source-checked; this index is not an admission probability or official ranking.',
      catalogEvidenceStatus: sourceCheckedForTargetCycle
        ? 'source_checked_for_target_cycle'
        : 'planning_only_verify_at_source',
      chanceCategory: sourceCheckedForTargetCycle ? recommendation.chanceCategory : undefined,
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
      fitReasons: (sourceCheckedForTargetCycle ? recommendation.whyItFits.points : []).slice(0, 3)
        .map((item) => compactText(item, 300)).filter((item): item is string => Boolean(item)),
      risks: (sourceCheckedForTargetCycle ? recommendation.risksAndBottlenecks : []).slice(0, 3)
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
    url: recommendation.university.officialSourceUrl,
    excerpt: hasTargetCycleEvidence(recommendation, profile.targetYear)
      ? 'The catalogue fields supplied to AI were source-checked for the applicant target cycle.'
      : 'Planning catalogue link only. Numeric requirements, costs, funding and deadlines are not supplied as facts for this target cycle.',
    authority: 'institution' as const,
    kind: 'admissions' as const,
    subjectId: recommendation.university.id,
    subjectName: recommendation.university.name,
  }));

  const mbti = compactText(personalization?.mbti ?? undefined, 120);
  const career = compactText(personalization?.career ?? undefined, 160);

  return {
    profile: {
      name: compactText(profile.name, 100),
      level: profile.level,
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
        additional: profile.additionalExams,
      },
      olympiadLevel: profile.olympiadLevel,
      hasVolunteeringOrProjects: profile.hasVolunteeringOrProjects,
      notes: compactText(profile.notes),
      ...((mbti || career) ? { personalization: { mbti, career } } : {}),
    },
    diagnostics: {
      ...diagnostics,
      readinessNotice: 'Rule-based preparation index; it is not an admission probability.',
    },
    recommendations: compactRecommendations,
    roadmap: roadmap.slice(0, 16).map((task) => ({
      id: task.id,
      title: task.title,
      description: compactText(task.description, 500),
      dueDate: task.dueDate,
      dateKind: task.dateKind,
      dateNotice: task.dateKind === 'source_deadline'
        ? 'Source-checked application deadline for the target cycle.'
        : 'Internal planning target generated by TYSU.AI; not an exam, scholarship or university deadline.',
      priority: task.priority,
      category: task.category,
      isCompleted: task.isCompleted,
      relatedUniversityId: task.relatedUniversityId,
    })),
    officialSources,
  };
}
