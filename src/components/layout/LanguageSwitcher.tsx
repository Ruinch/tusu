import type { AppLanguage, TranslationKey } from '../../context/LanguageContext';
import { useLanguage } from '../../context/LanguageContext';
import { APP_LANGUAGES } from '../../i18n/messages';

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
        <button
          key={option}
          type="button"
          lang={option}
          onClick={() => setLanguage(option)}
          aria-label={t(languageActions[option])}
          aria-pressed={language === option}
          title={t(languageNames[option])}
          className={language === option ? 'language-switcher__active' : ''}
        >
          {option.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
