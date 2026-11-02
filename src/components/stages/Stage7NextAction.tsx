import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { getImmediateNextAction } from '../../utils/roadmapGenerator';
import {
  Check,
  Calendar,
  ArrowLeft,
  Clock,
  Compass,
  ChevronDown,
  MessageSquareText,
  Play,
  Pause,
  RotateCcw,
  Timer,
} from 'lucide-react';
import '../../styles/focus-sprint.css';

const FOCUS_SPRINT_SECONDS = 15 * 60;

const formatFocusTime = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
};

interface FocusSprintCopy {
  sprint: string;
  sprintText: string;
  sprintDone: string;
  start: string;
  pause: string;
  reset: string;
  timeLeft: string;
}

const FocusSprint: React.FC<{ copy: FocusSprintCopy }> = ({ copy }) => {
  const [secondsLeft, setSecondsLeft] = useState(FOCUS_SPRINT_SECONDS);
  const [running, setRunning] = useState(false);
  const deadlineRef = useRef<number | null>(null);

  useEffect(() => {
    if (!running) return;

    const updateTimer = () => {
      const deadline = deadlineRef.current;
      if (deadline === null) return;
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1_000));
      setSecondsLeft(remaining);
      if (remaining === 0) {
        deadlineRef.current = null;
        setRunning(false);
      }
    };

    updateTimer();
    const timer = window.setInterval(updateTimer, 250);
    return () => window.clearInterval(timer);
  }, [running]);

  const start = () => {
    const seconds = secondsLeft === 0 ? FOCUS_SPRINT_SECONDS : secondsLeft;
    if (secondsLeft === 0) setSecondsLeft(seconds);
    deadlineRef.current = Date.now() + seconds * 1_000;
    setRunning(true);
  };

  const pause = () => {
    deadlineRef.current = null;
    setRunning(false);
  };

  const reset = () => {
    deadlineRef.current = null;
    setRunning(false);
    setSecondsLeft(FOCUS_SPRINT_SECONDS);
  };

  return (
    <section className={`focus-sprint${secondsLeft === 0 ? ' focus-sprint--complete' : ''}`} aria-labelledby="focus-sprint-title">
      <div className="focus-sprint__intro">
        <span className="focus-sprint__icon" aria-hidden="true"><Timer /></span>
        <span>
          <span id="focus-sprint-title" className="focus-sprint__title">{copy.sprint}</span>
          <span className="focus-sprint__description">{secondsLeft === 0 ? copy.sprintDone : copy.sprintText}</span>
        </span>
      </div>
      <div className="focus-sprint__controls">
        <output className="focus-sprint__time" aria-label={`${copy.timeLeft}: ${formatFocusTime(secondsLeft)}`}>
          {formatFocusTime(secondsLeft)}
        </output>
        <button
          type="button"
          onClick={running ? pause : start}
          className="focus-sprint__button focus-sprint__button--primary"
          aria-label={running ? copy.pause : copy.start}
        >
          {running ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
          <span>{running ? copy.pause : copy.start}</span>
        </button>
        <button
          type="button"
          onClick={reset}
          className="focus-sprint__button focus-sprint__button--reset"
          aria-label={copy.reset}
          title={copy.reset}
        >
          <RotateCcw aria-hidden="true" />
        </button>
      </div>
      <span
        className="focus-sprint__progress"
        role="progressbar"
        aria-label={copy.sprint}
        aria-valuemin={0}
        aria-valuemax={FOCUS_SPRINT_SECONDS}
        aria-valuenow={FOCUS_SPRINT_SECONDS - secondsLeft}
      >
        <span style={{ width: `${((FOCUS_SPRINT_SECONDS - secondsLeft) / FOCUS_SPRINT_SECONDS) * 100}%` }} />
      </span>
    </section>
  );
};

