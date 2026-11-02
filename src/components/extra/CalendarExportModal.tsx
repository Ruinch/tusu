import React from 'react';
import { useApp } from '../../context/AppContext';
import { exportTasksToICalendar } from '../../utils/icsExport';
import { useLanguage } from '../../context/LanguageContext';
import { useModalAccessibility } from '../../hooks/useModalAccessibility';
import {
  X,
  Calendar,
  Download,
  Clock,
  Smartphone
} from 'lucide-react';

export const CalendarExportModal: React.FC = () => {
  const { language } = useLanguage();
  const copy = language === 'kk' ? {
    title: 'Жоспар күнтізбесі', subtitle: 'Жеке кестені iCal / Google Calendar форматына экспорттау', count: (value: number) => `${value} бақылау нүктесі бір файлда`, includes: 'Жеке жоспар күндері және тек дереккөзбен расталған университет дедлайндары кіреді.', download: '.ICS жүктеу', guide: 'Синхрондау нұсқаулығы:', apple: 'Жүктелген .ics файлын ашып, «Барлығын қосу» түймесін басыңыз.', google: 'Google Calendar параметрлері → «Импорт және экспорт» → Файлды жүктеу.', events: 'Оқиғалар тізімі:', planning: 'Жоспарлы', verified: 'Расталған дедлайн', close: 'Жабу', closeLabel: 'Күнтізбе терезесін жабу',
  } : language === 'en' ? {
    title: 'Milestone calendar', subtitle: 'Export your personalised schedule to iCal / Google Calendar', count: (value: number) => `${value} milestones in one file`, includes: 'Includes personal planning dates and only source-checked university deadlines.', download: 'Download .ICS', guide: 'How to sync:', apple: 'Open the downloaded .ics file and choose “Add All”.', google: 'Google Calendar settings → “Import & export” → Upload a file.', events: 'Event list:', planning: 'Planning', verified: 'Verified deadline', close: 'Close', closeLabel: 'Close calendar window',
  } : {
    title: 'Календарь контрольных точек', subtitle: 'Экспорт персонального расписания в iCal / Google Calendar', count: (value: number) => `${value} контрольных точек в одном файле`, includes: 'Включает личные плановые даты и только проверенные дедлайны вузов.', download: 'Скачать .ICS', guide: 'Инструкция по синхронизации:', apple: 'Откройте скачанный файл .ics и нажмите «Добавить все».', google: 'Настройки Google Календаря → «Импорт и экспорт» → Загрузить файл.', events: 'Список событий:', planning: 'Плановая', verified: 'Проверенный дедлайн', close: 'Закрыть', closeLabel: 'Закрыть окно календаря',
  };
  const {
    isCalendarModalOpen,
    setIsCalendarModalOpen,
    roadmapTasks,
    profile
  } = useApp();

  useModalAccessibility(isCalendarModalOpen, () => setIsCalendarModalOpen(false));

  if (!isCalendarModalOpen) return null;

  const handleDownload = () => {
    exportTasksToICalendar(roadmapTasks, profile.name, language);
  };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="calendar-export-title" className="tool-modal calendar-modal mobile-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm " onMouseDown={event => { if (event.target === event.currentTarget) setIsCalendarModalOpen(false); }}>
      <div className="mobile-modal-panel mobile-modal-panel--compact bg-zinc-900 border border-zinc-700 rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-zinc-800 flex shrink-0 items-start justify-between gap-3 bg-zinc-950/60">
          <div className="flex items-center gap-3">
            <Calendar className="w-5 h-5 text-zinc-300" />
            <div>
              <h3 id="calendar-export-title" className="text-base font-semibold text-white">{copy.title}</h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                {copy.subtitle}
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsCalendarModalOpen(false)}
            aria-label={copy.closeLabel}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="mobile-modal-scroll min-h-0 p-5 overflow-y-auto overscroll-contain space-y-5 text-sm text-zinc-300">
          {/* Action Box */}
          <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 flex flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="font-semibold text-zinc-100">
                {copy.count(roadmapTasks.length)}
              </div>
              <p className="text-zinc-400 text-xs mt-0.5">
                {copy.includes}
              </p>
            </div>

            <button
              onClick={handleDownload}
              className="px-4 py-3 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 font-semibold text-xs flex w-full items-center justify-center gap-2 shadow-sm transition-colors shrink-0 cursor-pointer sm:w-auto"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{copy.download}</span>
            </button>
          </div>

          {/* Guide */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-sans text-xs normal-case tracking-normal text-zinc-400">
              <Smartphone className="w-3.5 h-3.5" />
              <span>{copy.guide}</span>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-zinc-950/60 border border-zinc-800/80 space-y-1">
                <div className="font-semibold text-zinc-200">Apple Calendar / iOS:</div>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {copy.apple}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-zinc-950/60 border border-zinc-800/80 space-y-1">
                <div className="font-semibold text-zinc-200">Google Calendar:</div>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {copy.google}
                </p>
              </div>
            </div>
          </div>

          {/* List */}
          <div className="space-y-2">
            <div className="font-sans text-xs normal-case tracking-normal text-zinc-400">
              {copy.events}
            </div>
            <div className="space-y-2 sm:max-h-48 sm:overflow-y-auto sm:pr-1">
              {roadmapTasks.map((t) => (
                <div
                  key={t.id}
                  className="p-3 rounded-lg bg-zinc-950/50 border border-zinc-800/80 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 truncate">
                    <Clock className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                    <span className="truncate text-zinc-200">{t.title}</span>
                  </div>
                  <span className="font-sans text-xs text-zinc-400 shrink-0">
                    {t.dateKind === 'source_deadline' ? copy.verified : copy.planning} · {t.dueLabel}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-zinc-800 bg-zinc-950/80 flex justify-end">
          <button
            onClick={() => setIsCalendarModalOpen(false)}
            className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium transition-colors cursor-pointer"
          >
            {copy.close}
          </button>
        </div>
      </div>
    </div>
  );
};
