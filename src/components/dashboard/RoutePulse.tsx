import React, { useId } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { AppLanguage } from '../../context/LanguageContext';
import type { StageNumber } from '../../context/AppContext';
import type { RoadmapTask } from '../../types';

interface RoutePulseProps {
  language: AppLanguage;
  readinessScore: number;
  optionCount: number;
  comparedCount: number;
  progressPercentage: number;
  completedTasks: number;
  totalTasks: number;
  nextTask?: Pick<RoadmapTask, 'title' | 'dueLabel'>;
  onNavigate: (stage: StageNumber) => void;
}

interface RouteSummaryItem {
  stage: StageNumber;
  label: string;
  value: string;
  detail: string;
  isDate?: boolean;
}

const ROUTE_SUMMARY_COPY = {
  ru: {
    title: 'Состояние маршрута', hint: 'Открой этап, чтобы продолжить',
    profile: 'Профиль', readiness: 'готовность по правилам',
    options: 'Варианты', found: 'подобрано', compared: (count: number) => `${count} в сравнении`,
    plan: 'План', completed: (done: number, total: number) => `${done} из ${total} задач выполнено`, noPlan: 'после выбора программ',
    focus: 'Ближайший срок', start: 'Не выбран', done: 'Всё выполнено', noFocus: 'сначала собери план', allDone: 'все задачи маршрута закрыты',
  },
  kk: {
    title: 'Маршрут жағдайы', hint: 'Жалғастыру үшін бөлімді ашыңыз',
    profile: 'Профиль', readiness: 'ереже бойынша дайындық',
    options: 'Нұсқалар', found: 'табылды', compared: (count: number) => `${count} салыстыруда`,
    plan: 'Жоспар', completed: (done: number, total: number) => `${done} / ${total} міндет орындалды`, noPlan: 'бағдарлама таңдағаннан кейін',
    focus: 'Келесі мерзім', start: 'Таңдалмаған', done: 'Барлығы дайын', noFocus: 'алдымен жоспарды құрыңыз', allDone: 'бағыттағы барлық міндет орындалды',
  },
  en: {
    title: 'Route overview', hint: 'Open a stage to continue',
    profile: 'Profile', readiness: 'rules-based readiness',
    options: 'Options', found: 'matched', compared: (count: number) => `${count} in comparison`,
    plan: 'Plan', completed: (done: number, total: number) => `${done} of ${total} tasks complete`, noPlan: 'after you choose programmes',
    focus: 'Next due date', start: 'Not set', done: 'All complete', noFocus: 'build your plan first', allDone: 'every route task is complete',
  },
} as const;

export const RoutePulse: React.FC<RoutePulseProps> = ({
  language,
  readinessScore,
  optionCount,
  comparedCount,
  progressPercentage,
  completedTasks,
  totalTasks,
  nextTask,
  onNavigate,
}) => {
  const copy = ROUTE_SUMMARY_COPY[language];
  const titleId = useId();
  const hasTasks = totalTasks > 0;
  const items: RouteSummaryItem[] = [
    { stage: 2, label: copy.profile, value: `${readinessScore}/100`, detail: copy.readiness },
    { stage: 4, label: copy.options, value: String(optionCount), detail: comparedCount > 0 ? `${copy.found} · ${copy.compared(comparedCount)}` : copy.found },
    { stage: 6, label: copy.plan, value: `${progressPercentage}%`, detail: hasTasks ? copy.completed(completedTasks, totalTasks) : copy.noPlan },
    { stage: 7, label: copy.focus, value: nextTask?.dueLabel ?? (hasTasks ? copy.done : copy.start), detail: nextTask?.title ?? (hasTasks ? copy.allDone : copy.noFocus), isDate: true },
  ];

  return (
    <section className="route-summary" aria-labelledby={titleId}>
      <header className="route-summary__header">
        <h2 id={titleId}>{copy.title}</h2>
        <p>{copy.hint}</p>
      </header>
      <div className="route-summary__items">
        {items.map(({ stage, label, value, detail, isDate }) => (
          <button
            key={stage}
            type="button"
            onClick={() => onNavigate(stage)}
            className={`route-summary__item${isDate ? ' route-summary__item--date' : ''}`}
            aria-label={`${label}: ${value}, ${detail}`}
          >
            <span className="route-summary__label">{label}<ArrowUpRight aria-hidden="true" /></span>
            <strong className={`route-summary__value${stage === 6 ? ' route-summary__value--progress' : ''}`}>{value}</strong>
            <span className="route-summary__detail">{detail}</span>
          </button>
        ))}
      </div>
    </section>
  );
};
