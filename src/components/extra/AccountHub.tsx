import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bot,
  Brain,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Compass,
  FileText,
  ExternalLink,
  MessageCircle,
  FileCheck2,
  ShieldCheck,
  Send,
  X,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { isEducationRouteComplete, useApp } from '../../context/AppContext';
import { LanguageSwitcher } from '../layout/LanguageSwitcher';
import { AiRichText } from '../ai/AiRichText';
import {
  accountContent,
  type AccountContent,
  type CareerTrack,
} from '../../i18n/accountContent';
import {
  isSupabaseConfigured,
  isSupabaseConnectionConfigured,
  requestChach,
  requestCompassAnalysis,
  requestDocumentReview,
  saveUserProfile,
  storeSession,
  supabaseAuth,
  type ChachMessage,
  type ChachTextResult,
  type DocumentReviewResult,
} from '../../lib/supabase';
import { PRIVACY_POLICY_VERSION, storePrivacyConsent } from '../../config/privacy';
import { TERMS_OF_SERVICE_VERSION, storeTermsConsent } from '../../config/terms';
import { isValidAccountEmail, minimizeAccount, type MinimalAccount } from '../../utils/accountPrivacy';
import { loadPrivacyConsentOperator } from '../../lib/privacyConsent';
import { buildAdmissionsAiContext } from '../../utils/aiContext';
import { UNIVERSITIES } from '../../data/universities';
import { detectUniversityFocus, resolveUniversityFocusId } from '../../utils/universityFocus';
import { describeChachError } from '../../utils/chachError';
import { getImmediateNextAction } from '../../utils/roadmapGenerator';
import {
  DISCOVERY_CHANGED_EVENT,
  readCareerSignalProfile,
  readCareerTrack,
  readRiasecProfile,
  readThinkingProfile,
  readThinkingType,
} from '../../utils/discoveryProfile';
import { useModalAccessibility } from '../../hooks/useModalAccessibility';
import { buildCompassAiSignals, getBigFiveProfileLabel, getRiasecProfileLabel } from '../../utils/compassAnalysis';
import './AccountHub.css';

type Account = MinimalAccount;

type ChatUiMessage = ChachMessage & { sources?: ChachTextResult['sources']; isError?: boolean };
type ChatRequestMode = 'contextual_chat' | 'compass_analysis';

type Portfolio = {
  cvText: string;
  experience: string;
  skills: string;
  achievements: string;
  volunteering: string;
  hobbies: string;
  files: string[];
};

type PortfolioTextKey = Exclude<keyof Portfolio, 'files' | 'cvText'>;

const PORTFOLIO_TEXT_KEYS: readonly PortfolioTextKey[] = ['experience', 'skills', 'achievements', 'volunteering', 'hobbies'];
const PORTFOLIO_FIELD_LIMITS: Record<PortfolioTextKey, number> = {
  experience: 2_200,
  skills: 1_500,
  achievements: 2_200,
  volunteering: 1_600,
  hobbies: 1_000,
};
const CV_TEXT_LIMIT = 10_000;
const EMPTY_PORTFOLIO: Portfolio = {
  cvText: '', experience: '', skills: '', achievements: '', volunteering: '', hobbies: '', files: [],
};

type AccountView = 'auth' | 'login' | 'tour' | 'hub' | 'chat' | 'profile' | null;
type RegistrationErrorKey =
  | 'acceptPrivacyError'
  | 'publicDataError'
  | 'emailProviderError'
  | 'passwordMismatchError'
  | 'registerUnavailableError'
  | 'emailConfirmationError'
  | 'createAccountError';
type RegistrationError = { key: RegistrationErrorKey } | { message: string };

const ACCOUNT_KEY = 'tysu_account_v1';
const PORTFOLIO_KEY = 'tysu_portfolio_v1';
const LEGACY_ACCOUNT_KEY = 'tusu_account_v1';
const LEGACY_PORTFOLIO_KEY = 'tusu_portfolio_v1';

const aiPortfolioCopy = {
  ru: {
    reviewButton: 'Проверить CV с AI',
    reviewing: 'AI анализирует CV…',
    reviewTitle: 'AI-разбор CV',
    reviewHint: 'Chach проверит вставленный текст CV и заполненные поля. Содержимое выбранных файлов не читается и не отправляется.',
    emptyError: 'Вставьте текст CV или заполните хотя бы одно поле портфолио, чтобы начать AI-анализ.',
    failed: 'Не удалось проанализировать CV. Попробуйте ещё раз через несколько секунд.',
    sources: 'Источники для проверки',
    pasteLabel: 'Текст готового CV для AI-разбора',
    pastePlaceholder: 'Вставьте сюда текст CV. Перед отправкой удалите ИИН, адрес, номер документа, телефон и другие лишние персональные данные.',
    pasteHint: 'Текст отправится в Chach только после нажатия «Проверить CV с AI».',
    fileHint: 'Файлы здесь - только список приложений для PDF. Чтобы AI прочитал CV, вставьте его текст выше.',
    pastedSection: 'Вставленный текст CV', structuredSection: 'Структурированные поля портфолио',
    characterCount: (current: number, limit: number) => `${current}/${limit} символов`,
    trimmedNotice: 'В сохранённом портфолио есть текст сверх нового лимита поля. Он останется в браузере, но не будет отправлен на AI-разбор.',
  },
  kk: {
    reviewButton: 'CV-ді AI арқылы тексеру',
    reviewing: 'AI CV-ді талдап жатыр…',
    reviewTitle: 'CV бойынша AI талдауы',
    reviewHint: 'Chach енгізілген CV мәтінін және толтырылған өрістерді тексереді. Таңдалған файлдардың мазмұны оқылмайды және жіберілмейді.',
    emptyError: 'AI талдауын бастау үшін CV мәтінін енгізіңіз немесе портфолионың кемінде бір өрісін толтырыңыз.',
    failed: 'CV-ді талдау мүмкін болмады. Бірнеше секундтан кейін қайталап көріңіз.',
    sources: 'Тексеру дереккөздері',
    pasteLabel: 'AI талдауына арналған дайын CV мәтіні',
    pastePlaceholder: 'CV мәтінін осында енгізіңіз. Жіберер алдында ЖСН, мекенжай, құжат нөмірі, телефон және артық жеке деректерді өшіріңіз.',
    pasteHint: 'Мәтін Chach-қа тек «CV-ді AI арқылы тексеру» батырмасын басқаннан кейін жіберіледі.',
    fileHint: 'Мұндағы файлдар PDF-тегі қосымшалар тізіміне ғана арналған. AI CV-ді оқуы үшін мәтінді жоғарыға енгізіңіз.',
    pastedSection: 'Енгізілген CV мәтіні', structuredSection: 'Портфолионың құрылымдалған өрістері',
    characterCount: (current: number, limit: number) => `${current}/${limit} таңба`,
    trimmedNotice: 'Сақталған портфолиода өрістің жаңа шегінен асатын мәтін бар. Ол браузерде қалады, бірақ AI талдауына жіберілмейді.',
  },
  en: {
    reviewButton: 'Review CV with AI',
    reviewing: 'AI is reviewing your CV…',
    reviewTitle: 'AI CV review',
    reviewHint: 'Chach reviews the pasted CV text and completed fields. Selected file contents are not read or sent.',
    emptyError: 'Paste your CV text or complete at least one portfolio field to start the AI review.',
    failed: 'The CV could not be reviewed. Try again in a few seconds.',
    sources: 'Sources to verify',
    pasteLabel: 'Existing CV text for AI review',
    pastePlaceholder: 'Paste your CV text here. Remove national IDs, addresses, document numbers, phone numbers and unnecessary personal data first.',
    pasteHint: 'The text is sent to Chach only after you click “Review CV with AI”.',
    fileHint: 'Files here are only listed as PDF attachments. To let AI read a CV, paste its text above.',
    pastedSection: 'Pasted CV text', structuredSection: 'Structured portfolio fields',
    characterCount: (current: number, limit: number) => `${current}/${limit} characters`,
    trimmedNotice: 'Some saved portfolio text exceeds the new field limit. It stays in your browser but will not be sent for AI review.',
  },
} as const;

