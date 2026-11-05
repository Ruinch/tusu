import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, LockKeyhole, ShieldCheck, LoaderCircle, BookOpen } from 'lucide-react';
import {
  getStoredSession,
  hasStoredSessionPrivacyConsent,
  hasStoredSessionTermsConsent,
  isSupabaseConnectionConfigured,
  storeSession,
  supabaseAuth,
} from '../../lib/supabase';
import { useLanguage } from '../../context/LanguageContext';
import { LanguageSwitcher } from '../layout/LanguageSwitcher';
import { isEducationRouteComplete, useApp } from '../../context/AppContext';
import { isPublicLanding } from '../../utils/publicLanding';
import {
  hasCurrentPrivacyConsent,
  PRIVACY_CONSENT_EVENT,
  PRIVACY_POLICY_VERSION,
  storePrivacyConsent,
} from '../../config/privacy';
import { useModalAccessibility } from '../../hooks/useModalAccessibility';
import { loadPrivacyConsentOperator } from '../../lib/privacyConsent';
import { hasCurrentTermsConsent, TERMS_CONSENT_EVENT, TERMS_OF_SERVICE_VERSION, storeTermsConsent } from '../../config/terms';

const ACCOUNT_KEY = 'tysu_account_v1';
const LEGACY_ACCOUNT_KEY = 'tusu_account_v1';

function hasAuthenticatedAccount() {
  if (isSupabaseConnectionConfigured) return Boolean(getStoredSession()?.access_token);
  if (import.meta.env.PROD) return false;
  return Boolean(localStorage.getItem(ACCOUNT_KEY) ?? localStorage.getItem(LEGACY_ACCOUNT_KEY));
}

function hasEffectivePrivacyConsent() {
  return hasCurrentPrivacyConsent()
    && hasCurrentTermsConsent()
    && (!isSupabaseConnectionConfigured || (hasStoredSessionPrivacyConsent() && hasStoredSessionTermsConsent()));
}

const LEGAL_COPY = {
  ru: { home: 'На главную', privacy: 'Политика конфиденциальности', terms: 'Условия использования', data: 'Мои данные', privacyLabel: 'Я прочитал политику конфиденциальности и даю согласие на описанную обработку данных.', termsLabel: 'Я принимаю условия использования.' },
  kk: { home: 'Басты бетке', privacy: 'Құпиялылық саясаты', terms: 'Пайдалану шарттары', data: 'Менің деректерім', privacyLabel: 'Құпиялылық саясатымен таныстым және сипатталған деректерді өңдеуге келісемін.', termsLabel: 'Пайдалану шарттарын қабылдаймын.' },
  en: { home: 'Back to homepage', privacy: 'Privacy policy', terms: 'Terms of service', data: 'My data', privacyLabel: 'I have read the privacy policy and consent to the data processing described in it.', termsLabel: 'I accept the terms of service.' },
};

function PublicLegalActions() {
  const { language } = useLanguage();
  const { profile, setCurrentStage } = useApp();
  const legal = LEGAL_COPY[language];
  return <div className="flex flex-wrap gap-x-5 gap-y-1 border-t border-zinc-800 px-6 py-4 text-xs text-zinc-400 sm:px-8">
    {!isEducationRouteComplete(profile) && <button type="button" className="inline-flex min-h-11 items-center gap-2 text-left font-semibold text-emerald-400 underline underline-offset-4" onClick={() => setCurrentStage(1)}><ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />{legal.home}</button>}
    {[[legal.privacy, 'open-privacy-policy'], [legal.terms, 'open-terms-of-service'], [legal.data, 'open-data-rights']].map(([label, eventName]) => <button key={eventName} type="button" className="min-h-11 text-left underline underline-offset-4 hover:text-emerald-400" onClick={() => window.dispatchEvent(new Event(eventName))}>{label}</button>)}
  </div>;
}

