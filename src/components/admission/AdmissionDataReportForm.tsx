import React, { useEffect, useId, useMemo, useState } from 'react';
import { CircleAlert, LoaderCircle, Send, X } from 'lucide-react';
import type { AppLanguage } from '../../context/LanguageContext';
import {
  ADMISSION_REGISTRY_FIELDS,
  isAdmissionRegistryUuid,
  submitAdmissionDataReport,
} from '../../lib/admissionRegistry';
import {
  getActiveSession,
  getStoredSession,
  isSupabaseConfigured,
} from '../../lib/supabase';
import type {
  AdmissionDataField,
  AdmissionSourceRegistryRecord,
} from '../../types/admissionSourceRegistry';

type SubmissionState = 'idle' | 'submitting' | 'success' | 'unavailable' | 'error';

const SUPPORT_EMAIL = (() => {
  const configured = String(import.meta.env.VITE_TYSU_SUPPORT_EMAIL ?? '').trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(configured) ? configured : null;
})();
const SUPPORT_TELEGRAM_URL = 'https://t.me/Chach_ruina';

const COPY = {
  ru: {
    formTitle: 'Сообщить о неточности',
    formHint: 'Укажите поле и опишите, что нужно перепроверить.',
    fieldLabel: 'Поле данных',
    messageLabel: 'Что неверно или изменилось?',
    messagePlaceholder: 'Например: на официальной странице указан другой срок подачи…',
    send: 'Отправить на проверку',
    sending: 'Отправляем…',
    close: 'Закрыть форму',
    success: 'Сообщение получено и сохранено для проверки.',
    unavailable: 'Вход в аккаунт нужен для сохранения сообщения в системе. Можно передать те же сведения через поддержку.',
    failed: 'Не удалось сохранить сообщение. Оно не было отмечено как отправленное - используйте поддержку или попробуйте ещё раз.',
    email: 'Открыть email',
    telegram: 'Открыть Telegram',
    subject: (institution: string) => `Неточность в данных о поступлении - ${institution}`,
    fallbackIntro: 'Здравствуйте. Я заметил(а) возможную неточность в данных TYSU.',
    fieldNames: {
      tuition: 'Стоимость', admission_requirements: 'Требования', language_requirements: 'Язык', deadlines: 'Дедлайн', scholarships: 'Стипендии', living_costs: 'Проживание',
    },
    university: 'Вуз', programme: 'Программа', source: 'Источник', details: 'Что нужно проверить',
  },
  kk: {
    formTitle: 'Қате ақпаратты хабарлау',
    formHint: 'Өрісті таңдап, нені қайта тексеру керегін жазыңыз.',
    fieldLabel: 'Дерек өрісі',
    messageLabel: 'Не дұрыс емес немесе не өзгерді?',
    messagePlaceholder: 'Мысалы: ресми бетте басқа өтінім беру мерзімі көрсетілген…',
    send: 'Тексеруге жіберу',
    sending: 'Жіберілуде…',
    close: 'Пішінді жабу',
    success: 'Хабарлама алынды және тексеру үшін сақталды.',
    unavailable: 'Хабарламаны жүйеде сақтау үшін аккаунтқа кіру қажет. Осы мәліметті қолдау қызметіне де жіберуге болады.',
    failed: 'Хабарламаны сақтау мүмкін болмады. Ол жіберілді деп белгіленген жоқ - қолдау қызметін пайдаланыңыз немесе қайталап көріңіз.',
    email: 'Email ашу',
    telegram: 'Telegram ашу',
    subject: (institution: string) => `Қабылдау деректеріндегі қате - ${institution}`,
    fallbackIntro: 'Сәлеметсіз бе. TYSU деректерінде ықтимал қате байқадым.',
    fieldNames: {
      tuition: 'Оқу ақысы', admission_requirements: 'Талаптар', language_requirements: 'Тіл', deadlines: 'Мерзім', scholarships: 'Шәкіртақы', living_costs: 'Тұру',
    },
    university: 'ЖОО', programme: 'Бағдарлама', source: 'Дереккөз', details: 'Нені тексеру керек',
  },
  en: {
    formTitle: 'Report incorrect information',
    formHint: 'Choose a field and explain what should be checked.',
    fieldLabel: 'Data field',
    messageLabel: 'What is incorrect or has changed?',
    messagePlaceholder: 'For example: the official page lists a different application deadline…',
    send: 'Send for review',
    sending: 'Sending…',
    close: 'Close report form',
    success: 'Your report was received and saved for review.',
    unavailable: 'Sign in to save a report in the review system. You can send the same details to support instead.',
    failed: 'The report could not be saved. It was not marked as sent - use support or try again.',
    email: 'Open email',
    telegram: 'Open Telegram',
    subject: (institution: string) => `Incorrect admission data - ${institution}`,
    fallbackIntro: 'Hello. I noticed a possible error in TYSU admission data.',
    fieldNames: {
      tuition: 'Tuition', admission_requirements: 'Requirements', language_requirements: 'Language', deadlines: 'Deadline', scholarships: 'Scholarships', living_costs: 'Living costs',
    },
    university: 'University', programme: 'Programme', source: 'Source', details: 'What should be checked',
  },
} as const;

type Props = {
  language: AppLanguage;
  record: AdmissionSourceRegistryRecord;
  institutionName: string;
  programmeName: string;
  triggerLabel: string;
  triggerClassName?: string;
};

function hasReportSession() {
  return isSupabaseConfigured && Boolean(getStoredSession()?.access_token);
}