const commandCenterCopy = {
  ru: {
    kicker: 'Личный кабинет',
    title: 'Мой кабинет',
    description: 'Следующий шаг, твой опыт и помощь Chach в одном месте.',
    nextKicker: 'Следующий шаг',
    nextTitle: 'Следующий шаг',
    nextEmpty: 'Все задачи маршрута закрыты. Проверь статусы заявок и решения приёмных комиссий.',
    routeNotStartedTitle: 'Сначала собери маршрут',
    routeNotStartedText: 'Заполни анкету - после этого появятся честный индекс готовности, подходящие программы и задачи.',
    startRoute: 'Заполнить анкету',
    planningDate: 'Плановая дата',
    sourceDeadline: 'Проверенный дедлайн',
    openFocus: 'Открыть фокус-действие',
    markDone: 'Готово',
    progressTitle: 'Состояние маршрута',
    planProgress: 'План',
    readiness: 'Готовность',
    programmes: 'Программы',
    completed: (done: number, total: number) => `${done} из ${total} задач закрыто`,
    signalTitle: 'Психотест и профориентация',
    signalEmpty: 'Пройди психотест Big Five и профориентацию RIASEC, чтобы сопоставить привычный стиль поведения с интересом к реальным задачам.',
    thinking: 'Психотест · Big Five',
    career: 'Профориентация · модель Голланда RIASEC',
    secondary: 'Второе направление',
    openCompass: 'Открыть TYSU Compass',
    portfolioTitle: 'Банк доказательств',
    portfolioText: 'Проекты, достижения и опыт превращаются здесь в материал для CV и заявок.',
    portfolioFilled: (done: number, total: number) => `${done} из ${total} разделов заполнено`,
    cvReady: 'Текст CV добавлен',
    cvMissing: 'Текст CV ещё не добавлен',
    openPortfolio: 'Продолжить портфолио',
    upcomingTitle: 'Ближайшие задачи',
    upcomingEmpty: 'Очередь пуста - маршрут закрыт.',
    upcomingNotStarted: 'Сначала заполни анкету - ближайшие задачи появятся автоматически.',
    openRoadmap: 'Весь roadmap',
    chachTitle: 'Разобрать маршрут с Chach',
    chachText: 'Получить короткий разбор главного препятствия и план действий на сегодня.',
    askChach: 'Спросить Chach',
    compassTitle: 'Проверить личный компас',
    compassText: 'Сопоставить способ мышления и карьерные интересы с учебными проектами.',
    compassAction: 'Перейти в Compass',
    coachPrompt: (task: string) => `Помоги мне выполнить текущий приоритет: «${task}». Сопоставь его с моим профилем, рекомендациями, roadmap и личным сигналом Compass. Дай короткий план на сегодня и объясни, как проверить результат. Не придумывай недостающие данные.`,
    tour: [
      ['Добро пожаловать в TYSU', 'Chach поможет превратить цели поступления в понятный маршрут.'],
      ['Маршрут и рекомендации', 'Профиль, программы, дедлайны и задачи остаются связанными в одном плане.'],
      ['Штаб поступления', 'Возвращайся сюда, чтобы увидеть главный шаг, состояние портфолио и получить помощь Chach.'],
    ] as Array<[string, string]>,
  },
  kk: {
    kicker: 'Жеке кабинет',
    title: 'Жеке кабинетім',
    description: 'Келесі қадам, тәжірибеңіз және Chach көмегі бір жерде.',
    nextKicker: 'Келесі қадам',
    nextTitle: 'Келесі қадам',
    nextEmpty: 'Маршруттың барлық міндеті жабылды. Өтінімдер мен қабылдау комиссияларының шешімдерін тексеріңіз.',
    routeNotStartedTitle: 'Алдымен маршрутыңызды құрыңыз',
    routeNotStartedText: 'Сауалнаманы толтырыңыз - содан кейін дайындық индексі, сәйкес бағдарламалар мен міндеттер пайда болады.',
    startRoute: 'Сауалнаманы толтыру',
    planningDate: 'Жоспарлы күн',
    sourceDeadline: 'Тексерілген дедлайн',
    openFocus: 'Негізгі әрекетті ашу',
    markDone: 'Дайын',
    progressTitle: 'Маршрут күйі',
    planProgress: 'Жоспар',
    readiness: 'Дайындық',
    programmes: 'Бағдарламалар',
    completed: (done: number, total: number) => `${total} міндеттің ${done} орындалды`,
    signalTitle: 'Психологиялық тест және кәсіби бағдар',
    signalEmpty: 'Әдеттегі әрекет стилін нақты міндеттерге қызығушылықпен салыстыру үшін Big Five психологиялық тесті мен RIASEC кәсіби бағдарынан өтіңіз.',
    thinking: 'Психологиялық тест · Big Five',
    career: 'Кәсіби бағдар · Холланд моделі RIASEC',
    secondary: 'Екінші бағыт',
    openCompass: 'TYSU Compass ашу',
    portfolioTitle: 'Дәлелдер банкі',
    portfolioText: 'Жобалар, жетістіктер мен тәжірибе CV және өтінім материалдарына айналады.',
    portfolioFilled: (done: number, total: number) => `${total} бөлімнің ${done} толтырылды`,
    cvReady: 'CV мәтіні қосылды',
    cvMissing: 'CV мәтіні әлі қосылмаған',
    openPortfolio: 'Портфолионы жалғастыру',
    upcomingTitle: 'Жақын міндеттер',
    upcomingEmpty: 'Кезек бос - маршрут жабылды.',
    upcomingNotStarted: 'Алдымен сауалнаманы толтырыңыз - жақын міндеттер автоматты түрде пайда болады.',
    openRoadmap: 'Толық roadmap',
    chachTitle: 'Маршрутты Chach-пен талдау',
    chachText: 'Негізгі кедергіні қысқа талдап, бүгінгі әрекет жоспарын алу.',
    askChach: 'Chach-тан сұрау',
    compassTitle: 'Жеке компасты тексеру',
    compassText: 'Ойлау тәсілі мен кәсіби қызығушылықты оқу жобаларымен салыстыру.',
    compassAction: 'Compass-қа өту',
    coachPrompt: (task: string) => `Қазіргі басым міндетті орындауға көмектес: «${task}». Оны профиліммен, ұсыныстарыммен, roadmap және Compass жеке сигналымен салыстыр. Бүгінге қысқа жоспар беріп, нәтижені қалай тексеру керегін түсіндір. Жетіспейтін деректерді ойдан шығарма.`,
    tour: [
      ['TYSU-ға қош келдіңіз', 'Chach түсу мақсатын түсінікті маршрутқа айналдыруға көмектеседі.'],
      ['Маршрут пен ұсыныстар', 'Профиль, бағдарламалар, дедлайндар мен міндеттер бір жоспарда байланысады.'],
      ['Түсу штабы', 'Басты қадамды, портфолио күйін көру және Chach көмегін алу үшін осында оралыңыз.'],
    ] as Array<[string, string]>,
  },
  en: {
    kicker: 'Personal workspace',
    title: 'My workspace',
    description: 'Your next step, experience and help from Chach in one place.',
    nextKicker: 'Next action',
    nextTitle: 'Next action',
    nextEmpty: 'Every route task is complete. Check application statuses and admission decisions.',
    routeNotStartedTitle: 'Build your route first',
    routeNotStartedText: 'Complete the profile to calculate readiness, match programmes and create your task plan.',
    startRoute: 'Complete profile',
    planningDate: 'Planning date',
    sourceDeadline: 'Source-checked deadline',
    openFocus: 'Open action focus',
    markDone: 'Done',
    progressTitle: 'Route health',
    planProgress: 'Plan',
    readiness: 'Readiness',
    programmes: 'Programmes',
    completed: (done: number, total: number) => `${done} of ${total} tasks complete`,
    signalTitle: 'Psychological test and career guidance',
    signalEmpty: 'Complete the Big Five psychological test and RIASEC career guidance to connect your usual behaviour with interest in real tasks.',
    thinking: 'Psychological test · Big Five',
    career: 'Career guidance · Holland RIASEC model',
    secondary: 'Second interest area',
    openCompass: 'Open TYSU Compass',
    portfolioTitle: 'Evidence bank',
    portfolioText: 'Projects, achievements and experience become usable material for your CV and applications.',
    portfolioFilled: (done: number, total: number) => `${done} of ${total} sections complete`,
    cvReady: 'CV text added',
    cvMissing: 'CV text not added yet',
    openPortfolio: 'Continue portfolio',
    upcomingTitle: 'Upcoming tasks',
    upcomingEmpty: 'The queue is clear - your route is complete.',
    upcomingNotStarted: 'Complete the profile first - your upcoming tasks will appear automatically.',
    openRoadmap: 'Full roadmap',
    chachTitle: 'Review the route with Chach',
    chachText: 'Get a concise review of the main obstacle and an action plan for today.',
    askChach: 'Ask Chach',
    compassTitle: 'Check your personal compass',
    compassText: 'Connect your thinking pattern and career interests with practical study projects.',
    compassAction: 'Go to Compass',
    coachPrompt: (task: string) => `Help me complete my current priority: “${task}”. Compare it with my profile, recommendations, roadmap and Compass signal. Give me a short plan for today and explain how to verify the result. Do not invent missing information.`,
    tour: [
      ['Welcome to TYSU', 'Chach helps turn your admissions goals into a clear route.'],
      ['Route and recommendations', 'Your profile, programmes, deadlines and tasks stay connected in one plan.'],
      ['Admissions HQ', 'Return here to see the main action, portfolio health and get help from Chach.'],
    ] as Array<[string, string]>,
  },
} as const;

