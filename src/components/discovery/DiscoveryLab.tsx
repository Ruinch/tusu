import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  BriefcaseBusiness,
  Check,
  CheckCircle2,
  Compass,
  MessageCircle,
  RotateCcw,
  ShieldCheck,
  Timer,
} from 'lucide-react';
import { useApp, type DiscoveryTool } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { accountContent, type CareerTrack, type QuizQuestion } from '../../i18n/accountContent';
import {
  DISCOVERY_CHANGED_EVENT,
  readCareerSignalProfile,
  readCareerTrack,
  readThinkingType,
  saveCareerSignalProfile,
  saveThinkingType,
} from '../../utils/discoveryProfile';

const CAREER_TRACK_ORDER: CareerTrack[] = ['it', 'social', 'creative', 'finance', 'management'];

const discoveryCopy = {
  ru: {
    kicker: 'TYSU COMPASS · ЛИЧНЫЙ СИГНАЛ',
    title: 'Пойми, как ты думаешь — и где это может стать твоей силой.',
    description: 'Два самостоятельных исследования соединяют стиль мышления и рабочие интересы. Результат помогает выбирать программы, проекты и вопросы для Chach, но не ставит психологический диагноз.',
    thinkingTitle: 'Карта мышления', thinkingText: 'Как вы принимаете решения, учитесь, восстанавливаете энергию и взаимодействуете с командой.', thinkingMeta: '40 вопросов · 6–8 минут',
    careerTitle: 'Карьерный радар', careerText: 'Какие задачи, среда и тип результата действительно удерживают ваш интерес.', careerMeta: '35 вопросов · 5–7 минут',
    start: 'Начать исследование', continue: 'Продолжить', result: 'Открыть результат', completed: 'Сигнал сохранён',
    combinedKicker: 'СОВМЕЩЁННЫЙ СИГНАЛ', combinedTitle: 'Твой персональный компас', combinedEmpty: 'Пройди оба исследования — Compass соединит способ мышления и карьерный вектор в одну практическую карту.',
    thinkingLabel: 'Способ мышления', careerLabel: 'Рабочий вектор',
    programmeAction: 'При выборе программы', programmeText: 'Смотри не только на название специальности, а на формат задач, проектов и командной работы.',
    portfolioAction: 'Для портфолио', portfolioText: 'Собери один проект, который одновременно показывает твой способ мышления и интерес к выбранному вектору.',
    chachAction: 'Для следующего шага', chachText: 'Попроси Chach сопоставить этот сигнал с твоим маршрутом и незакрытыми задачами.',
    askChach: 'Разобрать мой сигнал с Chach', backRoute: 'Вернуться к маршруту', overview: 'К обзору Compass', retake: 'Пройти заново',
    savedTitle: 'Сигнал сохранён', savedText: 'Теперь он будет доступен в командном центре и в контексте Chach.',
    agreement: ['Совсем не про меня', 'Скорее не про меня', 'Иногда про меня', 'Похоже на меня', 'Очень про меня'],
    disclaimer: 'Compass — инструмент саморефлексии и профориентационный ориентир. Он не является психологической диагностикой и не ограничивает выбор профессии.',
    prompt: (thinking: string, career: string) => `Разбери мой личный сигнал Compass: стиль мышления — ${thinking}; карьерный вектор — ${career}. Сопоставь его с моим профилем, рекомендациями и roadmap. Предложи 3 подходящих формата учебных проектов и один конкретный следующий шаг. Не трактуй результат как диагноз или запрет на другие профессии.`,
  },
  kk: {
    kicker: 'TYSU COMPASS · ЖЕКЕ СИГНАЛ',
    title: 'Қалай ойлайтыныңызды және оның қай жерде күшке айналатынын түсініңіз.',
    description: 'Екі дербес зерттеу ойлау стилі мен жұмыс қызығушылығын біріктіреді. Нәтиже бағдарлама, жоба және Chach-қа сұрақ таңдауға көмектеседі, бірақ психологиялық диагноз қоймайды.',
    thinkingTitle: 'Ойлау картасы', thinkingText: 'Шешімді қалай қабылдайсыз, үйренесіз, энергия жинайсыз және командамен жұмыс істейсіз.', thinkingMeta: '40 сұрақ · 6–8 минут',
    careerTitle: 'Кәсіби радар', careerText: 'Қандай міндет, орта және нәтиже түрі сіздің қызығушылығыңызды сақтайды.', careerMeta: '35 сұрақ · 5–7 минут',
    start: 'Зерттеуді бастау', continue: 'Жалғастыру', result: 'Нәтижені ашу', completed: 'Сигнал сақталды',
    combinedKicker: 'БІРІККЕН СИГНАЛ', combinedTitle: 'Сіздің жеке компасыңыз', combinedEmpty: 'Екі зерттеуден де өтіңіз — Compass ойлау тәсілі мен кәсіби бағытты бір практикалық картаға біріктіреді.',
    thinkingLabel: 'Ойлау тәсілі', careerLabel: 'Жұмыс бағыты',
    programmeAction: 'Бағдарлама таңдағанда', programmeText: 'Мамандық атауына ғана емес, міндет, жоба және командалық жұмыс форматына қараңыз.',
    portfolioAction: 'Портфолио үшін', portfolioText: 'Ойлау тәсіліңіз бен таңдаған бағытқа қызығушылығыңызды қатар көрсететін бір жоба жасаңыз.',
    chachAction: 'Келесі қадам үшін', chachText: 'Chach-тан осы сигналды маршрутыңызбен және аяқталмаған міндеттермен салыстыруды сұраңыз.',
    askChach: 'Сигналымды Chach-пен талдау', backRoute: 'Маршрутқа оралу', overview: 'Compass шолуына', retake: 'Қайта өту',
    savedTitle: 'Сигнал сақталды', savedText: 'Енді ол командалық орталықта және Chach контекстінде қолжетімді болады.',
    agreement: ['Маған мүлде тән емес', 'Көбіне маған тән емес', 'Кейде маған тән', 'Маған ұқсайды', 'Маған өте тән'],
    disclaimer: 'Compass — өзін түсінуге және кәсіби бағыт алуға арналған құрал. Ол психологиялық диагностика емес және мамандық таңдауды шектемейді.',
    prompt: (thinking: string, career: string) => `Compass жеке сигналымды талда: ойлау стилі — ${thinking}; кәсіби бағыт — ${career}. Оны профиліммен, ұсыныстарыммен және roadmap-пен салыстыр. 3 оқу жобасының форматын және бір нақты келесі қадамды ұсын. Нәтижені диагноз немесе басқа мамандықтарға тыйым ретінде түсіндірме.`,
  },
  en: {
    kicker: 'TYSU COMPASS · PERSONAL SIGNAL',
    title: 'Understand how you think — and where it can become your advantage.',
    description: 'Two independent explorations connect thinking style with work interests. The result helps you choose programmes, projects and better questions for Chach without pretending to be a psychological diagnosis.',
    thinkingTitle: 'Thinking map', thinkingText: 'How you decide, learn, recharge and work with other people.', thinkingMeta: '40 questions · 6–8 minutes',
    careerTitle: 'Career radar', careerText: 'Which tasks, environments and types of outcomes genuinely hold your interest.', careerMeta: '35 questions · 5–7 minutes',
    start: 'Start exploration', continue: 'Continue', result: 'Open result', completed: 'Signal saved',
    combinedKicker: 'COMBINED SIGNAL', combinedTitle: 'Your personal compass', combinedEmpty: 'Complete both explorations and Compass will connect your thinking pattern and career direction into one practical map.',
    thinkingLabel: 'Thinking pattern', careerLabel: 'Work direction',
    programmeAction: 'When choosing a programme', programmeText: 'Look beyond the degree title and inspect the actual tasks, projects and teamwork format.',
    portfolioAction: 'For your portfolio', portfolioText: 'Build one project that demonstrates both your thinking pattern and interest in the chosen direction.',
    chachAction: 'For your next move', chachText: 'Ask Chach to compare this signal with your route and the tasks that remain open.',
    askChach: 'Review my signal with Chach', backRoute: 'Back to my route', overview: 'Compass overview', retake: 'Retake',
    savedTitle: 'Signal saved', savedText: 'It is now available in your command centre and in Chach context.',
    agreement: ['Not like me at all', 'Mostly unlike me', 'Sometimes like me', 'Like me', 'Very much like me'],
    disclaimer: 'Compass is a self-reflection and career-orientation aid. It is not a psychological diagnosis and does not restrict your career choices.',
    prompt: (thinking: string, career: string) => `Review my Compass signal: thinking style — ${thinking}; career direction — ${career}. Compare it with my profile, recommendations and roadmap. Suggest three suitable study-project formats and one concrete next action. Do not frame the result as a diagnosis or a restriction on other careers.`,
  },
} as const;

