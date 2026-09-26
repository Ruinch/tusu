import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { RoadmapTask } from '../../types';
import { type AppLanguage, useLanguage } from '../../context/LanguageContext';
import {
  Calendar,
  Check,
  Filter,
  ArrowRight,
  ArrowLeft,
  Plane,
  ShieldCheck,
  Sparkles
} from 'lucide-react';
import confetti from 'canvas-confetti';

const STAGE6_COPY = {
  ru: {
    code: '06 / ПЕРСОНАЛЬНЫЙ ROADMAP', mode: 'ПОКВАРТАЛЬНЫЙ ПЛАН', export: 'Экспорт контрольных дат в iCal (.ics)',
    visaTitle: 'Виза: начинайте после оффера', visaText: 'TYSU.AI добавил визовый шаг в план, но финальный список документов всегда проверяйте на сайте посольства: правила, финансовые суммы и сроки меняются.', visaFlow: 'Оффер → финансы → страховка → запись',
    empty: 'Выберите программы кнопкой «Сравнить», чтобы добавить их в персональный план.', verificationPending: 'Программы выбраны, но для целевого цикла пока нет проверенных дедлайнов. В план добавлены задачи проверки официальных страниц.',
    progress: 'Общий прогресс:', completed: (done: number, total: number) => `Выполнено ${done} из ${total} контрольных точек`, category: 'Категория:',
    categories: { all: 'Все', exams: 'Экзамены', documents: 'Документы и эссе', finance: 'Гранты и стипендии', activities: 'Внеучебная активность' },
    priorities: { critical: 'Критический', important: 'Важный', recommended: 'Рекомендованный' },
    checklist: 'Документы и условия:', action: 'План действий:', planningDate: 'Личная контрольная дата', sourceDeadline: 'Проверенный дедлайн', back: 'Назад к сравнению', forward: 'Ключевое действие (этап 7)', coachTitle: 'Разобрать план с Chach AI', coachText: 'Получите персональный разбор незакрытых задач, рисков по срокам и следующего шага.', coachAction: 'Спросить AI-коуча', coachPrompt: 'Проанализируй мой текущий roadmap поступления. Назови 3 самые важные незакрытые задачи, объясни риски по срокам и предложи конкретный план на ближайшие 7 дней. Оформи план заголовками вида «День N» и не выходи за пределы этого периода. Опирайся только на данные моего профиля, roadmap и переданные источники для проверки; если фактов недостаточно, скажи об этом прямо.',
  },
  kk: {
    code: '06 / ЖЕКЕ ЖОЛ КАРТАСЫ', mode: 'ТОҚСАНДЫҚ ЖОСПАР', export: 'Мерзімдерді iCal-ға экспорттау (.ics)',
    visaTitle: 'Виза: офферден кейін бастаңыз', visaText: 'TYSU.AI жоспарға виза қадамын қосты, бірақ соңғы құжаттар тізімін елшіліктің ресми сайтынан тексеріңіз: ережелер, қаржы сомасы және мерзімдер өзгереді.', visaFlow: 'Оффер → қаржы → сақтандыру → жазылу',
    empty: 'Бағдарламаларды жеке жоспарға қосу үшін ұсынымдардан «Салыстыру» түймесімен таңдаңыз.', verificationPending: 'Бағдарламалар таңдалды, бірақ мақсатты циклдің тексерілген дедлайндары әзірге жоқ. Жоспарға ресми беттерді тексеру міндеттері қосылды.',
    progress: 'Жалпы прогресс:', completed: (done: number, total: number) => `${total} бақылау нүктесінің ${done} орындалды`, category: 'Санат:',
    categories: { all: 'Барлығы', exams: 'Емтихандар', documents: 'Құжаттар мен эссе', finance: 'Гранттар мен шәкіртақылар', activities: 'Сабақтан тыс белсенділік' },
    priorities: { critical: 'Шұғыл', important: 'Маңызды', recommended: 'Ұсынылған' },
    checklist: 'Құжаттар мен талаптар:', action: 'Әрекет жоспары:', planningDate: 'Жеке бақылау күні', sourceDeadline: 'Тексерілген дедлайн', back: 'Салыстыруға оралу', forward: 'Негізгі әрекет (7-қадам)', coachTitle: 'Жоспарды Chach AI-мен талдау', coachText: 'Аяқталмаған міндеттер, мерзім тәуекелдері және келесі қадам бойынша жеке талдау алыңыз.', coachAction: 'AI-коучтан сұрау', coachPrompt: 'Менің қазіргі оқуға түсу жол картамды талда. Ең маңызды 3 аяқталмаған міндетті ата, мерзім тәуекелдерін түсіндір және алдағы 7 күнге нақты жоспар ұсын. Жоспарды «N-күн» пішіміндегі тақырыптармен бер және көрсетілген кезеңнен шықпа. Тек профилімдегі, жол картасындағы және берілген тексеру дереккөздеріндегі деректерге сүйен; фактілер жеткіліксіз болса, оны ашық айт.',
  },
  en: {
    code: '06 / PERSONAL ROADMAP', mode: 'QUARTERLY PLAN', export: 'Export milestone dates to iCal (.ics)',
    visaTitle: 'Visa: start after your offer', visaText: 'TYSU.AI added the visa step to your plan, but always check the final document list on the embassy website: rules, financial amounts and timelines change.', visaFlow: 'Offer → funds → insurance → appointment',
    empty: 'Select programmes with “Compare” to add them to your personal plan.', verificationPending: 'Programmes are selected, but no target-cycle deadlines are source-checked yet. The plan includes tasks to verify the official programme pages.',
    progress: 'Overall progress:', completed: (done: number, total: number) => `${done} of ${total} milestones completed`, category: 'Category:',
    categories: { all: 'All', exams: 'Exams', documents: 'Documents and essays', finance: 'Grants and scholarships', activities: 'Extracurricular activities' },
    priorities: { critical: 'Critical', important: 'Important', recommended: 'Recommended' },
    checklist: 'Documents and requirements:', action: 'Action plan:', planningDate: 'Personal planning date', sourceDeadline: 'Source-checked deadline', back: 'Back to comparison', forward: 'Next key action (Step 7)', coachTitle: 'Review the plan with Chach AI', coachText: 'Get a personal review of unfinished tasks, deadline risks and your next move.', coachAction: 'Ask the AI coach', coachPrompt: 'Review my current admissions roadmap. Identify the 3 most important unfinished tasks, explain deadline risks, and give me a concrete plan for the next 7 days. Structure the plan with “Day N” headings and stay within that period. Use only my profile, roadmap and supplied verification sources; state clearly when evidence is missing.',
  },
} satisfies Record<AppLanguage, Record<string, unknown>>;