const workspaceCopy = {
  ru: {
    back: 'К маршруту', guest: 'Твой кабинет', guestHint: 'Всё для следующего шага',
    overviewHint: 'План и готовность', chatHint: 'Разобраться вместе', portfolioHint: 'Опыт и достижения',
    railNote: 'Один маршрут. Много возможностей.',
    portfolioKicker: 'Материалы для заявки', portfolioDescription: 'Собери проекты, навыки и достижения. Из них получится CV и основа для эссе.',
    chatTitle: 'Диалог с Chach', chatDescription: 'Задай вопрос о программе, заявке или следующем шаге. Chach учитывает твой маршрут и профиль.',
    chatHintPrivacy: 'Enter отправляет сообщение, Shift + Enter добавляет строку. Не указывай номера документов и другие лишние личные данные.',
    signInTitle: 'Собери всё важное о себе', signInDescription: 'Войди в кабинет, чтобы работать с портфолио и возвращаться к своему маршруту.',
    saved: 'Сохраняется в этом браузере',
  },
  kk: {
    back: 'Маршрутқа', guest: 'Жеке кабинетіңіз', guestHint: 'Келесі қадамға қажеттінің бәрі',
    overviewHint: 'Жоспар мен дайындық', chatHint: 'Бірге талқылау', portfolioHint: 'Тәжірибе мен жетістік',
    railNote: 'Бір маршрут. Көп мүмкіндік.',
    portfolioKicker: 'Өтінім материалдары', portfolioDescription: 'Жобалар, дағдылар мен жетістіктерді жинаңыз. Олар CV мен эссенің негізі болады.',
    chatTitle: 'Chach-пен диалог', chatDescription: 'Бағдарлама, өтінім немесе келесі қадам туралы сұраңыз. Chach маршрутыңыз бен профиліңізді ескереді.',
    chatHintPrivacy: 'Enter хабарламаны жібереді, Shift + Enter жаңа жол қосады. Құжат нөмірлері мен артық жеке деректерді қоспаңыз.',
    signInTitle: 'Өзіңіз туралы маңыздыны жинаңыз', signInDescription: 'Портфолиомен жұмыс істеп, маршрутыңызға қайта оралу үшін кабинетке кіріңіз.',
    saved: 'Осы браузерде сақталады',
  },
  en: {
    back: 'Back to route', guest: 'Your workspace', guestHint: 'Ready for your next step',
    overviewHint: 'Plan and readiness', chatHint: 'Work it out together', portfolioHint: 'Experience and achievements',
    railNote: 'One route. Many possibilities.',
    portfolioKicker: 'Application materials', portfolioDescription: 'Collect your projects, skills and achievements. Use them to build your CV and essay.',
    chatTitle: 'Talk to Chach', chatDescription: 'Ask about a programme, your application or your next step. Chach uses your route and profile for context.',
    chatHintPrivacy: 'Enter sends, Shift + Enter adds a line. Leave out document numbers and unnecessary personal data.',
    signInTitle: 'Bring your experience together', signInDescription: 'Sign in to work on your portfolio and return to your admissions route.',
    saved: 'Saved in this browser',
  },
} as const;

const fieldClass = 'account-input w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-3 text-sm text-white outline-none transition-colors focus:border-zinc-500';
const passwordTests = [
  (password: string) => password.length >= 8,
  (password: string) => /[A-Z]/.test(password),
  (password: string) => /[a-z]/.test(password),
  (password: string) => /\d/.test(password),
  (password: string) => /[^A-Za-z0-9\s]/.test(password),
  (password: string) => !/\s/.test(password),
] as const;

const isKzPublicLaunchConfigured = import.meta.env.VITE_TYSU_PERSONAL_DATA_RESIDENCY === 'KZ'
  && Boolean(import.meta.env.VITE_TYSU_PRIVACY_EMAIL?.trim());

const readStoredValue = (key: string, legacyKey: string) => localStorage.getItem(key) ?? localStorage.getItem(legacyKey);

const getPasswordError = (password: string, copy: AccountContent) => {
  const failedIndex = passwordTests.findIndex(test => !test(password));
  return failedIndex === -1 ? null : copy.passwordRules[failedIndex].error;
};