function useDiscoveryResults() {
  const [thinking, setThinking] = useState<string | null>(readThinkingType);
  const [career, setCareer] = useState<CareerTrack | null>(readCareerTrack);
  const [careerProfile, setCareerProfile] = useState(readCareerSignalProfile);

  useEffect(() => {
    const refresh = () => {
      setThinking(readThinkingType());
      setCareer(readCareerTrack());
      setCareerProfile(readCareerSignalProfile());
    };
    window.addEventListener(DISCOVERY_CHANGED_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(DISCOVERY_CHANGED_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  return { thinking, career, careerProfile };
}

export function DiscoverySpotlight({ compact = false }: { compact?: boolean }) {
  const { language } = useLanguage();
  const { setDiscoveryLabOpen } = useApp();
  const copy = discoveryCopy[language];
  const accountCopy = accountContent[language];
  const { thinking, career, careerProfile } = useDiscoveryResults();
  const careerValue = careerProfile
    ? `${accountCopy.careerTracks[careerProfile.primary]} + ${accountCopy.careerTracks[careerProfile.secondary]}`
    : career ? accountCopy.careerTracks[career] : null;

  const cards = [
    { tool: 'thinking' as const, Icon: Brain, title: copy.thinkingTitle, text: copy.thinkingText, meta: copy.thinkingMeta, value: thinking ? `${thinking} · ${accountCopy.mbtiInfo[thinking]?.title ?? ''}` : null },
    { tool: 'career' as const, Icon: BriefcaseBusiness, title: copy.careerTitle, text: copy.careerText, meta: copy.careerMeta, value: careerValue },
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
          {thinking || career ? copy.continue : copy.start}<ArrowRight className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-5 grid gap-3 md:grid-cols-2">
        {cards.map(({ tool, Icon, title, text, meta, value }) => (
          <button key={tool} type="button" onClick={() => setDiscoveryLabOpen(true, tool)} className="discovery-tool-card group flex min-h-32 w-full items-start gap-4 rounded-xl border border-zinc-800 bg-zinc-950/45 p-4 text-left transition hover:border-sky-500/70 hover:bg-zinc-900/80">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-800/70 bg-sky-950/50 text-sky-300"><Icon className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm text-zinc-100">{title}</strong>{value && <span className="rounded-full border border-emerald-800/70 bg-emerald-950/35 px-2 py-1 text-[10px] font-semibold text-emerald-300">{copy.completed}</span>}</span>
              <span className="mt-1 block text-xs leading-relaxed text-zinc-400">{value || text}</span>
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
  const accountCopy = accountContent[language];
  const { thinking, career, careerProfile } = useDiscoveryResults();
  const [retaking, setRetaking] = useState<DiscoveryTool | null>(null);

  const careerQuestions = useMemo<QuizQuestion[]>(() => accountCopy.careerPrompts.map(prompt => [
    prompt,
    [...copy.agreement],
  ]), [accountCopy, copy.agreement]);

  const finishThinking = (answers: string[]) => {
    const firstOptionCount = (start: number) => answers.slice(start, start + 10).filter(answer => answer === '0').length;
    const type = `${firstOptionCount(0) >= 5 ? 'E' : 'I'}${firstOptionCount(10) >= 5 ? 'S' : 'N'}${firstOptionCount(20) >= 5 ? 'T' : 'F'}${firstOptionCount(30) >= 5 ? 'J' : 'P'}`;
    saveThinkingType(type);
    setRetaking(null);
  };

  const finishCareer = (answers: string[]) => {
    const scores = Object.fromEntries(CAREER_TRACK_ORDER.map(track => [track, 0])) as Record<CareerTrack, number>;
    answers.forEach((answer, index) => {
      const track = CAREER_TRACK_ORDER[index % CAREER_TRACK_ORDER.length];
      scores[track] += Number(answer) + 1;
    });
    const [primary = 'it', secondary = 'social'] = [...CAREER_TRACK_ORDER]
      .sort((a, b) => scores[b] - scores[a]);
    saveCareerSignalProfile({ version: 2, primary, secondary, scores, completedAt: new Date().toISOString() });
    setRetaking(null);
  };

  const thinkingDetails = thinking ? accountCopy.mbtiInfo[thinking] ?? accountCopy.mbtiInfo.ENTP : null;
  const thinkingLabel = thinking && thinkingDetails ? `${thinking} · ${thinkingDetails.title}` : '—';
  const careerLabel = careerProfile
    ? `${accountCopy.careerTracks[careerProfile.primary]} + ${accountCopy.careerTracks[careerProfile.secondary]}`
    : career ? accountCopy.careerTracks[career] : '—';
  const activeResult = discoveryTool === 'thinking' ? thinking : discoveryTool === 'career' ? career : null;
  const shouldQuiz = discoveryTool !== 'overview' && (!activeResult || retaking === discoveryTool);

  const askChach = () => {
    window.dispatchEvent(new CustomEvent('open-chach', { detail: { prompt: copy.prompt(thinkingLabel, careerLabel) } }));
  };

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
              {thinking || career ? <div className="mt-5 grid gap-3">
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/55 p-4"><div className="text-[10px] font-mono uppercase text-zinc-500">{copy.thinkingLabel}</div><div className="mt-1 font-semibold text-zinc-100">{thinkingLabel}</div>{thinkingDetails && <p className="mt-1 text-xs leading-relaxed text-zinc-400">{thinkingDetails.strengths}</p>}</div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/55 p-4"><div className="text-[10px] font-mono uppercase text-zinc-500">{copy.careerLabel}</div><div className="mt-1 font-semibold text-zinc-100">{careerLabel}</div></div>
              </div> : <p className="mt-4 text-sm leading-relaxed text-zinc-400">{copy.combinedEmpty}</p>}
            </article>
            <article className="rounded-2xl border border-zinc-800 bg-zinc-900/35 p-5 sm:p-6">
              <div className="grid gap-3 sm:grid-cols-3">
                {[[copy.programmeAction, copy.programmeText], [copy.portfolioAction, copy.portfolioText], [copy.chachAction, copy.chachText]].map(([title, text], index) => <div key={title} className="rounded-xl border border-zinc-800 bg-zinc-950/45 p-4"><div className="flex h-7 w-7 items-center justify-center rounded-full border border-zinc-700 font-mono text-[10px] text-sky-300">0{index + 1}</div><h3 className="mt-4 text-sm font-semibold text-zinc-100">{title}</h3><p className="mt-1 text-xs leading-relaxed text-zinc-400">{text}</p></div>)}
              </div>
              <button type="button" onClick={askChach} disabled={!thinking && !career} className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 text-sm font-bold text-zinc-950 disabled:cursor-not-allowed disabled:opacity-40"><MessageCircle className="h-4 w-4" />{copy.askChach}</button>
            </article>
          </section>
          <p className="flex items-start gap-2 rounded-xl border border-zinc-800 bg-zinc-950/30 p-4 text-xs leading-relaxed text-zinc-500"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />{copy.disclaimer}</p>
        </div>
      ) : shouldQuiz ? (
        <DiscoveryQuiz
          key={`${discoveryTool}-${retaking ?? 'new'}`}
          title={discoveryTool === 'thinking' ? copy.thinkingTitle : copy.careerTitle}
          subtitle={discoveryTool === 'thinking' ? accountCopy.mbtiSubtitle : accountCopy.careerSubtitle}
          questions={discoveryTool === 'thinking' ? accountCopy.mbtiQuestions : careerQuestions}
          onDone={discoveryTool === 'thinking' ? finishThinking : finishCareer}
        />
      ) : (
        <section className="mx-auto max-w-2xl rounded-2xl border border-emerald-900/60 bg-zinc-900/45 p-6 sm:p-8">
          <CheckCircle2 className="h-10 w-10 text-emerald-400" />
          <div className="mt-5 font-mono text-[10px] uppercase tracking-wider text-emerald-400">{copy.savedTitle}</div>
          <h1 className="mt-2 text-3xl font-bold text-white">{discoveryTool === 'thinking' ? thinkingLabel : careerLabel}</h1>
          {discoveryTool === 'thinking' && thinkingDetails && <div className="mt-5 grid gap-3 sm:grid-cols-2"><div className="rounded-xl border border-zinc-800 bg-zinc-950/45 p-4"><div className="text-xs text-zinc-500">{accountCopy.mbtiStrengths}</div><p className="mt-1 text-sm text-zinc-200">{thinkingDetails.strengths}</p></div><div className="rounded-xl border border-zinc-800 bg-zinc-950/45 p-4"><div className="text-xs text-zinc-500">{accountCopy.mbtiFields}</div><p className="mt-1 text-sm text-zinc-200">{thinkingDetails.fields}</p></div></div>}
          {discoveryTool === 'career' && careerProfile && <div className="mt-5 space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/45 p-4">
            {CAREER_TRACK_ORDER.slice().sort((a, b) => careerProfile.scores[b] - careerProfile.scores[a]).map(track => {
              const percentage = Math.round((careerProfile.scores[track] / 35) * 100);
              return <div key={track}><div className="mb-1.5 flex items-center justify-between gap-3 text-xs"><span className="text-zinc-300">{accountCopy.careerTracks[track]}</span><span className="font-mono text-zinc-500">{percentage}%</span></div><div className="h-1.5 overflow-hidden rounded-full bg-zinc-800"><div className="h-full rounded-full bg-sky-300" style={{ width: `${percentage}%` }} /></div></div>;
            })}
          </div>}
          {discoveryTool === 'career' && <p className="mt-4 text-sm leading-relaxed text-zinc-300">{accountCopy.careerResultAdvice}</p>}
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

function DiscoveryQuiz({ title, subtitle, questions, onDone }: { title: string; subtitle: string; questions: QuizQuestion[]; onDone: (answers: string[]) => void }) {
  const { language } = useLanguage();
  const copy = accountContent[language];
  const [answers, setAnswers] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const [question, options] = questions[step];
  const isLast = step === questions.length - 1;

  const choose = (answer: string) => {
    setAnswers(current => {
      const next = [...current];
      next[step] = answer;
      return next;
    });
  };

  return (
    <section className="mx-auto max-w-3xl overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/45">
      <header className="border-b border-zinc-800 p-5 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div><div className="font-mono text-[10px] uppercase tracking-wider text-sky-300">{copy.questionProgress(step + 1, questions.length)}</div><h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">{title}</h1><p className="mt-2 text-sm leading-relaxed text-zinc-400">{subtitle}</p></div>
          <div className="shrink-0 font-mono text-sm font-bold text-zinc-300">{Math.round(((step + 1) / questions.length) * 100)}%</div>
        </div>
        <div className="mt-5 h-2 overflow-hidden rounded-full bg-zinc-800"><div className="h-full rounded-full bg-sky-300 transition-all duration-300" style={{ width: `${((step + 1) / questions.length) * 100}%` }} /></div>
      </header>
      <div className="p-5 sm:p-7">
        <h2 className="text-xl font-semibold leading-relaxed text-zinc-100">{question}</h2>
        <div className="mt-6 grid gap-3">
          {options.map((option, index) => {
            const value = String(index);
            const selected = answers[step] === value;
            return <button key={option} type="button" aria-pressed={selected} onClick={() => choose(value)} className={`group flex min-h-16 w-full items-center gap-4 rounded-xl border p-4 text-left text-sm transition ${selected ? 'border-sky-400 bg-sky-950/45 text-white' : 'border-zinc-800 bg-zinc-950/40 text-zinc-300 hover:border-zinc-600'}`}><span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${selected ? 'border-sky-300 bg-sky-300 text-zinc-950' : 'border-zinc-600 text-transparent'}`}>{selected && <Check className="h-4 w-4" />}</span><span className="leading-relaxed">{option}</span></button>;
          })}
        </div>
        <div className="mt-7 flex items-center justify-between gap-3">
          <button type="button" disabled={step === 0} onClick={() => setStep(current => current - 1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm text-zinc-400 hover:bg-zinc-900 hover:text-white disabled:opacity-30"><ArrowLeft className="h-4 w-4" />{copy.back}</button>
          <button type="button" disabled={answers[step] === undefined} onClick={() => isLast ? onDone(answers) : setStep(current => current + 1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-zinc-100 px-5 text-sm font-bold text-zinc-950 disabled:opacity-40">{isLast ? copy.showResult : copy.nextQuestion}<ArrowRight className="h-4 w-4" /></button>
        </div>
      </div>
    </section>
  );
}
