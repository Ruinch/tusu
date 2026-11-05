import React, { createContext, useContext, useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  UserProfile,
  ScoredRecommendation,
  DiagnosticReport,
  RoadmapTask,
  UniversityProgram,
  DemoPreset,
  ScoredCollegePathway,
  UserRoadmapTaskInput,
} from '../types';
import { UNIVERSITIES } from '../data/universities';
import { computeRecommendations, generateDiagnostics } from '../utils/recommendationEngine';
import { computeCollegeRecommendations, generateCollegeDiagnostics, generateGrade9DecisionDiagnostics, generateTipoDiagnostics } from '../utils/collegeEngine';
import { generatePersonalRoadmap } from '../utils/roadmapGenerator';
import {
  createUserRoadmapTaskId,
  MAX_USER_ROADMAP_TASKS,
  normalizeUserRoadmapTaskInput,
  sanitizeCompletedTaskIds,
  sanitizeUserRoadmapTasks,
  userTaskToRoadmapTask,
} from '../utils/userRoadmapTasks';
import { getEarliestTargetYear } from '../utils/admissionCycle';
import {
  getActiveSession,
  getStoredSession,
  hasStoredSessionPrivacyConsent,
  hasStoredSessionTermsConsent,
  isSupabaseConfigured,
  loadUserRoute,
  saveUserRoute,
} from '../lib/supabase';
import { hasCurrentPrivacyConsent, PRIVACY_CONSENT_EVENT } from '../config/privacy';
import { hasCurrentTermsConsent, TERMS_CONSENT_EVENT } from '../config/terms';
import { useLanguage } from './LanguageContext';
import { clearLocalAdmissionRoute } from '../utils/routeReset';
import { classifyRouteOwnerTransition, shouldClearAccountScopedRoute } from '../utils/routeOwnership';
import { useAdmissionRegistry } from './AdmissionRegistryContext';
import { workspaceNavigation, workspacePageFromHash, type WorkspacePage } from '../utils/workspaceNavigation';
import { isEducationRouteComplete } from '../utils/profileCompletion';
export { isEducationRouteComplete } from '../utils/profileCompletion';

export type StageNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type DiscoveryTool = 'overview' | 'thinking' | 'career';

export interface CampusTarget {
  name: string;
  city?: string;
  country?: string;
  kind?: 'university' | 'college';
  specialtyCode?: string;
}

interface AppContextType {
  workspacePage: WorkspacePage;
  setWorkspacePage: (page: WorkspacePage) => void;
  currentStage: StageNumber;
  setCurrentStage: (stage: StageNumber) => void;
  profile: UserProfile;
  updateProfile: (updates: Partial<UserProfile>) => void;
  loadPreset: (preset: DemoPreset) => void;
  resetAll: () => Promise<boolean>;
  recommendations: ScoredRecommendation[];
  collegeRecommendations: ScoredCollegePathway[];
  diagnostics: DiagnosticReport;
  roadmapTasks: RoadmapTask[];
  toggleTaskCompletion: (taskId: string) => void;
  addUserRoadmapTask: (task: UserRoadmapTaskInput) => boolean;
  updateUserRoadmapTask: (taskId: string, task: UserRoadmapTaskInput) => boolean;
  deleteUserRoadmapTask: (taskId: string) => void;
  comparedUniIds: string[];
  toggleCompareUni: (uniId: string) => void;
  comparedCollegeIds: string[];
  toggleCompareCollege: (pathwayId: string) => void;
  clearCompare: () => void;
  selectedUniForDetail: UniversityProgram | null;
  setSelectedUniForDetail: (uni: UniversityProgram | null) => void;
  isEssayModalOpen: boolean;
  setIsEssayModalOpen: (open: boolean) => void;
  essayUniversityId: string | null;
  openEssayStudio: (universityId?: string) => void;
  isCalendarModalOpen: boolean;
  setIsCalendarModalOpen: (open: boolean) => void;
  isCampusExplorerOpen: boolean;
  campusTarget: CampusTarget | null;
  setCampusExplorerOpen: (open: boolean, target?: CampusTarget) => void;
  isDiscoveryLabOpen: boolean;
  discoveryTool: DiscoveryTool;
  setDiscoveryLabOpen: (open: boolean, tool?: DiscoveryTool) => void;
  progressPercentage: number;
  isRouteReady: boolean;
}

