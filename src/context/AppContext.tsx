import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import {
  UserProfile,
  ScoredRecommendation,
  DiagnosticReport,
  RoadmapTask,
  UniversityProgram,
  DemoPreset
} from '../types';
import { UNIVERSITIES } from '../data/universities';
import { computeRecommendations, generateDiagnostics } from '../utils/recommendationEngine';
import { generatePersonalRoadmap } from '../utils/roadmapGenerator';
import { getEarliestTargetYear } from '../utils/admissionCycle';
import {
  getActiveSession,
  getStoredSession,
  hasStoredSessionPrivacyConsent,
  isSupabaseConfigured,
  loadUserRoute,
  saveUserRoute,
} from '../lib/supabase';
import { hasCurrentPrivacyConsent, PRIVACY_CONSENT_EVENT } from '../config/privacy';
import { useLanguage } from './LanguageContext';

export type StageNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type DiscoveryTool = 'overview' | 'thinking' | 'career';

export interface CampusTarget {
  name: string;
  city?: string;
  country?: string;
}

interface AppContextType {
  currentStage: StageNumber;
  setCurrentStage: (stage: StageNumber) => void;
  profile: UserProfile;
  updateProfile: (updates: Partial<UserProfile>) => void;
  loadPreset: (preset: DemoPreset) => void;
  resetAll: () => void;
  recommendations: ScoredRecommendation[];
  diagnostics: DiagnosticReport;
  roadmapTasks: RoadmapTask[];
  toggleTaskCompletion: (taskId: string) => void;
  comparedUniIds: string[];
  toggleCompareUni: (uniId: string) => void;
  clearCompare: () => void;
  selectedUniForDetail: UniversityProgram | null;
  setSelectedUniForDetail: (uni: UniversityProgram | null) => void;
  isEssayModalOpen: boolean;
  setIsEssayModalOpen: (open: boolean) => void;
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
  level: 'grade_11',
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
  toefl: null,
  duolingo: null,
  additionalExams: {},
  olympiadLevel: 'none',
  hasVolunteeringOrProjects: false,
  notes: ''
};

const STORAGE_KEY_PROFILE = 'tysu_profile_v1';
const STORAGE_KEY_STAGE = 'tysu_stage_v1';
const STORAGE_KEY_TASKS = 'tysu_tasks_completed_v1';
const STORAGE_KEY_ROUTE_OWNER = 'tysu_route_owner_v1';
const MAX_COMPARED_UNIVERSITIES = 8;
const LEGACY_STORAGE_KEY_PROFILE = 'admitroute_profile_v1';
const LEGACY_STORAGE_KEY_STAGE = 'admitroute_stage_v1';
const LEGACY_STORAGE_KEY_TASKS = 'admitroute_tasks_completed_v1';

const getStoredValue = (key: string, legacyKey?: string) => localStorage.getItem(key) ?? (legacyKey ? localStorage.getItem(legacyKey) : null);

const isProfileComplete = (profile: UserProfile) => (
  profile.name.trim().length > 0 && profile.fields.length > 0 && profile.targetCountries.length > 0 && (profile.admissionScope !== 'kz' || Boolean(profile.entCombination))
);

const loadStoredProfile = (): UserProfile => {
  const sessionUserId = getStoredSession()?.user?.id;
  const routeOwnerId = localStorage.getItem(STORAGE_KEY_ROUTE_OWNER);
  if (routeOwnerId && routeOwnerId !== sessionUserId) return DEFAULT_PROFILE;
  if (sessionUserId && routeOwnerId !== sessionUserId) return DEFAULT_PROFILE;
  const saved = getStoredValue(STORAGE_KEY_PROFILE, LEGACY_STORAGE_KEY_PROFILE);
  if (!saved) return DEFAULT_PROFILE;

  try {
    const stored = JSON.parse(saved) as Partial<UserProfile>;
    return {
      ...DEFAULT_PROFILE,
      ...stored,
      // Старые сохранения не должны открывать уже прошедший набор.
      targetYear: Math.max(stored.targetYear ?? getEarliestTargetYear(), getEarliestTargetYear())
    };
  } catch {
    return DEFAULT_PROFILE;
  }
};

