import type { RoadmapTask } from '../types/index.js';
import type { AppLanguage } from '../context/LanguageContext';

/**
 * Создание и скачивание .ics файла для добавления дедлайнов в календарь
 */
export function exportTasksToICalendar(tasks: RoadmapTask[], studentName = '', language: AppLanguage = 'ru') {
  const copy = language === 'kk'
    ? { applicant: 'Талапкер', prefix: 'Оқуға түсу', priority: 'Басымдық', dateType: 'Күн түрі', planning: 'Жеке жоспарлы күн', verified: 'Дереккөзбен расталған дедлайн', calendar: 'Оқуға түсу жолы', product: 'Жеке оқуға түсу жоспары', priorities: { critical: 'Шұғыл', important: 'Маңызды', recommended: 'Ұсынылған' } }
    : language === 'en'
      ? { applicant: 'Applicant', prefix: 'Admissions', priority: 'Priority', dateType: 'Date type', planning: 'Personal planning date', verified: 'Source-checked deadline', calendar: 'Admissions roadmap', product: 'Personal Admissions Roadmap', priorities: { critical: 'Critical', important: 'Important', recommended: 'Recommended' } }
      : { applicant: 'Абитуриент', prefix: 'Поступление', priority: 'Приоритет', dateType: 'Тип даты', planning: 'Личная плановая дата', verified: 'Проверенный по источнику дедлайн', calendar: 'Маршрут поступления', product: 'Персональный план поступления', priorities: { critical: 'Критический', important: 'Важный', recommended: 'Рекомендованный' } };
  const displayName = studentName.trim() || copy.applicant;
  const exportedAt = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const events = tasks.map((task) => {
    // Форматирование даты в формат YYYYMMDD
    const cleanDate = task.dueDate.replace(/-/g, '');
    const endDate = nextDate(cleanDate);
    const uid = `tysu-${task.id}-${cleanDate}@tysu.ai`;

    return [
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${exportedAt}`,
      `DTSTART;VALUE=DATE:${cleanDate}`,
      `DTEND;VALUE=DATE:${endDate}`,
      `SUMMARY:${escapeIcsText(`[${copy.prefix}] ${task.title}`)}`,
      `DESCRIPTION:${escapeIcsText(`${task.description}\n${copy.dateType}: ${task.dateKind === 'source_deadline' ? copy.verified : copy.planning}\n${copy.priority}: ${copy.priorities[task.priority]}`)}`,
      `STATUS:${task.isCompleted ? 'COMPLETED' : task.dateKind === 'source_deadline' ? 'CONFIRMED' : 'TENTATIVE'}`,
      'END:VEVENT'
    ].join('\r\n');
  }).join('\r\n');

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//TYSU.AI//${copy.product}//${language.toUpperCase()}`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(`${copy.calendar} — ${displayName}`)}`,
    'X-WR-TIMEZONE:Asia/Almaty',
    events,
    'END:VCALENDAR'
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `tysu-ai-roadmap-${cleanFilename(displayName)}.ics`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function nextDate(date: string): string {
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(4, 6)) - 1;
  const day = Number(date.slice(6, 8));
  const next = new Date(Date.UTC(year, month, day + 1));
  return next.toISOString().slice(0, 10).replace(/-/g, '');
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function cleanFilename(str: string): string {
  return str.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
}
