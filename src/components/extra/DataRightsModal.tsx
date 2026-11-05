import { useEffect, useRef, useState } from 'react';
import { Cloud, Download, HardDrive, LogIn, RefreshCw, ShieldCheck, Trash2, X } from 'lucide-react';
import { useLanguage, type AppLanguage } from '../../context/LanguageContext';
import { useModalAccessibility } from '../../hooks/useModalAccessibility';
import { getActiveSession, getStoredSession } from '../../lib/supabase';
import { buildLocalDataExport, clearLocalTysuData, sanitizeDataRightsExport } from '../../utils/dataRights';
import './DataRightsModal.css';

const COPY = {
  ru: {
    title: 'Мои данные', intro: 'Получите копию сохранённых данных или отправьте заявку на удаление аккаунта. Новое согласие для этого не требуется.', close: 'Закрыть управление данными',
    local: 'На этом устройстве', localText: 'Файл включает сохранённую анкету, портфолио, результаты тестов и настройки этого браузера. Учётные данные и токены входа исключены.', localExport: 'Скачать локальную копию',
    fileHint: 'В файле могут быть ваши личные заметки. Сохраните его в безопасном месте.',
    clearTitle: 'Очистить этот браузер', clearText: 'Удалятся сохранённые данные TYSU и вход на этом устройстве. Страница перезагрузится. Облачный аккаунт и резервные копии этим не удаляются.', clearConfirm: 'Я хочу удалить локальные данные TYSU с этого устройства.', clearButton: 'Очистить локальные данные',
    cloud: 'Облачный аккаунт', cloudText: 'Копия включает данные аккаунта, маршрут, портфолио, отправленные исправления и заявки по данным. Пароль, токены и внутренние данные авторизации не включаются.', cloudExport: 'Скачать облачную копию',
    guest: 'Для доступа к облачным данным войдите в соответствующий аккаунт. Локальная копия доступна без входа.', login: 'Войти в аккаунт',
    deleteTitle: 'Заявка на удаление аккаунта', deleteText: 'Заявка поступит оператору для обработки. Принятая заявка ещё не означает, что данные уже удалены. Оператор уточнит объём удаления и применимые сроки хранения.',
    deleteConfirm: 'Я прошу удалить мой облачный аккаунт и связанные персональные данные.', deleteButton: 'Отправить заявку на удаление',
    status: 'Мои заявки', refresh: 'Проверить заявки', none: 'Заявок пока нет.', id: 'Номер заявки', sent: 'Заявка зарегистрирована. Сохраните её номер. Удаление ещё не выполнено.',
    states: { pending: 'Ожидает обработки', processing: 'В работе', completed: 'Обработка завершена', rejected: 'Отклонена' },
    busy: 'Выполняем запрос…', downloaded: 'Копия подготовлена для скачивания.', error: 'Не удалось выполнить действие. Повторите позже или свяжитесь с оператором.', unavailable: 'Облачный сервис запросов сейчас недоступен. Заявка не считается принятой. Используйте контакт оператора, если он указан ниже.', unauthorised: 'Сессия истекла или вход не выполнен. Войдите в аккаунт и повторите запрос.', limited: 'Слишком много запросов. Повторите примерно через минуту.', storageError: 'Браузер не разрешил доступ к хранилищу. Проверьте его настройки.', contact: 'Написать оператору по данным', contactMissing: 'Контакт оператора не настроен. Публичный запуск должен оставаться закрытым до его добавления.', contactSubject: 'TYSU: запрос по персональным данным', localOnly: 'Действия с локальными данными не отправляют их на сервер.',
  },
  kk: {
    title: 'Менің деректерім', intro: 'Сақталған деректердің көшірмесін алыңыз немесе аккаунтты жоюға өтінім беріңіз. Ол үшін жаңа келісім қажет емес.', close: 'Деректерді басқаруды жабу',
    local: 'Осы құрылғыда', localText: 'Файлға осы браузердегі сауалнама, портфолио, тест нәтижелері мен баптаулар кіреді. Кіру деректері мен токендер қосылмайды.', localExport: 'Жергілікті көшірмені жүктеу', fileHint: 'Файлда жеке жазбаларыңыз болуы мүмкін. Оны қауіпсіз жерде сақтаңыз.',
    clearTitle: 'Осы браузерді тазарту', clearText: 'Осы құрылғыдағы TYSU деректері мен кіру сессиясы өшіріледі. Бет қайта жүктеледі. Бұлттағы аккаунт пен резервтік көшірмелер жойылмайды.', clearConfirm: 'Осы құрылғыдағы жергілікті TYSU деректерін өшіргім келеді.', clearButton: 'Жергілікті деректерді өшіру',
    cloud: 'Бұлттағы аккаунт', cloudText: 'Көшірмеге аккаунт, маршрут, портфолио, жіберілген түзетулер және деректер бойынша өтінімдер кіреді. Құпиясөз, токендер мен ішкі авторизация ақпараты қосылмайды.', cloudExport: 'Бұлттағы көшірмені жүктеу', guest: 'Бұлттағы деректерге қол жеткізу үшін тиісті аккаунтқа кіріңіз. Жергілікті көшірме кірусіз қолжетімді.', login: 'Аккаунтқа кіру',
    deleteTitle: 'Аккаунтты жою өтінімі', deleteText: 'Өтінім операторға өңдеуге жіберіледі. Қабылданған өтінім деректер жойылды дегенді білдірмейді. Оператор жою көлемі мен тиісті сақтау мерзімдерін нақтылайды.', deleteConfirm: 'Бұлттағы аккаунтым мен онымен байланысты жеке деректерімді жоюды сұраймын.', deleteButton: 'Жою өтінімін жіберу',
    status: 'Менің өтінімдерім', refresh: 'Өтінімдерді тексеру', none: 'Әзірге өтінім жоқ.', id: 'Өтінім нөмірі', sent: 'Өтінім тіркелді. Оның нөмірін сақтаңыз. Жою әлі орындалған жоқ.', states: { pending: 'Өңдеуді күтуде', processing: 'Өңделуде', completed: 'Өңдеу аяқталды', rejected: 'Қабылданбады' },
    busy: 'Сұрау орындалуда…', downloaded: 'Көшірме жүктеуге дайын.', error: 'Әрекет орындалмады. Кейін қайталаңыз немесе операторға хабарласыңыз.', unavailable: 'Бұлттағы сұрау қызметі қазір қолжетімсіз. Өтінім қабылданған болып саналмайды. Төменде оператордың байланысы болса, соны пайдаланыңыз.', unauthorised: 'Сессия аяқталды немесе аккаунтқа кірмедіңіз. Кіріп, қайта сұраңыз.', limited: 'Сұрау тым көп. Шамамен бір минуттан кейін қайталаңыз.', storageError: 'Браузер сақтау орнына кіруге рұқсат бермеді. Баптауларын тексеріңіз.', contact: 'Деректер операторының поштасына жазу', contactMissing: 'Оператордың байланысы бапталмаған. Ол қосылғанға дейін жария іске қосу жабық болуы тиіс.', contactSubject: 'TYSU: жеке деректер бойынша сұрау', localOnly: 'Жергілікті әрекеттер деректерді серверге жібермейді.',
  },
  en: {
    title: 'My data', intro: 'Get a copy of saved data or request account deletion. You do not need to accept a new policy to exercise these rights.', close: 'Close data controls',
    local: 'On this device', localText: 'The file contains the profile, portfolio, assessment results and settings saved in this browser. Account credentials and sign-in tokens are excluded.', localExport: 'Download local copy', fileHint: 'The file may contain your personal notes. Keep it somewhere secure.',
    clearTitle: 'Clear this browser', clearText: 'Saved TYSU data and the sign-in session on this device will be removed. The page will reload. This does not erase the cloud account or backups.', clearConfirm: 'I want to remove local TYSU data from this device.', clearButton: 'Clear local data',
    cloud: 'Cloud account', cloudText: 'The copy includes account data, routes, portfolio, submitted corrections and privacy requests. Passwords, tokens and internal authentication metadata are excluded.', cloudExport: 'Download cloud copy', guest: 'Sign in to the relevant account to access its cloud data. Local data access does not require sign-in.', login: 'Sign in',
    deleteTitle: 'Request account deletion', deleteText: 'The request goes to the operator for processing. An accepted request does not mean the data has already been erased. The operator will assess the scope and applicable retention periods.', deleteConfirm: 'I request deletion of my cloud account and related personal data.', deleteButton: 'Submit deletion request',
    status: 'My requests', refresh: 'Check requests', none: 'No requests yet.', id: 'Request ID', sent: 'Your request was recorded. Save its ID. Erasure has not yet been completed.', states: { pending: 'Pending', processing: 'Processing', completed: 'Processing completed', rejected: 'Rejected' },
    busy: 'Processing request…', downloaded: 'Your copy is ready to download.', error: 'The action could not be completed. Try later or contact the operator.', unavailable: 'The cloud rights service is unavailable. Your request is not considered accepted. Use the operator contact below if configured.', unauthorised: 'Your session has expired or you are signed out. Sign in and try again.', limited: 'Too many requests. Try again in about a minute.', storageError: 'The browser denied storage access. Check its settings.', contact: 'Email the data operator', contactMissing: 'The operator contact is not configured. Public launch must remain closed until it is provided.', contactSubject: 'TYSU: personal data request', localOnly: 'Local actions do not send your data to a server.',
  },
} satisfies Record<AppLanguage, unknown>;