const ROADMAP_INPUT_KEYS: (keyof UserProfile)[] = [
  'level', 'targetYear', 'fields', 'gpa', 'gpaScale', 'targetCountries', 'admissionScope', 'entCombination', 'budget',
  'ielts', 'sat', 'ent', 'toefl', 'duolingo', 'additionalExams', 'olympiadLevel', 'hasVolunteeringOrProjects'
];

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { language, t } = useLanguage();
  const [privacySyncRevision, setPrivacySyncRevision] = useState(0);
  const [isRemoteRouteReady, setIsRemoteRouteReady] = useState(() => (
    !isSupabaseConfigured || !getStoredSession()?.access_token
  ));
  // Загрузка состояния из localStorage
  const [currentStage, setCurrentStageState] = useState<StageNumber>(() => {
    const sessionUserId = getStoredSession()?.user?.id;
    const routeOwnerId = localStorage.getItem(STORAGE_KEY_ROUTE_OWNER);
    if ((routeOwnerId && routeOwnerId !== sessionUserId) || (sessionUserId && routeOwnerId !== sessionUserId)) return 1;
    const saved = getStoredValue(STORAGE_KEY_STAGE, LEGACY_STORAGE_KEY_STAGE);
    if (saved) {
      const n = parseInt(saved);
      if (n >= 1 && n <= 7) {
        return n >= 3 && !isProfileComplete(loadStoredProfile()) ? 2 : n as StageNumber;
      }
    }
    return 1;
  });

  const [profile, setProfile] = useState<UserProfile>(loadStoredProfile);

  const [completedTaskIds, setCompletedTaskIds] = useState<string[]>(() => {
    const sessionUserId = getStoredSession()?.user?.id;
    const routeOwnerId = localStorage.getItem(STORAGE_KEY_ROUTE_OWNER);
    if ((routeOwnerId && routeOwnerId !== sessionUserId) || (sessionUserId && routeOwnerId !== sessionUserId)) return [];
    const saved = getStoredValue(STORAGE_KEY_TASKS, LEGACY_STORAGE_KEY_TASKS);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // fallback
      }
    }
    return [];
  });

  // Сравнение — временная рабочая подборка. Она не переносится между входами
  // и не записывается в маршрут, чтобы прежние варианты не блокировали пользователя.
  const [comparedUniIds, setComparedUniIds] = useState<string[]>([]);

  const [selectedUniForDetail, setSelectedUniForDetail] = useState<UniversityProgram | null>(null);
  const [isEssayModalOpen, setIsEssayModalOpen] = useState(false);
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
    return () => window.removeEventListener(PRIVACY_CONSENT_EVENT, refreshPrivacySync);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !isRemoteRouteReady
      || !hasCurrentPrivacyConsent() || !hasStoredSessionPrivacyConsent()) return;
    const timer = window.setTimeout(() => {
      getActiveSession().then((session) => {
        if (!session || localStorage.getItem(STORAGE_KEY_ROUTE_OWNER) !== session.user.id) return;
        return saveUserRoute(session, profile, completedTaskIds, []);
      }).catch(() => {
        // The account copy remains untouched if refresh or sync is unavailable.
      });
    }, 600);
    return () => window.clearTimeout(timer);
  }, [profile, completedTaskIds, privacySyncRevision, isRemoteRouteReady]);

  // После входа подтягиваем сохраненный маршрут с другого устройства.
  useEffect(() => {
    let active = true;
    let restoreVersion = 0;
    const restoreRemoteRoute = async () => {
      const version = ++restoreVersion;
      let session: Awaited<ReturnType<typeof getActiveSession>> = null;
      try {
        session = await getActiveSession();
      } catch {
        session = null;
      }
      if (!session || !isSupabaseConfigured || !hasCurrentPrivacyConsent() || !hasStoredSessionPrivacyConsent()) {
        if (active && version === restoreVersion) {
          if (!session) {
            setCurrentStageState(1);
            setProfile(DEFAULT_PROFILE);
            setCompletedTaskIds([]);
            setComparedUniIds([]);
          }
          setIsRemoteRouteReady(true);
        }
        return;
      }
      setIsRemoteRouteReady(false);
      const ownerChanged = localStorage.getItem(STORAGE_KEY_ROUTE_OWNER) !== session.user.id;
      if (ownerChanged) {
        setCurrentStageState(1);
        setProfile(DEFAULT_PROFILE);
        setCompletedTaskIds([]);
        setComparedUniIds([]);
      }
      try {
        const route = await loadUserRoute(session);
        if (!active || version !== restoreVersion) return;
        localStorage.setItem(STORAGE_KEY_ROUTE_OWNER, session.user.id);
        if (route) {
          setProfile({ ...DEFAULT_PROFILE, ...(route.profile as Partial<UserProfile>) });
          setCompletedTaskIds(Array.isArray(route.completed_task_ids) ? route.completed_task_ids : []);
        } else {
          setCurrentStageState(1);
          setProfile(DEFAULT_PROFILE);
          setCompletedTaskIds([]);
        }
        // Не подхватываем исторический список сравнений из базы: это временный выбор.
        setComparedUniIds([]);
      } catch {
        // Локальная версия остается доступной, если таблица еще не создана или сеть недоступна.
      } finally {
        if (active && version === restoreVersion) setIsRemoteRouteReady(true);
      }
    };
    void restoreRemoteRoute();
    window.addEventListener('tysu-auth-changed', restoreRemoteRoute);
    window.addEventListener(PRIVACY_CONSENT_EVENT, restoreRemoteRoute);
    return () => {
      active = false;
      window.removeEventListener('tysu-auth-changed', restoreRemoteRoute);
      window.removeEventListener(PRIVACY_CONSENT_EVENT, restoreRemoteRoute);
    };
  }, []);

  const setCurrentStage = (stage: StageNumber) => {
    setCampusExplorerOpenState(false);
    setCampusTarget(null);
    setDiscoveryLabOpenState(false);
    // Нельзя показывать «персональный» расчет без минимально заполненной анкеты.
    if (stage >= 3 && !isProfileComplete(profile)) {
      setCurrentStageState(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setCurrentStageState(stage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const setCampusExplorerOpen = (open: boolean, target?: CampusTarget) => {
    setCampusExplorerOpenState(open);
    setCampusTarget(open ? target ?? null : null);
    if (open) setDiscoveryLabOpenState(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const setDiscoveryLabOpen = (open: boolean, tool: DiscoveryTool = 'overview') => {
    setDiscoveryLabOpenState(open);
    setDiscoveryTool(tool);
    if (open) {
      setCampusExplorerOpenState(false);
      setCampusTarget(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateProfile = (updates: Partial<UserProfile>) => {
    const changesRoadmap = ROADMAP_INPUT_KEYS.some((key) => key in updates);
    if (changesRoadmap) setCompletedTaskIds([]);
    setProfile(prev => ({ ...prev, ...updates }));
  };

  const loadPreset = (preset: DemoPreset) => {
    setProfile({
      ...preset.profile,
      // Старые демонстрационные сценарии не должны формировать план с прошедшими сроками.
      targetYear: Math.max(preset.profile.targetYear, getEarliestTargetYear())
    });
    setCompletedTaskIds([]);
    setCurrentStageState(3); // Сразу переводим жюри на экран диагностики для оценки
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetAll = () => {
    // Route/account data is reset, while the user's interface preferences stay intact.
    const preservedKeys = new Set(['tysu_language_v1', 'tysu_theme_v1']);
    try {
      const keys = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index))
        .filter((key): key is string => Boolean(key));
      keys.forEach((key) => {
        if ((key.startsWith('tysu_') || key.startsWith('tusu_')) && !preservedKeys.has(key)) {
          localStorage.removeItem(key);
        }
      });
    } catch {
      // A reload still resets in-memory state if browser storage is unavailable.
    }
    // Сбрасываем всё состояние компонентов за один раз, как при первом открытии сайта.
    window.location.reload();
  };

  // Реактивный пересчет рекомендаций
  const recommendations = useMemo(() => {
    return computeRecommendations(profile, UNIVERSITIES, language);
  }, [profile, language]);

  // Реактивный расчет диагностики
  const diagnostics = useMemo(() => {
    return generateDiagnostics(profile, recommendations, language);
  }, [profile, recommendations, language]);

  // Реактивная генерация дорожной карты
  const roadmapTasks = useMemo(() => {
    const rawTasks = generatePersonalRoadmap(profile, recommendations, comparedUniIds, language);
    return rawTasks.map(task => ({
      ...task,
      isCompleted: completedTaskIds.includes(task.id)
    }));
  }, [profile, recommendations, comparedUniIds, completedTaskIds, language]);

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

  const clearCompare = () => {
    setComparedUniIds([]);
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
        currentStage,
        setCurrentStage,
        profile,
        updateProfile,
        loadPreset,
        resetAll,
        recommendations,
        diagnostics,
        roadmapTasks,
        toggleTaskCompletion,
        comparedUniIds,
        toggleCompareUni,
        clearCompare,
        selectedUniForDetail,
        setSelectedUniForDetail,
        isEssayModalOpen,
        setIsEssayModalOpen,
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