export const Stage6Roadmap: React.FC = () => {
  const { language, t } = useLanguage();
  const copy = STAGE6_COPY[language];
  const {
    roadmapTasks,
    profile,
    toggleTaskCompletion,
    setCurrentStage,
    setIsCalendarModalOpen,
    progressPercentage
  } = useApp();

  const [activeCategoryFilter, setActiveCategoryFilter] = useState<'all' | RoadmapTask['category']>('all');

  const filteredTasks = activeCategoryFilter === 'all'
    ? roadmapTasks
    : roadmapTasks.filter(t => t.category === activeCategoryFilter);

  const quarters = ['Q1', 'Q2', 'Q3', 'Q4'] as const;
  const needsVisa = profile.targetCountries.some(country => country !== 'kz');
  const applicationChecklists = roadmapTasks.filter(task => task.id.startsWith('apply-'));
  const verificationTasks = roadmapTasks.filter(task => task.id.startsWith('verify-cycle-'));

  const handleToggle = (taskId: string, currentStatus: boolean) => {
    toggleTaskCompletion(taskId);
    if (!currentStatus) {
      confetti({
        particleCount: 40,
        spread: 50,
        origin: { y: 0.7 }
      });
    }
  };

  const openAiCoach = () => {
    window.dispatchEvent(new CustomEvent('open-chach', { detail: { prompt: copy.coachPrompt } }));
  };

  const getPriorityBadge = (priority: RoadmapTask['priority']) => {
    switch (priority) {
      case 'critical':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-zinc-800 text-zinc-200 border border-zinc-700">
            {copy.priorities.critical}
          </span>
        );
      case 'important':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-zinc-900 text-zinc-300 border border-zinc-800">
            {copy.priorities.important}
          </span>
        );
      case 'recommended':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-mono text-zinc-400 bg-zinc-950">
            {copy.priorities.recommended}
          </span>
        );
    }
  };

  return (
    <div className="mobile-stage-shell py-8 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-mono text-xs text-zinc-400">
            <span>{copy.code}</span>
            <span>•</span>
            <span>{copy.mode}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {t('personalRoadmap')}
          </h1>
          <p className="text-sm text-zinc-400">
            {t('roadmapDescription')}
          </p>
        </div>

        {/* Calendar Export */}
        <button
          onClick={() => setIsCalendarModalOpen(true)}
          className="self-start md:self-auto px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer"
        >
          <Calendar className="w-3.5 h-3.5 text-zinc-400" />
          <span>{copy.export}</span>
        </button>
      </div>

      {needsVisa && (
        <section className="relative overflow-hidden rounded-2xl border border-sky-900/60 bg-gradient-to-br from-sky-950/35 via-zinc-900/60 to-zinc-950 p-5 anim-fade-in-up">
          <div className="pointer-events-none absolute -right-8 -top-12 h-40 w-40 rounded-full bg-sky-400/10 blur-3xl" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-400/15 text-sky-300"><Plane className="h-5 w-5" /></div>
              <div><h2 className="font-semibold text-white">{copy.visaTitle}</h2><p className="mt-1 max-w-2xl text-xs leading-relaxed text-zinc-400">{copy.visaText}</p></div>
            </div>
            <div className="flex shrink-0 items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-950/50 px-3 py-2 text-[11px] text-zinc-300"><ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />{copy.visaFlow}</div>
          </div>
        </section>
      )}

      {applicationChecklists.length === 0 && (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 px-5 py-4 text-sm text-zinc-400">
          {verificationTasks.length > 0 ? copy.verificationPending : copy.empty}
        </div>
      )}

      {/* Progress Summary Card */}
      <div className="p-4 sm:p-5 rounded-2xl bg-zinc-900/40 border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 anim-fade-in-up anim-delay-1">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-400">{copy.progress}</span>
            <span className="text-sm font-mono font-bold text-white">{progressPercentage}%</span>
          </div>
          <p className="text-xs text-zinc-400">
            {copy.completed(roadmapTasks.filter(task => task.isCompleted).length, roadmapTasks.length)}
          </p>
        </div>

        <div className="w-full sm:w-60 bg-zinc-800 h-1.5 rounded-full overflow-hidden">
          <div
            className="h-full bg-zinc-100 transition-all duration-500 rounded-full"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
      </div>

      <section className="theme-accent-panel rounded-2xl border border-emerald-900/60 bg-gradient-to-br from-emerald-950/25 via-zinc-900/60 to-zinc-950 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">{copy.coachTitle}</h2>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-zinc-400">{copy.coachText}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={openAiCoach}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-xs font-bold text-zinc-950 transition hover:bg-emerald-300"
          >
            <Sparkles className="h-4 w-4" />
            {copy.coachAction}
          </button>
        </div>
      </section>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-zinc-800 pb-3">
        <Filter className="w-3.5 h-3.5 text-zinc-400 mr-1" />
        <span className="text-xs text-zinc-400 font-mono mr-2">{copy.category}</span>
        <button
          onClick={() => setActiveCategoryFilter('all')}
          className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
            activeCategoryFilter === 'all'
              ? 'bg-zinc-800 text-white font-semibold'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          {copy.categories.all} ({roadmapTasks.length})
        </button>
        <button
          onClick={() => setActiveCategoryFilter('exams')}
          className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
            activeCategoryFilter === 'exams'
              ? 'bg-zinc-800 text-white font-semibold'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          {copy.categories.exams}
        </button>
        <button
          onClick={() => setActiveCategoryFilter('documents')}
          className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
            activeCategoryFilter === 'documents'
              ? 'bg-zinc-800 text-white font-semibold'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          {copy.categories.documents}
        </button>
        <button
          onClick={() => setActiveCategoryFilter('finance')}
          className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
            activeCategoryFilter === 'finance'
              ? 'bg-zinc-800 text-white font-semibold'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          {copy.categories.finance}
        </button>
        <button
          onClick={() => setActiveCategoryFilter('activities')}
          className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
            activeCategoryFilter === 'activities'
              ? 'bg-zinc-800 text-white font-semibold'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          {copy.categories.activities}
        </button>
      </div>

      {/* Quarters Timeline */}
      <div className="space-y-8">
        {quarters.map((q) => {
          const qTasks = filteredTasks.filter(t => t.quarter === q);
          if (qTasks.length === 0) return null;

          return (
            <div key={q} className="space-y-3">
              {/* Quarter Header */}
              <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
                <span className="w-5 h-5 rounded bg-zinc-800 text-zinc-200 flex items-center justify-center font-bold text-[10px]">
                  {q}
                </span>
                <span className="font-semibold text-zinc-300">
                  {qTasks[0]?.quarterTitle}
                </span>
              </div>

              {/* Tasks */}
              <div className="space-y-2.5 pl-3 border-l border-zinc-800 ml-2.5">
                {qTasks.map((task) => (
                  (() => {
                    const isApplicationChecklist = task.id.startsWith('apply-');
                    return (
                  <div
                    key={task.id}
                    role="checkbox"
                    tabIndex={0}
                    aria-checked={task.isCompleted}
                    onClick={() => handleToggle(task.id, task.isCompleted)}
                    onKeyDown={event => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        handleToggle(task.id, task.isCompleted);
                      }
                    }}
                    className={`p-4 rounded-xl border transition-all cursor-pointer hover-lift ${
                      task.isCompleted
                        ? 'bg-zinc-950/30 border-zinc-800/40 opacity-50'
                        : isApplicationChecklist ? 'bg-sky-950/20 border-sky-900/70 hover:border-sky-700' : 'bg-zinc-900/50 border-zinc-800 hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {/* Checkbox */}
                      <span
                        aria-hidden="true"
                        className={`w-5 h-5 rounded mt-0.5 flex items-center justify-center border transition-colors shrink-0 ${
                          task.isCompleted
                            ? 'bg-emerald-500 border-emerald-500 text-zinc-950'
                            : 'border-zinc-700 hover:border-zinc-400'
                        }`}
                      >
                        {task.isCompleted && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>

                      {/* Content */}
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`text-xs sm:text-sm font-semibold ${
                              task.isCompleted ? 'line-through text-zinc-500' : 'text-zinc-100'
                            }`}
                          >
                            {task.title}
                          </span>

                          <div className="flex items-center gap-2">
                            {getPriorityBadge(task.priority)}
                            <span className="text-[11px] font-mono text-zinc-400" title={task.dateKind === 'source_deadline' ? copy.sourceDeadline : copy.planningDate}>
                              {task.dateKind === 'source_deadline' ? copy.sourceDeadline : copy.planningDate}: {task.dueLabel}
                            </span>
                          </div>
                        </div>

                        <p className="text-xs text-zinc-400 leading-relaxed">
                          {task.description}
                        </p>

                        {task.actionGuide && (
                          <div className={`p-2.5 rounded-lg border text-[11px] text-zinc-300 ${isApplicationChecklist ? 'bg-sky-950/30 border-sky-900/70' : 'bg-zinc-950 border-zinc-800/80'}`}>
                            <span className={`${isApplicationChecklist ? 'text-sky-300' : 'text-zinc-400'} font-mono text-[10px] uppercase font-semibold mr-1.5`}>
                              {isApplicationChecklist ? copy.checklist : copy.action}
                            </span>
                            {task.actionGuide}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                    );
                  })()
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Navigation */}
      <div className="mobile-stage-nav flex items-center justify-between pt-4 border-t border-zinc-800">
        <button
          onClick={() => setCurrentStage(5)}
          className="px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-medium border border-zinc-800 flex items-center gap-2 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{copy.back}</span>
        </button>

        <button
          onClick={() => setCurrentStage(7)}
          className="px-6 py-3 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-bold shadow-sm flex items-center gap-2 cursor-pointer transition-all hover:scale-[1.01]"
        >
          <span>{copy.forward}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
