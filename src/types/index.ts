export type EducationLevel = 'grade_9' | 'grade_10' | 'grade_11' | 'graduate' | 'gap_year' | 'college_student' | 'college_graduate';

/** Current product routes. More destination types can be registered later without changing the stage flow. */
export type EducationGoal = 'university' | 'college' | 'decide_after_grade_9';
export type UniversityRouteVariant = 'full' | 'shortened_grant' | 'shortened_paid';
export type CollegeFundingIntent = 'state_order' | 'paid' | 'either';

export type StudyField =
  | 'cs_it'
  | 'engineering'
  | 'business_econ'
  | 'medicine_bio'
  | 'design_media'
  | 'humanities_law'
  | 'creative_arts'
  | 'sports_tourism'
  | 'military_security'
  | 'agriculture_environment'
  | 'aviation_transport';

export type TargetCountry =
  | 'kz'
  | 'eu_germany'
  | 'eu_italy'
  | 'eu_france'
  | 'eu_netherlands'
  | 'eu_uk'
  | 'eu_finland'
  | 'eu_sweden'
  | 'eu_poland'
  | 'eu_czech'
  | 'eu_hungary'
  | 'canada'
  | 'australia'
  | 'turkey'
  | 'uae'
  | 'china'
  | 'japan'
  | 'singapore'
  | 'malaysia'
  | 'hong_kong'
  | 'usa'
  | 'asia_korea';

export type BudgetTier = 'grant_only' | 'low_5k' | 'mid_15k' | 'high_30k_plus';
export type ScholarshipCoverage = 'full' | 'partial' | 'competitive';
export type AdmissionRoute = 'nu_internal' | 'kz_grant' | 'kz_direct' | 'military_service' | 'international_direct';
export type AdditionalExamKey = 'nuet' | 'ib' | 'a_level_ucas' | 'gre' | 'gmat';
export type AdmissionScope = 'kz' | 'international' | 'both';
/** Applicant-reported level of a non-academic achievement. It is context for fit and portfolio planning, not an admission bonus. */
export type AchievementLevel = 'none' | 'school' | 'city' | 'regional' | 'national' | 'international';

export interface UserProfile {
  name: string;
  /** Applicant-reported age. Used as route context, never as an admission score. */
  age?: number;
  level: EducationLevel;
  educationGoal?: EducationGoal;
  /** Used for applicants coming from technical/vocational or post-secondary education. */
  universityRouteVariant?: UniversityRouteVariant;
  /** Broad field of the current/finished TVET diploma. Used only for a preliminary relatedness check. */
  tvetField?: StudyField;
  /** Applicant-entered diploma specialty or qualification. The university remains the source of truth. */
  tvetSpecialty?: string;
  collegeFundingIntent?: CollegeFundingIntent;
  targetYear: number; // e.g. 2026, 2027
  fields: StudyField[];
  gpa: number; // on 5.0 or 4.0 scale
  gpaScale: '4.0' | '5.0';
  targetCountries: TargetCountry[];
  /** First routing decision: domestic ENT flow, international applications, or both. */
  admissionScope?: AdmissionScope;
  /** Kazakhstan flow only: profile-subject combination selected for ENT. */
  entCombination?: import('../data/entCombinations').EntCombinationId;
  budget: BudgetTier;
  // Exams and scores
  ielts: number | null; // e.g. 7.0
  sat: number | null; // e.g. 1420
  ent: number | null; // e.g. 125 (Unified National Testing KZ)
  /** Separate two-discipline UNT for related shortened TVET routes; maximum 70. */
  tvetUntScore?: number | null;
  toefl: number | null;
  duolingo: number | null;
  /** Дополнительные экзамены храним отдельно, чтобы не подменять ими IELTS/SAT/ЕНТ. */
  additionalExams?: Partial<Record<AdditionalExamKey, number>>;
  olympiadLevel: 'none' | 'school' | 'city' | 'republic' | 'international';
  hasVolunteeringOrProjects: boolean;
  /** Sports achievements are self-reported and must be verified against each programme's rules. */
  sportsAchievementLevel?: AchievementLevel;
  sportsAchievementDetails?: string;
  /** Music achievements are self-reported and must be verified against each programme's rules. */
  musicAchievementLevel?: AchievementLevel;
  musicAchievementDetails?: string;
  notes: string;
  customRoadmapTasks?: UserRoadmapTask[];
}

export type CollegeAdmissionRule = 'certificate_gpa' | 'interview' | 'special_exam' | 'creative_exam' | 'psychometric';

