import { useEffect, useState } from 'react';
import { Cookie, ShieldCheck, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { readStoragePreferences, STORAGE_PREFERENCES_EVENT, storeNecessaryStoragePreferences } from '../../config/storageConsent';
import './CookieConsentBanner.css';

const COPY = {
  ru: {
    title: 'Cookies и данные на устройстве',
    text: 'TYSU использует необходимое хранилище браузера для входа, вашего маршрута, языка и темы. Рекламных и аналитических трекеров нет.',
    necessary: 'Только необходимые', details: 'Что сохраняется', close: 'Закрыть настройки хранения',
    heading: 'Необходимое хранилище',
    storage: 'Сессия входа, выбранные настройки, анкета и задачи, результаты тестов, портфолио и отметки о согласии. Эти данные поддерживают запрошенные вами функции. Это localStorage, а не рекламные cookies.',
    optional: 'Необязательные cookies и отслеживание отключены. Их нельзя включить в этой версии.',
    external: 'В интерфейсе Atlas внешние фото загружаются после вашего разрешения. Фото и открываемые внешние ссылки обращаются к своим хостам. Они не нужны для основной работы TYSU.',
    control: 'Данные устройства можно удалить в настройках браузера. Это завершит вход и удалит локальные материалы, но не удалит облачный аккаунт.',
    policy: 'Политика конфиденциальности',
  },
  kk: {
    title: 'Cookies және құрылғыдағы деректер',
    text: 'TYSU кіру, бағытыңыз, тіл мен тақырып үшін браузердің қажетті сақтау орнын қолданады. Жарнамалық және аналитикалық трекерлер жоқ.',
    necessary: 'Тек қажеттілері', details: 'Не сақталады', close: 'Сақтау баптауларын жабу',
    heading: 'Қажетті сақтау орны',
    storage: 'Кіру сессиясы, таңдалған баптаулар, сауалнама мен тапсырмалар, тест нәтижелері, портфолио және келісім белгілері. Бұл деректер сұраған функцияларыңызды қамтамасыз етеді. Бұл жарнамалық cookies емес, localStorage.',
    optional: 'Қосымша cookies пен қадағалау өшірулі. Бұл нұсқада оларды қосу мүмкін емес.',
    external: 'Atlas интерфейсінде сыртқы суреттер рұқсатыңыздан кейін жүктеледі. Суреттер мен ашылатын сыртқы сілтемелер өз хосттарына сұрау жібереді. Олар TYSU негізгі жұмысы үшін қажет емес.',
    control: 'Құрылғы деректерін браузер баптауларында жоя аласыз. Бұл кіруді аяқтап, жергілікті материалдарды жояды, бірақ бұлттағы аккаунтты жоймайды.',
    policy: 'Құпиялылық саясаты',
  },
  en: {
    title: 'Cookies and storage on your device',
    text: 'TYSU uses necessary browser storage for sign-in, your route, language and theme. There are no advertising or analytics trackers.',
    necessary: 'Necessary only', details: 'What is stored', close: 'Close storage settings',
    heading: 'Necessary storage',
    storage: 'Your sign-in session, selected settings, profile and tasks, test results, portfolio and consent records support the features you request. This is localStorage, rather than advertising cookies.',
    optional: 'Optional cookies and tracking are disabled. They cannot be enabled in this version.',
    external: 'External photos in Atlas load after your permission. Photos and external links you open contact their hosts. They are not required for TYSU’s core features.',
    control: 'You can clear device data in browser settings. This signs you out and removes local materials, but does not delete your cloud account.',
    policy: 'Privacy policy',
  },
};

export function CookieConsentBanner() {
  const { language } = useLanguage();
  const copy = COPY[language];
  const [visible, setVisible] = useState(() => !readStoragePreferences());
  const [expanded, setExpanded] = useState(false);
  const [covered, setCovered] = useState(false);

  useEffect(() => {
    const open = () => { setVisible(true); setExpanded(true); };
    const sync = () => setVisible(!readStoragePreferences());
    const checkDialog = () => setCovered(Boolean(document.querySelector('.auth-gate, [role="dialog"][aria-modal="true"]')));
    const observer = new MutationObserver(checkDialog);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-modal', 'role'] });
    checkDialog();
    window.addEventListener('open-storage-settings', open);
    window.addEventListener(STORAGE_PREFERENCES_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      observer.disconnect();
      window.removeEventListener('open-storage-settings', open);
      window.removeEventListener(STORAGE_PREFERENCES_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  if (!visible || covered) return null;
  return (
    <aside className="storage-notice" role="region" aria-labelledby="storage-notice-title">
      <div className="storage-notice__intro">
        <span className="storage-notice__icon" aria-hidden="true"><Cookie size={21} /></span>
        <div>
          <h2 id="storage-notice-title">{copy.title}</h2>
          <p>{copy.text}</p>
        </div>
        {readStoragePreferences() && <button className="storage-notice__close" type="button" onClick={() => setVisible(false)} aria-label={copy.close}><X size={18} /></button>}
      </div>
      {expanded && (
        <div className="storage-notice__details" id="storage-notice-details">
          <h3><ShieldCheck size={16} aria-hidden="true" />{copy.heading}</h3>
          <p>{copy.storage}</p><p>{copy.optional}</p><p>{copy.external}</p><p>{copy.control}</p>
          <button type="button" className="storage-notice__link" onClick={() => window.dispatchEvent(new Event('open-privacy-policy'))}>{copy.policy}</button>
        </div>
      )}
      <div className="storage-notice__actions">
        <button type="button" className="storage-notice__accept" onClick={() => { storeNecessaryStoragePreferences(); setVisible(false); }}>{copy.necessary}</button>
        <button type="button" className="storage-notice__secondary" aria-expanded={expanded} aria-controls="storage-notice-details" onClick={() => setExpanded(value => !value)}>{copy.details}</button>
      </div>
    </aside>
  );
}
