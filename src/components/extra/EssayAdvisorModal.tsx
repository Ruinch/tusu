import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { useAdmissionRegistry } from '../../context/AdmissionRegistryContext';
import { UNIVERSITIES } from '../../data/universities';
import { formatDate, getLocalizedUniversityData, studyFieldLabels } from '../../i18n/localizedData';
import { readAdmissionString } from '../../lib/admissionRegistry';
import { requestDocumentReview, type ChachTextResult } from '../../lib/supabase';
import { buildAdmissionsAiContext } from '../../utils/aiContext';
import { describeChachError } from '../../utils/chachError';
import { getDeadlineForTargetYear } from '../../utils/admissionCycle';
import { evaluateAdmissionDataTrust } from '../../utils/admissionDataRegistry';
import { AiRichText } from '../ai/AiRichText';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Copy,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  Lightbulb,
  LoaderCircle,
  MapPin,
  PenLine,
  Search,
  ShieldCheck,
  Target,
  X,
} from 'lucide-react';
import './EssayAdvisorModal.css';

type WorkspacePane = 'plan' | 'draft' | 'review';
type CopyTarget = 'framework' | 'draft' | null;
type ProgrammeScope = 'shortlist' | 'recommended' | 'all';

const MAX_DRAFT_LENGTH = 12_000;
const MIN_REVIEW_LENGTH = 80;

