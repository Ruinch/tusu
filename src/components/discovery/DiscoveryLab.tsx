import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  BriefcaseBusiness,
  Check,
  CheckCircle2,
  Compass,
  ExternalLink,
  MessageCircle,
  RotateCcw,
  ShieldCheck,
  Timer,
} from 'lucide-react';
import { useApp, type DiscoveryTool } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { accountContent, type QuizQuestion } from '../../i18n/accountContent';
import {
  assessmentDimensionCopy,
  BIG_FIVE_DIMENSIONS,
  BIG_FIVE_ITEMS,
  RIASEC_ITEMS,
  type BigFiveDimension,
  type RiasecDimension,
} from '../../data/discoveryAssessments';
import { scoreBigFive, scoreRiasec, type BigFiveProfile, type RiasecProfile } from '../../utils/discoveryScoring';
import {
  DISCOVERY_CHANGED_EVENT,
  readCareerSignalProfile,
  readCareerTrack,
  readRiasecProfile,
  readThinkingProfile,
  readThinkingType,
  saveRiasecProfile,
  saveThinkingProfile,
} from '../../utils/discoveryProfile';

const discoveryCopy = {
  ru: {
    kicker: 'TYSU COMPASS · ПРОФИЛЬ САМОНАБЛЮДЕНИЯ',
    title: 'Пойми свои привычные способы действовать — и проверь их на практике.',
    description: 'Две самостоятельные анкеты показывают профиль привычного поведения и профессиональных интересов по отдельным шкалам. Это не диагноз и не запрет на выбор профессии.',
    thinkingTitle: 'Психотест', thinkingText: 'Краткий профиль Big Five: открытость, организованность, социальная активность, сотрудничество и эмоциональная устойчивость.', thinkingMeta: '30 утверждений · 6–8 минут',
    careerTitle: 'Профориентация', careerText: 'Профиль интересов RIASEC по шести видам деятельности: от техники и исследований до помощи людям и управления.', careerMeta: '30 ситуаций · 6–8 минут',
    psychSubtitle: 'Оценивайте себя по обычному поведению за последние 6–12 месяцев, а не по тому, каким хотелось бы казаться. Здесь нет правильных ответов.',
    careerSubtitle: 'Оценивайте только интерес к деятельности — независимо от зарплаты, престижа, оценок и того, умеете ли вы это сейчас.',
    start: 'Начать', continue: 'Продолжить', completed: 'Результат сохранён', legacy: 'Есть результат старой версии — пройдите новую методику',
    combinedKicker: 'СОВМЕЩЁННЫЙ ПРОФИЛЬ', combinedTitle: 'Твой персональный компас', combinedEmpty: 'Пройди обе анкеты — Compass соединит привычный стиль поведения и профессиональные интересы в одну практическую карту.',
    thinkingLabel: 'Психологический профиль', careerLabel: 'Код интересов RIASEC', thinkingResultLabel: 'Профиль по пяти шкалам', careerNoCode: 'Ведущий код не выделился',
    programmeAction: 'При выборе программы', programmeText: 'Сопоставляй профиль не с названием профессии, а с реальными задачами, средой и форматом обучения.',
    portfolioAction: 'Проверка реальностью', portfolioText: 'Сделай два коротких проекта из ведущих направлений и сравни не успех, а устойчивый интерес к процессу.',
    chachAction: 'Для следующего шага', chachText: 'Попроси Chach сопоставить шкалы с твоим маршрутом, но не превращать их в жёсткий профессиональный вердикт.',
    askChach: 'Разобрать профиль с Chach', backRoute: 'Вернуться к маршруту', overview: 'К обзору Compass', retake: 'Пройти заново',
    savedTitle: 'Профиль рассчитан', savedText: 'Результат сохранён в этом браузере и доступен в кабинете и контексте Chach.',
    agreement: ['Совсем не согласен', 'Скорее не согласен', 'Ни согласен, ни не согласен', 'Скорее согласен', 'Полностью согласен'],
    interest: ['Совсем не нравится', 'Скорее не нравится', 'Нейтрально', 'Скорее нравится', 'Очень нравится'],
    scoreNotice: 'Проценты показывают выраженность ответов внутри этой анкеты. Это не процентиль среди людей, не оценка способностей и не прогноз успеха.',
    qualityWarning: 'Все ответы одинаковы, поэтому анкета почти не различает направления. Это допустимый результат; если вы отвечали на автомате, анкету можно пройти ещё раз.',
    qualityGood: 'Анкета заполнена полностью; шкалы рассчитаны с учётом прямых и обратных утверждений.',
    methodKicker: 'МЕТОДИЧЕСКАЯ ОСНОВА', methodTitle: 'Прозрачная модель и границы интерпретации',
    methodText: 'Психотест — краткая форма TYSU на основе открытого пула IPIP Big Five. Профориентация использует модель интересов RIASEC и принципы O*NET Interest Profiler, но не выдаётся за официальный перевод O*NET.',
    ipip: 'Открытый пул IPIP', onet: 'Руководство O*NET Interest Profiler',
    disclaimer: 'Compass — инструмент самонаблюдения и профориентации. Русский, казахский и английский варианты не являются клинически нормированными тестами. Важные решения проверяйте учебными пробами, беседой с консультантом и реальным опытом.',
    prompt: (thinking: string, career: string) => `Разбери мой профиль Compass: Big Five — ${thinking}; интересы RIASEC — ${career}. Сопоставь его с моим маршрутом и предложи 3 небольшие учебные пробы, которые помогут проверить выводы на практике. Не трактуй шкалы как диагноз, способности или запрет на другие профессии.`,
  },
  kk: {
    kicker: 'TYSU COMPASS · ӨЗІН-ӨЗІ БАҚЫЛАУ ПРОФИЛІ',
    title: 'Әдеттегі әрекет ету тәсіліңізді түсініп, оны тәжірибеде тексеріңіз.',
    description: 'Екі дербес сауалнама әдеттегі мінез-құлық пен кәсіби қызығушылықтарды бөлек шкалалармен көрсетеді. Бұл диагноз да, мамандық таңдауға тыйым да емес.',
    thinkingTitle: 'Психологиялық тест', thinkingText: 'Big Five қысқа профилі: жаңалыққа ашықтық, ұйымшылдық, әлеуметтік белсенділік, ынтымақтастық және эмоциялық тұрақтылық.', thinkingMeta: '30 тұжырым · 6–8 минут',
    careerTitle: 'Кәсіби бағдар', careerText: 'RIASEC қызығушылық профилі: техника мен зерттеуден бастап адамдарға көмектесу мен басқаруға дейінгі алты әрекет бағыты.', careerMeta: '30 жағдай · 6–8 минут',
    psychSubtitle: 'Өзіңізді соңғы 6–12 айдағы әдеттегі мінез-құлқыңыз бойынша бағалаңыз. Қалай көрінгіңіз келетініне емес, шынайы әрекетіңізге сүйеніңіз. Дұрыс жауап жоқ.',
    careerSubtitle: 'Жалақыны, беделді, бағаларды және қазіргі дағдыңызды есептемей, тек әрекеттің өзіне қызығушылығыңызды бағалаңыз.',
    start: 'Бастау', continue: 'Жалғастыру', completed: 'Нәтиже сақталды', legacy: 'Ескі нұсқаның нәтижесі бар — жаңа әдістемеден өтіңіз',
    combinedKicker: 'БІРІККЕН ПРОФИЛЬ', combinedTitle: 'Сіздің жеке компасыңыз', combinedEmpty: 'Екі сауалнаманы да өтіңіз — Compass әдеттегі әрекет стилі мен кәсіби қызығушылықтарды бір практикалық картаға біріктіреді.',
    thinkingLabel: 'Психологиялық профиль', careerLabel: 'RIASEC қызығушылық коды', thinkingResultLabel: 'Бес шкала бойынша профиль', careerNoCode: 'Жетекші код анықталмады',
    programmeAction: 'Бағдарлама таңдағанда', programmeText: 'Профильді мамандық атауымен емес, нақты міндеттермен, ортамен және оқу форматымен салыстырыңыз.',
    portfolioAction: 'Тәжірибемен тексеру', portfolioText: 'Жетекші бағыттар бойынша екі шағын жоба жасап, жетістікті емес, үдеріске тұрақты қызығушылықты салыстырыңыз.',
    chachAction: 'Келесі қадам үшін', chachText: 'Chach-тан шкалаларды маршрутыңызбен салыстыруды сұраңыз, бірақ оларды қатаң кәсіби үкімге айналдырмаңыз.',
    askChach: 'Профильді Chach-пен талдау', backRoute: 'Маршрутқа оралу', overview: 'Compass шолуына', retake: 'Қайта өту',
    savedTitle: 'Профиль есептелді', savedText: 'Нәтиже осы браузерде сақталды және кабинет пен Chach контекстінде қолжетімді.',
    agreement: ['Мүлде келіспеймін', 'Көбіне келіспеймін', 'Келісемін де, келіспеймін де емес', 'Көбіне келісемін', 'Толық келісемін'],
    interest: ['Мүлде ұнамайды', 'Көбіне ұнамайды', 'Бейтарап', 'Көбіне ұнайды', 'Өте ұнайды'],
    scoreNotice: 'Пайыздар осы сауалнама ішіндегі жауаптардың айқындылығын көрсетеді. Бұл адамдар арасындағы процентиль, қабілет бағасы немесе жетістік болжамы емес.',
    qualityWarning: 'Барлық жауап бірдей болғандықтан, сауалнама бағыттарды ажырата алмайды. Бұл қалыпты нәтиже; егер автоматты түрде жауап берген болсаңыз, қайта өтуге болады.',
    qualityGood: 'Сауалнама толық толтырылды; шкалалар тікелей және кері тұжырымдарды ескеріп есептелді.',
    methodKicker: 'ӘДІСТЕМЕЛІК НЕГІЗ', methodTitle: 'Ашық модель және түсіндіру шекаралары',
    methodText: 'Психологиялық тест — ашық IPIP Big Five пулына негізделген TYSU қысқа формасы. Кәсіби бағдар RIASEC қызығушылық моделін және O*NET Interest Profiler қағидаларын қолданады, бірақ өзін O*NET-тің ресми аудармасы деп көрсетпейді.',
    ipip: 'IPIP ашық пулы', onet: 'O*NET Interest Profiler нұсқаулығы',
    disclaimer: 'Compass — өзін-өзі бақылау және кәсіби бағдар құралы. Қазақ, орыс және ағылшын нұсқалары клиникалық нормаланған тест емес. Маңызды шешімдерді оқу сынақтарымен, кеңесшімен әңгімемен және нақты тәжірибемен тексеріңіз.',
    prompt: (thinking: string, career: string) => `Compass профилімді талда: Big Five — ${thinking}; RIASEC қызығушылықтары — ${career}. Оны маршрутыммен салыстырып, қорытындыларды тәжірибеде тексеретін 3 шағын оқу сынағын ұсын. Шкалаларды диагноз, қабілет немесе басқа мамандықтарға тыйым ретінде түсіндірме.`,
  },
  en: {
    kicker: 'TYSU COMPASS · SELF-REPORT PROFILE',
    title: 'Understand your usual ways of acting—and test them in practice.',
    description: 'Two independent questionnaires show usual behaviour and vocational interests on separate scales. They are not a diagnosis or a restriction on career choice.',
    thinkingTitle: 'Psychological test', thinkingText: 'A short Big Five profile: openness, conscientiousness, extraversion, cooperation, and emotional stability.', thinkingMeta: '30 statements · 6–8 minutes',
    careerTitle: 'Career guidance', careerText: 'A RIASEC interest profile across six kinds of activity, from technology and research to helping people and leading projects.', careerMeta: '30 activities · 6–8 minutes',
    psychSubtitle: 'Rate your usual behaviour over the last 6–12 months, not the person you would like to appear to be. There are no correct answers.',
    careerSubtitle: 'Rate your interest in the activity itself, regardless of salary, prestige, grades, or whether you already have the skill.',
    start: 'Start', continue: 'Continue', completed: 'Result saved', legacy: 'An old-version result exists—complete the new method',
    combinedKicker: 'COMBINED PROFILE', combinedTitle: 'Your personal compass', combinedEmpty: 'Complete both questionnaires and Compass will connect your usual behavioural style with your vocational interests in one practical map.',
    thinkingLabel: 'Personality profile', careerLabel: 'RIASEC interest code', thinkingResultLabel: 'Profile across five scales', careerNoCode: 'No leading code emerged',
    programmeAction: 'When choosing a programme', programmeText: 'Compare the profile with real tasks, environments, and learning formats—not just degree titles.',
    portfolioAction: 'Reality check', portfolioText: 'Try two short projects from your leading areas and compare sustained interest in the process, not just performance.',
    chachAction: 'For your next move', chachText: 'Ask Chach to compare the scales with your route without turning them into a rigid career verdict.',
    askChach: 'Review my profile with Chach', backRoute: 'Back to my route', overview: 'Compass overview', retake: 'Retake',
    savedTitle: 'Profile calculated', savedText: 'The result is stored in this browser and is available in your workspace and Chach context.',
    agreement: ['Strongly disagree', 'Disagree', 'Neither agree nor disagree', 'Agree', 'Strongly agree'],
    interest: ['Strongly dislike', 'Dislike', 'Neutral', 'Like', 'Strongly like'],
    scoreNotice: 'Percentages show how strongly your answers lean within this questionnaire. They are not population percentiles, ability scores, or predictions of success.',
    qualityWarning: 'Every answer is the same, so the questionnaire cannot distinguish between areas. That can be a valid result; retake it only if you answered on autopilot.',
    qualityGood: 'The questionnaire is complete; scoring accounts for both direct and reverse-keyed statements.',
    methodKicker: 'METHOD BASIS', methodTitle: 'A transparent model and clear interpretation limits',
    methodText: 'The psychological test is a TYSU short form based on the public-domain IPIP Big Five pool. Career guidance uses the RIASEC interest model and O*NET Interest Profiler principles, but is not presented as an official O*NET translation.',
    ipip: 'Public-domain IPIP pool', onet: 'O*NET Interest Profiler manual',
    disclaimer: 'Compass is a self-reflection and career-guidance tool. The Kazakh, Russian, and English versions are not clinically normed tests. Check important decisions through learning trials, a conversation with a counsellor, and real experience.',
    prompt: (thinking: string, career: string) => `Review my Compass profile: Big Five — ${thinking}; RIASEC interests — ${career}. Compare it with my route and suggest three small learning trials that can test the conclusions in practice. Do not treat the scales as a diagnosis, ability score, or restriction on other careers.`,
  },
} as const;

