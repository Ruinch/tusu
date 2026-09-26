import type { AppLanguage } from '../i18n/messages';
import type { RoadmapTask, UserRoadmapTask, UserRoadmapTaskInput } from '../types';
import { formatDate } from '../i18n/localizedData';

export const MAX_USER_ROADMAP_TASKS = 40;

const categories = new Set<RoadmapTask['category']>(['exams', 'documents', 'finance', 'activities']);
const priorities = new Set<RoadmapTask['priority']>(['critical', 'important', 'recommended']);
const taskIdPattern = /^user-roadmap-[a-z0-9-]{8,90}$/i;

const isRecord = (value: unknown): value is Record<string, unknown> => (
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)
);

export function isStrictRoadmapDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  if (year < 2020 || year > 2045) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
}

const cleanText = (value: unknown, max: number) => (
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : ''
);

export function normalizeUserRoadmapTaskInput(value: unknown): UserRoadmapTaskInput | null {
  if (!isRecord(value)) return null;
  const title = cleanText(value.title, 120);
  const description = cleanText(value.description, 600);
  if (!title || !isStrictRoadmapDate(value.dueDate)) return null;
  if (!categories.has(value.category as RoadmapTask['category'])) return null;
  if (!priorities.has(value.priority as RoadmapTask['priority'])) return null;
  return {
    title,
    description,
    dueDate: value.dueDate,
    category: value.category as RoadmapTask['category'],
    priority: value.priority as RoadmapTask['priority'],
  };
}

export function sanitizeUserRoadmapTasks(value: unknown): UserRoadmapTask[] {
  if (!Array.isArray(value)) return [];
  const result: UserRoadmapTask[] = [];
  const seen = new Set<string>();
  for (const item of value.slice(0, MAX_USER_ROADMAP_TASKS * 2)) {
    if (!isRecord(item) || typeof item.id !== 'string' || !taskIdPattern.test(item.id) || seen.has(item.id)) continue;
    const input = normalizeUserRoadmapTaskInput(item);
    if (!input) continue;
    const createdAt = typeof item.createdAt === 'string' && Number.isFinite(Date.parse(item.createdAt))
      ? new Date(item.createdAt).toISOString()
      : new Date().toISOString();
    const updatedAt = typeof item.updatedAt === 'string' && Number.isFinite(Date.parse(item.updatedAt))
      ? new Date(item.updatedAt).toISOString()
      : createdAt;
    result.push({ id: item.id, ...input, createdAt, updatedAt });
    seen.add(item.id);
    if (result.length >= MAX_USER_ROADMAP_TASKS) break;
  }
  return result;
}

export function sanitizeCompletedTaskIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((item): item is string => (
    typeof item === 'string' && /^[a-z0-9-]{1,160}$/i.test(item)
  )))].slice(0, 200);
}

export function createUserRoadmapTaskId() {
  const randomPart = globalThis.crypto?.randomUUID?.()
    ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  return `user-roadmap-${randomPart}`;
}

export function roadmapQuarterFromDate(date: string): RoadmapTask['quarter'] {
  const month = Number(date.slice(5, 7));
  if (month >= 9 && month <= 11) return 'Q1';
  if (month === 12 || month <= 2) return 'Q2';
  if (month <= 5) return 'Q3';
  return 'Q4';
}

export function userTaskQuarterTitle(date: string, language: AppLanguage) {
  const year = Number(date.slice(0, 4));
  const labels = {
    ru: { Q1: `Сентябрь — ноябрь ${year}`, Q2: `Декабрь — февраль`, Q3: `Март — май ${year}`, Q4: `Июнь — август ${year}` },
    kk: { Q1: `${year} қыркүйек — қараша`, Q2: `Желтоқсан — ақпан`, Q3: `${year} наурыз — мамыр`, Q4: `${year} маусым — тамыз` },
    en: { Q1: `September — November ${year}`, Q2: 'December — February', Q3: `March — May ${year}`, Q4: `June — August ${year}` },
  } as const;
  return labels[language][roadmapQuarterFromDate(date)];
}

export function userTaskToRoadmapTask(task: UserRoadmapTask, language: AppLanguage): RoadmapTask {
  const quarter = roadmapQuarterFromDate(task.dueDate);
  return {
    ...task,
    quarter,
    quarterTitle: userTaskQuarterTitle(task.dueDate, language),
    dueLabel: formatDate(task.dueDate, language),
    dateKind: 'planning_target',
    origin: 'user',
    isEditable: true,
    isCompleted: false,
  };
}
