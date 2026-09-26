import React from 'react';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { ArrowRight, BookOpen, Building2, CalendarDays, Compass, Map, Sparkles, Target } from 'lucide-react';
import { DiscoverySpotlight } from '../discovery/DiscoveryLab';

export const Dashboard: React.FC = () => {
  const { profile, recommendations, roadmapTasks, progressPercentage, setCurrentStage, setCampusExplorerOpen } = useApp();
  const { language } = useLanguage();
  const copy = language === 'kk' ? {
    workspace: '// ЖҰМЫС КЕҢІСТІГІ', hello: 'Сәлем', route: 'Оқуға түсу жолыңызға арналған бағдарламалар, әрекеттер мен мерзімдер бір жерде жиналды.', edit: 'Маршрутты өзгерту',
    progress: 'ЖОСПАР БАРЫСЫ', complete: 'тапсырманың орындалды', next: 'КЕЛЕСІ ӘРЕКЕТ', allDone: 'Барлық тапсырма орындалды', results: 'Өтінім нәтижелерін тексеріңіз',
    programmes: 'БАҒДАРЛАМАЛАР', variants: 'әртүрлі өтініш жолдары бар нұсқа', fitting: 'СӘЙКЕС БАҒДАРЛАМАЛАР', continue: 'Іріктеуді жалғастыру', allOptions: 'Барлық нұсқалар →',
    manage: 'Мерзімдерді басқарыңыз', manageText: 'Тапсырмаларды белгілеңіз, күнтізбені экспорттаңыз және маңызды өтініш кезеңдерін жіберіп алмаңыз.', openPlan: 'Жоспарды ашу',
    tools: 'Оқуға түсу штабы', toolsText: 'Келесі қадам, жалпы прогресс, жеке сигнал, портфолио және Chach бір басқару орталығында.', openAccount: 'Штабты ашу →',
    chance: { requirements_met: 'Талаптар орындалды', requirements_missing: 'Талаптарды аяқтау керек', competition_uncertain: 'Конкурс нәтижесі белгісіз' },
    campusCode: 'TYSU ATLAS · АШЫҚ ДЕРЕКТЕР', campusTitle: 'Университетті таңдамай тұрып кампусты көріңіз', campusText: 'TYSU Atlas жатақхана, аудитория, кітапхана және студенттік өмір материалдарын авторы, лицензиясы және бастапқы дереккөзімен көрсетеді.', sourcePhoto: 'Дереккөзі бар фото', licensed: 'Бөгде фото жоқ', compareCampuses: 'Университеттерді салыстыру', exploreCampus: 'TYSU Atlas ашу'
  } : language === 'en' ? {
    workspace: '// WORKSPACE', hello: 'Hello', route: 'Your admission programmes, actions and deadlines are collected in one place.', edit: 'Edit route',
    progress: 'PLAN PROGRESS', complete: 'tasks completed', next: 'NEXT ACTION', allDone: 'All tasks completed', results: 'Check application results',
    programmes: 'PROGRAMMES', variants: 'options with different application routes', fitting: 'MATCHED PROGRAMMES', continue: 'Continue matching', allOptions: 'All options →',
    manage: 'Manage deadlines', manageText: 'Mark tasks, export your calendar and never miss an important application step.', openPlan: 'Open plan',
    tools: 'Admissions command centre', toolsText: 'Your next action, route progress, personal signal, portfolio and Chach in one focused workspace.', openAccount: 'Open command centre →',
    chance: { requirements_met: 'Requirements met', requirements_missing: 'Requirements to complete', competition_uncertain: 'Competition outcome uncertain' },
    campusCode: 'TYSU ATLAS · OPEN EVIDENCE', campusTitle: 'See the campus before choosing a university', campusText: 'TYSU Atlas shows dorms, classrooms, libraries and student life using open material with its author, licence and original source.', sourcePhoto: 'Sourced photos', licensed: 'No copied images', compareCampuses: 'Compare universities', exploreCampus: 'Open TYSU Atlas'
  } : {
    workspace: '// РАБОЧЕЕ ПРОСТРАНСТВО', hello: 'Привет', route: 'Твой маршрут на поступление: программы, действия и дедлайны собраны в одном месте.', edit: 'Изменить маршрут',
    progress: 'ПРОГРЕСС ПЛАНА', complete: 'задач выполнено', next: 'СЛЕДУЮЩЕЕ ДЕЙСТВИЕ', allDone: 'Все задачи выполнены', results: 'Проверьте результаты заявок',
    programmes: 'ПРОГРАММЫ', variants: 'вариантов с разными маршрутами подачи', fitting: 'ПОДХОДЯЩИЕ ПРОГРАММЫ', continue: 'Продолжить подбор', allOptions: 'Все варианты →',
    manage: 'Управляй дедлайнами', manageText: 'Отмечай задачи, экспортируй календарь и не теряй важные этапы подачи.', openPlan: 'Открыть план',
    tools: 'Штаб поступления', toolsText: 'Следующий шаг, прогресс маршрута, личный сигнал, портфолио и Chach — в одном рабочем центре.', openAccount: 'Открыть штаб →',
    chance: { requirements_met: 'Требования закрыты', requirements_missing: 'Нужно закрыть требования', competition_uncertain: 'Высокая неопределённость конкурса' },
    campusCode: 'TYSU ATLAS · ОТКРЫТЫЕ ДАННЫЕ', campusTitle: 'Посмотри кампус до того, как выберешь вуз', campusText: 'TYSU Atlas показывает общежития, аудитории, библиотеки и студенческую жизнь только по открытым материалам с автором, лицензией и первоисточником.', sourcePhoto: 'Фото с источником', licensed: 'Без чужих фото', compareCampuses: 'Сравнение вузов', exploreCampus: 'Открыть TYSU Atlas'
  };
  const nextTask = roadmapTasks.find(task => !task.isCompleted);
  const topPrograms = recommendations.slice(0, 3);

  return <div className="mx-auto w-full max-w-7xl space-y-7 px-4 py-8 sm:px-6 lg:px-8">
    <section className="punch-card rounded-3xl border border-zinc-800 bg-zinc-900/50 p-6 sm:p-9">
      <div className="punch-kicker">{copy.workspace}</div>
      <div className="mt-3 flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><h1 className="text-3xl font-bold sm:text-4xl">{copy.hello}, {profile.name}</h1><p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400">{copy.route} {profile.targetYear}.</p></div><button onClick={() => setCurrentStage(2)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 py-3 text-sm font-semibold text-zinc-950 hover:bg-white"><Compass className="h-4 w-4" />{copy.edit}</button></div>
    </section>
    <section className="grid gap-4 md:grid-cols-3"><button onClick={() => setCurrentStage(6)} className="punch-card punch-card-compact rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 text-left hover:border-zinc-600"><div className="flex items-center justify-between"><span className="text-xs font-mono text-zinc-400">{copy.progress}</span><Map className="h-5 w-5 text-emerald-400" /></div><div className="mt-5 text-3xl font-bold">{progressPercentage}%</div><p className="mt-1 text-xs text-zinc-400">{roadmapTasks.filter(task => task.isCompleted).length} / {roadmapTasks.length} {copy.complete}</p></button><button onClick={() => setCurrentStage(7)} className="punch-card punch-card-compact rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 text-left hover:border-zinc-600"><div className="flex items-center justify-between"><span className="text-xs font-mono text-zinc-400">{copy.next}</span><Target className="h-5 w-5 text-amber-400" /></div><div className="mt-5 text-sm font-semibold text-zinc-100">{nextTask?.title || copy.allDone}</div><p className="mt-2 text-xs text-zinc-400">{nextTask?.dueLabel || copy.results}</p></button><button onClick={() => setCurrentStage(4)} className="punch-card punch-card-compact rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 text-left hover:border-zinc-600"><div className="flex items-center justify-between"><span className="text-xs font-mono text-zinc-400">{copy.programmes}</span><BookOpen className="h-5 w-5 text-sky-400" /></div><div className="mt-5 text-3xl font-bold">{recommendations.length}</div><p className="mt-1 text-xs text-zinc-400">{copy.variants}</p></button></section>
    <DiscoverySpotlight />
    <section className="grid gap-5 lg:grid-cols-[1.3fr_0.7fr]"><div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 sm:p-6"><div className="flex items-center justify-between"><div><div className="text-xs font-mono text-zinc-400">{copy.fitting}</div><h2 className="mt-1 text-xl font-bold">{copy.continue}</h2></div><button onClick={() => setCurrentStage(4)} className="text-xs text-emerald-400 hover:text-emerald-300">{copy.allOptions}</button></div><div className="mt-5 space-y-2">{topPrograms.map(rec => <button key={rec.university.id} onClick={() => setCurrentStage(4)} className="flex w-full items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/60 p-3 text-left hover:border-zinc-600"><div><div className="text-sm font-semibold text-zinc-100">{rec.university.name}</div><div className="mt-0.5 text-xs text-zinc-400">{rec.university.programName}</div></div><span className="text-[11px] text-zinc-400">{copy.chance[rec.chanceCategory]}</span></button>)}</div></div><div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 sm:p-6"><CalendarDays className="h-6 w-6 text-emerald-400"/><h2 className="mt-4 text-xl font-bold">{copy.manage}</h2><p className="mt-2 text-sm leading-relaxed text-zinc-400">{copy.manageText}</p><button onClick={() => setCurrentStage(6)} className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-emerald-400">{copy.openPlan} <ArrowRight className="h-4 w-4" /></button></div></section>
    <section className="grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
      <article className="relative overflow-hidden rounded-2xl border border-emerald-900/70 bg-[radial-gradient(circle_at_90%_15%,rgba(16,185,129,.15),transparent_35%),rgba(24,24,27,.5)] p-5 sm:p-6">
        <div className="relative max-w-xl"><div className="flex items-center gap-2 text-xs font-mono text-emerald-400"><Building2 className="h-4 w-4" />{copy.campusCode}</div><h2 className="mt-3 text-xl font-bold text-zinc-100">{copy.campusTitle}</h2><p className="mt-2 text-sm leading-relaxed text-zinc-400">{copy.campusText}</p><div className="mt-5 grid gap-2 text-[11px] text-zinc-400 sm:grid-cols-3"><span className="rounded-lg border border-zinc-800 bg-zinc-950/40 px-2 py-2">{copy.sourcePhoto}</span><span className="rounded-lg border border-zinc-800 bg-zinc-950/40 px-2 py-2">{copy.licensed}</span><span className="rounded-lg border border-zinc-800 bg-zinc-950/40 px-2 py-2">{copy.compareCampuses}</span></div><button onClick={() => setCampusExplorerOpen(true)} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-zinc-100 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-white">{copy.exploreCampus} <ArrowRight className="h-4 w-4" /></button></div>
      </article>
      <article className="rounded-2xl border border-zinc-800 bg-zinc-900/30 p-5"><div className="flex items-start gap-3"><Sparkles className="mt-0.5 h-5 w-5 text-emerald-400"/><div><div className="font-semibold">{copy.tools}</div><p className="mt-1 text-sm text-zinc-400">{copy.toolsText}</p><button onClick={() => window.dispatchEvent(new Event('open-account-hub'))} className="mt-3 text-sm font-semibold text-emerald-400">{copy.openAccount}</button></div></div></article>
    </section>
  </div>;
};
