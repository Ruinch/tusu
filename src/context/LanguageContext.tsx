import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import {
  isAppLanguage,
  languageTags,
  messages,
  type AppLanguage,
  type TranslationKey,
} from '../i18n/messages';

export type { AppLanguage, TranslationKey } from '../i18n/messages';
import { getLanguageFromPath, localizedPath } from '../config/seo';

export type TranslationParams = Readonly<Record<string, string | number>>;
export type Translate = (key: TranslationKey, params?: TranslationParams) => string;

type LanguageContextValue = {
  language: AppLanguage;
  setLanguage: (language: AppLanguage) => void;
  t: Translate;
};

const STORAGE_KEY = 'tysu_language_v1';
const DEFAULT_LANGUAGE: AppLanguage = 'ru';
const LanguageContext = createContext<LanguageContextValue | null>(null);

const readStoredLanguage = (): AppLanguage => {
  if (typeof window === 'undefined') return DEFAULT_LANGUAGE;
  const urlLanguage = getLanguageFromPath(window.location.pathname);
  if (urlLanguage) return urlLanguage;
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return isAppLanguage(value) ? value : DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
};

const persistLanguage = (language: AppLanguage) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // In-memory switching still works when storage is unavailable.
  }
};

const interpolate = (template: string, params?: TranslationParams) => {
  if (!params) return template;
  return template.replace(/\{([A-Za-z0-9_]+)\}/g, (token, name: string) =>
    Object.hasOwn(params, name) ? String(params[name]) : token,
  );
};

export function LanguageProvider({ children }: PropsWithChildren) {
  const [language, setLanguageState] = useState<AppLanguage>(readStoredLanguage);

  const setLanguage = useCallback((nextLanguage: AppLanguage) => {
    if (!isAppLanguage(nextLanguage)) return;
    const url = new URL(window.location.href);
    url.pathname = localizedPath(nextLanguage, url.pathname);
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
    setLanguageState(nextLanguage);
  }, []);

  const t = useCallback<Translate>((key, params) => {
    const template = messages[language][key] ?? messages.ru[key];
    return interpolate(template, params);
  }, [language]);

  useLayoutEffect(() => {
    document.documentElement.lang = languageTags[language];
    document.documentElement.dir = 'ltr';
  }, [language]);

  useEffect(() => persistLanguage(language), [language]);

  useEffect(() => {
    const syncLanguage = (event: StorageEvent) => {
      if (!getLanguageFromPath(window.location.pathname) && event.key === STORAGE_KEY && isAppLanguage(event.newValue)) setLanguageState(event.newValue);
    };
    const syncUrlLanguage = () => {
      const value = getLanguageFromPath(window.location.pathname);
      if (value) setLanguageState(value);
    };
    window.addEventListener('storage', syncLanguage);
    window.addEventListener('popstate', syncUrlLanguage);
    return () => {
      window.removeEventListener('storage', syncLanguage);
      window.removeEventListener('popstate', syncUrlLanguage);
    };
  }, []);

  const value = useMemo<LanguageContextValue>(() => ({ language, setLanguage, t }), [language, setLanguage, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used inside LanguageProvider');
  return context;
}