/** The introduction is public; the planner still requires account and consent. */
export const AuthGate: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(hasAuthenticatedAccount);
  const [hasPrivacyConsent, setHasPrivacyConsent] = useState(hasEffectivePrivacyConsent);
  const [isConsentChecked, setIsConsentChecked] = useState(false);
  const [isTermsChecked, setIsTermsChecked] = useState(false);
  const [consentError, setConsentError] = useState(false);
  const [isConsentSaving, setIsConsentSaving] = useState(false);
  const { language } = useLanguage();
  const legal = LEGAL_COPY[language];
  const { isRouteReady, workspacePage, currentStage, isCampusExplorerOpen, isDiscoveryLabOpen, profile } = useApp();
  const publicLanding = isPublicLanding({
    workspacePage, currentStage, isCampusExplorerOpen, isDiscoveryLabOpen,
    hasCompletedRoute: isEducationRouteComplete(profile),
  });
  useModalAccessibility(!publicLanding && !(isAuthenticated && hasPrivacyConsent && isRouteReady));
  const copy = language === 'kk' ? { auth: 'TYSU · Аккаунт', title: 'Алдымен жолыңызды сақтаймыз', text: 'Профиль, таңдалған университеттер және жоспар сервиске қайта оралғанда қолжетімді болуы үшін тіркеліңіз.', register: 'Аккаунт құру', registerHint: 'Email мен құпиясөз жеткілікті. Көрсетілетін ат міндетті емес.', login: 'Кіру', loginHint: 'Аккаунт бар ма? Сақталған жолыңызды жалғастырыңыз.' } : language === 'en' ? { auth: 'TYSU · Account', title: 'Let’s save your route first', text: 'Create an account so your profile, selected universities and roadmap are available when you return.', register: 'Create an account', registerHint: 'Only email and a password are needed. A display name is optional.', login: 'Sign in', loginHint: 'Already have an account? Continue your saved route.' } : { auth: 'TYSU · Аккаунт', title: 'Сначала сохраним твой путь', text: 'Регистрация нужна, чтобы профиль, выбранные университеты и план были доступны после возвращения в сервис.', register: 'Создать аккаунт', registerHint: 'Достаточно email и пароля. Имя или псевдоним необязательны.', login: 'Войти', loginHint: 'Уже есть аккаунт? Продолжи с сохранённым маршрутом.' };
  const consentCopy = language === 'kk' ? {
    label: 'Құпиялық келісімін жаңарту',
    title: 'Құпиялылық саясаты мен шарттар жаңартылды',
    text: 'Жалғастыру үшін қолданыстағы шарттармен танысып, келісіміңізді растаңыз.',
    before: 'Мен',
    policy: 'дербес деректерді өңдеуге келісім беремін',
    after: 'көрсетілген шарттармен.',
    accept: 'Қабылдау және жалғастыру',
    error: 'Келісімді аккаунтта сақтау мүмкін болмады. Байланысты тексеріп, қайталап көріңіз.',
  } : language === 'en' ? {
    label: 'Privacy consent update',
    title: 'The privacy policy and terms have been updated',
    text: 'To continue, review the current terms and confirm your consent.',
    before: 'I give',
    policy: 'consent to personal-data processing',
    after: 'under the stated terms.',
    accept: 'Accept and continue',
    error: 'Consent could not be saved to your account. Check your connection and try again.',
  } : {
    label: 'Обновление согласия',
    title: 'Политика конфиденциальности и условия обновились',
    text: 'Чтобы продолжить, ознакомьтесь с актуальными условиями и подтвердите согласие.',
    before: 'Я даю',
    policy: 'согласие на обработку персональных данных',
    after: 'на указанных условиях.',
    accept: 'Принять и продолжить',
    error: 'Не удалось сохранить согласие в аккаунте. Проверьте соединение и попробуйте снова.',
  };

  useEffect(() => {
    const refresh = () => {
      setIsAuthenticated(hasAuthenticatedAccount());
      setHasPrivacyConsent(hasEffectivePrivacyConsent());
    };
    window.addEventListener('tysu-auth-changed', refresh);
    window.addEventListener('storage', refresh);
    window.addEventListener(PRIVACY_CONSENT_EVENT, refresh);
    window.addEventListener(TERMS_CONSENT_EVENT, refresh);
    return () => {
      window.removeEventListener('tysu-auth-changed', refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener(PRIVACY_CONSENT_EVENT, refresh);
      window.removeEventListener(TERMS_CONSENT_EVENT, refresh);
    };
  }, []);

  if (publicLanding || (isAuthenticated && hasPrivacyConsent && isRouteReady)) return null;

  if (isAuthenticated && hasPrivacyConsent) {
    const loading = language === 'kk'
      ? { label: 'Маршрутты қалпына келтіру', title: 'Сақталған жол жүктелуде', text: 'Аккаунтыңыздағы профиль мен жоспар қауіпсіз қалпына келтіріліп жатыр.' }
      : language === 'en'
        ? { label: 'Restoring route', title: 'Loading your saved route', text: 'Your account profile and roadmap are being restored safely.' }
        : { label: 'Восстановление маршрута', title: 'Загружаем сохранённый маршрут', text: 'Профиль и план из вашего аккаунта безопасно восстанавливаются.' };
    return (
      <div className="tool-modal auth-gate mobile-modal-backdrop punch-auth-overlay fixed inset-0 z-[90] grid place-items-center p-4 ">
        <section role="status" aria-live="polite" className="mobile-modal-panel punch-auth-card w-full max-w-xl overflow-y-auto border border-zinc-700 bg-zinc-950 p-6 text-center sm:p-11">
          <LoaderCircle className="mx-auto h-6 w-6 animate-spin text-zinc-400" aria-hidden="true" />
          <p className="mt-5 text-xs font-sans normal-case tracking-normal text-emerald-400">{loading.label}</p>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">{loading.title}</h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-zinc-400">{loading.text}</p>
          <PublicLegalActions />
        </section>
      </div>
    );
  }

  if (isAuthenticated) {
    const acceptConsent = async () => {
      if (!isConsentChecked || !isTermsChecked || isConsentSaving) return;
      setConsentError(false);
      setIsConsentSaving(true);
      try {
        if (import.meta.env.PROD) await loadPrivacyConsentOperator();
        const acceptedAt = new Date().toISOString();
        if (isSupabaseConnectionConfigured) {
          const session = getStoredSession();
          if (!session?.access_token) throw new Error('Missing authenticated session');
          const updatedUser = await supabaseAuth.updatePrivacyConsent(session.access_token, acceptedAt) as typeof session.user;
          storeSession({ ...session, user: { ...session.user, ...updatedUser } });
        }
        storePrivacyConsent(acceptedAt);
        storeTermsConsent(acceptedAt);
        setHasPrivacyConsent(true);
        setIsConsentChecked(false);
        setIsTermsChecked(false);
      } catch {
        setConsentError(true);
      } finally {
        setIsConsentSaving(false);
      }
    };

    return (
      <div className="tool-modal auth-gate mobile-modal-backdrop punch-auth-overlay fixed inset-0 z-[90] grid place-items-center overflow-y-auto p-4 ">
        <section role="dialog" aria-modal="true" aria-labelledby="privacy-consent-title" className="mobile-modal-panel punch-auth-card w-full max-w-2xl overflow-y-auto border border-zinc-700 bg-zinc-950 ">
          <div className="relative border-b border-zinc-800 px-8 py-9 sm:px-12 sm:py-11">
            <div className="relative flex items-start justify-between gap-4">
              <div className="auth-gate-mark flex h-8 w-8 items-center justify-center text-zinc-400">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <LanguageSwitcher />
            </div>
            <div className="relative mt-6 text-xs font-sans normal-case tracking-normal text-emerald-400">{consentCopy.label}</div>
            <h1 id="privacy-consent-title" className="relative mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">{consentCopy.title}</h1>
            <p className="relative mt-3 max-w-xl text-sm leading-relaxed text-zinc-400">{consentCopy.text}</p>
          </div>
          <div className="space-y-5 p-6 sm:p-8">
            <div className="flex items-start gap-3 rounded-xl border border-zinc-700 bg-zinc-900/60 p-4 text-sm leading-relaxed text-zinc-300">
              <input
                id="renew-privacy-accepted"
                type="checkbox"
                checked={isConsentChecked}
                onChange={event => setIsConsentChecked(event.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-400"
              />
              <div>
                <label htmlFor="renew-privacy-accepted" className="cursor-pointer">{legal.privacyLabel}</label>
                <button
                  type="button"
                  onClick={event => {
                    event.preventDefault();
                    event.stopPropagation();
                    window.dispatchEvent(new CustomEvent('open-privacy-policy', { detail: { mode: 'consent' } }));
                  }}
                  className="block min-h-11 text-left font-medium text-emerald-400 underline decoration-emerald-700 underline-offset-2 hover:text-emerald-300"
                >
                  {legal.privacy} v{PRIVACY_POLICY_VERSION}
                </button>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-zinc-700 bg-zinc-900/60 p-4 text-sm leading-relaxed text-zinc-300">
              <input id="renew-terms-accepted" type="checkbox" checked={isTermsChecked} onChange={event => setIsTermsChecked(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-400" />
              <div><label htmlFor="renew-terms-accepted" className="cursor-pointer">{legal.termsLabel}</label><button type="button" onClick={() => window.dispatchEvent(new Event('open-terms-of-service'))} className="block min-h-11 text-left font-medium text-emerald-400 underline underline-offset-2">{legal.terms} v{TERMS_OF_SERVICE_VERSION}</button></div>
            </div>
            {consentError && <p role="alert" className="rounded-xl border border-rose-900/70 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">{consentCopy.error}</p>}
            <button
              type="button"
              disabled={!isConsentChecked || !isTermsChecked || isConsentSaving}
              onClick={acceptConsent}
              className="w-full rounded-xl bg-zinc-100 py-3 text-sm font-semibold text-zinc-950 transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              {consentCopy.accept} <ArrowRight className="ml-1 inline h-4 w-4" />
            </button>
          </div>
          <PublicLegalActions />
        </section>
      </div>
    );
  }

  return (
    <div className="tool-modal auth-gate mobile-modal-backdrop punch-auth-overlay fixed inset-0 z-[70] grid place-items-center overflow-y-auto p-4 ">
      <section role="dialog" aria-modal="true" aria-labelledby="auth-gate-title" className="mobile-modal-panel punch-auth-card w-full max-w-3xl overflow-y-auto border border-zinc-700 bg-zinc-950 ">
        <div className="relative border-b border-zinc-800 px-8 py-9 sm:px-14 sm:py-12">
          <div className="relative flex items-start justify-between gap-4">
            <div className="auth-gate-mark flex h-8 w-8 items-center justify-center text-zinc-400">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <LanguageSwitcher />
          </div>
          <div className="relative mt-6 text-xs font-sans normal-case tracking-normal text-emerald-400">{copy.auth}</div>
          <h1 id="auth-gate-title" className="relative mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">{copy.title}</h1>
          <p className="relative mt-3 max-w-xl text-sm leading-relaxed text-zinc-400">{copy.text}</p>
        </div>
        <div className="grid gap-4 p-6 sm:grid-cols-2 sm:p-8">
          <button onClick={() => window.dispatchEvent(new Event('open-account-hub'))} className="punch-auth-action group bg-zinc-100 p-5 text-left text-zinc-950 transition-colors hover:bg-white">
            <span className="text-sm font-semibold">{copy.register}</span>
            <span className="mt-2 block text-sm leading-relaxed text-zinc-600">{copy.registerHint}</span>
            <ArrowRight className="mt-5 h-4 w-4 transition-colors" />
          </button>
          <button onClick={() => window.dispatchEvent(new Event('open-login-hub'))} className="punch-auth-action group border border-zinc-700 bg-zinc-900/50 p-5 text-left transition-colors hover:border-emerald-700 hover:bg-zinc-900">
            <span className="flex items-center gap-2 text-sm font-semibold text-white"><LockKeyhole className="h-4 w-4 text-emerald-400" />{copy.login}</span>
            <span className="mt-2 block text-sm leading-relaxed text-zinc-400">{copy.loginHint}</span>
            <ArrowRight className="mt-5 h-4 w-4 text-emerald-400 transition-colors" />
          </button>
        </div>
        <PublicLegalActions />
      </section>
    </div>
  );
};