function Modal({
  children,
  onClose,
  label,
}: {
  children: React.ReactNode;
  onClose: () => void;
  label: string;
}) {
  const { language } = useLanguage();
  const copy = accountContent[language];
  useModalAccessibility(true, onClose);
  return (
    <div role="dialog" aria-modal="true" aria-label={label} className="tool-modal account-modal mobile-modal-backdrop fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="mobile-modal-panel mobile-modal-panel--sheet punch-modal-surface relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-zinc-700 bg-[#121215] p-4 shadow-2xl sm:p-8">
        <button type="button" onClick={onClose} aria-label={copy.close} title={copy.close} className="absolute right-2 top-2 z-10 flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-950/80 text-zinc-400 hover:text-white sm:right-4 sm:top-4">
          <X className="h-5 w-5" />
        </button>
        <div className="mb-4 flex shrink-0 justify-end pr-10">
          <LanguageSwitcher />
        </div>
        <div className="account-modal-body min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
      </div>
    </div>
  );
}

export const AccountHub: React.FC = () => {
  const { language } = useLanguage();
  const {
    profile,
    diagnostics,
    recommendations,
    collegeRecommendations,
    roadmapTasks,
    progressPercentage,
    toggleTaskCompletion,
    setCurrentStage,
    setDiscoveryLabOpen,
    workspacePage,
    setWorkspacePage,
  } = useApp();
  const copy = accountContent[language];
  const aiCopy = aiPortfolioCopy[language];
  const commandCopy = commandCenterCopy[language];
  const pageCopy = workspaceCopy[language];
  const privacyUi = language === 'kk' ? {
    displayName: 'Көрсетілетін ат немесе бүркеншік ат (міндетті емес)',
    minimal: 'Email мен құпиясөз жеткілікті. Жас, толық аты-жөн және құжаттар қажет емес.',
    emailError: 'Жарамды email мекенжайын енгізіңіз. Оқу орнының және жеке домендерге рұқсат етіледі.',
    privacyLabel: 'Құпиялылық саясатымен таныстым және сипатталған деректерді өңдеуге келісемін.',
    privacyLink: 'Құпиялылық саясаты', termsLabel: 'Пайдалану шарттарын қабылдаймын.', termsLink: 'Пайдалану шарттары',
    termsError: 'Жалғастыру үшін пайдалану шарттарын оқып, қабылдаңыз.', data: 'Менің деректерім', dataHint: 'Қолжетімділік және жою',
  } : language === 'en' ? {
    displayName: 'Display name or alias (optional)', minimal: 'Only email and a password are needed. No age, full legal name or documents.',
    emailError: 'Enter a valid email address. School and custom domains are welcome.',
    privacyLabel: 'I have read the privacy policy and consent to the data processing described in it.',
    privacyLink: 'Privacy policy', termsLabel: 'I accept the terms of service.', termsLink: 'Terms of service',
    termsError: 'Read and accept the terms of service to continue.', data: 'My data', dataHint: 'Access and deletion',
  } : {
    displayName: 'Имя или псевдоним (необязательно)', minimal: 'Достаточно email и пароля. Возраст, полное ФИО и документы не нужны.',
    emailError: 'Укажите корректный email. Почта учебных заведений и собственные домены подходят.',
    privacyLabel: 'Я прочитал политику конфиденциальности и даю согласие на описанную обработку данных.',
    privacyLink: 'Политика конфиденциальности', termsLabel: 'Я принимаю условия использования.', termsLink: 'Условия использования',
    termsError: 'Чтобы продолжить, прочитайте и примите условия использования.', data: 'Мои данные', dataHint: 'Доступ и удаление',
  };
  const [account, setAccount] = useState<Account | null>(() => {
    try { return minimizeAccount(JSON.parse(readStoredValue(ACCOUNT_KEY, LEGACY_ACCOUNT_KEY) || 'null')); }
    catch { return null; }
  });
  const [view, setView] = useState<AccountView>(null);
  const [tourStep, setTourStep] = useState(0);
  const [mbti, setMbti] = useState<string | null>(readThinkingType);
  const [career, setCareer] = useState<CareerTrack | null>(readCareerTrack);
  const [careerSignal, setCareerSignal] = useState(readCareerSignalProfile);
  const [thinkingProfile, setThinkingProfile] = useState(readThinkingProfile);
  const [riasecProfile, setRiasecProfile] = useState(readRiasecProfile);
  const [portfolio, setPortfolio] = useState<Portfolio>(() => {
    try {
      const stored = JSON.parse(readStoredValue(PORTFOLIO_KEY, LEGACY_PORTFOLIO_KEY) || 'null');
      if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return { ...EMPTY_PORTFOLIO };
      return {
        cvText: typeof stored.cvText === 'string' ? stored.cvText : '',
        experience: typeof stored.experience === 'string' ? stored.experience : '',
        skills: typeof stored.skills === 'string' ? stored.skills : '',
        achievements: typeof stored.achievements === 'string' ? stored.achievements : '',
        volunteering: typeof stored.volunteering === 'string' ? stored.volunteering : '',
        hobbies: typeof stored.hobbies === 'string' ? stored.hobbies : '',
        files: Array.isArray(stored.files) ? stored.files.filter((item: unknown): item is string => typeof item === 'string').slice(0, 30) : [],
      };
    } catch {
      return { ...EMPTY_PORTFOLIO };
    }
  });
  const [messages, setMessages] = useState<ChatUiMessage[]>([]);
  const chatFocusUniversityIdRef = useRef<string | undefined>(undefined);
  const [question, setQuestion] = useState('');
  const [chatRequestMode, setChatRequestMode] = useState<ChatRequestMode>('contextual_chat');
  const [loading, setLoading] = useState(false);
  const [cvReview, setCvReview] = useState<DocumentReviewResult | null>(null);
  const [cvReviewLoading, setCvReviewLoading] = useState(false);
  const [cvReviewError, setCvReviewError] = useState<string | null>(null);
  const [registrationError, setRegistrationError] = useState<RegistrationError | null>(null);
  const [passwordDraft, setPasswordDraft] = useState('');
  const [isAuthSubmitting, setIsAuthSubmitting] = useState(false);

  const primaryCareer = careerSignal?.primary ?? career;
  const compassSignals = buildCompassAiSignals(thinkingProfile, riasecProfile, language);
  const personalityContext = compassSignals.personality;
  const careerContext = compassSignals.career
    ?? (primaryCareer ? accountContent[language].careerTracks[primaryCareer] : undefined);

  const admissionsAiContext = useMemo(
    () => buildAdmissionsAiContext(profile, diagnostics, recommendations, roadmapTasks, language, {
      personality: personalityContext,
      mbti: thinkingProfile ? undefined : mbti,
      career: careerContext,
    }, collegeRecommendations),
    [profile, diagnostics, recommendations, collegeRecommendations, roadmapTasks, language, mbti, thinkingProfile, personalityContext, careerContext],
  );
  const chatSourcesLabel = language === 'kk' ? 'Тексеру дереккөздері' : language === 'en' ? 'Sources to verify' : 'Источники для проверки';
  const hasPortfolioOverflow = portfolio.cvText.length > CV_TEXT_LIMIT
    || PORTFOLIO_TEXT_KEYS.some(key => portfolio[key].length > PORTFOLIO_FIELD_LIMITS[key]);

  const passwordRequirements = copy.passwordRules.map((rule, index) => ({
    ...rule,
    isMet: passwordDraft.length > 0 && passwordTests[index](passwordDraft),
  }));

  const visibleMessages: ChatUiMessage[] = messages.length > 0 ? messages : [{ role: 'assistant', text: copy.chatGreeting }];
  const registrationErrorText = registrationError
    ? ('key' in registrationError ? copy[registrationError.key] : registrationError.message)
    : null;
  const hasEducationRoute = isEducationRouteComplete(profile);
  const nextAction = getImmediateNextAction(roadmapTasks);
  const completedTasksCount = roadmapTasks.filter(task => task.isCompleted).length;
  const upcomingTasks = [
    ...(nextAction ? [nextAction] : []),
    ...roadmapTasks.filter(task => !task.isCompleted && task.id !== nextAction?.id),
  ].slice(0, 3);
  const completedPortfolioFields = PORTFOLIO_TEXT_KEYS.filter(key => portfolio[key].trim().length > 0).length;
  const portfolioPercentage = Math.round((completedPortfolioFields / PORTFOLIO_TEXT_KEYS.length) * 100);
  const mbtiDetails = mbti ? copy.mbtiInfo[mbti] : null;
  const thinkingLabel = thinkingProfile
    ? getBigFiveProfileLabel(thinkingProfile, language)
    : mbti ? `${mbti}${mbtiDetails?.title ? ` · ${mbtiDetails.title}` : ''}` : null;
  const careerLabel = riasecProfile
    ? getRiasecProfileLabel(riasecProfile, language)
    : primaryCareer ? copy.careerTracks[primaryCareer] : null;
  const secondaryCareerLabel = !riasecProfile && careerSignal?.secondary && careerSignal.secondary !== primaryCareer
      ? copy.careerTracks[careerSignal.secondary]
      : null;
  const activeView = view === 'chat' || view === 'profile' ? view : 'hub';

  useEffect(() => {
    if (workspacePage !== 'account' || (view !== 'hub' && view !== 'chat' && view !== 'profile')) return;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeView, workspacePage, view]);

  useEffect(() => {
    if (account) localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
    else localStorage.removeItem(ACCOUNT_KEY);
    localStorage.removeItem(LEGACY_ACCOUNT_KEY);
  }, [account]);

  useEffect(() => {
    localStorage.setItem(PORTFOLIO_KEY, JSON.stringify(portfolio));
  }, [portfolio]);

  useEffect(() => {
    const refreshDiscovery = () => {
      setMbti(readThinkingType());
      setCareer(readCareerTrack());
      setCareerSignal(readCareerSignalProfile());
      setThinkingProfile(readThinkingProfile());
      setRiasecProfile(readRiasecProfile());
    };
    window.addEventListener(DISCOVERY_CHANGED_EVENT, refreshDiscovery);
    window.addEventListener('storage', refreshDiscovery);
    return () => {
      window.removeEventListener(DISCOVERY_CHANGED_EVENT, refreshDiscovery);
      window.removeEventListener('storage', refreshDiscovery);
    };
  }, []);

  useEffect(() => {
    const openHub = () => {
      setPasswordDraft('');
      setView(account ? 'hub' : 'auth');
      setWorkspacePage('account');
    };
    const openLogin = () => {
      setPasswordDraft('');
      setView('login');
    };
    const openChach = (event: Event) => {
      const detail = (event as CustomEvent<{ prompt?: unknown; action?: unknown }>).detail;
      const prompt = detail?.prompt;
      if (typeof prompt === 'string') setQuestion(prompt.trim().slice(0, 2000));
      setChatRequestMode(detail?.action === 'compass_analysis' ? 'compass_analysis' : 'contextual_chat');
      setView('chat');
      setWorkspacePage('account');
    };
    const clearRouteConversation = () => {
      chatFocusUniversityIdRef.current = undefined;
      setMessages([]);
      setQuestion('');
      setChatRequestMode('contextual_chat');
      setCvReview(null);
      setCvReviewError(null);
    };
    window.addEventListener('open-account-hub', openHub);
    window.addEventListener('open-login-hub', openLogin);
    window.addEventListener('open-chach', openChach);
    window.addEventListener('tysu-route-reset', clearRouteConversation);
    return () => {
      window.removeEventListener('open-account-hub', openHub);
      window.removeEventListener('open-login-hub', openLogin);
      window.removeEventListener('open-chach', openChach);
      window.removeEventListener('tysu-route-reset', clearRouteConversation);
    };
  }, [account, setWorkspacePage]);

  const register = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isAuthSubmitting) return;
    setRegistrationError(null);
    const data = new FormData(event.currentTarget);
    const password = String(data.get('password') || '');
    const confirm = String(data.get('confirm') || '');
    if (data.get('privacyAccepted') !== 'on') {
      setRegistrationError({ key: 'acceptPrivacyError' });
      return;
    }
    if (data.get('termsAccepted') !== 'on') {
      setRegistrationError({ message: privacyUi.termsError });
      return;
    }
    if (import.meta.env.PROD && !isKzPublicLaunchConfigured) {
      setRegistrationError({ key: 'publicDataError' });
      return;
    }
    const email = String(data.get('email') || '').trim();
    if (!isValidAccountEmail(email)) {
      setRegistrationError({ message: privacyUi.emailError });
      return;
    }
    const passwordError = getPasswordError(password, copy);
    if (passwordError) {
      setRegistrationError({ message: passwordError });
      return;
    }
    if (password !== confirm) {
      setRegistrationError({ key: 'passwordMismatchError' });
      return;
    }
    if (!isSupabaseConfigured) {
      setRegistrationError({ key: 'registerUnavailableError' });
      return;
    }

    setIsAuthSubmitting(true);
    if (import.meta.env.PROD) {
      try {
        await loadPrivacyConsentOperator();
      } catch {
        setRegistrationError({ key: 'publicDataError' });
        setIsAuthSubmitting(false);
        return;
      }
    }

    const privacyAcceptedAt = new Date().toISOString();
    const nextAccount = minimizeAccount({ displayName: String(data.get('displayName') || ''), email });
    if (!nextAccount) { setIsAuthSubmitting(false); return; }

    try {
      const auth = await supabaseAuth.signUp(nextAccount.email, password, privacyAcceptedAt, nextAccount.displayName);
      if (!auth.access_token || !auth.user) {
        setRegistrationError({ key: 'emailConfirmationError' });
        return;
      }
      storeSession(auth);
      storePrivacyConsent(privacyAcceptedAt);
      storeTermsConsent(privacyAcceptedAt);
      await saveUserProfile(auth, nextAccount.displayName).catch(() => undefined);
      chatFocusUniversityIdRef.current = undefined;
      setMessages([]);
      setAccount(nextAccount);
      window.dispatchEvent(new Event('tysu-auth-changed'));
      setPasswordDraft('');
      setWorkspacePage('account');
      setView('tour');
    } catch (error) {
      setRegistrationError(error instanceof Error && error.message
        ? { message: error.message }
        : { key: 'createAccountError' });
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const login = async (data: FormData) => {
    if (isAuthSubmitting) return;
    const email = String(data.get('email') || '').trim();
    const password = String(data.get('password') || '');
    if (!isSupabaseConnectionConfigured) {
      alert(copy.databaseUnavailableError);
      return;
    }
    setIsAuthSubmitting(true);
    try {
      const auth = await supabaseAuth.signIn(email, password);
      if (!auth.access_token || !auth.user) throw new Error(copy.loginError);
      storeSession(auth);
      chatFocusUniversityIdRef.current = undefined;
      setMessages([]);
      setAccount(minimizeAccount({ displayName: auth.user.user_metadata?.display_name ?? (account?.email === email ? account.displayName : ''), email: auth.user.email || email }));
      window.dispatchEvent(new Event('tysu-auth-changed'));
      setView('hub');
      setWorkspacePage('account');
    } catch (error) {
      alert(error instanceof Error && error.message ? error.message : copy.loginError);
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const askChach = async () => {
    const text = question.trim();
    if (!text || loading) return;
    const requestMode = chatRequestMode;
    const focusUniversityId = resolveUniversityFocusId(
      detectUniversityFocus(
        text,
        UNIVERSITIES,
        recommendations.map(item => item.university.id),
      ),
      chatFocusUniversityIdRef.current,
    );
    chatFocusUniversityIdRef.current = focusUniversityId;
    const requestContext = focusUniversityId
      ? { ...admissionsAiContext, focusUniversityId }
      : admissionsAiContext;
    setQuestion('');
    const nextMessages: ChatUiMessage[] = [...visibleMessages, { role: 'user', text }];
    const requestMessages = requestMode === 'compass_analysis'
      ? [{ role: 'user' as const, text }]
      : nextMessages
        .filter(message => !message.isError)
        .map(({ role, text: messageText }) => ({ role, text: messageText }));
    setMessages(nextMessages);
    setLoading(true);
    try {
      const answer = requestMode === 'compass_analysis'
        ? await requestCompassAnalysis(
          requestMessages,
          language,
          requestContext,
        )
        : await requestChach(
          requestMessages,
          language,
          undefined,
          requestContext,
        );
      setMessages([...nextMessages, { role: 'assistant', text: answer.text, sources: answer.sources }]);
      setChatRequestMode('contextual_chat');
    } catch (error) {
      const presentation = describeChachError(error, language);
      setMessages([...nextMessages, {
        role: 'assistant',
        text: presentation.message,
        isError: true,
      }]);
    } finally {
      setLoading(false);
    }
  };

  const reviewCv = async () => {
    if (cvReviewLoading) return;
    const structuredText = PORTFOLIO_TEXT_KEYS
      .map(key => {
        const value = portfolio[key].trim().slice(0, PORTFOLIO_FIELD_LIMITS[key]);
        return value ? `${copy.portfolioFields[key]}:\n${value}` : '';
      })
      .filter(Boolean)
      .join('\n\n');
    const pastedText = portfolio.cvText.trim().slice(0, CV_TEXT_LIMIT);
    const text = [
      pastedText ? `${aiCopy.pastedSection}:\n${pastedText}` : '',
      structuredText ? `${aiCopy.structuredSection}:\n${structuredText}` : '',
    ].filter(Boolean).join('\n\n').slice(0, 12_000);

    if (!text) {
      setCvReview(null);
      setCvReviewError(aiCopy.emptyError);
      return;
    }

    setCvReviewLoading(true);
    setCvReviewError(null);
    setCvReview(null);
    try {
      const result = await requestDocumentReview({ type: 'cv', text }, language, admissionsAiContext);
      setCvReview(result);
    } catch (error) {
      setCvReviewError(describeChachError(error, language).message);
    } finally {
      setCvReviewLoading(false);
    }
  };

  const makePdf = async () => {
    if (!account) return;
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF();
    const lines = [
      account.displayName ? `CV - ${account.displayName}` : 'CV',
      `Email: ${account.email}`,
      '', copy.pdf.experience, portfolio.experience || copy.pdf.notSpecified,
      '', copy.pdf.skills, portfolio.skills || copy.pdf.notSpecified,
      '', copy.pdf.achievements, portfolio.achievements || copy.pdf.notSpecified,
      '', copy.pdf.volunteering, portfolio.volunteering || copy.pdf.notSpecified,
      '', copy.pdf.hobbies, portfolio.hobbies || copy.pdf.notSpecified,
      '', copy.pdf.attachments, portfolio.files.join(', ') || copy.pdf.noFiles,
    ];
    doc.setFontSize(12);
    let y = 18;
    lines.forEach(line => {
      const wrapped = doc.splitTextToSize(line, 170);
      doc.text(wrapped, 20, y);
      y += wrapped.length * 7;
      if (y > 275) {
        doc.addPage();
        y = 18;
      }
    });
    doc.save('TYSU-CV.pdf');
  };

  return (
    <>
      {workspacePage === 'account' && (
        <section className="account-page" aria-labelledby="account-page-title">
          <div className="account-page-topline">
            <button type="button" className="account-route-back" onClick={() => setWorkspacePage('route')}><ArrowLeft aria-hidden="true" />{pageCopy.back}</button>
            <span className="account-page-context">TYSU / {commandCopy.kicker}</span>
          </div>
          <div className="account-page-layout">
            <aside className="account-page-rail">
              <div className="account-identity">
                <span className="account-avatar" aria-hidden="true">{account?.displayName?.[0] || 'T'}</span>
                <div><strong>{account ? (account.displayName || commandCopy.kicker) : pageCopy.guest}</strong><span>{account ? account.email : pageCopy.guestHint}</span></div>
              </div>
              <nav className="account-page-nav" aria-label={commandCopy.kicker}>
                {([
                  [Compass, copy.overview, 'hub', pageCopy.overviewHint],
                  [MessageCircle, 'Chach', 'chat', pageCopy.chatHint],
                  [BriefcaseBusiness, copy.portfolio, 'profile', pageCopy.portfolioHint],
                ] as const).map(([Icon, label, destination, hint]) => (
                  <button key={destination} type="button" aria-current={activeView === destination ? 'page' : undefined} onClick={() => setView(destination)}>
                    <span className="account-nav-icon"><Icon aria-hidden="true" /></span><span><strong>{label}</strong><small>{hint}</small></span><ChevronRight className="account-nav-chevron" aria-hidden="true" />
                  </button>
                ))}
                <button type="button" onClick={() => window.dispatchEvent(new Event('open-data-rights'))}>
                  <span className="account-nav-icon"><ShieldCheck aria-hidden="true" /></span><span><strong>{privacyUi.data}</strong><small>{privacyUi.dataHint}</small></span><ChevronRight className="account-nav-chevron" aria-hidden="true" />
                </button>
              </nav>
              <div className="account-rail-note"><span aria-hidden="true" /><p>{pageCopy.railNote}</p></div>
            </aside>
            <div className="account-page-content">
              <header className="account-page-heading">
                <p>{activeView === 'profile' ? pageCopy.portfolioKicker : activeView === 'chat' ? copy.chatRole : commandCopy.kicker}</p>
                <h1 id="account-page-title">{activeView === 'profile' ? copy.portfolio : activeView === 'chat' ? pageCopy.chatTitle : commandCopy.title}</h1>
                <span>{activeView === 'profile' ? pageCopy.portfolioDescription : activeView === 'chat' ? pageCopy.chatDescription : commandCopy.description}</span>
              </header>
              {activeView !== 'chat' && !account && (
                <div className="account-sign-in">
                  <div className="account-sign-in-mark" aria-hidden="true"><BriefcaseBusiness /></div><h2>{pageCopy.signInTitle}</h2><p>{pageCopy.signInDescription}</p>
                  <div><button type="button" className="account-primary" onClick={() => setView('login')}>{copy.signIn}<ChevronRight aria-hidden="true" /></button><button type="button" className="account-secondary" onClick={() => setView('auth')}>{copy.createProfileButton}</button></div>
                </div>
              )}
              {activeView === 'hub' && account && (
                <div className="account-overview">
              <div className="account-overview-lead grid gap-4 xl:grid-cols-[1.35fr_.65fr]">
                <article className="account-next-step rounded-2xl border border-sky-900/60 bg-zinc-950/60 p-5">
                  <div className="flex items-center gap-2 font-sans text-xs normal-case tracking-normal text-sky-300"><Compass className="h-4 w-4" />{commandCopy.nextKicker}</div>
                  <h3 className="mt-3 text-xl font-semibold text-white">{hasEducationRoute ? (nextAction?.title || commandCopy.nextTitle) : commandCopy.routeNotStartedTitle}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">{hasEducationRoute ? (nextAction?.description || commandCopy.nextEmpty) : commandCopy.routeNotStartedText}</p>
                  {hasEducationRoute && nextAction && <div className="mt-4 inline-flex rounded-full border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 font-sans text-xs text-zinc-400">
                    {nextAction.dateKind === 'source_deadline' ? commandCopy.sourceDeadline : commandCopy.planningDate}: <span className="ml-1 font-semibold text-zinc-200">{nextAction.dueLabel}</span>
                  </div>}
                  <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                    <button type="button" onClick={() => { setView(null); setCurrentStage(hasEducationRoute ? 7 : 2); }} className="account-next-action inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold">
                      {hasEducationRoute ? commandCopy.openFocus : commandCopy.startRoute}<ChevronRight className="h-4 w-4" />
                    </button>
                    {hasEducationRoute && nextAction && <button type="button" onClick={() => toggleTaskCompletion(nextAction.id)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-300 hover:bg-zinc-900">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />{commandCopy.markDone}
                    </button>}
                  </div>
                </article>

                <article className="account-route-progress rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
                  <div className="font-sans text-xs normal-case tracking-normal text-zinc-500">{commandCopy.progressTitle}</div>
                  <div className="mt-4 flex items-end justify-between gap-3"><span className="text-sm text-zinc-400">{commandCopy.planProgress}</span><strong className="text-3xl text-zinc-100">{progressPercentage}%</strong></div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-800"><div className="h-full rounded-full bg-emerald-400 transition-colors" style={{ width: `${progressPercentage}%` }} /></div>
                  <p className="mt-2 text-xs text-zinc-500">{commandCopy.completed(completedTasksCount, roadmapTasks.length)}</p>
                  <div className="mt-5 grid grid-cols-2 gap-2 border-t border-zinc-800 pt-4">
                    <div><div className="text-xs normal-case text-zinc-500">{commandCopy.readiness}</div><div className="mt-1 text-lg font-semibold text-zinc-100">{hasEducationRoute ? diagnostics.readinessScore : 0}%</div></div>
                    <div><div className="text-xs normal-case text-zinc-500">{commandCopy.programmes}</div><div className="mt-1 text-lg font-semibold text-zinc-100">{hasEducationRoute ? (profile.educationGoal === 'university' ? recommendations.length : collegeRecommendations.length) : 0}</div></div>
                  </div>
                </article>
              </div>

              <div className="mt-4 grid gap-4 xl:grid-cols-2">
                <article className="rounded-2xl border border-zinc-800 bg-zinc-900/35 p-5">
                  <div className="flex items-center gap-2"><Brain className="h-5 w-5 text-sky-300" /><h3 className="font-semibold text-zinc-100">{commandCopy.signalTitle}</h3></div>
                  {thinkingLabel || careerLabel ? <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    <div className="rounded-xl border border-zinc-800 bg-zinc-950/45 p-3"><div className="text-xs normal-case text-zinc-500">{commandCopy.thinking}</div><div className="mt-1 text-sm font-semibold text-zinc-100">{thinkingLabel || '-'}</div></div>
                    <div className="rounded-xl border border-zinc-800 bg-zinc-950/45 p-3"><div className="text-xs normal-case text-zinc-500">{commandCopy.career}</div><div className="mt-1 text-sm font-semibold text-zinc-100">{careerLabel || '-'}</div>{secondaryCareerLabel && <div className="mt-1 text-xs text-zinc-500">{commandCopy.secondary}: {secondaryCareerLabel}</div>}</div>
                  </div> : <p className="mt-3 text-sm leading-relaxed text-zinc-400">{commandCopy.signalEmpty}</p>}
                  <button type="button" onClick={() => { setView(null); setDiscoveryLabOpen(true, 'overview'); }} className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-sky-800/70 px-4 text-sm font-semibold text-sky-300 hover:bg-sky-950/30">
                    <Compass className="h-4 w-4" />{commandCopy.openCompass}
                  </button>
                </article>

                <article className="rounded-2xl border border-zinc-800 bg-zinc-900/35 p-5">
                  <div className="flex items-center gap-2"><BriefcaseBusiness className="h-5 w-5 text-emerald-400" /><h3 className="font-semibold text-zinc-100">{commandCopy.portfolioTitle}</h3></div>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">{commandCopy.portfolioText}</p>
                  <div className="mt-4 flex items-end justify-between"><span className="text-xs text-zinc-500">{commandCopy.portfolioFilled(completedPortfolioFields, PORTFOLIO_TEXT_KEYS.length)}</span><strong className="text-xl text-zinc-100">{portfolioPercentage}%</strong></div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-800"><div className="h-full rounded-full bg-emerald-400 transition-colors" style={{ width: `${portfolioPercentage}%` }} /></div>
                  <div className={`mt-3 text-xs ${portfolio.cvText.trim() ? 'text-emerald-400' : 'text-zinc-500'}`}>{portfolio.cvText.trim() ? commandCopy.cvReady : commandCopy.cvMissing}</div>
                  <button type="button" onClick={() => setView('profile')} className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-300 hover:bg-zinc-900">
                    {commandCopy.openPortfolio}<ChevronRight className="h-4 w-4" />
                  </button>
                </article>
              </div>

              <div className="mt-4 grid gap-4 xl:grid-cols-[1.15fr_.85fr]">
                <article className="rounded-2xl border border-zinc-800 bg-zinc-900/35 p-5">
                  <div className="flex items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-2"><ClipboardList className="h-5 w-5 shrink-0 text-emerald-400" /><h3 className="font-semibold text-zinc-100">{commandCopy.upcomingTitle}</h3></div><button type="button" onClick={() => { setView(null); setCurrentStage(6); }} className="inline-flex min-h-11 shrink-0 items-center px-2 text-xs font-semibold text-emerald-400 hover:text-emerald-300">{commandCopy.openRoadmap}</button></div>
                  {hasEducationRoute && upcomingTasks.length > 0 ? <div className="mt-4 space-y-2">{upcomingTasks.map(task => <div key={task.id} className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-950/40 p-3">
                    <button type="button" onClick={() => toggleTaskCompletion(task.id)} aria-label={`${commandCopy.markDone}: ${task.title}`} title={commandCopy.markDone} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-zinc-700 text-zinc-500 hover:border-emerald-500 hover:text-emerald-400"><CheckCircle2 className="h-4 w-4" /></button>
                    <div className="min-w-0 flex-1"><div className="roadmap-task-title line-clamp-2 break-words text-sm font-medium leading-snug text-zinc-200">{task.title}</div><div className="mt-1 text-xs text-zinc-500">{task.dueLabel}</div></div>
                  </div>)}</div> : <p className="mt-4 text-sm text-zinc-500">{hasEducationRoute ? commandCopy.upcomingEmpty : commandCopy.upcomingNotStarted}</p>}
                </article>

                <div className="grid gap-3">
                  <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('open-chach', { detail: { prompt: commandCopy.coachPrompt(nextAction?.title || commandCopy.nextEmpty) } }))} className="rounded-2xl border border-emerald-900/70 bg-emerald-950/20 p-4 text-left transition-colors hover:border-emerald-600">
                    <MessageCircle className="h-5 w-5 text-emerald-400" /><div className="mt-3 font-semibold text-zinc-100">{commandCopy.chachTitle}</div><p className="mt-1 text-sm leading-relaxed text-zinc-400">{commandCopy.chachText}</p><span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">{commandCopy.askChach}<ChevronRight className="h-3.5 w-3.5" /></span>
                  </button>
                  <button type="button" onClick={() => { setView(null); setDiscoveryLabOpen(true, 'overview'); }} className="rounded-2xl border border-sky-900/70 bg-sky-950/20 p-4 text-left transition-colors hover:border-sky-600">
                    <Compass className="h-5 w-5 text-sky-300" /><div className="mt-3 font-semibold text-zinc-100">{commandCopy.compassTitle}</div><p className="mt-1 text-sm leading-relaxed text-zinc-400">{commandCopy.compassText}</p><span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-sky-300">{commandCopy.compassAction}<ChevronRight className="h-3.5 w-3.5" /></span>
                  </button>
                </div>
              </div>

                </div>
              )}
              {activeView === 'chat' && (
                <div className="account-chat-workspace">
          <div role="log" aria-label="Chach" aria-live="polite" className="account-conversation">
            {visibleMessages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                role={message.isError ? 'alert' : undefined}
                className={`account-chat-message account-chat-message--${message.role}${message.isError ? ' account-chat-message--error' : ''}`}
              >
                {message.role === 'assistant' ? <>
                  <AiRichText text={message.text} allowedUrls={(message.sources || []).map(source => source.url)} />
                  {message.sources && message.sources.length > 0 && <div className="mt-2 border-t border-zinc-700 pt-2"><div className="text-[9px] font-sans normal-case tracking-normal text-zinc-500">{chatSourcesLabel}</div><ul className="mt-1 space-y-1">{message.sources.map(source => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300">{source.title}<ExternalLink className="h-2.5 w-2.5" /></a></li>)}</ul></div>}
                </> : message.text}
              </div>
            ))}
            {loading && <div className="text-sm text-zinc-400">{copy.typing}</div>}
          </div>
          <div className="account-composer">
            <textarea
              aria-label={copy.chatPlaceholder}
              name="chachQuestion"
              rows={3}
              maxLength={2000}
              enterKeyHint="send"
              value={question}
              onChange={event => setQuestion(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  askChach();
                }
              }}
              className={`${fieldClass} min-w-0 flex-1 resize-y py-3`}
              placeholder={copy.chatPlaceholder}
            />
            <button type="button" onClick={askChach} disabled={loading || !question.trim()} aria-label={copy.askChach} className="account-send"><Send aria-hidden="true" /><span>{copy.askChach}</span></button>
          </div>

                  <p className="account-composer-hint">{pageCopy.chatHintPrivacy}</p>
                </div>
              )}
              {activeView === 'profile' && account && (
                <div className="account-portfolio-workspace">
                  <div className="account-portfolio-status"><span aria-hidden="true" />{pageCopy.saved}<span>{commandCopy.portfolioFilled(completedPortfolioFields, PORTFOLIO_TEXT_KEYS.length)}</span></div>
          <div className="account-portfolio-fields grid gap-4 sm:grid-cols-2">
            {PORTFOLIO_TEXT_KEYS.map(key => (
              <label key={key} className="text-sm text-zinc-300">
                {copy.portfolioFields[key]}
                <textarea
                  value={portfolio[key]}
                  maxLength={PORTFOLIO_FIELD_LIMITS[key]}
                  onChange={event => setPortfolio({ ...portfolio, [key]: event.target.value })}
                  rows={4}
                  className={`${fieldClass} mt-2 resize-y leading-relaxed`}
                />
                <span className={`mt-1 block text-right text-xs ${portfolio[key].length > PORTFOLIO_FIELD_LIMITS[key] ? 'text-amber-300' : 'text-zinc-500'}`}>
                  {aiCopy.characterCount(portfolio[key].length, PORTFOLIO_FIELD_LIMITS[key])}
                </span>
              </label>
            ))}
          </div>
          {hasPortfolioOverflow && <p role="status" className="mt-3 rounded-xl border border-amber-900/60 bg-amber-950/30 px-3 py-2 text-xs text-amber-200">{aiCopy.trimmedNotice}</p>}
          <label className="mt-5 block text-sm text-zinc-300">
            {aiCopy.pasteLabel}
            <textarea
              value={portfolio.cvText}
              maxLength={CV_TEXT_LIMIT}
              rows={8}
              onChange={event => setPortfolio({ ...portfolio, cvText: event.target.value })}
              placeholder={aiCopy.pastePlaceholder}
              className={`${fieldClass} mt-1 min-h-40 resize-y leading-relaxed`}
            />
            <span className="mt-1 flex flex-col gap-1 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
              <span>{aiCopy.pasteHint}</span>
              <span>{aiCopy.characterCount(portfolio.cvText.length, CV_TEXT_LIMIT)}</span>
            </span>
          </label>
          <label className="mt-4 block rounded-xl border border-dashed border-zinc-700 p-4 text-sm text-zinc-300">
            <FileText className="mr-2 inline h-4 w-4" />{copy.addFiles}
            <input multiple type="file" className="mt-2 block text-xs" onChange={event => setPortfolio({ ...portfolio, files: [...portfolio.files, ...Array.from(event.target.files || []).map(file => file.name)] })} />
            <span className="mt-2 block text-sm leading-relaxed text-zinc-500">{aiCopy.fileHint}</span>
          </label>
          {portfolio.files.length > 0 && <p className="mt-2 text-xs text-zinc-400">{copy.files}: {portfolio.files.join(', ')}</p>}
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={makePdf} className="w-full rounded-xl bg-zinc-100 py-3 text-sm font-semibold text-zinc-950">{copy.generateCv}</button>
            <button
              type="button"
              onClick={reviewCv}
              disabled={cvReviewLoading}
              className="w-full rounded-xl border border-emerald-700 bg-emerald-950/30 py-3 text-sm font-semibold text-emerald-300 transition-colors hover:border-emerald-500 hover:bg-emerald-950/50 disabled:cursor-wait disabled:opacity-60"
            >
              <FileCheck2 className="mr-2 inline h-4 w-4" />
              {cvReviewLoading ? aiCopy.reviewing : aiCopy.reviewButton}
            </button>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-zinc-500">{aiCopy.reviewHint}</p>
          {cvReviewError && (
            <p role="alert" className="mt-4 rounded-xl border border-rose-900/70 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">{cvReviewError}</p>
          )}
          {cvReview && (
            <section className="mt-5 rounded-2xl border border-emerald-900/70 bg-zinc-950/20 p-5" aria-live="polite">
              <div className="mb-3 flex items-center gap-2 font-semibold text-emerald-300">
                <FileCheck2 className="h-4 w-4" />{aiCopy.reviewTitle}
              </div>
              <AiRichText text={cvReview.text} allowedUrls={cvReview.sources.map(source => source.url)} className="text-sm leading-relaxed text-zinc-200" />
              {cvReview.sources.length > 0 && (
                <div className="mt-5 border-t border-emerald-900/60 pt-4">
                  <div className="mb-2 text-xs font-semibold normal-case tracking-normal text-zinc-400">{aiCopy.sources}</div>
                  <ul className="space-y-2 text-sm">
                    {cvReview.sources.map(source => (
                      <li key={source.url}>
                        <a href={source.url} target="_blank" rel="noreferrer" className="text-emerald-400 underline decoration-emerald-700 underline-offset-2 hover:text-emerald-300">
                          {source.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

                </div>
              )}
            </div>
          </div>
        </section>
      )}
      {view === 'login' && (
        <Modal label={copy.loginTitle} onClose={() => setView(null)}>
          <div className="mx-auto max-w-md py-8">
            <div className="text-xs font-sans normal-case tracking-normal text-emerald-400">TYSU</div>
            <h2 className="mt-2 text-3xl font-semibold">{copy.loginTitle}</h2>
            <p className="mt-2 text-sm text-zinc-400">{copy.loginDescription}</p>
            <form action={login} className="mt-8 space-y-3">
              <label className="account-form-field"><span>{copy.emailPlaceholder}</span><input required type="email" name="email" autoComplete="email" placeholder={copy.emailPlaceholder} className={fieldClass} /></label>
              <label className="account-form-field"><span>{copy.password}</span><input required type="password" name="password" autoComplete="current-password" placeholder={copy.password} className={fieldClass} /></label>
              <button disabled={isAuthSubmitting} className="w-full rounded-xl bg-zinc-100 py-3 text-sm font-semibold text-zinc-950 disabled:cursor-wait disabled:opacity-50">{copy.signIn}</button>
            </form>
            <button type="button" onClick={() => setView('auth')} className="mt-4 text-sm text-emerald-400">{copy.noAccount}</button>
          </div>
        </Modal>
      )}

      {view === 'auth' && (
        <Modal label={copy.createProfile} onClose={() => setView(null)}>
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-xl bg-zinc-100 p-2 text-zinc-950"><FileCheck2 className="h-5 w-5" /></div>
            <div>
              <h2 className="text-xl font-semibold">{copy.createProfile}</h2>
              <p className="text-sm text-zinc-400">{privacyUi.minimal}</p>
            </div>
          </div>
          <form onSubmit={register} className="space-y-3">
            <label className="account-form-field"><span>{privacyUi.displayName}</span><input name="displayName" maxLength={80} autoComplete="nickname" className={fieldClass} /></label>
            <label className="account-form-field"><span>{copy.emailExample}</span><input required type="email" name="email" autoComplete="email" placeholder={copy.emailExample} className={fieldClass} /></label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="account-form-field"><span>{copy.password}</span><input
                required
                type="password"
                minLength={8}
                name="password"
                autoComplete="new-password"
                aria-label={copy.password}
                placeholder={copy.passwordPlaceholder}
                value={passwordDraft}
                onChange={event => setPasswordDraft(event.target.value)}
                aria-describedby="password-requirements"
                aria-invalid={passwordDraft.length > 0 && getPasswordError(passwordDraft, copy) !== null}
                className={fieldClass}
              /></label>
              <label className="account-form-field"><span>{copy.confirmPassword}</span><input required type="password" minLength={8} name="confirm" autoComplete="new-password" placeholder={copy.confirmPassword} className={fieldClass} /></label>
            </div>
            <div id="password-requirements" aria-live="polite" className="grid gap-2 rounded-xl border border-zinc-800 bg-zinc-950/40 p-3 text-xs sm:grid-cols-2">
              <div className="mb-0.5 font-semibold text-zinc-300 sm:col-span-2">{copy.passwordRequirementsTitle}</div>
              {passwordRequirements.map(requirement => {
                const isMissing = passwordDraft.length > 0 && !requirement.isMet;
                return (
                  <div key={requirement.label} className={`flex items-center gap-2 ${requirement.isMet ? 'text-emerald-400' : isMissing ? 'text-rose-400' : 'text-zinc-500'}`}>
                    {requirement.isMet ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> : <X className="h-3.5 w-3.5 shrink-0" />}
                    <span>{requirement.label}</span>
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-zinc-500">{copy.passwordBrowserNote}</p>
            <div className="flex items-start gap-3 rounded-xl border border-zinc-800 bg-zinc-950/40 p-3 text-sm leading-relaxed text-zinc-400">
              <input id="signup-privacy-accepted" required name="privacyAccepted" type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-emerald-400" />
              <div><label htmlFor="signup-privacy-accepted" className="cursor-pointer">{privacyUi.privacyLabel}</label><button type="button" onClick={() => window.dispatchEvent(new CustomEvent('open-privacy-policy', { detail: { mode: 'consent' } }))} className="block min-h-11 text-left text-emerald-400 underline decoration-emerald-700 underline-offset-2 hover:text-emerald-300">{privacyUi.privacyLink} v{PRIVACY_POLICY_VERSION}</button></div>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-zinc-800 bg-zinc-950/40 p-3 text-sm leading-relaxed text-zinc-400">
              <input id="signup-terms-accepted" required name="termsAccepted" type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-emerald-400" />
              <div><label htmlFor="signup-terms-accepted" className="cursor-pointer">{privacyUi.termsLabel}</label><button type="button" onClick={() => window.dispatchEvent(new Event('open-terms-of-service'))} className="block min-h-11 text-left text-emerald-400 underline decoration-emerald-700 underline-offset-2 hover:text-emerald-300">{privacyUi.termsLink} v{TERMS_OF_SERVICE_VERSION}</button></div>
            </div>
            {registrationErrorText && <p role="alert" className="rounded-xl border border-rose-900/70 bg-rose-950/40 px-3 py-2 text-sm text-rose-200">{registrationErrorText}</p>}
            <button disabled={isAuthSubmitting} className="w-full rounded-xl bg-zinc-100 py-3 text-sm font-semibold text-zinc-950 hover:bg-white disabled:cursor-wait disabled:opacity-50">
              {copy.createProfileButton} <ChevronRight className="inline h-4 w-4" />
            </button>
          </form>
        </Modal>
      )}

      {view === 'tour' && (
        <Modal label={copy.tourLabel} onClose={() => setView(null)}>
          <Bot className="mb-4 h-8 w-8 text-emerald-400" />
          <div className="mb-1 text-xs font-sans text-emerald-400">{copy.tourLabel} · {tourStep + 1}/3</div>
          <h2 className="text-2xl font-semibold">{commandCopy.tour[tourStep][0]}</h2>
          <p className="mt-3 text-zinc-300">{commandCopy.tour[tourStep][1]}</p>
          <div className="mt-8 flex justify-between">
            <button type="button" onClick={() => setView('hub')} className="text-sm text-zinc-400 hover:text-white">{copy.skipTour}</button>
            <button type="button" onClick={() => tourStep === 2 ? setView('hub') : setTourStep(tourStep + 1)} className="rounded-xl bg-zinc-100 px-4 py-2 text-sm font-semibold text-zinc-950">
              {tourStep === 2 ? copy.start : copy.next} <ChevronRight className="inline h-4 w-4" />
            </button>
          </div>
        </Modal>
      )}

    </>
  );
};