const DEFAULT_PROFILE: UserProfile = {
  // Стартовое состояние не содержит демо-данных: пользователь заполняет анкету с нуля.
  name: '',
  age: undefined,
  level: 'grade_11',
  educationGoal: 'university',
  universityRouteVariant: 'full',
  tvetField: undefined,
  tvetSpecialty: '',
  collegeFundingIntent: 'either',
  targetYear: getEarliestTargetYear(),
  fields: [],
  gpa: 3.0,
  gpaScale: '5.0',
  targetCountries: [],
  admissionScope: undefined,
  entCombination: undefined,
  budget: 'grant_only',
  ielts: null,
  sat: null,
  ent: null,
  tvetUntScore: null,
  toefl: null,
  duolingo: null,
  additionalExams: {},
  olympiadLevel: 'none',
  hasVolunteeringOrProjects: false,
  sportsAchievementLevel: 'none',
  sportsAchievementDetails: '',
  musicAchievementLevel: 'none',
  musicAchievementDetails: '',
  notes: '',
  customRoadmapTasks: [],
};

const STORAGE_KEY_PROFILE = 'tysu_profile_v1';
const STORAGE_KEY_STAGE = 'tysu_stage_v1';
const STORAGE_KEY_TASKS = 'tysu_tasks_completed_v1';
const STORAGE_KEY_ROUTE_OWNER = 'tysu_route_owner_v1';
const MAX_COMPARED_UNIVERSITIES = 8;
const MAX_COMPARED_COLLEGE_PATHWAYS = 4;
const LEGACY_STORAGE_KEY_PROFILE = 'admitroute_profile_v1';
const LEGACY_STORAGE_KEY_STAGE = 'admitroute_stage_v1';
const LEGACY_STORAGE_KEY_TASKS = 'admitroute_tasks_completed_v1';

const getStoredValue = (key: string, legacyKey?: string) => localStorage.getItem(key) ?? (legacyKey ? localStorage.getItem(legacyKey) : null);

const normalizeProfile = (value: Partial<UserProfile> | null | undefined): UserProfile => ({
  ...DEFAULT_PROFILE,
  ...(value ?? {}),
  name: typeof value?.name === 'string' ? value.name.slice(0, 60) : '',
  // Exact age is unused. Drop old stored values instead of silently syncing them.
  age: undefined,
  sportsAchievementLevel: value?.sportsAchievementLevel ?? 'none',
  sportsAchievementDetails: typeof value?.sportsAchievementDetails === 'string' ? value.sportsAchievementDetails.slice(0, 240) : '',
  musicAchievementLevel: value?.musicAchievementLevel ?? 'none',
  musicAchievementDetails: typeof value?.musicAchievementDetails === 'string' ? value.musicAchievementDetails.slice(0, 240) : '',
  targetYear: Math.max(value?.targetYear ?? getEarliestTargetYear(), getEarliestTargetYear()),
  customRoadmapTasks: sanitizeUserRoadmapTasks(value?.customRoadmapTasks),
});

const loadStoredProfile = (): UserProfile => {
  const sessionUserId = getStoredSession()?.user?.id;
  const routeOwnerId = localStorage.getItem(STORAGE_KEY_ROUTE_OWNER);
  const ownership = classifyRouteOwnerTransition(routeOwnerId, sessionUserId ?? null);
  if (shouldClearAccountScopedRoute(ownership)) return DEFAULT_PROFILE;
  const saved = getStoredValue(STORAGE_KEY_PROFILE, LEGACY_STORAGE_KEY_PROFILE);
  if (!saved) return DEFAULT_PROFILE;

  try {
    const stored = JSON.parse(saved) as Partial<UserProfile>;
    return normalizeProfile(stored);
  } catch {
    return DEFAULT_PROFILE;
  }
};