type RequestStatus = 'pending' | 'processing' | 'completed' | 'rejected';
type PrivacyRequest = { id: string; status: RequestStatus; requestedAt: string; completedAt: string | null };
type CloudAction = 'export' | 'request_deletion' | 'status';
function isRecord(value: unknown): value is Record<string, unknown> { return !!value && typeof value === 'object' && !Array.isArray(value); }
function parseRequest(value: unknown): PrivacyRequest | null {
  if (!isRecord(value) || typeof value.id !== 'string' || !/^[a-f0-9-]{36}$/iu.test(value.id)
    || typeof value.status !== 'string' || !['pending', 'processing', 'completed', 'rejected'].includes(value.status)
    || typeof value.requestedAt !== 'string' || !Number.isFinite(Date.parse(value.requestedAt))) return null;
  return { id: value.id, status: value.status as RequestStatus, requestedAt: value.requestedAt, completedAt: typeof value.completedAt === 'string' ? value.completedAt : null };
}
function download(value: unknown, source: 'local' | 'cloud') {
  const blob = new Blob([JSON.stringify(sanitizeDataRightsExport(value), null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `tysu-${source}-data-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function activeSessionUntilAborted(signal: AbortSignal) {
  let onAbort: (() => void) | undefined;
  try {
    return await Promise.race([
      getActiveSession(),
      new Promise<never>((_, reject) => {
        onAbort = () => reject(new DOMException('Aborted', 'AbortError'));
        if (signal.aborted) onAbort();
        else signal.addEventListener('abort', onAbort, { once: true });
      }),
    ]);
  } finally {
    if (onAbort) signal.removeEventListener('abort', onAbort);
  }
}

export function DataRightsModal() {
  const { language } = useLanguage();
  const copy = COPY[language];
  const [isOpen, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [localConfirmed, setLocalConfirmed] = useState(false);
  const [cloudConfirmed, setCloudConfirmed] = useState(false);
  const [busy, setBusy] = useState<CloudAction | null>(null);
  const [requests, setRequests] = useState<PrivacyRequest[] | null>(null);
  const [notice, setNotice] = useState<{ key: 'downloaded' | 'sent' | 'error' | 'unavailable' | 'unauthorised' | 'limited' | 'storageError'; error: boolean } | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const close = () => { controllerRef.current?.abort(); setOpen(false); };
  useModalAccessibility(isOpen, close);
  useEffect(() => {
    const sync = () => { try { setSignedIn(Boolean(getStoredSession()?.access_token)); } catch { setSignedIn(false); } };
    const open = () => { sync(); setLocalConfirmed(false); setCloudConfirmed(false); setNotice(null); setRequests(null); setOpen(true); };
    window.addEventListener('open-data-rights', open);
    window.addEventListener('tysu-auth-changed', sync);
    return () => { controllerRef.current?.abort(); window.removeEventListener('open-data-rights', open); window.removeEventListener('tysu-auth-changed', sync); };
  }, []);

  const cloud = async (action: CloudAction) => {
    if (busy || (action === 'request_deletion' && !cloudConfirmed)) return;
    const controller = new AbortController();
    controllerRef.current = controller;
    let timedOut = false;
    const timeout = window.setTimeout(() => { timedOut = true; controller.abort(); }, 25_000);
    setBusy(action); setNotice(null);
    try {
      const session = await activeSessionUntilAborted(controller.signal);
      if (controller.signal.aborted) return;
      if (!session?.access_token) { setSignedIn(false); setNotice({ key: 'unauthorised', error: true }); return; }
      const response = await fetch('/api/data-rights', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ action }), credentials: 'omit', cache: 'no-store', redirect: 'error', signal: controller.signal,
      });
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const key = response.status === 401 ? 'unauthorised' : response.status === 429 ? 'limited' : response.status === 503 ? 'unavailable' : 'error';
        if (response.status === 401) setSignedIn(false);
        setNotice({ key, error: true }); return;
      }
      if (action === 'export') {
        if (!isRecord(body) || !isRecord(body.export) || body.export.version !== 1) throw new Error('Invalid export');
        download(body.export, 'cloud'); setNotice({ key: 'downloaded', error: false });
      } else if (action === 'status') {
        if (!isRecord(body) || !Array.isArray(body.requests)) throw new Error('Invalid requests');
        const parsed = body.requests.map(parseRequest);
        if (parsed.some(item => item === null)) throw new Error('Invalid request');
        setRequests(parsed as PrivacyRequest[]);
      } else {
        const parsed = isRecord(body) ? parseRequest(body.request) : null;
        if (!parsed) throw new Error('Invalid request');
        setRequests(previous => [parsed, ...(previous ?? []).filter(item => item.id !== parsed.id)]);
        setCloudConfirmed(false); setNotice({ key: 'sent', error: false });
      }
    } catch {
      if (controllerRef.current === controller && (timedOut || !controller.signal.aborted)) {
        setNotice({ key: 'error', error: true });
      }
    } finally {
      window.clearTimeout(timeout);
      if (controllerRef.current === controller) { controllerRef.current = null; setBusy(null); }
    }
  };
  if (!isOpen) return null;
  const rawContact = import.meta.env.VITE_TYSU_PRIVACY_EMAIL?.trim() ?? '';
  const contact = /^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,63}$/iu.test(rawContact) ? rawContact : '';
  return (
    <div className="data-rights-backdrop" onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <section className="data-rights-dialog" role="dialog" aria-modal="true" aria-labelledby="data-rights-title" aria-describedby="data-rights-intro">
        <header className="data-rights-header">
          <div className="data-rights-mark"><ShieldCheck aria-hidden="true" /></div>
          <div><h2 id="data-rights-title">{copy.title}</h2><p id="data-rights-intro">{copy.intro}</p></div>
          <button className="data-rights-close" type="button" aria-label={copy.close} onClick={close}><X aria-hidden="true" /></button>
        </header>
        <div className="data-rights-columns">
          <section className="data-rights-section" aria-labelledby="data-rights-local">
            <h3 id="data-rights-local"><HardDrive aria-hidden="true" />{copy.local}</h3><p>{copy.localText}</p>
            <button className="data-rights-button" data-kind="primary" type="button" onClick={() => {
              try { download(buildLocalDataExport(localStorage, sessionStorage), 'local'); setNotice({ key: 'downloaded', error: false }); }
              catch { setNotice({ key: 'storageError', error: true }); }
            }}><Download aria-hidden="true" />{copy.localExport}</button>
            <p className="data-rights-note">{copy.fileHint}</p>
            <div className="data-rights-divider"><h4>{copy.clearTitle}</h4><p>{copy.clearText}</p>
              <label className="data-rights-confirm"><input type="checkbox" checked={localConfirmed} onChange={event => setLocalConfirmed(event.target.checked)} /><span>{copy.clearConfirm}</span></label>
              <button className="data-rights-button" data-kind="danger" disabled={!localConfirmed || Boolean(busy)} type="button" onClick={() => {
                if (!localConfirmed) return;
                try { clearLocalTysuData(localStorage, sessionStorage); window.location.reload(); }
                catch { setNotice({ key: 'storageError', error: true }); }
              }}><Trash2 aria-hidden="true" />{copy.clearButton}</button>
            </div>
          </section>
          <section className="data-rights-section" aria-labelledby="data-rights-cloud">
            <h3 id="data-rights-cloud"><Cloud aria-hidden="true" />{copy.cloud}</h3><p>{copy.cloudText}</p>
            {!signedIn ? <div className="data-rights-guest"><p>{copy.guest}</p><button className="data-rights-button" type="button" onClick={() => { close(); window.setTimeout(() => window.dispatchEvent(new Event('open-login-hub')), 0); }}><LogIn aria-hidden="true" />{copy.login}</button></div> : <>
              <button className="data-rights-button" data-kind="primary" type="button" disabled={Boolean(busy)} onClick={() => void cloud('export')}><Download aria-hidden="true" />{copy.cloudExport}</button>
              <div className="data-rights-divider"><h4>{copy.deleteTitle}</h4><p>{copy.deleteText}</p>
                <label className="data-rights-confirm"><input type="checkbox" checked={cloudConfirmed} onChange={event => setCloudConfirmed(event.target.checked)} /><span>{copy.deleteConfirm}</span></label>
                <button className="data-rights-button" data-kind="danger" type="button" disabled={!cloudConfirmed || Boolean(busy)} onClick={() => void cloud('request_deletion')}><Trash2 aria-hidden="true" />{copy.deleteButton}</button>
              </div>
              <div className="data-rights-divider"><div className="data-rights-status-heading"><h4>{copy.status}</h4><button className="data-rights-text-button" type="button" disabled={Boolean(busy)} onClick={() => void cloud('status')}><RefreshCw aria-hidden="true" />{copy.refresh}</button></div>
                {requests?.length === 0 && <p>{copy.none}</p>}
                {requests && requests.length > 0 && <ul className="data-rights-requests">{requests.map(item => <li key={item.id}><strong>{copy.states[item.status]}</strong><time dateTime={item.requestedAt}>{new Intl.DateTimeFormat(language === 'kk' ? 'kk-KZ' : language === 'ru' ? 'ru-RU' : 'en-GB', { dateStyle: 'medium' }).format(new Date(item.requestedAt))}</time><span>{copy.id}: <code>{item.id}</code></span></li>)}</ul>}
              </div>
            </>}
          </section>
        </div>
        <div className="data-rights-feedback" aria-live="polite" aria-atomic="true">{busy ? <p role="status">{copy.busy}</p> : notice && <p className={notice.error ? 'data-rights-error' : ''} role={notice.error ? 'alert' : 'status'}>{copy[notice.key]}</p>}</div>
        <footer className="data-rights-footer"><span>{copy.localOnly}</span>{contact ? <a href={`mailto:${contact}?subject=${encodeURIComponent(copy.contactSubject)}`}>{copy.contact}</a> : <span>{copy.contactMissing}</span>}</footer>
      </section>
    </div>
  );
}
