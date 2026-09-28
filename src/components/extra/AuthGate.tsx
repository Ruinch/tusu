import React, { useEffect, useState } from 'react';
import { ArrowRight, LockKeyhole, ShieldCheck, Sparkles } from 'lucide-react';
import {
  getStoredSession,
  hasStoredSessionPrivacyConsent,
  isSupabaseConfigured,
  storeSession,
  supabaseAuth,
} from '../../lib/supabase';
import { useLanguage } from '../../context/LanguageContext';
import { LanguageSwitcher } from '../layout/LanguageSwitcher';
import { useApp } from '../../context/AppContext';
import {
  hasCurrentPrivacyConsent,
  PRIVACY_CONSENT_EVENT,
  PRIVACY_POLICY_VERSION,
  storePrivacyConsent,
} from '../../config/privacy';
import { useModalAccessibility } from '../../hooks/useModalAccessibility';
import { loadPrivacyConsentOperator } from '../../lib/privacyConsent';

const ACCOUNT_KEY = 'tysu_account_v1';
const LEGACY_ACCOUNT_KEY = 'tusu_account_v1';

function hasAuthenticatedAccount() {
  if (isSupabaseConfigured) return Boolean(getStoredSession()?.access_token);
  return Boolean(localStorage.getItem(ACCOUNT_KEY) ?? localStorage.getItem(LEGACY_ACCOUNT_KEY));
}

function hasEffectivePrivacyConsent() {
  return hasCurrentPrivacyConsent()
    && (!isSupabaseConfigured || hasStoredSessionPrivacyConsent());
}

