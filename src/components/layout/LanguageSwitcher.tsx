import type { AppLanguage, TranslationKey } from '../../context/LanguageContext';
import { useLanguage } from '../../context/LanguageContext';
import { APP_LANGUAGES } from '../../i18n/messages';
import { localizedPath } from '../../config/seo';

const languageNames: Record<AppLanguage, TranslationKey> = {
  ru: 'russian',
  kk: 'kazakh',
  en: 'english',
};

const languageActions: Record<AppLanguage, TranslationKey> = {
  ru: 'switchToRussian',
  kk: 'switchToKazakh',
  en: 'switchToEnglish',
};

type LanguageSwitcherProps = {
  className?: string;
};

export function LanguageSwitcher({ className = '' }: LanguageSwitcherProps) {
  const { language, setLanguage, t } = useLanguage();

  return (
    <div
      className={`language-switcher ${className}`.trim()}
      role="group"
      aria-label={t('languageSwitcher')}
    >
      {APP_LANGUAGES.map((option) => (
        <a
          key={option}
          lang={option}
          href={`${localizedPath(option, window.location.pathname)}${window.location.search}${window.location.hash}`}
          hrefLang={option}
          onClick={event => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            setLanguage(option);
          }}
          aria-label={t(languageActions[option])}
          aria-current={language === option ? 'page' : undefined}
          title={t(languageNames[option])}
          className={language === option ? 'language-switcher__active' : ''}
        >
          {option.toUpperCase()}
        </a>
      ))}
    </div>
  );
}