function useDiscoveryResults() {
  const [thinkingProfile, setThinkingProfile] = useState<BigFiveProfile | null>(readThinkingProfile);
  const [riasecProfile, setRiasecProfile] = useState<RiasecProfile | null>(readRiasecProfile);
  const [hasLegacyThinking, setHasLegacyThinking] = useState(() => Boolean(readThinkingType()));
  const [hasLegacyCareer, setHasLegacyCareer] = useState(() => Boolean(readCareerSignalProfile() || readCareerTrack()));

  useEffect(() => {
    const refresh = () => {
      setThinkingProfile(readThinkingProfile());
      setRiasecProfile(readRiasecProfile());
      setHasLegacyThinking(Boolean(readThinkingType()));
      setHasLegacyCareer(Boolean(readCareerSignalProfile() || readCareerTrack()));
    };
    window.addEventListener(DISCOVERY_CHANGED_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(DISCOVERY_CHANGED_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  return { thinkingProfile, riasecProfile, hasLegacyThinking, hasLegacyCareer };
}

const bigFiveLabel = (language: 'ru' | 'kk' | 'en') => discoveryCopy[language].thinkingResultLabel;

const riasecLabel = (profile: RiasecProfile, language: 'ru' | 'kk' | 'en') => (
  profile.code
    ? `${profile.code} · ${profile.ranking.slice(0, 2).map(dimension => assessmentDimensionCopy[language].riasec[dimension].label).join(' + ')}`
    : discoveryCopy[language].careerNoCode
);

const bigFiveSummary = (profile: BigFiveProfile, language: 'ru' | 'kk' | 'en') => (
  BIG_FIVE_DIMENSIONS.map(dimension => `${assessmentDimensionCopy[language].bigFive[dimension].label} ${profile.scores[dimension]}`).join(', ')
);

const riasecSummary = (profile: RiasecProfile, language: 'ru' | 'kk' | 'en') => (
  `${profile.code ? `${profile.code}; ` : ''}${profile.ranking.map(dimension => `${assessmentDimensionCopy[language].riasec[dimension].code} ${profile.scores[dimension]}`).join(', ')}`
);

export function DiscoverySpotlight({ compact = false }: { compact?: boolean }) {
  const { language } = useLanguage();
  const { setDiscoveryLabOpen } = useApp();
  const copy = discoveryCopy[language];
  const { thinkingProfile, riasecProfile, hasLegacyThinking, hasLegacyCareer } = useDiscoveryResults();
  const cards = [
    { tool: 'thinking' as const, Icon: Brain, title: copy.thinkingTitle, text: copy.thinkingText, meta: copy.thinkingMeta, value: thinkingProfile ? bigFiveLabel(language) : hasLegacyThinking ? copy.legacy : null, completed: Boolean(thinkingProfile) },
    { tool: 'career' as const, Icon: BriefcaseBusiness, title: copy.careerTitle, text: copy.careerText, meta: copy.careerMeta, value: riasecProfile ? riasecLabel(riasecProfile, language) : hasLegacyCareer ? copy.legacy : null, completed: Boolean(riasecProfile) },
  ];

  return (
    <section className={`discovery-spotlight adaptive-gradient-panel overflow-hidden rounded-2xl border border-sky-900/60 bg-gradient-to-br from-sky-950/35 via-zinc-900/70 to-zinc-950 ${compact ? 'p-4 sm:p-5' : 'p-5 sm:p-7'}`}>
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-sky-300"><Compass className="h-4 w-4" />{copy.kicker}</div>
          <h2 className={`${compact ? 'mt-2 text-xl' : 'mt-3 text-2xl sm:text-3xl'} font-bold text-white`}>{copy.title}</h2>
          {!compact && <p className="mt-2 text-sm leading-relaxed text-zinc-400">{copy.description}</p>}
        </div>
        <button type="button" onClick={() => setDiscoveryLabOpen(true, 'overview')} className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-sky-300 px-4 py-2.5 text-sm font-bold text-zinc-950 transition hover:bg-sky-200">
          {thinkingProfile || riasecProfile ? copy.continue : copy.start}<ArrowRight className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-5 grid gap-3 md:grid-cols-2">
        {cards.map(({ tool, Icon, title, text: cardText, meta, value, completed }) => (
          <button key={tool} type="button" onClick={() => setDiscoveryLabOpen(true, tool)} className="discovery-tool-card group flex min-h-32 w-full items-start gap-3 rounded-xl border border-zinc-800 bg-zinc-950/45 p-4 text-left transition hover:border-sky-500/70 hover:bg-zinc-900/80 sm:gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-800/70 bg-sky-950/50 text-sky-300"><Icon className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm text-zinc-100">{title}</strong>{completed && <span className="rounded-full border border-emerald-800/70 bg-emerald-950/35 px-2 py-1 text-[10px] font-semibold text-emerald-300">{copy.completed}</span>}</span>
              <span className="mt-1 block text-xs leading-relaxed text-zinc-400">{value || cardText}</span>
              <span className="mt-3 flex items-center gap-1.5 font-mono text-[10px] text-zinc-500"><Timer className="h-3.5 w-3.5" />{meta}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function DiscoveryLab() {
  const { language } = useLanguage();
  const { discoveryTool, setDiscoveryLabOpen } = useApp();
  const copy = discoveryCopy[language];
  const dimensions = assessmentDimensionCopy[language];
  const { thinkingProfile, riasecProfile } = useDiscoveryResults();
  const [retaking, setRetaking] = useState<DiscoveryTool | null>(null);

  const thinkingQuestions = useMemo<QuizQuestion[]>(() => BIG_FIVE_ITEMS.map(item => [item.prompt[language], [...copy.agreement]]), [copy.agreement, language]);
  const careerQuestions = useMemo<QuizQuestion[]>(() => RIASEC_ITEMS.map(item => [item.prompt[language], [...copy.interest]]), [copy.interest, language]);

  const finishThinking = (answers: string[]) => {
    saveThinkingProfile(scoreBigFive(answers.map(Number)));
    setRetaking(null);
  };

  const finishCareer = (answers: string[]) => {
    saveRiasecProfile(scoreRiasec(answers.map(Number)));
    setRetaking(null);
  };

  const thinkingLabel = thinkingProfile ? bigFiveLabel(language) : '—';
  const careerLabel = riasecProfile ? riasecLabel(riasecProfile, language) : '—';
  const activeResult = discoveryTool === 'thinking' ? thinkingProfile : discoveryTool === 'career' ? riasecProfile : null;
  const shouldQuiz = discoveryTool !== 'overview' && (!activeResult || retaking === discoveryTool);

  const askChach = () => {
    const personality = thinkingProfile ? bigFiveSummary(thinkingProfile, language) : '—';
    const interests = riasecProfile ? riasecSummary(riasecProfile, language) : '—';
    window.dispatchEvent(new CustomEvent('open-chach', { detail: { prompt: copy.prompt(personality, interests) } }));
  };

  const activeProfile = discoveryTool === 'thinking' ? thinkingProfile : riasecProfile;
  const qualityConcern = Boolean(activeProfile?.quality.straightLine);

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-5 sm:px-6 sm:py-8 lg:px-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={() => setDiscoveryLabOpen(false)} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-zinc-400 transition hover:bg-zinc-900 hover:text-white"><ArrowLeft className="h-4 w-4" />{copy.backRoute}</button>
        {discoveryTool !== 'overview' && <button type="button" onClick={() => { setRetaking(null); setDiscoveryLabOpen(true, 'overview'); }} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-zinc-800 px-3 text-sm text-zinc-300 hover:bg-zinc-900"><Compass className="h-4 w-4" />{copy.overview}</button>}
      </div>

      {discoveryTool === 'overview' ? (
        <div className="space-y-6">
          <DiscoverySpotlight />
          <section className="grid gap-5 lg:grid-cols-[.85fr_1.15fr]">
            <article className="rounded-2xl border border-zinc-800 bg-zinc-900/45 p-5 sm:p-6">
              <div className="font-mono text-[10px] uppercase tracking-wider text-emerald-400">{copy.combinedKicker}</div>
              <h2 className="mt-2 text-2xl font-bold text-white">{copy.combinedTitle}</h2>
              {thinkingProfile || riasecProfile ? <div className="mt-5 grid gap-3">
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/55 p-4"><div className="text-[10px] font-mono uppercase text-zinc-500">{copy.thinkingLabel}</div><div className="mt-1 font-semibold text-zinc-100">{thinkingLabel}</div></div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/55 p-4"><div className="text-[10px] font-mono uppercase text-zinc-500">{copy.careerLabel}</div><div className="mt-1 font-semibold text-zinc-100">{careerLabel}</div>{riasecProfile?.code && <p className="mt-1 text-xs leading-relaxed text-zinc-400">{dimensions.riasec[riasecProfile.ranking[0]].description}</p>}</div>
              </div> : <p className="mt-4 text-sm leading-relaxed text-zinc-400">{copy.combinedEmpty}</p>}
            </article>
            <article className="rounded-2xl border border-zinc-800 bg-zinc-900/35 p-5 sm:p-6">
              <div className="grid gap-3 sm:grid-cols-3">
                {[[copy.programmeAction, copy.programmeText], [copy.portfolioAction, copy.portfolioText], [copy.chachAction, copy.chachText]].map(([title, itemText], index) => <div key={title} className="rounded-xl border border-zinc-800 bg-zinc-950/45 p-4"><div className="flex h-7 w-7 items-center justify-center rounded-full border border-zinc-700 font-mono text-[10px] text-sky-300">0{index + 1}</div><h3 className="mt-4 text-sm font-semibold text-zinc-100">{title}</h3><p className="mt-1 text-xs leading-relaxed text-zinc-400">{itemText}</p></div>)}
              </div>
              <button type="button" onClick={askChach} disabled={!thinkingProfile && !riasecProfile} className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 text-sm font-bold text-zinc-950 disabled:cursor-not-allowed disabled:opacity-40"><MessageCircle className="h-4 w-4" />{copy.askChach}</button>
            </article>
          </section>
          <section className="rounded-2xl border border-sky-900/60 bg-sky-950/20 p-5 sm:p-6">
            <div className="font-mono text-[10px] uppercase tracking-wider text-sky-300">{copy.methodKicker}</div>
            <h2 className="mt-2 text-xl font-bold text-zinc-100">{copy.methodTitle}</h2>
            <p className="mt-2 max-w-4xl text-sm leading-relaxed text-zinc-400">{copy.methodText}</p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <a href="https://www.ipip.ori.org/" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-zinc-700 px-4 text-xs font-semibold text-zinc-200 hover:border-sky-600">{copy.ipip}<ExternalLink className="h-3.5 w-3.5" /></a>
              <a href="https://www.onetcenter.org/reports/IP_Manual.html" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-zinc-700 px-4 text-xs font-semibold text-zinc-200 hover:border-sky-600">{copy.onet}<ExternalLink className="h-3.5 w-3.5" /></a>
            </div>
          </section>
          <p className="flex items-start gap-2 rounded-xl border border-zinc-800 bg-zinc-950/30 p-4 text-xs leading-relaxed text-zinc-500"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />{copy.disclaimer}</p>
        </div>
      ) : shouldQuiz ? (
        <DiscoveryQuiz
          key={`${discoveryTool}-${retaking ?? 'new'}`}
          title={discoveryTool === 'thinking' ? copy.thinkingTitle : copy.careerTitle}
          subtitle={discoveryTool === 'thinking' ? copy.psychSubtitle : copy.careerSubtitle}
          questions={discoveryTool === 'thinking' ? thinkingQuestions : careerQuestions}
          draftKey={discoveryTool}
          onDone={discoveryTool === 'thinking' ? finishThinking : finishCareer}
        />
      ) : (
        <section className="mx-auto max-w-3xl rounded-2xl border border-emerald-900/60 bg-zinc-900/45 p-5 sm:p-8">
          <CheckCircle2 className="h-10 w-10 text-emerald-400" />
          <div className="mt-5 font-mono text-[10px] uppercase tracking-wider text-emerald-400">{copy.savedTitle}</div>
          <h1 className="mt-2 break-words text-2xl font-bold text-white sm:text-3xl">{discoveryTool === 'thinking' ? thinkingLabel : careerLabel}</h1>
          {discoveryTool === 'thinking' && thinkingProfile && <AssessmentBars<BigFiveDimension> ranking={BIG_FIVE_DIMENSIONS} scores={thinkingProfile.scores} getLabel={dimension => dimensions.bigFive[dimension].label} />}
          {discoveryTool === 'career' && riasecProfile && <AssessmentBars<RiasecDimension> ranking={riasecProfile.ranking} scores={riasecProfile.scores} getLabel={dimension => `${dimensions.riasec[dimension].code} · ${dimensions.riasec[dimension].label}`} />}
          <p className="mt-4 rounded-xl border border-zinc-800 bg-zinc-950/35 p-4 text-xs leading-relaxed text-zinc-400">{copy.scoreNotice}</p>
          <p className={`mt-3 rounded-xl border p-4 text-xs leading-relaxed ${qualityConcern ? 'border-amber-800/70 bg-amber-950/30 text-amber-200' : 'border-emerald-900/70 bg-emerald-950/20 text-emerald-200'}`}>{qualityConcern ? copy.qualityWarning : copy.qualityGood}</p>
          <p className="mt-5 text-sm leading-relaxed text-zinc-400">{copy.savedText}</p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <button type="button" onClick={() => setDiscoveryLabOpen(true, 'overview')} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 text-sm font-bold text-zinc-950"><Compass className="h-4 w-4" />{copy.overview}</button>
            <button type="button" onClick={() => setRetaking(discoveryTool)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-zinc-700 px-4 text-sm text-zinc-300 hover:bg-zinc-900"><RotateCcw className="h-4 w-4" />{copy.retake}</button>
          </div>
        </section>
      )}
    </div>
  );
}

function AssessmentBars<D extends string>({ ranking, scores, getLabel }: { ranking: D[]; scores: Record<D, number>; getLabel: (dimension: D) => string }) {
  return <div className="mt-5 space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/45 p-4">
    {ranking.map(dimension => <div key={dimension}>
      <div className="mb-1.5 flex items-center justify-between gap-3 text-xs"><span className="min-w-0 text-zinc-300">{getLabel(dimension)}</span><span className="shrink-0 font-mono text-zinc-500">{scores[dimension]}/100</span></div>
      <div className="h-2 overflow-hidden rounded-full bg-zinc-800"><div className="h-full rounded-full bg-sky-300 transition-all" style={{ width: `${scores[dimension]}%` }} /></div>
    </div>)}
  </div>;
}

function DiscoveryQuiz({ title, subtitle, questions, draftKey, onDone }: { title: string; subtitle: string; questions: QuizQuestion[]; draftKey: 'thinking' | 'career'; onDone: (answers: string[]) => void }) {
  const { language } = useLanguage();
  const copy = accountContent[language];
  const storageKey = `tysu_discovery_draft_v1_${draftKey}`;
  const [initialDraft] = useState(() => {
    try {
      const parsed = JSON.parse(sessionStorage.getItem(storageKey) || 'null') as { answers?: unknown; step?: unknown } | null;
      const answers = Array.isArray(parsed?.answers)
        ? parsed.answers.map(value => typeof value === 'string' && /^[0-4]$/.test(value) ? value : undefined)
        : [];
      const step = typeof parsed?.step === 'number' && Number.isInteger(parsed.step)
        ? Math.max(0, Math.min(questions.length - 1, parsed.step))
        : 0;
      return { answers: answers as string[], step };
    } catch {
      return { answers: [] as string[], step: 0 };
    }
  });
  const [answers, setAnswers] = useState<string[]>(initialDraft.answers);
  const [step, setStep] = useState(initialDraft.step);
  const [question, options] = questions[step];
  const isLast = step === questions.length - 1;
  const answeredCount = answers.filter(answer => answer !== undefined).length;

  useEffect(() => {
    try { sessionStorage.setItem(storageKey, JSON.stringify({ answers, step })); } catch { /* Draft persistence is best-effort. */ }
  }, [answers, step, storageKey]);

  const choose = (answer: string) => {
    setAnswers(current => {
      const next = [...current];
      next[step] = answer;
      return next;
    });
  };

  const finish = () => {
    try { sessionStorage.removeItem(storageKey); } catch { /* The completed profile is still saved normally. */ }
    onDone(answers);
  };

  return (
    <section className="mx-auto max-w-3xl overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/45">
      <header className="border-b border-zinc-800 p-4 sm:p-7">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div><div className="font-mono text-[10px] uppercase tracking-wider text-sky-300">{copy.questionProgress(step + 1, questions.length)}</div><h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">{title}</h1><p className="mt-2 text-xs leading-relaxed text-zinc-400 sm:text-sm">{subtitle}</p></div>
          <div className="shrink-0 font-mono text-sm font-bold text-zinc-300">{Math.round((answeredCount / questions.length) * 100)}%</div>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-zinc-800"><div className="h-full rounded-full bg-sky-300 transition-all duration-300" style={{ width: `${(answeredCount / questions.length) * 100}%` }} /></div>
      </header>
      <div className="p-4 sm:p-7">
        <h2 className="text-lg font-semibold leading-relaxed text-zinc-100 sm:text-xl">{question}</h2>
        <div className="mt-5 grid gap-2.5 sm:mt-6 sm:gap-3">
          {options.map((option, index) => {
            const value = String(index);
            const selected = answers[step] === value;
            return <button key={option} type="button" aria-pressed={selected} onClick={() => choose(value)} className={`group flex min-h-14 w-full items-center gap-3 rounded-xl border p-3.5 text-left text-sm transition sm:min-h-16 sm:gap-4 sm:p-4 ${selected ? 'border-sky-400 bg-sky-950/45 text-white' : 'border-zinc-800 bg-zinc-950/40 text-zinc-300 hover:border-zinc-600'}`}><span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${selected ? 'border-sky-300 bg-sky-300 text-zinc-950' : 'border-zinc-600 text-transparent'}`}>{selected && <Check className="h-4 w-4" />}</span><span className="leading-relaxed">{option}</span></button>;
          })}
        </div>
        <div className="mt-6 grid grid-cols-[auto_1fr] items-center gap-2 sm:mt-7 sm:flex sm:justify-between sm:gap-3">
          <button type="button" disabled={step === 0} onClick={() => setStep(current => current - 1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm text-zinc-400 hover:bg-zinc-900 hover:text-white disabled:opacity-30 sm:px-4"><ArrowLeft className="h-4 w-4" /><span className="hidden min-[360px]:inline">{copy.back}</span></button>
          <button type="button" disabled={answers[step] === undefined} onClick={() => isLast ? finish() : setStep(current => current + 1)} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 text-sm font-bold text-zinc-950 disabled:opacity-40 sm:w-auto sm:px-5">{isLast ? copy.showResult : copy.nextQuestion}<ArrowRight className="h-4 w-4" /></button>
        </div>
      </div>
    </section>
  );
}
