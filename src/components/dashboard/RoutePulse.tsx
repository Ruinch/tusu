import React, { useId } from 'react';
import {
  Activity,
  ArrowUpRight,
  Building2,
  Crosshair,
  ListChecks,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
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

interface RoutePulseNode {
  stage: StageNumber;
  label: string;
  value: string;
  detail: string;
  badge?: string;
  Icon: LucideIcon;
  emphasis?: boolean;
}

const ROUTE_PULSE_COPY = {
  ru: {
    title: 'Пульс маршрута',
    hint: 'Открой нужный этап',
    profile: 'Профиль',
    readiness: 'готовность по правилам',
    options: 'Варианты',
    found: 'подобрано',
    compared: (count: number) => `${count} в сравнении`,
    plan: 'План',
    completed: (done: number, total: number) => `${done} из ${total} задач закрыто`,
    noPlan: 'задачи появятся после выбора',
    focus: 'Фокус',
    start: 'Начать',
    done: 'Готово',
    noFocus: 'сначала собери план',
    allDone: 'все задачи маршрута закрыты',
  },
  kk: {
    title: 'Бағыт пульсі',
    hint: 'Қажетті бөлімді ашыңыз',
    profile: 'Профиль',
    readiness: 'ереже бойынша дайындық',
    options: 'Нұсқалар',
    found: 'табылды',
    compared: (count: number) => `${count} салыстыруда`,
    plan: 'Жоспар',
    completed: (done: number, total: number) => `${done} / ${total} міндет орындалды`,
    noPlan: 'міндеттер таңдаудан кейін пайда болады',
    focus: 'Фокус',
    start: 'Бастау',
    done: 'Дайын',
    noFocus: 'алдымен жоспарды құрыңыз',
    allDone: 'бағыттағы барлық міндет орындалды',
  },
  en: {
    title: 'Route pulse',
    hint: 'Open any part of your route',
    profile: 'Profile',
    readiness: 'rules-based readiness',
    options: 'Options',
    found: 'matched',
    compared: (count: number) => `${count} in comparison`,
    plan: 'Plan',
    completed: (done: number, total: number) => `${done} of ${total} tasks complete`,
    noPlan: 'tasks appear after you choose',
    focus: 'Focus',
    start: 'Start',
    done: 'Done',
    noFocus: 'build your plan first',
    allDone: 'every route task is complete',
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
  const copy = ROUTE_PULSE_COPY[language];
  const titleId = useId();
  const hasTasks = totalTasks > 0;

  const nodes: RoutePulseNode[] = [
    {
      stage: 2,
      label: copy.profile,
      value: `${readinessScore}/100`,
      detail: copy.readiness,
      Icon: UserRound,
    },
    {
      stage: 4,
      label: copy.options,
      value: String(optionCount),
      detail: copy.found,
      badge: comparedCount > 0 ? copy.compared(comparedCount) : undefined,
      Icon: Building2,
    },
    {
      stage: 6,
      label: copy.plan,
      value: `${progressPercentage}%`,
      detail: hasTasks ? copy.completed(completedTasks, totalTasks) : copy.noPlan,
      Icon: ListChecks,
    },
    {
      stage: 7,
      label: copy.focus,
      value: nextTask?.dueLabel ?? (hasTasks ? copy.done : copy.start),
      detail: nextTask?.title ?? (hasTasks ? copy.allDone : copy.noFocus),
      Icon: Crosshair,
      emphasis: Boolean(nextTask),
    },
  ];

  return (
    <section className="route-pulse" aria-labelledby={titleId}>
      <header className="route-pulse__header">
        <span className="route-pulse__mark" aria-hidden="true"><Activity /></span>
        <div>
          <h2 id={titleId}>{copy.title}</h2>
          <p>{copy.hint}</p>
        </div>
      </header>

      <div className="route-pulse__grid">
        <span className="route-pulse__signal" aria-hidden="true" />
        {nodes.map(({ stage, label, value, detail, badge, Icon, emphasis }) => (
          <button
            key={stage}
            type="button"
            onClick={() => onNavigate(stage)}
            className={`route-pulse__node${emphasis ? ' route-pulse__node--emphasis' : ''}`}
            aria-label={`${label}. ${value}. ${detail}${badge ? `. ${badge}` : ''}`}
          >
            <span className="route-pulse__node-topline">
              <span className="route-pulse__node-label"><Icon aria-hidden="true" />{label}</span>
              <ArrowUpRight className="route-pulse__arrow" aria-hidden="true" />
            </span>
            <span className="route-pulse__metric-row">
              <strong>{value}</strong>
              {badge && <span className="route-pulse__badge">{badge}</span>}
            </span>
            <span className="route-pulse__detail" title={detail}>{detail}</span>
          </button>
        ))}
      </div>
    </section>
  );
};