export const EssayAdvisorModal: React.FC = () => {
  const {
    isEssayModalOpen,
    setIsEssayModalOpen,
    profile,
    essayUniversityId,
    diagnostics,
    recommendations,
    roadmapTasks,
    comparedUniIds,
  } = useApp();
  const { language } = useLanguage();
  const { getRecord } = useAdmissionRegistry();
  const [activePane, setActivePane] = useState<WorkspacePane>('plan');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [checklistByUniversity, setChecklistByUniversity] = useState<Record<string, boolean[]>>({});
  const [copyTarget, setCopyTarget] = useState<CopyTarget>(null);
  const [insertedSection, setInsertedSection] = useState<number | null>(null);
  const [reviews, setReviews] = useState<Record<string, ChachTextResult>>({});
  const [reviewingUniId, setReviewingUniId] = useState<string | null>(null);
  const [reviewErrors, setReviewErrors] = useState<Record<string, string>>({});
  const [isProgrammePickerOpen, setIsProgrammePickerOpen] = useState(false);
  const [programmeQuery, setProgrammeQuery] = useState('');
  const [visibleProgrammeCount, setVisibleProgrammeCount] = useState(6);
  const [programmeScope, setProgrammeScope] = useState<ProgrammeScope>(() => (
    comparedUniIds.length > 0 ? 'shortlist' : 'recommended'
  ));
  const [selectedUniId, setSelectedUniId] = useState<string>(() => (
    essayUniversityId || comparedUniIds[0] || recommendations[0]?.university.id || UNIVERSITIES[0].id
  ));
  const draftRef = useRef<HTMLTextAreaElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const programmePickerRef = useRef<HTMLDivElement>(null);
  const programmeTriggerRef = useRef<HTMLButtonElement>(null);
  const programmeSearchRef = useRef<HTMLInputElement>(null);

  const closeAdvisor = () => {
    setIsProgrammePickerOpen(false);
    setIsEssayModalOpen(false);
  };

  /* oxlint-disable react/set-state-in-effect -- An opener can supply a programme while the workspace remains mounted. */
  useEffect(() => {
    if (!isEssayModalOpen) return;
    if (essayUniversityId) setSelectedUniId(essayUniversityId);
    setIsProgrammePickerOpen(false);
    setVisibleProgrammeCount(6);
    setProgrammeQuery('');
    setProgrammeScope(comparedUniIds.length > 0 ? 'shortlist' : 'recommended');
  }, [comparedUniIds.length, isEssayModalOpen, essayUniversityId]);
  /* oxlint-enable react/set-state-in-effect */

  const currentUni = UNIVERSITIES.find(university => university.id === selectedUniId) || UNIVERSITIES[0];
  const localizedUniversity = getLocalizedUniversityData(currentUni, language);
  const currentRecommendation = recommendations.find(item => item.university.id === selectedUniId);
  const draft = drafts[selectedUniId] ?? '';
  const review = reviews[selectedUniId] ?? null;
  const reviewError = reviewErrors[selectedUniId] ?? '';
  const reviewing = reviewingUniId !== null;
  const isCurrentReviewing = reviewingUniId === selectedUniId;

  useEffect(() => {
    if (!isEssayModalOpen || activePane !== 'draft') return;
    const resizeEditor = () => {
      if (!draftRef.current) return;
      draftRef.current.style.height = 'auto';
      draftRef.current.style.height = `${draftRef.current.scrollHeight}px`;
    };
    resizeEditor();
    window.addEventListener('resize', resizeEditor);
    return () => window.removeEventListener('resize', resizeEditor);
  }, [activePane, draft, isEssayModalOpen]);

  const copy = language === 'kk' ? {
    eyebrow: 'Өтінім жұмыс кеңістігі',
    title: 'Эссе студиясы',
    subtitle: 'Алдымен ойды жинаңыз. Содан кейін өз дауысыңызбен жазыңыз және мәтінді тексеріңіз.',
    back: 'Маршрутқа оралу',
    reviewTab: 'Тексеру',
    planHint: 'Оқиға желісі',
    draftHint: 'Сіздің мәтініңіз',
    reviewHint: 'Дәлел және кері байланыс',
    showMore: 'Тағы бағдарламалар',
    showEvidence: 'Профильден не алуға болады',
    editDraft: 'Мәтінге оралу',
    starterDetails: 'Дәлел мен бастапқы сөйлем',
    close: 'Жабу',
    programme: 'Мақсатты бағдарлама',
    chooseProgramme: 'Бағдарламаны таңдау',
    changeProgramme: 'Өзгерту',
    searchProgramme: 'Университет, бағдарлама немесе қала бойынша іздеу',
    shortlist: 'Менің тізімім',
    recommended: 'Ұсынылғандар',
    allProgrammes: 'Барлығы',
    shortlistEmpty: 'Салыстыру тізімі бос. Профильге сай ұсыныстарды көрсеттім.',
    noProgrammes: 'Мұндай бағдарлама табылмады. Іздеу мәтінін немесе сүзгіні өзгертіңіз.',
    currentProgramme: 'Таңдалды',
    matchLabel: 'сәйкестік',
    draftSaved: (words: number) => `${words} сөздік нұсқа`,
    separateDrafts: 'Әр бағдарлама үшін жеке нұсқа сақталады - ауысқанда мәтін жоғалмайды.',
    applicationContext: 'Өтінім контексті',
    deadline: 'Мерзім',
    deadlinePending: (year: number) => `${year} жылға тексеріңіз`,
    deadlineCheckHint: (year: number) => `${year} қабылдау циклі үшін мерзім бастапқы дереккөзбен расталмаған. Ресми қабылдау парағын тексеріңіз.`,
    targetEntry: 'Түсу жылы',
    officialPage: 'Ресми қабылдау парағы',
    verifyPrompt: 'Эссе сұрағы мен сөз шегін өтініш беретін цикл үшін ресми парақтан міндетті түрде тексеріңіз.',
    planTab: 'Жоспар',
    draftTab: 'Нұсқа',
    evidenceTitle: 'Профильдегі дәлелдер',
    evidenceIntro: 'Төмендегі деректер - бастау нүктесі. Эсседе әрқайсысына контекст, өз үлесіңіз және нәтиже қосыңыз.',
    evidenceNeedsDetail: 'мәлімет қосыңыз',
    field: 'Бағыт',
    projects: 'Жоба / волонтёрлік',
    projectsValue: 'Профильде белгіленген - рөліңіз бен нәтижені нақтылаңыз',
    olympiad: 'Олимпиада',
    readinessTitle: 'Нұсқаның дайындығы',
    readinessHint: 'Мұны AI талдауына дейінгі жеке тексеру ретінде пайдаланыңыз.',
    readinessDone: 'Негізгі тармақтар жабылды. Енді мәтінді қысқартып, әр фактіні тексеріңіз.',
    planningRange: 'Жұмысқа арналған бағдар',
    planningRangeValue: '500-650 сөз',
    planningRangeHint: 'Бұл ресми талап емес. Бағдарлама шегі әрқашан басым.',
    routeInsight: 'Маршрут сигналы',
    routeInsightHint: 'Бұл - жоспарлау белгісі; оны эсседе факт ретінде көшірмеңіз.',
    watchOut: 'Назар аударатын тәуекел',
    principleTitle: 'Бір эссе - үш анық жауап',
    principleText: 'Неліктен сіз? Неліктен осы бағдарлама? Осы біліммен нақты не істейсіз? Әр жауапты бір шынайы оқиға және тексерілетін нәтижемен байланыстырыңыз.',
    planTitle: 'Төрт бөлімді оқиға желісі',
    planDescription: 'Бөлімді ашып жазуды бастаңыз. Жақша ішіндегі белгілерді өзіңіздің тексерілетін деректеріңізбен ауыстырыңыз.',
    share: 'Ұсынылатын үлес',
    prompt: 'Өзіңізге қоятын сұрақ',
    evidence: 'Қажетті дәлел',
    starter: 'Бастапқы сөйлем',
    addStarter: 'Нұсқаға қосу',
    added: 'Қосылды',
    copyFramework: 'Қаңқаны көшіру',
    frameworkCopied: 'Қаңқа көшірілді',
    openDraft: 'Нұсқаға өту',
    draftTitle: 'Жұмыс нұсқасы',
    draftSubtitle: 'Нақты дауысыңызды сақтаңыз: үлгі мәтін бағыт береді, дайын жауап емес.',
    placeholder: 'Өз нұсқаңызды осы жерге жазыңыз немесе жоспардан бастапқы сөйлемдерді қосыңыз…',
    words: 'сөз',
    characters: 'таңба',
    emptyTitle: 'Бос беттен бастау міндетті емес',
    emptyText: 'Төрт бөлімнің бастапқы сөйлемдерін қосып, жақша ішіндегі жерлерді өз оқиғаңызбен ауыстырыңыз.',
    buildStarter: 'Бастапқы қаңқа құру',
    earlyDraft: 'Бастама бар. Енді бір нақты оқиға мен өз үлесіңізді қосыңыз.',
    developingDraft: 'Нұсқа қалыптасып келеді. Дәлел мен бағдарламаға байланысты күшейтіңіз.',
    balancedDraft: 'Жұмыс диапазонында. Қайталауларды алып, әр мәлімдемені тексеріңіз.',
    longDraft: 'Мәтін жұмыс диапазонынан ұзын. Ресми шекті тексеріп, ең күшті дәлелдерді қалдырыңыз.',
    copyDraft: 'Нұсқаны көшіру',
    draftCopied: 'Нұсқа көшірілді',
    exportDraft: '.txt жүктеу',
    reviewTitle: 'Chach-пен мақсатты тексеру',
    reviewText: 'Chach құрылымды, нақтылықты, дәлелдерді және бағдарламаға сәйкестікті талдайды. Ол жаңа жетістіктерді ойдан шығармайды.',
    reviewAction: 'AI талдауын жасау',
    reviewing: 'Эссе талдануда…',
    reviewBusy: 'Басқа нұсқа талдануда…',
    reviewAgain: 'Қайта талдау',
    minDraft: 'Талдау үшін кемінде 80 таңба жазыңыз.',
    privacy: 'AI-ға тек осы нұсқа және маршруттың шектеулі контексті сіз талдауды бастағанда жіберіледі.',
    localDraft: 'Әр бағдарламаның нұсқасы осы сессияда сақталады. Парақты жаңартпас бұрын көшіріңіз немесе жүктеңіз.',
    reviewResult: 'Талдау дайын',
    reviewSuccess: 'Кері байланыс төменде. Өзгерістерді нұсқаға өзіңіз енгізіп, қайта тексере аласыз.',
    sources: 'Тексеру дереккөздері',
    noFitSignal: 'Бұл бағдарлама бойынша жеке сәйкестік сигналы әлі есептелмеген. Ресми талаптарды қарап, өз тәжірибеңізбен нақты байланыс табыңыз.',
  } : language === 'en' ? {
    eyebrow: 'Application workspace',
    title: 'Essay studio',
    subtitle: 'Find your story, write in your own voice, then check the details.',
    back: 'Back to my route',
    reviewTab: 'Review',
    planHint: 'Shape the story',
    draftHint: 'Write in your voice',
    reviewHint: 'Evidence and feedback',
    showMore: 'Show more programmes',
    showEvidence: 'What to draw from your profile',
    editDraft: 'Return to your draft',
    starterDetails: 'Evidence and sentence starter',
    close: 'Close',
    programme: 'Target programme',
    chooseProgramme: 'Choose a programme',
    changeProgramme: 'Change',
    searchProgramme: 'Search by university, programme or city',
    shortlist: 'My shortlist',
    recommended: 'Recommended',
    allProgrammes: 'All',
    shortlistEmpty: 'Your comparison shortlist is empty, so profile recommendations are shown instead.',
    noProgrammes: 'No programme matches this search. Try another phrase or filter.',
    currentProgramme: 'Selected',
    matchLabel: 'match',
    draftSaved: (words: number) => `${words}-word draft`,
    separateDrafts: 'Each programme keeps its own draft, so switching never replaces your text.',
    applicationContext: 'Application context',
    deadline: 'Deadline',
    deadlinePending: (year: number) => `Verify for ${year}`,
    deadlineCheckHint: (year: number) => `The deadline has not been source-checked for the ${year} entry cycle. Verify it on the official admissions page.`,
    targetEntry: 'Entry year',
    officialPage: 'Official admissions page',
    verifyPrompt: 'Always verify the essay prompt and word limit on the official page for your application cycle.',
    planTab: 'Plan',
    draftTab: 'Draft',
    evidenceTitle: 'Evidence from your profile',
    evidenceIntro: 'Treat these as starting points. In the essay, add context, your individual contribution and the outcome.',
    evidenceNeedsDetail: 'add detail',
    field: 'Field',
    projects: 'Project / volunteering',
    projectsValue: 'Marked in profile - specify your role and outcome',
    olympiad: 'Olympiad',
    readinessTitle: 'Draft readiness',
    readinessHint: 'Use this as your own pre-flight check before asking AI for feedback.',
    readinessDone: 'The essentials are covered. Now tighten the prose and verify every factual claim.',
    planningRange: 'Working target',
    planningRangeValue: '500-650 words',
    planningRangeHint: 'This is not an official requirement. The programme limit always wins.',
    routeInsight: 'Route insight',
    routeInsightHint: 'This is a planning signal, not a claim to paste into your essay.',
    watchOut: 'Watch-out from your route',
    principleTitle: 'One essay, three clear answers',
    principleText: 'Why you? Why this programme? What will you do with the opportunity? Tie each answer to one real experience and a result you can substantiate.',
    planTitle: 'Build a four-part story',
    planDescription: 'Use a section starter when you need momentum. Replace every bracket with information you can verify.',
    share: 'Suggested share',
    prompt: 'Question to answer',
    evidence: 'Evidence to bring',
    starter: 'Sentence starter',
    addStarter: 'Add to draft',
    added: 'Added',
    copyFramework: 'Copy framework',
    frameworkCopied: 'Framework copied',
    openDraft: 'Open draft',
    draftTitle: 'Working draft',
    draftSubtitle: 'Keep your own voice: the framework provides direction, not a finished answer.',
    placeholder: 'Write your draft here, or add section starters from the plan…',
    words: 'words',
    characters: 'characters',
    emptyTitle: 'You do not have to start from a blank page',
    emptyText: 'Add the four section starters, then replace every bracket with your own story and evidence.',
    buildStarter: 'Build a starter draft',
    earlyDraft: 'You have a start. Add one concrete scene and make your own contribution explicit.',
    developingDraft: 'The draft is taking shape. Strengthen the evidence and programme connection.',
    balancedDraft: 'Within the working range. Remove repetition and fact-check every claim.',
    longDraft: 'Longer than the working range. Check the official limit and keep only the strongest evidence.',
    copyDraft: 'Copy draft',
    draftCopied: 'Draft copied',
    exportDraft: 'Download .txt',
    reviewTitle: 'Get a focused review from Chach',
    reviewText: 'Chach checks structure, specificity, evidence and programme fit. It will not invent achievements for you.',
    reviewAction: 'Generate AI review',
    reviewing: 'Reviewing your essay…',
    reviewBusy: 'Another draft is being reviewed…',
    reviewAgain: 'Review again',
    minDraft: 'Write at least 80 characters to request a useful review.',
    privacy: 'Only this draft and a bounded route context are sent when you actively request a review.',
    localDraft: 'Each programme keeps its draft during this session. Copy or download your text before refreshing the page.',
    reviewResult: 'Review ready',
    reviewSuccess: 'Your feedback is below. Apply the changes yourself, then run another review if useful.',
    sources: 'Sources used for verification',
    noFitSignal: 'There is no personalised fit signal for this programme yet. Check its official requirements and identify a genuine connection from your own experience.',
  } : {
    eyebrow: 'Рабочее пространство заявки',
    title: 'Студия эссе',
    subtitle: 'Найдите свою историю, напишите её своим голосом и проверьте детали.',
    back: 'К моему маршруту',
    reviewTab: 'Проверка',
    planHint: 'Соберите историю',
    draftHint: 'Напишите свой текст',
    reviewHint: 'Факты и обратная связь',
    showMore: 'Показать ещё программы',
    showEvidence: 'Что взять из своего профиля',
    editDraft: 'Вернуться к тексту',
    starterDetails: 'Доказательство и начало абзаца',
    close: 'Закрыть',
    programme: 'Целевая программа',
    chooseProgramme: 'Выберите программу',
    changeProgramme: 'Сменить',
    searchProgramme: 'Поиск по вузу, программе или городу',
    shortlist: 'Мой список',
    recommended: 'Подходящие',
    allProgrammes: 'Все',
    shortlistEmpty: 'В списке сравнения пока пусто, поэтому показываю рекомендации по вашему профилю.',
    noProgrammes: 'Ничего не найдено. Измените запрос или фильтр.',
    currentProgramme: 'Выбрано',
    matchLabel: 'совпадение',
    draftSaved: (words: number) => `Черновик · ${words} слов`,
    separateDrafts: 'Для каждой программы хранится отдельный черновик - при переключении текст не пропадёт.',
    applicationContext: 'Контекст заявки',
    deadline: 'Дедлайн',
    deadlinePending: (year: number) => `Проверить для ${year}`,
    deadlineCheckHint: (year: number) => `Срок для цикла поступления ${year} не подтверждён первоисточником. Проверьте официальную страницу приёма.`,
    targetEntry: 'Год поступления',
    officialPage: 'Официальная страница приёма',
    verifyPrompt: 'Обязательно проверьте вопрос эссе и лимит слов на официальной странице для своего цикла подачи.',
    planTab: 'План',
    draftTab: 'Черновик',
    evidenceTitle: 'Доказательства из профиля',
    evidenceIntro: 'Это только отправные точки. В эссе добавьте контекст, личный вклад и результат.',
    evidenceNeedsDetail: 'нужны детали',
    field: 'Направление',
    projects: 'Проект / волонтёрство',
    projectsValue: 'Отмечено в профиле - уточните свою роль и результат',
    olympiad: 'Олимпиада',
    readinessTitle: 'Готовность черновика',
    readinessHint: 'Используйте как личную проверку перед запросом обратной связи у AI.',
    readinessDone: 'Основа собрана. Теперь сократите текст и перепроверьте каждый факт.',
    planningRange: 'Рабочий ориентир',
    planningRangeValue: '500-650 слов',
    planningRangeHint: 'Это не официальное требование. Лимит программы всегда важнее.',
    routeInsight: 'Сигнал из маршрута',
    routeInsightHint: 'Это ориентир для планирования, а не фраза для вставки в эссе.',
    watchOut: 'На что обратить внимание',
    principleTitle: 'Одно эссе - три ясных ответа',
    principleText: 'Почему вы? Почему эта программа? Что вы сделаете с этой возможностью? Свяжите каждый ответ с реальным опытом и результатом, который можно подтвердить.',
    planTitle: 'Соберите историю из четырёх частей',
    planDescription: 'Добавляйте заготовку раздела, когда нужен импульс. Замените каждую скобку проверяемой информацией.',
    share: 'Рекомендуемая доля',
    prompt: 'Вопрос к себе',
    evidence: 'Какое доказательство нужно',
    starter: 'Начало абзаца',
    addStarter: 'Добавить в черновик',
    added: 'Добавлено',
    copyFramework: 'Копировать каркас',
    frameworkCopied: 'Каркас скопирован',
    openDraft: 'Открыть черновик',
    draftTitle: 'Рабочий черновик',
    draftSubtitle: 'Сохраните свой голос: каркас задаёт направление, а не пишет ответ за вас.',
    placeholder: 'Пишите здесь или добавьте начала разделов из плана…',
    words: 'слов',
    characters: 'знаков',
    emptyTitle: 'Необязательно начинать с пустого листа',
    emptyText: 'Добавьте заготовки четырёх разделов, затем замените всё в скобках своей историей и доказательствами.',
    buildStarter: 'Создать стартовый каркас',
    earlyDraft: 'Начало есть. Добавьте одну конкретную сцену и ясно обозначьте свой вклад.',
    developingDraft: 'Черновик складывается. Усильте доказательства и связь с программой.',
    balancedDraft: 'Рабочий диапазон достигнут. Уберите повторы и перепроверьте каждый факт.',
    longDraft: 'Текст длиннее рабочего диапазона. Проверьте официальный лимит и оставьте самые сильные доказательства.',
    copyDraft: 'Копировать текст',
    draftCopied: 'Текст скопирован',
    exportDraft: 'Скачать .txt',
    reviewTitle: 'Получите точечный разбор от Chach',
    reviewText: 'Chach проверит структуру, конкретику, доказательства и соответствие программе. Новые достижения он придумывать не будет.',
    reviewAction: 'Сделать AI-разбор',
    reviewing: 'Анализируем эссе…',
    reviewBusy: 'Проверяется другой черновик…',
    reviewAgain: 'Проверить заново',
    minDraft: 'Напишите минимум 80 знаков, чтобы получить полезный разбор.',
    privacy: 'Только этот текст и ограниченный контекст маршрута отправляются, когда вы сами запускаете анализ.',
    localDraft: 'У каждой программы свой черновик в этой сессии. Скопируйте или скачайте текст перед обновлением страницы.',
    reviewResult: 'Разбор готов',
    reviewSuccess: 'Рекомендации ниже. Внесите изменения самостоятельно и при необходимости запустите повторную проверку.',
    sources: 'Источники для проверки',
    noFitSignal: 'Для этой программы ещё нет персонального сигнала соответствия. Проверьте официальные требования и найдите честную связь с собственным опытом.',
  };

  const admissionRecord = getRecord(currentUni.id, profile.targetYear);
  const admissionTrust = admissionRecord
    ? evaluateAdmissionDataTrust(admissionRecord, profile.targetYear)
    : null;
  const sourceDeadline = admissionRecord
    ? readAdmissionString(admissionRecord, 'deadlines', 'applicationDeadline')
    : null;
  const sourceDeadlineEvidence = sourceDeadline
    ? getDeadlineForTargetYear(sourceDeadline, sourceDeadline, profile.targetYear)
    : null;
  const deadlineConfirmed = Boolean(
    admissionTrust?.canPresentAsConfirmed
    && admissionRecord?.fields.deadlines.verification === 'verified'
    && sourceDeadlineEvidence?.isTargetYear,
  );
  const deadlineLabel = deadlineConfirmed && sourceDeadlineEvidence
    ? formatDate(sourceDeadlineEvidence.date, language)
    : copy.deadlinePending(profile.targetYear);

  const recommendationById = useMemo(() => new Map(
    recommendations.map(item => [item.university.id, item] as const),
  ), [recommendations]);
  const shortlistedIds = useMemo(() => new Set(comparedUniIds), [comparedUniIds]);
  const orderedProgrammes = useMemo(() => {
    const seen = new Set<string>();
    const ordered = [
      ...comparedUniIds.map(id => UNIVERSITIES.find(university => university.id === id)),
      ...recommendations.map(item => item.university),
      ...UNIVERSITIES,
    ];
    return ordered.filter((university): university is (typeof UNIVERSITIES)[number] => {
      if (!university || seen.has(university.id)) return false;
      seen.add(university.id);
      return true;
    });
  }, [comparedUniIds, recommendations]);
  const visibleProgrammes = useMemo(() => {
    const normalizedQuery = programmeQuery.trim().toLocaleLowerCase();
    const effectiveScope = programmeScope === 'shortlist' && shortlistedIds.size === 0
      ? (recommendationById.size > 0 ? 'recommended' : 'all')
      : programmeScope === 'recommended' && recommendationById.size === 0
        ? 'all'
        : programmeScope;
    return orderedProgrammes.filter(university => {
      if (effectiveScope === 'shortlist' && !shortlistedIds.has(university.id)) return false;
      if (effectiveScope === 'recommended' && !recommendationById.has(university.id)) return false;
      if (!normalizedQuery) return true;
      const localized = getLocalizedUniversityData(university, language);
      return [
        university.name,
        university.nativeName,
        localized.programName,
        localized.city,
        localized.countryName,
      ].some(value => value.toLocaleLowerCase().includes(normalizedQuery));
    });
  }, [language, orderedProgrammes, programmeQuery, programmeScope, recommendationById, shortlistedIds]);

  const getDraftWordCount = (universityId: string) => {
    const text = drafts[universityId]?.trim();
    return text ? text.split(/\s+/u).length : 0;
  };

  const selectProgramme = (universityId: string) => {
    setSelectedUniId(universityId);
    setInsertedSection(null);
    setIsProgrammePickerOpen(false);
    setProgrammeQuery('');
    programmeTriggerRef.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (!isEssayModalOpen || !isProgrammePickerOpen) return;
    const frame = window.requestAnimationFrame(() => programmeSearchRef.current?.focus());
    const closeOnOutsidePress = (event: PointerEvent) => {
      if (!programmePickerRef.current?.contains(event.target as Node)) setIsProgrammePickerOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      setIsProgrammePickerOpen(false);
      programmeTriggerRef.current?.focus({ preventScroll: true });
    };
    document.addEventListener('pointerdown', closeOnOutsidePress, true);
    document.addEventListener('keydown', closeOnEscape, true);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('pointerdown', closeOnOutsidePress, true);
      document.removeEventListener('keydown', closeOnEscape, true);
    };
  }, [isEssayModalOpen, isProgrammePickerOpen]);

  const essaySections = language === 'kk' ? [
    {
      number: '01', share: '10-15%', title: 'Қызығушылықтың бастауы',
      prompt: 'Қай нақты мәселе, жоба немесе оқиға осы бағытқа қызығушылығыңызды оятты?',
      evidence: 'Бір көрініс: жағдай, сіздің әрекетіңіз және одан шыққан нақты қорытынды.',
      starter: `[НАҚТЫ ОҚИҒА] кезінде мен [ӨЗ ӘРЕКЕТІМ] жасадым. [НӘТИЖЕ/БАЙҚАУ] маған [НАҚТЫ СҰРАҚ НЕМЕСЕ ДАҒДЫ] тереңірек зерттегім келетінін түсіндірді.`,
    },
    {
      number: '02', share: '35-40%', title: 'Дайындық және жеке үлес',
      prompt: 'Осы бағдарламаға дайын екеніңізді қай жұмыс дәлелдейді және оның қай бөлігін өзіңіз орындадыңыз?',
      evidence: `Профильдегі GPA ${profile.gpa.toFixed(2)}/${profile.gpaScale}, курс/жоба, сіздің рөліңіз және өлшенетін нәтиже.`,
      starter: `[ЖОБА/КУРС/ЖЕТІСТІК] барысында мен [НАҚТЫ ЖАУАПКЕРШІЛІК] атқардым. Нәтижесінде [САН/ӨЗГЕРІС/ӨНІМ] алынды және мен [ДАҒДЫ/ҚОРЫТЫНДЫ] меңгердім.`,
    },
    {
      number: '03', share: '25-30%', title: `Неліктен ${currentUni.name}?`,
      prompt: 'Қай тексерілген курс, зертхана, оқыту тәсілі немесе мүмкіндік сіздің келесі қадамыңызға қажет?',
      evidence: `${localizedUniversity.programName} бағдарламасының ресми парағындағы бір нақты мүмкіндік және оның мақсатыңызбен байланысы. URL-ды сақтаңыз.`,
      starter: `${currentUni.name} ұсынатын [РЕСМИ ПАРАҚТАН ТЕКСЕРІЛГЕН МҮМКІНДІК] маған [НАҚТЫ БІЛІМ АЛШАҚТЫҒЫН] жабуға көмектеседі, өйткені [ЖЕКЕ БАЙЛАНЫС].`,
    },
    {
      number: '04', share: '15-20%', title: 'Келесі қадам және үлес',
      prompt: 'Оқудан кейін қандай мәселені кім үшін шешкіңіз келеді және бұл бағдарлама оған қалай қажет?',
      evidence: 'Нақты рөл немесе сала, пайда көретін топ және алғашқы шынайы қадам.',
      starter: `Оқудан кейін мен [НАҚТЫ РӨЛ/САЛА] бағытында жұмыс істеп, [ТОП/ҚОҒАМ] үшін [НАҚТЫ ӘСЕР] жасағым келеді. ${localizedUniversity.programName} маған [ТЕКСЕРІЛГЕН ДАҒДЫ/МҮМКІНДІК] арқылы бастауға көмектеседі.`,
    },
  ] : language === 'en' ? [
    {
      number: '01', share: '10-15%', title: 'Origin of your interest',
      prompt: 'Which specific problem, project or moment made this field matter to you?',
      evidence: 'One scene: the situation, what you did and the concrete insight that followed.',
      starter: `While [SPECIFIC EXPERIENCE], I [ACTION YOU TOOK]. The resulting [OUTCOME OR OBSERVATION] made me want to investigate [PRECISE QUESTION OR SKILL] more deeply.`,
    },
    {
      number: '02', share: '35-40%', title: 'Preparation and contribution',
      prompt: 'Which piece of work shows that you are ready, and what part of it was distinctly yours?',
      evidence: `Your recorded GPA (${profile.gpa.toFixed(2)}/${profile.gpaScale}), a course or project, your role and a measurable outcome.`,
      starter: `In [PROJECT/COURSE/ACHIEVEMENT], I was responsible for [SPECIFIC CONTRIBUTION]. This led to [NUMBER/CHANGE/OUTPUT] and taught me [RELEVANT SKILL OR INSIGHT].`,
    },
    {
      number: '03', share: '25-30%', title: `Why ${currentUni.name}?`,
      prompt: 'Which verified course, lab, teaching approach or opportunity is necessary for your next step?',
      evidence: `One specific feature from the official ${localizedUniversity.programName} page, connected to your goal. Keep the URL.`,
      starter: `${currentUni.name}'s [OPPORTUNITY VERIFIED ON THE OFFICIAL PAGE] would help me address [SPECIFIC LEARNING GAP] because [PERSONAL CONNECTION TO YOUR GOAL].`,
    },
    {
      number: '04', share: '15-20%', title: 'Next step and contribution',
      prompt: 'What problem do you want to work on after graduation, for whom, and why is this programme needed?',
      evidence: 'A specific role or field, the people who benefit and one realistic first step.',
      starter: `After graduation, I aim to work in [SPECIFIC ROLE/FIELD] and create [CONCRETE IMPACT] for [GROUP/COMMUNITY]. ${localizedUniversity.programName} would prepare me through [VERIFIED SKILL OR OPPORTUNITY].`,
    },
  ] : [
    {
      number: '01', share: '10-15%', title: 'Источник интереса',
      prompt: 'Какая конкретная проблема, проект или ситуация сделали это направление важным для вас?',
      evidence: 'Одна сцена: ситуация, ваше действие и конкретный вывод, который из этого появился.',
      starter: `Во время [КОНКРЕТНЫЙ ОПЫТ] я [ВАШЕ ДЕЙСТВИЕ]. Полученный [РЕЗУЛЬТАТ ИЛИ НАБЛЮДЕНИЕ] показал мне, что я хочу глубже изучить [ТОЧНЫЙ ВОПРОС ИЛИ НАВЫК].`,
    },
    {
      number: '02', share: '35-40%', title: 'Подготовка и личный вклад',
      prompt: 'Какая работа доказывает вашу готовность и какая её часть была сделана именно вами?',
      evidence: `GPA из профиля (${profile.gpa.toFixed(2)}/${profile.gpaScale}), курс или проект, ваша роль и измеримый результат.`,
      starter: `В [ПРОЕКТ/КУРС/ДОСТИЖЕНИЕ] я отвечал(а) за [КОНКРЕТНЫЙ ВКЛАД]. Это привело к [ЧИСЛО/ИЗМЕНЕНИЕ/РЕЗУЛЬТАТ] и научило меня [НУЖНЫЙ НАВЫК ИЛИ ВЫВОД].`,
    },
    {
      number: '03', share: '25-30%', title: `Почему ${currentUni.name}?`,
      prompt: 'Какой проверенный курс, лаборатория, формат обучения или возможность нужны вам для следующего шага?',
      evidence: `Одна конкретная возможность с официальной страницы ${localizedUniversity.programName} и её связь с вашей целью. Сохраните URL.`,
      starter: `[ВОЗМОЖНОСТЬ, ПРОВЕРЕННАЯ НА ОФИЦИАЛЬНОЙ СТРАНИЦЕ] в ${currentUni.name} поможет мне закрыть [КОНКРЕТНЫЙ ПРОБЕЛ В ЗНАНИЯХ], потому что [ЛИЧНАЯ СВЯЗЬ С ЦЕЛЬЮ].`,
    },
    {
      number: '04', share: '15-20%', title: 'Следующий шаг и вклад',
      prompt: 'Какую проблему вы хотите решать после выпуска, для кого и почему для этого нужна программа?',
      evidence: 'Конкретная роль или сфера, группа, которая получит пользу, и один реалистичный первый шаг.',
      starter: `После выпуска я хочу работать в [КОНКРЕТНАЯ РОЛЬ/СФЕРА] и создавать [КОНКРЕТНЫЙ ЭФФЕКТ] для [ГРУППА/СООБЩЕСТВО]. ${localizedUniversity.programName} подготовит меня через [ПРОВЕРЕННЫЙ НАВЫК ИЛИ ВОЗМОЖНОСТЬ].`,
    },
  ];

  const checklist = language === 'kk' ? [
    'Кіріспеде бір нақты оқиға немесе мәселе бар',
    'Команда нәтижесінен өз үлесім анық бөлінген',
    'Кемінде бір мәлімдеме санмен немесе нәтижемен дәлелденген',
    'Бағдарлама туралы нақты деталь ресми URL-мен тексерілген',
    'Оқудан кейінгі мақсат пен пайда көретін топ көрсетілген',
    'Ресми эссе сұрағы мен сөз шегі тексерілген',
  ] : language === 'en' ? [
    'The opening contains one specific moment or problem',
    'My contribution is separated from the team result',
    'At least one claim is backed by a number or clear outcome',
    'A programme-specific detail is verified with an official URL',
    'The post-study goal and intended beneficiaries are clear',
    'The official essay prompt and word limit have been checked',
  ] : [
    'Во вступлении есть одна конкретная ситуация или проблема',
    'Мой вклад отделён от общего результата команды',
    'Хотя бы один тезис подтверждён числом или ясным результатом',
    'Деталь о программе проверена по официальной ссылке',
    'Понятны цель после учёбы и те, кому она принесёт пользу',
    'Официальный вопрос эссе и лимит слов проверены',
  ];

  const olympiadLabels = language === 'kk'
    ? { school: 'Мектеп деңгейі', city: 'Қала деңгейі', republic: 'Республика деңгейі', international: 'Халықаралық деңгей' }
    : language === 'en'
      ? { school: 'School level', city: 'City level', republic: 'National level', international: 'International level' }
      : { school: 'Школьный уровень', city: 'Городской уровень', republic: 'Республиканский уровень', international: 'Международный уровень' };

  const evidenceSignals: Array<{ label: string; value: string; needsDetail?: boolean }> = [
    { label: 'GPA', value: `${profile.gpa.toFixed(2)} / ${profile.gpaScale}` },
  ];
  if (profile.fields.length > 0) {
    evidenceSignals.push({
      label: copy.field,
      value: profile.fields.map(field => studyFieldLabels[language][field]).join(', '),
    });
  }
  if (profile.ielts !== null) evidenceSignals.push({ label: 'IELTS', value: String(profile.ielts) });
  if (profile.toefl !== null) evidenceSignals.push({ label: 'TOEFL', value: String(profile.toefl) });
  if (profile.duolingo !== null) evidenceSignals.push({ label: 'Duolingo', value: String(profile.duolingo) });
  if (profile.sat !== null) evidenceSignals.push({ label: 'SAT', value: String(profile.sat) });
  if (profile.ent !== null) evidenceSignals.push({ label: language === 'en' ? 'UNT' : language === 'kk' ? 'ҰБТ' : 'ЕНТ', value: String(profile.ent) });
  if (profile.hasVolunteeringOrProjects) {
    evidenceSignals.push({ label: copy.projects, value: copy.projectsValue, needsDetail: true });
  }
  if (profile.olympiadLevel !== 'none') {
    evidenceSignals.push({ label: copy.olympiad, value: olympiadLabels[profile.olympiadLevel] });
  }

  const checkedItems = checklistByUniversity[selectedUniId] ?? checklist.map(() => false);
  const checkedCount = checkedItems.filter(Boolean).length;
  const wordCount = draft.trim() ? draft.trim().split(/\s+/u).length : 0;
  const wordProgress = Math.min(100, Math.round((wordCount / 500) * 100));
  const wordStatus = wordCount === 0
    ? copy.emptyText
    : wordCount < 250
      ? copy.earlyDraft
      : wordCount < 500
        ? copy.developingDraft
        : wordCount <= 650
          ? copy.balancedDraft
          : copy.longDraft;

  const orderedRecommendations = useMemo(() => [
    ...recommendations.filter(item => item.university.id === selectedUniId),
    ...recommendations.filter(item => item.university.id !== selectedUniId),
  ], [recommendations, selectedUniId]);

  const aiContext = useMemo(
    () => ({
      ...buildAdmissionsAiContext(profile, diagnostics, orderedRecommendations, roadmapTasks, language),
      focusUniversityId: selectedUniId,
    }),
    [profile, diagnostics, orderedRecommendations, roadmapTasks, language, selectedUniId],
  );

  const fullFramework = essaySections.map(section => (
    `${section.number} / ${section.title} (${section.share})\n${copy.prompt}: ${section.prompt}\n${copy.evidence}: ${section.evidence}\n${copy.starter}:\n${section.starter}`
  )).join('\n\n---\n\n');
  const starterDraft = essaySections.map(section => `${section.title}\n${section.starter}`).join('\n\n');

  if (!isEssayModalOpen) return null;

  const updateDraft = (value: string) => {
    setDrafts(previous => ({ ...previous, [selectedUniId]: value.slice(0, MAX_DRAFT_LENGTH) }));
    setReviews(previous => {
      if (!previous[selectedUniId]) return previous;
      const next = { ...previous };
      delete next[selectedUniId];
      return next;
    });
    setReviewErrors(previous => {
      if (!previous[selectedUniId]) return previous;
      const next = { ...previous };
      delete next[selectedUniId];
      return next;
    });
  };

  const switchToDraft = () => {
    setActivePane('draft');
    window.requestAnimationFrame(() => {
      workspaceRef.current?.scrollIntoView({ block: 'start' });
      draftRef.current?.focus({ preventScroll: true });
    });
  };

  const addStarterToDraft = (index: number) => {
    const section = essaySections[index];
    const addition = `${section.title}\n${section.starter}`;
    updateDraft(draft.trim() ? `${draft.trimEnd()}\n\n${addition}` : addition);
    setInsertedSection(index);
    switchToDraft();
    window.setTimeout(() => setInsertedSection(current => current === index ? null : current), 1800);
  };

  const buildStarterDraft = () => {
    updateDraft(draft.trim() ? `${draft.trimEnd()}\n\n${starterDraft}` : starterDraft);
    switchToDraft();
  };

  const copyText = async (text: string, target: Exclude<CopyTarget, null>) => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const fallback = document.createElement('textarea');
      fallback.value = text;
      fallback.style.position = 'fixed';
      fallback.style.opacity = '0';
      document.body.appendChild(fallback);
      fallback.select();
      document.execCommand('copy');
      fallback.remove();
    }
    setCopyTarget(target);
    window.setTimeout(() => setCopyTarget(current => current === target ? null : current), 1800);
  };

  const exportDraft = () => {
    if (!draft.trim()) return;
    const heading = `${currentUni.name} - ${localizedUniversity.programName}\n${copy.targetEntry}: ${profile.targetYear}\n\n`;
    const file = new Blob([heading, draft.trim(), '\n'], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = `motivation-letter-${currentUni.id}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const toggleChecklistItem = (index: number) => {
    setChecklistByUniversity(previous => {
      const next = [...(previous[selectedUniId] ?? checklist.map(() => false))];
      next[index] = !next[index];
      return { ...previous, [selectedUniId]: next };
    });
  };

  const handleReview = async () => {
    if (reviewing || draft.trim().length < MIN_REVIEW_LENGTH) return;
    const universityId = selectedUniId;
    const submittedDraft = draft.trim();
    setReviewingUniId(universityId);
    setReviewErrors(previous => ({ ...previous, [universityId]: '' }));
    try {
      const result = await requestDocumentReview(
        { type: 'motivation_letter', text: submittedDraft },
        language,
        aiContext,
      );
      setReviews(previous => ({ ...previous, [universityId]: result }));
    } catch (error) {
      setReviewErrors(previous => ({
        ...previous,
        [universityId]: describeChachError(error, language).message,
      }));
    } finally {
      setReviewingUniId(current => current === universityId ? null : current);
    }
  };

  const panes: Array<{ id: WorkspacePane; label: string; hint: string; icon: React.ReactNode }> = [
    { id: 'plan', label: copy.planTab, hint: copy.planHint, icon: <BookOpen aria-hidden="true" /> },
    { id: 'draft', label: copy.draftTab, hint: copy.draftHint, icon: <PenLine aria-hidden="true" /> },
    { id: 'review', label: copy.reviewTab, hint: copy.reviewHint, icon: <FileCheck2 aria-hidden="true" /> },
  ];

  const openReview = () => {
    setActivePane('review');
    window.requestAnimationFrame(() => {
      workspaceRef.current?.scrollIntoView({ block: 'start' });
      workspaceRef.current?.focus({ preventScroll: true });
    });
  };

  const handleTabKeys = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = panes.findIndex(pane => pane.id === activePane);
    const nextIndex = event.key === 'ArrowRight' ? (currentIndex + 1) % panes.length
      : event.key === 'ArrowLeft' ? (currentIndex + panes.length - 1) % panes.length
        : event.key === 'Home' ? 0 : event.key === 'End' ? panes.length - 1 : -1;
    if (nextIndex < 0) return;
    event.preventDefault();
    const nextPane = panes[nextIndex].id;
    setActivePane(nextPane);
    document.getElementById(`essay-tab-${nextPane}`)?.focus();
  };

  return (
    <section className="essay-advisor essay-page" aria-labelledby="essay-advisor-title">
      <header className="essay-advisor__header">
        <button type="button" className="essay-advisor__back" onClick={closeAdvisor}>
          <ArrowLeft aria-hidden="true" />{copy.back}
        </button>
        <div className="essay-advisor__title-lockup">
          <div>
            <p className="essay-advisor__eyebrow">{copy.eyebrow}</p>
            <h1 id="essay-advisor-title">{copy.title}</h1>
            <p id="essay-advisor-subtitle">{copy.subtitle}</p>
          </div>
          <span className="essay-advisor__page-mark" aria-hidden="true"><PenLine /></span>
        </div>
      </header>

      <section className="essay-advisor__programme-bar" aria-label={copy.programme}>
        <div className="essay-advisor__programme-picker" ref={programmePickerRef}>
          <span className="essay-advisor__field-label">{copy.programme}</span>
          <button
            ref={programmeTriggerRef}
            type="button"
            className="essay-advisor__programme-trigger"
            aria-expanded={isProgrammePickerOpen}
            aria-controls="essay-programme-picker"
            onClick={() => { setIsProgrammePickerOpen(open => !open); setVisibleProgrammeCount(6); }}
          >
            <span className="essay-advisor__programme-logo" aria-hidden="true">{currentUni.name.slice(0, 2).toLocaleUpperCase(language)}</span>
            <span className="essay-advisor__programme-trigger-copy">
              <strong>{currentUni.name}</strong>
              <span>{localizedUniversity.programName}</span>
            </span>
            <span className="essay-advisor__programme-trigger-status">
              <span>{copy.changeProgramme}<ChevronDown className={isProgrammePickerOpen ? 'is-open' : ''} aria-hidden="true" /></span>
            </span>
          </button>

          <div className="essay-advisor__programme-context">
            <span><MapPin aria-hidden="true" />{localizedUniversity.city}, {localizedUniversity.countryName}</span>
            <span>{copy.targetEntry}<strong>{profile.targetYear}</strong></span>
            <span title={deadlineConfirmed ? undefined : copy.deadlineCheckHint(profile.targetYear)}>
              {copy.deadline}<strong>{deadlineLabel}</strong>
              {!deadlineConfirmed && <span className="sr-only">{copy.deadlineCheckHint(profile.targetYear)}</span>}
            </span>
            {currentRecommendation && <span className="essay-advisor__match">{currentRecommendation.matchScore}% {copy.matchLabel}</span>}
          </div>

          {isProgrammePickerOpen && (
            <div id="essay-programme-picker" className="essay-advisor__programme-popover" aria-label={copy.chooseProgramme}>
              <div className="essay-advisor__programme-popover-head">
                <div><strong>{copy.chooseProgramme}</strong><span>{copy.separateDrafts}</span></div>
                <button type="button" onClick={() => { setIsProgrammePickerOpen(false); programmeTriggerRef.current?.focus({ preventScroll: true }); }} aria-label={copy.close}><X aria-hidden="true" /></button>
              </div>
              <label className="essay-advisor__programme-search">
                <Search aria-hidden="true" />
                <input
                  ref={programmeSearchRef}
                  value={programmeQuery}
                  onChange={event => { setProgrammeQuery(event.target.value); setVisibleProgrammeCount(6); }}
                  aria-label={copy.searchProgramme}
                  placeholder={copy.searchProgramme}
                  autoComplete="off"
                />
                {programmeQuery && <button type="button" onClick={() => { setProgrammeQuery(''); setVisibleProgrammeCount(6); }} aria-label={copy.close}><X aria-hidden="true" /></button>}
              </label>
              <div className="essay-advisor__programme-scopes" role="group" aria-label={copy.chooseProgramme}>
                {(['shortlist', 'recommended', 'all'] as const).map(scope => (
                  <button key={scope} type="button" aria-pressed={programmeScope === scope} onClick={() => { setProgrammeScope(scope); setVisibleProgrammeCount(6); }}>
                    {scope === 'shortlist' ? `${copy.shortlist} · ${comparedUniIds.length}` : scope === 'recommended' ? `${copy.recommended} · ${recommendations.length}` : copy.allProgrammes}
                  </button>
                ))}
              </div>
              {programmeScope === 'shortlist' && shortlistedIds.size === 0 && <p className="essay-advisor__programme-notice"><AlertCircle aria-hidden="true" />{copy.shortlistEmpty}</p>}
              <ul className="essay-advisor__programme-results" aria-label={copy.chooseProgramme}>
                {visibleProgrammes.slice(0, visibleProgrammeCount).map(university => {
                  const localized = getLocalizedUniversityData(university, language);
                  const recommendation = recommendationById.get(university.id);
                  const savedWords = getDraftWordCount(university.id);
                  const isSelected = university.id === selectedUniId;
                  return (
                    <li key={university.id}>
                      <button type="button" aria-pressed={isSelected} className={isSelected ? 'is-selected' : ''} onClick={() => selectProgramme(university.id)}>
                        <span className="essay-advisor__programme-result-logo" aria-hidden="true">{isSelected ? <Check /> : university.name.slice(0, 2).toLocaleUpperCase(language)}</span>
                        <span className="essay-advisor__programme-result-copy">
                          <strong>{university.name}</strong><span>{localized.programName}</span>
                          <small>{localized.city}, {localized.countryName}</small>
                          <span className="essay-advisor__programme-result-meta">
                            {isSelected && <em className="is-current">{copy.currentProgramme}</em>}
                            {!isSelected && shortlistedIds.has(university.id) && <em>{copy.shortlist}</em>}
                            {recommendation && <em>{recommendation.matchScore}% {copy.matchLabel}</em>}
                            {savedWords > 0 && <em className="has-draft">{copy.draftSaved(savedWords)}</em>}
                            {reviewingUniId === university.id && <em><LoaderCircle className="essay-advisor__spinner" aria-hidden="true" />{copy.reviewing}</em>}
                            {reviews[university.id] && <em>{copy.reviewResult}</em>}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {visibleProgrammes.length === 0 && <p className="essay-advisor__programme-empty">{copy.noProgrammes}</p>}
              {visibleProgrammes.length > visibleProgrammeCount && <button className="essay-advisor__button essay-advisor__button--quiet" type="button" onClick={() => setVisibleProgrammeCount(count => count + 6)}>{copy.showMore}<ChevronDown aria-hidden="true" /></button>}
            </div>
          )}
        </div>
        <div className="essay-advisor__official-note">
          <a href={currentUni.officialSourceUrl} target="_blank" rel="noreferrer">{copy.officialPage}<ExternalLink aria-hidden="true" /></a>
          <p><AlertCircle aria-hidden="true" />{copy.verifyPrompt}</p>
        </div>
      </section>

      <div className="essay-advisor__tabs" role="tablist" aria-label={copy.title} onKeyDown={handleTabKeys}>
        {panes.map((pane, index) => (
          <button
            key={pane.id}
            id={`essay-tab-${pane.id}`}
            type="button"
            role="tab"
            aria-controls={`essay-pane-${pane.id}`}
            aria-selected={activePane === pane.id}
            tabIndex={activePane === pane.id ? 0 : -1}
            className={activePane === pane.id ? 'is-active' : ''}
            onClick={() => setActivePane(pane.id)}
          >
            <span className="essay-advisor__step-number" aria-hidden="true">0{index + 1}</span>
            <span className="essay-advisor__step-copy"><strong>{pane.label}</strong><small>{pane.hint}</small></span>
            <span className="essay-advisor__step-meta">{pane.id === 'draft' && wordCount > 0 ? wordCount : pane.id === 'review' ? `${checkedCount}/${checklist.length}` : pane.icon}</span>
          </button>
        ))}
      </div>

      <div
        ref={workspaceRef}
        className="essay-advisor__workspace"
        role="tabpanel"
        id={`essay-pane-${activePane}`}
        aria-labelledby={`essay-tab-${activePane}`}
        tabIndex={0}
      >
        {activePane === 'plan' && (
          <div className="essay-advisor__plan">
            <section className="essay-advisor__principle">
              <div><span>{copy.principleTitle}</span><p>{copy.principleText}</p></div>
              <button type="button" className="essay-advisor__button essay-advisor__button--lime" onClick={switchToDraft}>{copy.openDraft}<ChevronRight aria-hidden="true" /></button>
            </section>

            <details className="essay-advisor__profile-material">
              <summary><FileCheck2 aria-hidden="true" /><span>{copy.showEvidence}</span><span className="essay-advisor__material-count">GPA {profile.gpa.toFixed(2)} / {profile.gpaScale}</span><ChevronDown aria-hidden="true" /></summary>
              <div className="essay-advisor__profile-material-body">
                <div>
                  <h3>{copy.evidenceTitle}</h3><p className="essay-advisor__side-intro">{copy.evidenceIntro}</p>
                  <dl className="essay-advisor__evidence-list">{evidenceSignals.map(signal => (
                    <div className="essay-advisor__evidence-item" key={`${signal.label}-${signal.value}`}><dt>{signal.label}</dt><dd>{signal.value}{signal.needsDetail && <em>{copy.evidenceNeedsDetail}</em>}</dd></div>
                  ))}</dl>
                </div>
                <div className="essay-advisor__route-card">
                  <h3><Lightbulb aria-hidden="true" />{copy.routeInsight}</h3>
                  <p>{currentRecommendation?.whyItFits.points[0] ?? copy.noFitSignal}</p>
                  {currentRecommendation?.risksAndBottlenecks[0] && <div className="essay-advisor__watch-out"><span>{copy.watchOut}</span><p>{currentRecommendation.risksAndBottlenecks[0]}</p></div>}
                  <small>{copy.routeInsightHint}</small>
                </div>
              </div>
            </details>

            <div className="essay-advisor__workspace-heading">
              <div><h2>{copy.planTitle}</h2><p>{copy.planDescription}</p></div>
              <button type="button" className="essay-advisor__button essay-advisor__button--quiet" onClick={() => void copyText(fullFramework, 'framework')}>
                {copyTarget === 'framework' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}{copyTarget === 'framework' ? copy.frameworkCopied : copy.copyFramework}
              </button>
            </div>
            <div className="essay-advisor__section-list">
              {essaySections.map((section, index) => (
                <article className="essay-advisor__section-card" key={section.number}>
                  <div className="essay-advisor__section-marker"><strong>{section.number}</strong><span>{copy.share} <b>{section.share}</b></span></div>
                  <div className="essay-advisor__section-content">
                    <h3>{section.title}</h3><p className="essay-advisor__section-question">{section.prompt}</p>
                    <details className="essay-advisor__starter-details">
                      <summary>{copy.starterDetails}<ChevronDown aria-hidden="true" /></summary>
                      <div className="essay-advisor__starter-body">
                        <span>{copy.evidence}</span><p>{section.evidence}</p>
                        <div className="essay-advisor__starter"><span>{copy.starter}</span><p>{section.starter}</p></div>
                        <button type="button" className="essay-advisor__button essay-advisor__button--quiet" onClick={() => addStarterToDraft(index)}>
                          {insertedSection === index ? <Check aria-hidden="true" /> : <PenLine aria-hidden="true" />}{insertedSection === index ? copy.added : copy.addStarter}
                        </button>
                      </div>
                    </details>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {activePane === 'draft' && (
          <div className="essay-advisor__draft">
            <div className="essay-advisor__workspace-heading essay-advisor__draft-heading">
              <div><h2>{copy.draftTitle}</h2><p>{copy.draftSubtitle}</p></div>
              <div className="essay-advisor__draft-counts" aria-live="polite"><strong>{wordCount}</strong> {copy.words}<span>·</span>{draft.length} {copy.characters}</div>
            </div>
            <div className="essay-advisor__writing-layout">
              <div>
                <div className="essay-advisor__editor">
                  <label htmlFor="essay-advisor-draft">{copy.draftTitle}</label>
                  <textarea ref={draftRef} id="essay-advisor-draft" value={draft} onChange={event => updateDraft(event.target.value)} maxLength={MAX_DRAFT_LENGTH} placeholder={copy.placeholder} spellCheck="true" />
                </div>
                <p className="essay-advisor__word-status">{wordStatus}</p>
                <div className="essay-advisor__draft-actions">
                  <div>
                    <button type="button" className="essay-advisor__button essay-advisor__button--quiet" disabled={!draft.trim()} onClick={() => void copyText(draft, 'draft')}>{copyTarget === 'draft' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}{copyTarget === 'draft' ? copy.draftCopied : copy.copyDraft}</button>
                    <button type="button" className="essay-advisor__button essay-advisor__button--quiet" disabled={!draft.trim()} onClick={exportDraft}><Download aria-hidden="true" />{copy.exportDraft}</button>
                  </div>
                  <button type="button" className="essay-advisor__button essay-advisor__button--primary" onClick={openReview}>{copy.reviewTab}<ChevronRight aria-hidden="true" /></button>
                </div>
              </div>
              <aside className="essay-advisor__writing-notes">
                {draft.length === 0 && <section className="essay-advisor__empty-draft"><PenLine aria-hidden="true" /><h3>{copy.emptyTitle}</h3><p>{copy.emptyText}</p><button type="button" className="essay-advisor__button essay-advisor__button--quiet" onClick={buildStarterDraft}>{copy.buildStarter}<ChevronRight aria-hidden="true" /></button></section>}
                <section className="essay-advisor__range-card"><span>{copy.planningRange}</span><strong>{copy.planningRangeValue}</strong><div className="essay-advisor__word-track"><span style={{ width: `${wordProgress}%` }} /></div><p>{copy.planningRangeHint}</p></section>
                <p className="essay-advisor__local-note"><FileText aria-hidden="true" />{copy.localDraft}</p>
              </aside>
            </div>
          </div>
        )}

        {activePane === 'review' && (
          <div className="essay-advisor__review">
            <div className="essay-advisor__workspace-heading">
              <div><h2>{copy.readinessTitle}</h2><p>{copy.readinessHint}</p></div>
              <button type="button" className="essay-advisor__button essay-advisor__button--quiet" onClick={switchToDraft}><ArrowLeft aria-hidden="true" />{copy.editDraft}</button>
            </div>
            <section className={`essay-advisor__checklist${checkedCount === checklist.length ? ' is-complete' : ''}`}>
              <div className="essay-advisor__checklist-summary"><Target aria-hidden="true" /><strong>{checkedCount}<span> / {checklist.length}</span></strong>{checkedCount === checklist.length && <p>{copy.readinessDone}</p>}</div>
              <div className="essay-advisor__checklist-items">{checklist.map((item, index) => (
                <button type="button" key={item} aria-pressed={Boolean(checkedItems[index])} onClick={() => toggleChecklistItem(index)}>{checkedItems[index] ? <CheckCircle2 className="is-checked" aria-hidden="true" /> : <Circle aria-hidden="true" />}<span>{item}</span></button>
              ))}</div>
            </section>

            <section className="essay-advisor__review-card" aria-busy={isCurrentReviewing}>
              <div className="essay-advisor__review-intro"><span className="essay-advisor__review-icon" aria-hidden="true"><FileCheck2 /></span><div><h2>{copy.reviewTitle}</h2><p>{copy.reviewText}</p></div></div>
              <p className="essay-advisor__privacy-note"><ShieldCheck aria-hidden="true" />{copy.privacy}</p>
              <div className="essay-advisor__review-action-row">
                <span className="essay-advisor__draft-counts"><strong>{wordCount}</strong> {copy.words}<span>·</span>{draft.length} {copy.characters}</span>
                <button type="button" className="essay-advisor__button essay-advisor__button--primary essay-advisor__review-button" disabled={reviewing || draft.trim().length < MIN_REVIEW_LENGTH} onClick={handleReview}>
                  {isCurrentReviewing ? <LoaderCircle className="essay-advisor__spinner" aria-hidden="true" /> : <FileCheck2 aria-hidden="true" />}{isCurrentReviewing ? copy.reviewing : reviewing ? copy.reviewBusy : review ? copy.reviewAgain : copy.reviewAction}
                </button>
              </div>
              {draft.trim().length < MIN_REVIEW_LENGTH && <p className="essay-advisor__minimum-note"><AlertCircle aria-hidden="true" />{copy.minDraft}</p>}
              {reviewError && <p role="alert" className="essay-advisor__review-error"><AlertCircle aria-hidden="true" />{reviewError}</p>}
              {review && (
                <div className="essay-advisor__review-result" aria-live="polite">
                  <div className="essay-advisor__review-success"><CheckCircle2 aria-hidden="true" /><div><strong>{copy.reviewResult}</strong><p>{copy.reviewSuccess}</p></div></div>
                  <AiRichText text={review.text} allowedUrls={review.sources.map(source => source.url)} className="essay-advisor__review-copy" />
                  {review.sources.length > 0 && <div className="essay-advisor__sources"><h3>{copy.sources}</h3><ul>{review.sources.map(source => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.title}<ExternalLink aria-hidden="true" /></a></li>)}</ul></div>}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </section>
  );
};