export interface CollegePathway {
  id: string;
  specialtyCode: string;
  qualificationCode?: string;
  field: StudyField;
  title: Record<'ru' | 'kk' | 'en', string>;
  qualification: Record<'ru' | 'kk' | 'en', string>;
  summary: Record<'ru' | 'kk' | 'en', string>;
  workFormat: Record<'ru' | 'kk' | 'en', string>;
  nextEducation: Record<'ru' | 'kk' | 'en', string>;
  admissionRule: CollegeAdmissionRule;
  entryBases: Array<'grade_9' | 'grade_11'>;
  officialSourceUrl: string;
  catalogueSourceUrl: string;
  sourceCycle: number;
}

export interface ScoredCollegePathway {
  pathway: CollegePathway;
  matchScore: number;
  reasons: string[];
  cautions: string[];
}

export type RecommendationTier = 'dream' | 'target' | 'safety';
export type ChanceCategory = 'requirements_met' | 'requirements_missing' | 'competition_uncertain';

export type TvetRouteStatus = 'source_backed' | 'institution_check' | 'full_route_only';
export type TvetRelatedness = 'preliminary_match' | 'unknown' | 'different_field';

export interface TvetAdmissionAssessment {
  /** Whether an institution-specific after-college route is published. This is not an admission decision. */
  routeStatus: TvetRouteStatus;
  /** A broad-field pre-check only; exact diploma/programme relatedness must be confirmed by the university. */
  relatedness: TvetRelatedness;
  programmeGroup?: string;
  requiredTvetUntScore?: number;
  studyMode: 'shortened' | 'full' | 'to_confirm';
  title: string;
  summary: string;
  selectionSteps: string[];
  languageBenefit?: string;
  sourceLabel: string;
  sourceUrl: string;
  sourceCycle: number;
}

export interface UniversityProgram {
  id: string;
  name: string;
  nativeName: string;
  country: TargetCountry;
  countryName: string;
  city: string;
  logo: string;
  bannerGradient: string;
  field: StudyField;
  programName: string;
  language: string;
  tuitionUsdPerYear: number;
  livingCostUsdPerYear: number;
  scholarshipAvailable: boolean;
  /** Реальное покрытие, а не просто факт наличия стипендии. */
  scholarshipCoverage: ScholarshipCoverage;
  scholarshipName: string;
  scholarshipDetails: string;
  admissionRoute?: AdmissionRoute;
  minGpa: number;
  minIelts: number;
  minSat?: number;
  minEnt?: number;
  applicationDeadline: string; // e.g. "2026-11-30"
  deadlineLabel: string;
  ranking: string;
  acceptanceRate: string;
  officialSourceUrl: string;
  dataSourceNotice: string;
  /** Explicit provenance; absence means a planning-only catalogue record. */
  catalogEvidence?: {
    status: 'source_checked' | 'planning';
    sourceCycle?: number;
    verifiedFields?: Array<'requirements' | 'tuition' | 'livingCost' | 'funding' | 'deadline'>;
  };
  keyStrengths: string[];
  careerProspects: string;
}

export interface ScoredRecommendation {
  university: UniversityProgram;
  tier: RecommendationTier;
  matchScore: number; // Индекс соответствия профиля, не вероятность зачисления
  chanceCategory: ChanceCategory;
  whyItFits: {
    title: string;
    points: string[];
    academicFit: string;
    financialFit: string;
    careerFit: string;
  };
  risksAndBottlenecks: string[];
  scholarshipOpportunities: string[];
  /** Present for applicants entering a Kazakhstan university after TVET/college. */
  tvetPathway?: TvetAdmissionAssessment;
}

export interface DiagnosticReport {
  summary: string;
  strengths: string[];
  limitations: string[];
  educationalGoal: string;
  readinessScore: number; // 0 - 100
  recommendedStrategy: string;
}

export interface RoadmapTask {
  id: string;
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  quarterTitle: string;
  title: string;
  description: string;
  category: 'exams' | 'documents' | 'finance' | 'activities';
  dueDate: string; // "2026-10-15"
  dueLabel: string;
  dateKind: 'planning_target' | 'source_deadline';
  priority: 'critical' | 'important' | 'recommended';
  isCompleted: boolean;
  relatedUniversityId?: string;
  actionGuide?: string;
  origin?: 'official' | 'system' | 'user' | 'ai';
  sourceUrl?: string;
  verifiedAt?: string;
  isEditable?: boolean;
}

export interface UserRoadmapTask {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  category: RoadmapTask['category'];
  priority: RoadmapTask['priority'];
  createdAt: string;
  updatedAt: string;
}

export type UserRoadmapTaskInput = Omit<UserRoadmapTask, 'id' | 'createdAt' | 'updatedAt'>;

export interface DemoPreset {
  id: string;
  title: string;
  tagline: string;
  avatar: string;
  profile: UserProfile;
}