/** Blocks the planner until the visitor creates an account or signs in. */
export const AuthGate: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(hasAuthenticatedAccount);
  const [hasPrivacyConsent, setHasPrivacyConsent] = useState(hasEffectivePrivacyConsent);
  const [isConsentChecked, setIsConsentChecked] = useState(false);
  const [consentError, setConsentError] = useState(false);
  const [isConsentSaving, setIsConsentSaving] = useState(false);
  const { language } = useLanguage();
  const { isRouteReady } = useApp();
  useModalAccessibility(!(isAuthenticated && hasPrivacyConsent && isRouteReady));
  const copy = language === 'kk' ? { auth: '// АУТЕНТИФИКАЦИЯ ҚАЖЕТ', title: 'Алдымен жолыңызды сақтаймыз', text: 'Профиль, таңдалған университеттер және жоспар сервиске қайта оралғанда қолжетімді болуы үшін тіркеліңіз.', register: 'Аккаунт құру', registerHint: 'Жаңа пайдаланушы үшін: аты, email және құпиясөз.', login: 'Кіру', loginHint: 'Аккаунт бар ма? Сақталған жолыңызды жалғастырыңыз.' } : language === 'en' ? { auth: '// AUTH_SESSION_REQUIRED', title: 'Let’s save your route first', text: 'Create an account so your profile, selected universities and roadmap are available when you return.', register: 'Create an account', registerHint: 'For new users: name, email and password.', login: 'Sign in', loginHint: 'Already have an account? Continue your saved route.' } : { auth: '// AUTH_SESSION_REQUIRED', title: 'Сначала сохраним твой путь', text: 'Регистрация нужна, чтобы профиль, выбранные университеты и roadmap были доступны после возвращения в сервис.', register: 'Создать аккаунт', registerHint: 'Для нового пользователя: имя, email и пароль.', login: 'Войти', loginHint: 'Уже есть аккаунт? Продолжи с сохранённым маршрутом.' };
  const consentCopy = language === 'kk' ? {
    label: '// ҚҰПИЯЛЫҚ КЕЛІСІМІН ЖАҢАРТУ',
    title: 'Деректерді өңдеуге келісім жаңартылды',
    text: 'Жалғастыру үшін қолданыстағы шарттармен танысып, келісіміңізді растаңыз.',
    before: 'Мен',
    policy: 'дербес деректерді өңдеуге келісім беремін',
    after: 'көрсетілген шарттармен.',
    accept: 'Қабылдау және жалғастыру',
    error: 'Келісімді аккаунтта сақтау мүмкін болмады. Байланысты тексеріп, қайталап көріңіз.',
  } : language === 'en' ? {
    label: '// PRIVACY_CONSENT_UPDATE',
    title: 'The data-processing consent has been updated',
    text: 'To continue, review the current terms and confirm your consent.',
    before: 'I give',
    policy: 'consent to personal-data processing',
    after: 'under the stated terms.',
    accept: 'Accept and continue',
    error: 'Consent could not be saved to your account. Check your connection and try again.',
  } : {
    label: '// ОБНОВЛЕНИЕ СОГЛАСИЯ',
    title: 'Согласие на обработку данных обновилось',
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
    return () => {
      window.removeEventListener('tysu-auth-changed', refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener(PRIVACY_CONSENT_EVENT, refresh);
    };
  }, []);

  if (isAuthenticated && hasPrivacyConsent && isRouteReady) return null;

  if (isAuthenticated && hasPrivacyConsent) {
    const loading = language === 'kk'
      ? { label: '// МАРШРУТТЫ ҚАЛПЫНА КЕЛТІРУ', title: 'Сақталған жол жүктелуде', text: 'Аккаунтыңыздағы профиль мен жоспар қауіпсіз қалпына келтіріліп жатыр.' }
      : language === 'en'
        ? { label: '// RESTORING_ROUTE', title: 'Loading your saved route', text: 'Your account profile and roadmap are being restored safely.' }
        : { label: '// ВОССТАНОВЛЕНИЕ_МАРШРУТА', title: 'Загружаем сохранённый маршрут', text: 'Профиль и план из вашего аккаунта безопасно восстанавливаются.' };
    return (
      <div className="mobile-modal-backdrop punch-auth-overlay fixed inset-0 z-[90] grid place-items-center p-4 anim-fade-in">
        <section role="status" aria-live="polite" className="mobile-modal-panel punch-auth-card w-full max-w-xl overflow-y-auto border border-zinc-700 bg-zinc-950 p-6 text-center sm:p-11">
          <Sparkles className="mx-auto h-8 w-8 animate-pulse text-emerald-400" />
          <p className="mt-5 text-xs font-mono uppercase tracking-[0.18em] text-emerald-400">{loading.label}</p>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">{loading.title}</h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-zinc-400">{loading.text}</p>
        </section>
      </div>
    );
  }

  if (isAuthenticated) {
    const acceptConsent = async () => {
      if (!isConsentChecked || isConsentSaving) return;
      setConsentError(false);
      setIsConsentSaving(true);
      try {
        if (import.meta.env.PROD) await loadPrivacyConsentOperator();
        const acceptedAt = new Date().toISOString();
        if (isSupabaseConfigured) {
          const session = getStoredSession();
          if (!session?.access_token) throw new Error('Missing authenticated session');
          const updatedUser = await supabaseAuth.updatePrivacyConsent(session.access_token, acceptedAt) as typeof session.user;
          storeSession({ ...session, user: { ...session.user, ...updatedUser } });
        }
        storePrivacyConsent(acceptedAt);
        setHasPrivacyConsent(true);
        setIsConsentChecked(false);
      } catch {
        setConsentError(true);
      } finally {
        setIsConsentSaving(false);
      }
    };

    return (
      <div className="mobile-modal-backdrop punch-auth-overlay fixed inset-0 z-[90] grid place-items-center overflow-y-auto p-4 anim-fade-in">
        <section role="dialog" aria-modal="true" aria-labelledby="privacy-consent-title" className="mobile-modal-panel punch-auth-card w-full max-w-2xl overflow-y-auto border border-zinc-700 bg-zinc-950 anim-scale-in">
          <div className="relative border-b border-zinc-800 px-8 py-9 sm:px-12 sm:py-11">
            <div className="punch-auth-rail left-5" />
            <div className="punch-auth-rail right-5" />
            <div className="relative flex items-start justify-between gap-4">
              <div className="flex h-11 w-11 items-center justify-center bg-emerald-400 text-zinc-950">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <LanguageSwitcher />
            </div>
            <div className="relative mt-6 text-xs font-mono uppercase tracking-[0.18em] text-emerald-400">{consentCopy.label}</div>
            <h1 id="privacy-consent-title" className="relative mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">{consentCopy.title}</h1>
            <p className="relative mt-3 max-w-xl text-sm leading-relaxed text-zinc-400">{consentCopy.text}</p>
          </div>
          <div className="space-y-5 p-6 sm:p-8">
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-zinc-700 bg-zinc-900/60 p-4 text-sm leading-relaxed text-zinc-300">
              <input
                type="checkbox"
                checked={isConsentChecked}
                onChange={event => setIsConsentChecked(event.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-400"
              />
              <span>
                {consentCopy.before}{' '}
                <button
                  type="button"
                  onClick={event => {
                    event.preventDefault();
                    event.stopPropagation();
                    window.dispatchEvent(new CustomEvent('open-privacy-policy', { detail: { mode: 'consent' } }));
                  }}
                  className="font-medium text-emerald-400 underline decoration-emerald-700 underline-offset-2 hover:text-emerald-300"
                >
                  {consentCopy.policy} v{PRIVACY_POLICY_VERSION}
                </button>{consentCopy.after}
              </span>
            </label>
            {consentError && <p role="alert" className="rounded-xl border border-rose-900/70 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">{consentCopy.error}</p>}
            <button
              type="button"
              disabled={!isConsentChecked || isConsentSaving}
              onClick={acceptConsent}
              className="w-full rounded-xl bg-zinc-100 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              {consentCopy.accept} <ArrowRight className="ml-1 inline h-4 w-4" />
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="mobile-modal-backdrop punch-auth-overlay fixed inset-0 z-[70] grid place-items-center overflow-y-auto p-4 anim-fade-in">
      <section role="dialog" aria-modal="true" className="mobile-modal-panel punch-auth-card w-full max-w-3xl overflow-y-auto border border-zinc-700 bg-zinc-950 anim-scale-in">
        <div className="relative border-b border-zinc-800 px-8 py-9 sm:px-14 sm:py-12">
          <div className="punch-auth-rail left-5" />
          <div className="punch-auth-rail right-5" />
          <div className="relative flex items-start justify-between gap-4">
            <div className="flex h-11 w-11 items-center justify-center bg-emerald-400 text-zinc-950">
              <Sparkles className="h-6 w-6" />
            </div>
            <LanguageSwitcher />
          </div>
          <div className="relative mt-6 text-xs font-mono uppercase tracking-[0.18em] text-emerald-400">{copy.auth}</div>
          <h1 className="relative mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">{copy.title}</h1>
          <p className="relative mt-3 max-w-xl text-sm leading-relaxed text-zinc-400">{copy.text}</p>
        </div>
        <div className="grid gap-4 p-6 sm:grid-cols-2 sm:p-8">
          <button onClick={() => window.dispatchEvent(new Event('open-account-hub'))} className="punch-auth-action group bg-zinc-100 p-5 text-left text-zinc-950 transition hover:bg-white">
            <span className="text-sm font-bold">{copy.register}</span>
            <span className="mt-2 block text-xs leading-relaxed text-zinc-600">{copy.registerHint}</span>
            <ArrowRight className="mt-5 h-4 w-4 transition-transform group-hover:translate-x-1" />
          </button>
          <button onClick={() => window.dispatchEvent(new Event('open-login-hub'))} className="punch-auth-action group border border-zinc-700 bg-zinc-900/50 p-5 text-left transition hover:border-emerald-700 hover:bg-zinc-900">
            <span className="flex items-center gap-2 text-sm font-bold text-white"><LockKeyhole className="h-4 w-4 text-emerald-400" />{copy.login}</span>
            <span className="mt-2 block text-xs leading-relaxed text-zinc-400">{copy.loginHint}</span>
            <ArrowRight className="mt-5 h-4 w-4 text-emerald-400 transition-transform group-hover:translate-x-1" />
          </button>
        </div>
      </section>
    </div>
  );
};