export const Stage7NextAction: React.FC = () => {
  const {
    roadmapTasks,
    profile,
    toggleTaskCompletion,
    setCurrentStage,
    setIsCalendarModalOpen,
    setIsEssayModalOpen
  } = useApp();
  const { language } = useLanguage();
  const copy = language === 'kk' ? {
    code: 'Әрекет фокусы', subcode: 'Жақындағы қадам', title: 'Дәл қазір не істеу керек', description: 'Ондаған тапсырмаға шашырамаңыз. Ең жоғары басымдықтағы бір негізгі әрекетке назар аударыңыз.', priority: 'Маршруттағы №1 басымдық', planningDate: 'Жеке жоспарлау күні:', sourceDeadline: 'Тексерілген дедлайн:', guide: 'Орындаудың тактикалық жоспары:', complete: 'Орындалған деп белгілеу', calendar: 'Күнтізбеге', done: 'Барлық бақылау нүктелері жабылды', doneText: 'Дайындықтың барлық кезеңін аяқтадыңыз. Поштаңызды тексеріп, қабылдау комиссияларының шешімдерін бақылаңыз.', roadmap: 'Жалпы жоспарды көру', queue: 'Кезектегі келесі қадамдар', emptyQueue: 'Кезек бос', closed: 'Аяқталған тапсырмалар', completed: 'Орындалды', noCompleted: 'Орындалған тапсырма жоқ', help: 'Мотивациялық хат жазуға көмек керек пе?', helpText: 'Таңдалған университетке арналған Personal Statement құрылымы бойынша AI-кеңесшіні пайдаланыңыз.', essay: 'Эссе кеңесшісін ашу', back: 'Жоспарға оралу', home: 'Басты бетке', coachTitle: 'Бұл қадамды Chach AI-мен орындау', coachText: 'AI-коуч басым міндетті шағын орындалатын қадамдарға бөліп, кедергілерді алдын ала көруге көмектеседі.', coachAction: 'AI-коучты ашу', coachPrompt: (task: string) => `Маған қазіргі негізгі міндетті орындауға көмектес: «${task}». Оны ретімен орындалатын шағын қадамдарға бөл, бүгін неден бастау керегін және нәтижені қалай тексеретінімді түсіндір. Менің профилім мен жол картамдағы деректерге сүйен; жетіспейтін ақпаратты ойдан шығарма.`, coachDonePrompt: 'Мен жол картасындағы барлық міндеттерді орындадым. Енді өтініштер мен қабылдау комиссияларының жауаптарын бақылауға арналған қысқа чек-лист жаса. Тек менің профилімдегі деректер мен ресми дереккөздерге сүйен.', sprint: '15 минут зейін', sprintText: 'Бір нақты қадамды аяқтау үшін қысқа спринтті бастаңыз.', sprintDone: 'Спринт аяқталды - нәтижені белгілеңіз.', start: 'Бастау', pause: 'Үзіліс', reset: 'Қайта бастау', timeLeft: 'Қалған уақыт'
  } : language === 'en' ? {
    code: 'Action focus', subcode: 'Next step', title: 'What to do right now', description: 'Do not scatter your attention across dozens of tasks. Focus on the single highest-priority action.', priority: 'No. 1 priority in your route', planningDate: 'Personal planning date:', sourceDeadline: 'Source-checked deadline:', guide: 'Tactical action plan:', complete: 'Mark as complete', calendar: 'Add to calendar', done: 'All checkpoints are complete', doneText: 'You have completed every preparation stage. Check your email and follow admissions decisions.', roadmap: 'View full roadmap', queue: 'Upcoming tasks', emptyQueue: 'The queue is empty', closed: 'Completed tasks', completed: 'Completed', noCompleted: 'No completed tasks', help: 'Need help writing a motivation letter?', helpText: 'Use the AI advisor for a Personal Statement structure tailored to your selected university.', essay: 'Open essay advisor', back: 'Back to roadmap', home: 'Home', coachTitle: 'Complete this step with Chach AI', coachText: 'The AI coach breaks your priority into manageable actions and helps you anticipate obstacles.', coachAction: 'Open AI coach', coachPrompt: (task: string) => `Help me complete my current priority: “${task}”. Break it into small sequential actions, explain what to start today and how to verify the result. Use my profile and roadmap; do not invent missing information.`, coachDonePrompt: 'I have completed every roadmap task. Give me a short checklist for tracking applications and admissions decisions from here. Use only my profile and official sources.', sprint: '15-minute focus', sprintText: 'Start a short sprint and finish one concrete step.', sprintDone: 'Sprint complete - capture what you finished.', start: 'Start', pause: 'Pause', reset: 'Reset', timeLeft: 'Time remaining'
  } : {
    code: 'Фокус-действие', subcode: 'Ближайший шаг', title: 'Что делать прямо сейчас', description: 'Не распыляйтесь на десятки задач. Сконцентрируйтесь на одном ключевом действии с наивысшим приоритетом.', priority: 'Приоритет №1 в маршруте', planningDate: 'Личная плановая дата:', sourceDeadline: 'Проверенный дедлайн:', guide: 'Тактический план выполнения:', complete: 'Отметить выполненным', calendar: 'В календарь', done: 'Все контрольные точки закрыты', doneText: 'Вы закрыли все этапы подготовки. Проверяйте почту и отслеживайте решения приемных комиссий.', roadmap: 'Посмотреть общий роадмап', queue: 'Предстоящие шаги в очереди', emptyQueue: 'Очередь пуста', closed: 'Закрытые задачи', completed: 'Выполнено', noCompleted: 'Нет выполненных задач', help: 'Нужна помощь с написанием мотивационного письма?', helpText: 'Используйте AI-советник по структуре Personal Statement под выбранный университет.', essay: 'Открыть советник по эссе', back: 'Назад к роадмапу', home: 'На главную', coachTitle: 'Выполнить этот шаг с Chach AI', coachText: 'AI-коуч разобьёт приоритет на понятные действия и поможет заранее увидеть препятствия.', coachAction: 'Открыть AI-коуча', coachPrompt: (task: string) => `Помоги мне выполнить текущий приоритет: «${task}». Разбей его на небольшие последовательные действия, объясни, с чего начать сегодня и как проверить результат. Опирайся на мой профиль и roadmap; не придумывай недостающую информацию.`, coachDonePrompt: 'Я выполнил все задачи roadmap. Составь короткий чек-лист дальнейшего отслеживания заявок и решений приёмных комиссий. Опирайся только на мой профиль и официальные источники.', sprint: '15 минут фокуса', sprintText: 'Запустите короткий спринт и закройте один конкретный шаг.', sprintDone: 'Спринт завершён - зафиксируйте результат.', start: 'Начать', pause: 'Пауза', reset: 'Сбросить', timeLeft: 'Осталось'
  };

  const nextAction = getImmediateNextAction(roadmapTasks);
  const completedTasks = roadmapTasks.filter(t => t.isCompleted);
  const upcomingTasks = roadmapTasks.filter(t => !t.isCompleted && t.id !== nextAction?.id);
  const showUniversityEssayTool = (profile.educationGoal ?? 'university') === 'university'
    && !((profile.level === 'college_student' || profile.level === 'college_graduate') && (profile.universityRouteVariant ?? 'full') !== 'full');
  const doneCoachPrompt = language === 'kk'
    ? 'Мен жол картасындағы барлық міндеттерді орындадым. Енді өтініштер мен қабылдау комиссияларының жауаптарын бақылауға арналған қысқа чек-лист жаса. Тек менің профилімдегі деректер мен берілген тексеру дереккөздеріне сүйен.'
    : language === 'en'
      ? 'I have completed every roadmap task. Give me a short checklist for tracking applications and admissions decisions from here. Use only my profile and supplied verification sources.'
      : 'Я выполнил все задачи roadmap. Составь короткий чек-лист дальнейшего отслеживания заявок и решений приёмных комиссий. Опирайся только на мой профиль и переданные источники для проверки.';

  const handleCompleteCurrent = () => {
    if (!nextAction) return;


    toggleTaskCompletion(nextAction.id);
  };

  const openAiCoach = () => {
    const prompt = nextAction ? copy.coachPrompt(nextAction.title) : doneCoachPrompt;
    window.dispatchEvent(new CustomEvent('open-chach', { detail: { prompt } }));
  };

  return (
    <div className="workflow-page workflow-page--focus mobile-stage-shell py-8 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-8 ">
      {/* Header */}
      <div className="workflow-header space-y-1">
        <div className="workflow-kicker flex items-center gap-2 tabular-nums text-sm text-zinc-400">
          <span>{copy.code}</span>
          <span>•</span>
          <span>{copy.subcode}</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-semibold text-white ">
          {copy.title}
        </h1>
        <p className="text-sm text-zinc-400 max-w-lg mx-auto">
          {copy.description}
        </p>
      </div>

      {nextAction ? (
        /* Spotlight Card */
        <div className="focus-current-task workflow-card rounded-2xl p-6 sm:p-8 bg-zinc-900 border border-zinc-700  space-y-6">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-800">
            <span className="tabular-nums text-sm   text-zinc-400 font-semibold">
              {copy.priority}
            </span>

            <div className="flex items-center gap-1.5 text-sm tabular-nums text-zinc-300 bg-zinc-950 px-2.5 py-1 rounded border border-zinc-800">
              <Clock className="w-3.5 h-3.5 text-zinc-400" />
              <span>{nextAction.dateKind === 'source_deadline' ? copy.sourceDeadline : copy.planningDate} <strong className="text-white">{nextAction.dueLabel}</strong></span>
            </div>
          </div>

          {/* Title & Description */}
          <div className="space-y-2">
            <h2 className="text-xl sm:text-2xl font-semibold text-white">
              {nextAction.title}
            </h2>
            <p className="text-sm text-zinc-300 leading-relaxed">
              {nextAction.description}
            </p>
          </div>

          {/* Actions */}
          <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
            <button
              onClick={handleCompleteCurrent}
              className="w-full sm:flex-1 py-3.5 px-6 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 font-semibold text-sm  transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4 stroke-[1.5]" />
              <span>{copy.complete}</span>
            </button>

            <button
              onClick={() => setIsCalendarModalOpen(true)}
              className="w-full sm:w-auto py-3.5 px-5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 text-sm font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Calendar className="w-4 h-4 text-zinc-400" />
              <span>{copy.calendar}</span>
            </button>
          </div>

          {/* Tactical Guide */}
          {nextAction.actionGuide && (
            nextAction.actionGuide.length > 160 ? (
              <details className="workflow-disclosure">
                <summary>
                  <span>{copy.guide.replace(/:\s*$/, '')}</span>
                  <ChevronDown aria-hidden="true" />
                </summary>
                <p className="px-5 py-4 text-sm text-zinc-300 leading-relaxed">
                  {nextAction.actionGuide}
                </p>
              </details>
            ) : (
              <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800/80 space-y-1">
                <div className="text-xs tabular-nums text-zinc-400">{copy.guide}</div>
                <p className="text-sm text-zinc-300 leading-relaxed">{nextAction.actionGuide}</p>
              </div>
            )
          )}

          <FocusSprint key={nextAction.id} copy={copy} />
        </div>
      ) : (
        /* Completed state */
        <div className="p-10 rounded-2xl bg-zinc-900 border border-zinc-800 text-center space-y-3">
          <div className="w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
            <Check className="w-6 h-6 stroke-[1.5]" />
          </div>
          <h2 className="text-xl font-semibold text-white">{copy.done}</h2>
          <p className="text-sm text-zinc-400 max-w-sm mx-auto">
            {copy.doneText}
          </p>
          <button
            onClick={() => setCurrentStage(6)}
            className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-200 text-sm font-medium"
          >
            {copy.roadmap}
          </button>
        </div>
      )}

      <section className="workflow-assistant workflow-card theme-accent-panel rounded-2xl border border-emerald-900/60 bg-zinc-900/40 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300">
              <MessageSquareText className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">{copy.coachTitle}</h2>
              <p className="mt-1 max-w-xl text-sm leading-relaxed text-zinc-400">{copy.coachText}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={openAiCoach}
            className="punch-primary inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300"
          >
            <MessageSquareText className="h-4 w-4" />
            {copy.coachAction}
          </button>
        </div>
      </section>

      {/* Queue & History */}
      <div className="grid sm:grid-cols-2 gap-4">
        {/* Next tasks in queue */}
        <div className="p-5 rounded-xl bg-zinc-900/40 border border-zinc-800 space-y-3">
          <div className="flex items-center justify-between text-sm tabular-nums   text-zinc-400">
            <span>{copy.queue}</span>
            <span>{upcomingTasks.length}</span>
          </div>

          <div className="space-y-2">
            {upcomingTasks.slice(0, 3).map((task) => (
              <div
                key={task.id}
                className="p-3 rounded-lg bg-zinc-950/70 border border-zinc-800/80 flex items-start gap-2.5"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-zinc-500 mt-1.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium leading-relaxed text-zinc-200 line-clamp-2">{task.title}</div>
                  <div className="text-xs tabular-nums text-zinc-400 mt-0.5">
                    {task.dateKind === 'source_deadline' ? copy.sourceDeadline : copy.planningDate} {task.dueLabel}
                  </div>
                </div>
              </div>
            ))}
            {upcomingTasks.length === 0 && (
              <div className="text-sm text-zinc-400 py-2 text-center">{copy.emptyQueue}</div>
            )}
          </div>
        </div>

        {/* Completed */}
        <div className="p-5 rounded-xl bg-zinc-900/40 border border-zinc-800 space-y-3">
          <div className="flex items-center justify-between text-sm tabular-nums   text-zinc-400">
            <span>{copy.closed}</span>
            <span className="text-emerald-400 tabular-nums font-semibold">{completedTasks.length}</span>
          </div>

          <div className="space-y-2">
            {completedTasks.slice(0, 3).map((task) => (
              <div
                key={task.id}
                className="p-3 rounded-lg bg-zinc-950/70 border border-zinc-800/80 flex items-start gap-2.5 opacity-60"
              >
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm leading-relaxed text-zinc-400 line-through line-clamp-2">{task.title}</div>
                  <div className="text-xs tabular-nums text-emerald-400/70 mt-0.5">{copy.completed}</div>
                </div>
              </div>
            ))}
            {completedTasks.length === 0 && (
              <div className="text-sm text-zinc-400 py-2 text-center">{copy.noCompleted}</div>
            )}
          </div>
        </div>
      </div>

      {/* Extra Tool Access */}
      {showUniversityEssayTool && <div className="p-5 rounded-xl bg-zinc-900/60 border border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="space-y-0.5 text-center sm:text-left">
          <div className="text-sm font-semibold text-zinc-200">
            {copy.help}
          </div>
          <p className="text-sm text-zinc-400">
            {copy.helpText}
          </p>
        </div>

        <button
          onClick={() => setIsEssayModalOpen(true)}
          className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-sm font-medium transition-colors shrink-0 cursor-pointer"
        >
          {copy.essay}
        </button>
      </div>}

      {/* Bottom Nav */}
      <div className="mobile-stage-nav flex items-center justify-between pt-2 border-t border-zinc-800">
        <button
          onClick={() => setCurrentStage(6)}
          className="px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-sm font-medium border border-zinc-800 flex items-center gap-2 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{copy.back}</span>
        </button>

        <button
          onClick={() => setCurrentStage(1)}
          className="px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-sm font-medium border border-zinc-800 flex items-center gap-2 cursor-pointer transition-colors"
        >
          <Compass className="w-4 h-4 text-zinc-400" />
          <span>{copy.home}</span>
        </button>
      </div>
    </div>
  );
};