export const AdmissionDataReportForm: React.FC<Props> = ({
  language,
  record,
  institutionName,
  programmeName,
  triggerLabel,
  triggerClassName,
}) => {
  const copy = COPY[language];
  const id = useId();
  const [open, setOpen] = useState(false);
  const [field, setField] = useState<AdmissionDataField>('deadlines');
  const [message, setMessage] = useState('');
  const [canSubmit, setCanSubmit] = useState(hasReportSession);
  const [submission, setSubmission] = useState<SubmissionState>('idle');

  useEffect(() => {
    const updateSession = () => {
      const available = hasReportSession();
      setCanSubmit(available);
      setSubmission(current => current === 'unavailable' && available ? 'idle' : current);
    };
    window.addEventListener('tysu-auth-changed', updateSession);
    return () => window.removeEventListener('tysu-auth-changed', updateSession);
  }, []);

  const fallbackBody = useMemo(() => [
    copy.fallbackIntro,
    '',
    `${copy.university}: ${institutionName}`,
    `${copy.programme}: ${programmeName}`,
    `${copy.fieldLabel}: ${copy.fieldNames[field]}`,
    `${copy.source}: ${record.source.url}`,
    '',
    `${copy.details}:`,
    message.trim(),
  ].join('\n'), [copy, field, institutionName, message, programmeName, record.source.url]);
  const emailHref = SUPPORT_EMAIL
    ? `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(copy.subject(institutionName))}&body=${encodeURIComponent(fallbackBody)}`
    : null;
  const telegramHref = `${SUPPORT_TELEGRAM_URL}?text=${encodeURIComponent(fallbackBody)}`;
  const showFallback = !canSubmit || submission === 'unavailable' || submission === 'error';

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (message.trim().length < 10 || submission === 'submitting') return;
    setSubmission('submitting');
    try {
      const session = await getActiveSession();
      if (!session || !isSupabaseConfigured) {
        setCanSubmit(false);
        setSubmission('unavailable');
        return;
      }
      await submitAdmissionDataReport({
        registryId: isAdmissionRegistryUuid(record.id) ? record.id : null,
        programmeId: record.programmeId,
        field,
        message,
        sourceUrl: record.source.url,
      }, session);
      setSubmission('success');
      setMessage('');
    } catch {
      setSubmission('error');
    }
  };

  return <>
    <button
      type="button"
      className={triggerClassName}
      aria-expanded={open}
      aria-controls={`${id}-panel`}
      onClick={() => {
        setOpen(current => !current);
        setSubmission(current => current === 'success' ? 'idle' : current);
      }}
    >
      {triggerLabel}
    </button>

    {open && (
      <form
        id={`${id}-panel`}
        onSubmit={handleSubmit}
        className="admission-report-form col-span-full mt-2 w-full rounded-xl border border-slate-200 bg-white/95 p-4 text-left text-slate-900 shadow-sm dark:border-zinc-700 dark:bg-zinc-950/95 dark:text-zinc-100"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h4 className="text-sm font-semibold text-balance">{copy.formTitle}</h4>
            <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-zinc-400">{copy.formHint}</p>
          </div>
          <button
            type="button"
            aria-label={copy.close}
            onClick={() => setOpen(false)}
            className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 grid gap-3">
          <label htmlFor={`${id}-field`} className="grid gap-2 text-xs font-medium">
            <span>{copy.fieldLabel}</span>
            <select
              id={`${id}-field`}
              value={field}
              onChange={event => setField(event.target.value as AdmissionDataField)}
              className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            >
              {ADMISSION_REGISTRY_FIELDS.map(name => (
                <option key={name} value={name}>{copy.fieldNames[name]}</option>
              ))}
            </select>
          </label>

          <label htmlFor={`${id}-message`} className="grid gap-2 text-xs font-medium">
            <span>{copy.messageLabel}</span>
            <textarea
              id={`${id}-message`}
              value={message}
              onChange={event => {
                setMessage(event.target.value);
                if (submission === 'error' || submission === 'unavailable') setSubmission('idle');
              }}
              minLength={10}
              maxLength={2_000}
              required
              rows={3}
              placeholder={copy.messagePlaceholder}
              className="min-h-24 resize-y rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm leading-5 text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
            />
          </label>
        </div>

        {canSubmit && submission !== 'success' && (
          <button
            type="submit"
            disabled={submission === 'submitting' || message.trim().length < 10}
            className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition-[background-color,color,transform] hover:bg-blue-500 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            {submission === 'submitting'
              ? <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />
              : <Send aria-hidden="true" className="h-4 w-4" />}
            {submission === 'submitting' ? copy.sending : copy.send}
          </button>
        )}

        <div aria-live="polite" className="mt-3">
          {submission === 'success' && (
            <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-xs leading-5 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
              {copy.success}
            </p>
          )}
          {showFallback && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/30 dark:text-amber-200">
              <p role={submission === 'error' ? 'alert' : 'status'} className="flex items-start gap-2">
                <CircleAlert aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{submission === 'error' ? copy.failed : copy.unavailable}</span>
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {emailHref && (
                  <a className="inline-flex min-h-11 items-center rounded-lg border border-current px-3 font-semibold" href={emailHref}>
                    {copy.email}
                  </a>
                )}
                <a className="inline-flex min-h-11 items-center rounded-lg border border-current px-3 font-semibold" href={telegramHref} target="_blank" rel="noreferrer">
                  {copy.telegram}
                </a>
              </div>
            </div>
          )}
        </div>
      </form>
    )}
  </>;
};