const ROADMAP_INPUT_KEYS: (keyof UserProfile)[] = [
  'level', 'targetYear', 'fields', 'gpa', 'gpaScale', 'targetCountries', 'admissionScope', 'entCombination', 'budget',
  'ielts', 'sat', 'ent', 'tvetUntScore', 'toefl', 'duolingo', 'additionalExams', 'olympiadLevel', 'hasVolunteeringOrProjects',
  'sportsAchievementLevel', 'musicAchievementLevel',
  'educationGoal', 'universityRouteVariant', 'collegeFundingIntent',
  'tvetField', 'tvetSpecialty',
];

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { language, t } = useLanguage();
  const { records: admissionRegistryRecords } = useAdmissionRegistry();
  const isRouteResettingRef = useRef(false);
  const routeSaveChainRef = useRef<Promise<void>>(Promise.resolve());
  const [privacySyncRevision, setPrivacySyncRevision] = useState(0);
  const [isRemoteRouteReady, setIsRemoteRouteReady] = useState(() => (
    !isSupabaseConfigured || !getStoredSession()?.access_token
  ));
  // Загрузка состояния из localStorage
  const [currentStage, setCurrentStageState] = useState<StageNumber>(() => {
    const sessionUserId = getStoredSession()?.user?.id;
    const routeOwnerId = localStorage.getItem(STORAGE_KEY_ROUTE_OWNER);
    const ownership = classifyRouteOwnerTransition(routeOwnerId, sessionUserId ?? null);
    if (shouldClearAccountScopedRoute(ownership)) return 1;
    const saved = getStoredValue(STORAGE_KEY_STAGE, LEGACY_STORAGE_KEY_STAGE);
    if (saved) {
      const n = parseInt(saved);
      if (n >= 1 && n <= 7) {
        return n >= 3 && !isEducationRouteComplete(loadStoredProfile()) ? 2 : n as StageNumber;
      }
    }
    return 1;
  });

  const [profile, setProfile] = useState<UserProfile>(loadStoredProfile);

  const [completedTaskIds, setCompletedTaskIds] = useState<string[]>(() => {
    const sessionUserId = getStoredSession()?.user?.id;
    const routeOwnerId = localStorage.getItem(STORAGE_KEY_ROUTE_OWNER);
    const ownership = classifyRouteOwnerTransition(routeOwnerId, sessionUserId ?? null);
    if (shouldClearAccountScopedRoute(ownership)) return [];
    const saved = getStoredValue(STORAGE_KEY_TASKS, LEGACY_STORAGE_KEY_TASKS);
    if (saved) {
      try {
        return sanitizeCompletedTaskIds(JSON.parse(saved));
      } catch {
        // fallback
      }
    }
    return [];
  });

  // Сравнение — временная рабочая подборка. Она не переносится между входами
  // и не записывается в маршрут, чтобы прежние варианты не блокировали пользователя.
  const [comparedUniIds, setComparedUniIds] = useState<string[]>([]);
  const [comparedCollegeIds, setComparedCollegeIds] = useState<string[]>([]);

  const [selectedUniForDetail, setSelectedUniForDetail] = useState<UniversityProgram | null>(null);
  const [workspacePage, setWorkspacePageState] = useState<WorkspacePage>(() => workspacePageFromHash(window.location.hash) ?? 'route');
  const workspacePageRef = useRef(workspacePage);
  const isEssayModalOpen = workspacePage === 'essay';
  const [essayUniversityId, setEssayUniversityId] = useState<string | null>(null);
  const [isCalendarModalOpen, setIsCalendarModalOpen] = useState(false);
  const [isCampusExplorerOpen, setCampusExplorerOpenState] = useState(false);
  const [campusTarget, setCampusTarget] = useState<CampusTarget | null>(null);
  const [isDiscoveryLabOpen, setDiscoveryLabOpenState] = useState(false);
  const [discoveryTool, setDiscoveryTool] = useState<DiscoveryTool>('overview');

  // Синхронизация с localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_STAGE, currentStage.toString());
  }, [currentStage]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_TASKS, JSON.stringify(completedTaskIds));
  }, [completedTaskIds]);

  useEffect(() => {
    const refreshPrivacySync = () => setPrivacySyncRevision(revision => revision + 1);
    window.addEventListener(PRIVACY_CONSENT_EVENT, refreshPrivacySync);
    window.addEventListener(TERMS_CONSENT_EVENT, refreshPrivacySync);
    return () => {
      window.removeEventListener(PRIVACY_CONSENT_EVENT, refreshPrivacySync);
      window.removeEventListener(TERMS_CONSENT_EVENT, refreshPrivacySync);
    };
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !isRemoteRouteReady
      || !hasCurrentPrivacyConsent() || !hasStoredSessionPrivacyConsent()
      || !hasCurrentTermsConsent() || !hasStoredSessionTermsConsent()) return;
    const timer = window.setTimeout(() => {
      if (isRouteResettingRef.current) return;
      routeSaveChainRef.current = routeSaveChainRef.current
        .catch(() => undefined)
        .then(async () => {
          if (isRouteResettingRef.current) return;
          const session = await getActiveSession();
          if (isRouteResettingRef.current || !session
            || localStorage.getItem(STORAGE_KEY_ROUTE_OWNER) !== session.user.id) return;
          await saveUserRoute(session, profile, completedTaskIds, []);
        })
        .catch(() => {
          // The local route remains usable if refresh or sync is unavailable.
        });
    }, 600);
    return () => window.clearTimeout(timer);
  }, [profile, completedTaskIds, privacySyncRevision, isRemoteRouteReady]);

  // После входа подтягиваем сохраненный маршрут с другого устройства.
  useEffect(() => {
    let active = true;
    let restoreVersion = 0;
    const restoreRemoteRoute = async () => {
      if (isRouteResettingRef.current) return;
      const version = ++restoreVersion;
      let session: Awaited<ReturnType<typeof getActiveSession>> = null;
      let sessionCheckFailed = false;
      try {
        session = await getActiveSession();
      } catch {
        sessionCheckFailed = true;
      }
      if (isRouteResettingRef.current) return;
      // A temporary refresh/network failure is not a logout. Keep the route
      // usable locally instead of erasing the user's work.
      if (sessionCheckFailed) {
        if (active && version === restoreVersion) setIsRemoteRouteReady(true);
        return;
      }
      if (!session || !isSupabaseConfigured || !hasCurrentPrivacyConsent() || !hasStoredSessionPrivacyConsent()
        || !hasCurrentTermsConsent() || !hasStoredSessionTermsConsent()) {
        if (active && version === restoreVersion) {
          if (!session) {
            setCurrentStageState(1);
            setProfile(DEFAULT_PROFILE);
            setCompletedTaskIds([]);
            setComparedUniIds([]);
            setComparedCollegeIds([]);
          }
          setIsRemoteRouteReady(true);
        }
        return;
      }
      setIsRemoteRouteReady(false);
      const ownerTransition = classifyRouteOwnerTransition(
        localStorage.getItem(STORAGE_KEY_ROUTE_OWNER),
        session.user.id,
      );
      const ownerChanged = ownerTransition === 'switch';
      if (ownerChanged) {
        setCurrentStageState(1);
        setProfile(DEFAULT_PROFILE);
        setCompletedTaskIds([]);
        setComparedUniIds([]);
        setComparedCollegeIds([]);
      }
      try {
        const route = await loadUserRoute(session);
        if (!active || version !== restoreVersion || isRouteResettingRef.current) return;
        localStorage.setItem(STORAGE_KEY_ROUTE_OWNER, session.user.id);
        if (route) {
          setProfile(normalizeProfile(route.profile as Partial<UserProfile>));
          setCompletedTaskIds(sanitizeCompletedTaskIds(route.completed_task_ids));
        } else if (ownerChanged) {
          setCurrentStageState(1);
          setProfile(DEFAULT_PROFILE);
          setCompletedTaskIds([]);
        }
        // The shortlist is a temporary in-browser choice. A consent refresh
        // or session refresh for the same person must not erase it; a real
        // account switch was cleared above.
      } catch {
        // Локальная версия остается доступной, если таблица еще не создана или сеть недоступна.
      } finally {
        if (active && version === restoreVersion) setIsRemoteRouteReady(true);
      }
    };
    void restoreRemoteRoute();
    window.addEventListener('tysu-auth-changed', restoreRemoteRoute);
    window.addEventListener(PRIVACY_CONSENT_EVENT, restoreRemoteRoute);
    window.addEventListener(TERMS_CONSENT_EVENT, restoreRemoteRoute);
    return () => {
      active = false;
      window.removeEventListener('tysu-auth-changed', restoreRemoteRoute);
      window.removeEventListener(PRIVACY_CONSENT_EVENT, restoreRemoteRoute);
      window.removeEventListener(TERMS_CONSENT_EVENT, restoreRemoteRoute);
    };
  }, []);

  useEffect(() => {
    const restoreWorkspacePage = () => {
      const page = workspacePageFromHash(window.location.hash);
      if (page === null) return;
      workspacePageRef.current = page;
      setWorkspacePageState(page);
      if (page !== 'essay') setEssayUniversityId(null);
    };
    window.addEventListener('popstate', restoreWorkspacePage);
    window.addEventListener('hashchange', restoreWorkspacePage);
    return () => {
      window.removeEventListener('popstate', restoreWorkspacePage);
      window.removeEventListener('hashchange', restoreWorkspacePage);
    };
  }, []);

  const setWorkspacePage = useCallback((page: WorkspacePage) => {
    if (page !== 'essay') setEssayUniversityId(null);
    if (page !== workspacePageRef.current) {
      const navigation = workspaceNavigation(window.location.href, window.history.state, page);
      window.history[navigation.replace ? 'replaceState' : 'pushState'](navigation.state, '', navigation.url);
      workspacePageRef.current = page;
      setWorkspacePageState(page);
    }
  }, []);

  const openEssayStudio = (universityId?: string) => {
    setEssayUniversityId(universityId ?? null);
    setSelectedUniForDetail(null);
    setWorkspacePage('essay');
  };

  // Kept for existing general actions; the studio now opens as a page.
  const setIsEssayModalOpen = (open: boolean) => open ? openEssayStudio() : setWorkspacePage('route');

  const setCurrentStage = (stage: StageNumber) => {
    setWorkspacePage('route');
    setCampusExplorerOpenState(false);
    setCampusTarget(null);
    setDiscoveryLabOpenState(false);
    // Нельзя показывать «персональный» расчет без минимально заполненной анкеты.
    if (stage >= 3 && !isEducationRouteComplete(profile)) {
      setCurrentStageState(2);
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    setCurrentStageState(stage);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const setCampusExplorerOpen = (open: boolean, target?: CampusTarget) => {
    if (open) setWorkspacePage('route');
    setCampusExplorerOpenState(open);
    setCampusTarget(open ? target ?? null : null);
    if (open) setDiscoveryLabOpenState(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const setDiscoveryLabOpen = (open: boolean, tool: DiscoveryTool = 'overview') => {
    if (open) setWorkspacePage('route');
    setDiscoveryLabOpenState(open);
    setDiscoveryTool(tool);
    if (open) {
      setCampusExplorerOpenState(false);
      setCampusTarget(null);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const updateProfile = (updates: Partial<UserProfile>) => {
    const changesRoadmap = ROADMAP_INPUT_KEYS.some((key) => key in updates);
    if (changesRoadmap) {
      setComparedUniIds([]);
      setComparedCollegeIds([]);
    }
    setProfile(prev => {
      if (changesRoadmap) {
        const personalIds = new Set((prev.customRoadmapTasks ?? []).map(task => task.id));
        setCompletedTaskIds(ids => ids.filter(id => personalIds.has(id)));
      }
      return { ...prev, ...updates };
    });
    if ('educationGoal' in updates || 'universityRouteVariant' in updates || 'level' in updates) {
      setComparedUniIds([]);
      setComparedCollegeIds([]);
    }
  };

  const loadPreset = (preset: DemoPreset) => {
    setWorkspacePage('route');
    setProfile(normalizeProfile({
      ...preset.profile,
      // Старые демонстрационные сценарии не должны формировать план с прошедшими сроками.
      targetYear: Math.max(preset.profile.targetYear, getEarliestTargetYear())
    }));
    setCompletedTaskIds([]);
    setComparedCollegeIds([]);
    setCurrentStageState(3); // Сразу переводим жюри на экран диагностики для оценки
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const resetAll = async () => {
    if (isRouteResettingRef.current) return false;
    isRouteResettingRef.current = true;
    setIsRemoteRouteReady(false);

    try {
      // Any older in-flight save must finish before the blank route is written last.
      await routeSaveChainRef.current.catch(() => undefined);

      let session = getStoredSession();
      if (session?.access_token && isSupabaseConfigured
        && hasCurrentPrivacyConsent() && hasStoredSessionPrivacyConsent()
        && hasCurrentTermsConsent() && hasStoredSessionTermsConsent()) {
        session = await getActiveSession();
        if (session) await saveUserRoute(session, DEFAULT_PROFILE, [], []);
      }

      clearLocalAdmissionRoute(localStorage, session?.user?.id);
      setCurrentStageState(1);
      setProfile({ ...DEFAULT_PROFILE, customRoadmapTasks: [] });
      setCompletedTaskIds([]);
      setComparedUniIds([]);
      setComparedCollegeIds([]);
      setSelectedUniForDetail(null);
      setIsEssayModalOpen(false);
      setIsCalendarModalOpen(false);
      setCampusExplorerOpenState(false);
      setCampusTarget(null);
      setDiscoveryLabOpenState(false);
      setDiscoveryTool('overview');
      window.dispatchEvent(new Event('tysu-route-reset'));
      window.scrollTo({ top: 0, behavior: 'auto' });
      return true;
    } catch {
      return false;
    } finally {
      isRouteResettingRef.current = false;
      setIsRemoteRouteReady(true);
    }
  };

  // Реактивный пересчет рекомендаций
  const recommendations = useMemo(() => {
    return (profile.educationGoal ?? 'university') === 'university'
      ? computeRecommendations(profile, UNIVERSITIES, language)
      : [];
  }, [profile, language]);

  const collegeRecommendations = useMemo(() => (
    (profile.educationGoal ?? 'university') === 'university'
      ? []
      : computeCollegeRecommendations(profile, language)
  ), [profile, language]);

  // Реактивный расчет диагностики
  const diagnostics = useMemo(() => {
    const goal = profile.educationGoal ?? 'university';
    const isShortenedTipo = (profile.level === 'college_student' || profile.level === 'college_graduate')
      && (profile.universityRouteVariant ?? 'full') !== 'full';
    if (isShortenedTipo) return generateTipoDiagnostics(profile, language, recommendations);
    if (goal === 'decide_after_grade_9') return generateGrade9DecisionDiagnostics(profile, language);
    return goal === 'university'
      ? generateDiagnostics(profile, recommendations, language)
      : generateCollegeDiagnostics(profile, collegeRecommendations, language);
  }, [profile, recommendations, collegeRecommendations, language]);

  // Реактивная генерация дорожной карты
  const roadmapTasks = useMemo(() => {
    const generatedTasks = generatePersonalRoadmap(
      profile,
      recommendations,
      comparedUniIds,
      language,
      comparedCollegeIds,
      admissionRegistryRecords,
    )
      .map(task => ({
        ...task,
        origin: task.dateKind === 'source_deadline' ? 'official' as const : 'system' as const,
      }));
    const personalTasks = sanitizeUserRoadmapTasks(profile.customRoadmapTasks)
      .map(task => userTaskToRoadmapTask(task, language));
    return [...generatedTasks, ...personalTasks]
      .sort((a, b) => a.quarter.localeCompare(b.quarter) || a.dueDate.localeCompare(b.dueDate))
      .map(task => ({
      ...task,
      isCompleted: completedTaskIds.includes(task.id)
    }));
  }, [profile, recommendations, comparedUniIds, comparedCollegeIds, completedTaskIds, language, admissionRegistryRecords]);

  const toggleTaskCompletion = (taskId: string) => {
    setCompletedTaskIds(prev =>
      prev.includes(taskId) ? prev.filter(id => id !== taskId) : [...prev, taskId]
    );
  };

  const toggleCompareUni = (uniId: string) => {
    if (!comparedUniIds.includes(uniId) && comparedUniIds.length >= MAX_COMPARED_UNIVERSITIES) {
      window.alert(t('compareLimit', { count: MAX_COMPARED_UNIVERSITIES }));
      return;
    }

    setComparedUniIds(prev => {
      if (prev.includes(uniId)) {
        return prev.filter(id => id !== uniId);
      }
      return [...prev, uniId];
    });
  };

  const addUserRoadmapTask = (input: UserRoadmapTaskInput) => {
    const normalized = normalizeUserRoadmapTaskInput(input);
    if (!normalized || (profile.customRoadmapTasks?.length ?? 0) >= MAX_USER_ROADMAP_TASKS) return false;
    const now = new Date().toISOString();
    setProfile(prev => ({
      ...prev,
      customRoadmapTasks: [
        ...(prev.customRoadmapTasks ?? []),
        { id: createUserRoadmapTaskId(), ...normalized, createdAt: now, updatedAt: now },
      ],
    }));
    return true;
  };

  const updateUserRoadmapTask = (taskId: string, input: UserRoadmapTaskInput) => {
    const normalized = normalizeUserRoadmapTaskInput(input);
    if (!normalized || !profile.customRoadmapTasks?.some(task => task.id === taskId)) return false;
    setProfile(prev => ({
      ...prev,
      customRoadmapTasks: (prev.customRoadmapTasks ?? []).map(task => (
        task.id === taskId ? { ...task, ...normalized, updatedAt: new Date().toISOString() } : task
      )),
    }));
    return true;
  };

  const deleteUserRoadmapTask = (taskId: string) => {
    setProfile(prev => ({
      ...prev,
      customRoadmapTasks: (prev.customRoadmapTasks ?? []).filter(task => task.id !== taskId),
    }));
    setCompletedTaskIds(ids => ids.filter(id => id !== taskId));
  };

  const clearCompare = () => {
    setComparedUniIds([]);
    setComparedCollegeIds([]);
  };

  const toggleCompareCollege = (pathwayId: string) => {
    if (!comparedCollegeIds.includes(pathwayId) && comparedCollegeIds.length >= MAX_COMPARED_COLLEGE_PATHWAYS) {
      window.alert(t('compareLimit', { count: MAX_COMPARED_COLLEGE_PATHWAYS }));
      return;
    }
    setComparedCollegeIds(prev => prev.includes(pathwayId)
      ? prev.filter(id => id !== pathwayId)
      : [...prev, pathwayId]);
  };

  // Расчет общего прогресса
  const progressPercentage = useMemo(() => {
    if (roadmapTasks.length === 0) return 0;
    const completedCount = roadmapTasks.filter(t => t.isCompleted).length;
    return Math.round((completedCount / roadmapTasks.length) * 100);
  }, [roadmapTasks]);

  return (
    <AppContext.Provider
      value={{
        workspacePage,
        setWorkspacePage,
        currentStage,
        setCurrentStage,
        profile,
        updateProfile,
        loadPreset,
        resetAll,
        recommendations,
        collegeRecommendations,
        diagnostics,
        roadmapTasks,
        toggleTaskCompletion,
        addUserRoadmapTask,
        updateUserRoadmapTask,
        deleteUserRoadmapTask,
        comparedUniIds,
        toggleCompareUni,
        comparedCollegeIds,
        toggleCompareCollege,
        clearCompare,
        selectedUniForDetail,
        setSelectedUniForDetail,
        isEssayModalOpen,
        setIsEssayModalOpen,
        essayUniversityId,
        openEssayStudio,
        isCalendarModalOpen,
        setIsCalendarModalOpen,
        isCampusExplorerOpen,
        campusTarget,
        setCampusExplorerOpen,
        isDiscoveryLabOpen,
        discoveryTool,
        setDiscoveryLabOpen,
        progressPercentage,
        isRouteReady: isRemoteRouteReady,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
