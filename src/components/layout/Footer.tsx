import React from 'react';
import { MessageCircle, ShieldCheck, FileCheck2, Cookie, Database, Keyboard } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export const Footer: React.FC = () => {
  const { t, language } = useLanguage();
  const links = language === 'kk'
    ? [['open-terms-of-service', 'Пайдалану шарттары', FileCheck2], ['open-storage-settings', 'Cookies', Cookie], ['open-data-rights', 'Менің деректерім', Database], ['open-keyboard-help', 'Пернетақта', Keyboard]] as const
    : language === 'en'
      ? [['open-terms-of-service', 'Terms of service', FileCheck2], ['open-storage-settings', 'Cookies', Cookie], ['open-data-rights', 'My data', Database], ['open-keyboard-help', 'Keyboard', Keyboard]] as const
      : [['open-terms-of-service', 'Условия использования', FileCheck2], ['open-storage-settings', 'Cookies', Cookie], ['open-data-rights', 'Мои данные', Database], ['open-keyboard-help', 'Клавиатура', Keyboard]] as const;
  return (
    <footer className="punch-footer w-full mt-auto bg-[#09090b] border-t border-zinc-800/80 py-5 px-4 sm:px-6 sm:py-6">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 text-xs text-zinc-400">
        <div className="flex flex-wrap items-center justify-center gap-3 text-center sm:justify-start sm:text-left">
          <span className="font-semibold text-zinc-300">TYSU</span>
          <span className="text-zinc-600">•</span>
          <span>{t('footerTagline')}</span>
        </div>

        <div className="mobile-footer-actions grid grid-cols-2 gap-1 text-xs text-zinc-400 sm:flex sm:flex-wrap sm:items-center sm:gap-4 sm:text-xs">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event('open-privacy-policy'))}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-left text-zinc-300 transition hover:bg-zinc-900 hover:text-emerald-400 sm:min-h-0 sm:p-0"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{t('privacy')}</span>
          </button>
          {links.map(([event, label, Icon]) => (
            <button type="button" key={event} onClick={() => window.dispatchEvent(new Event(event))} className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-left text-zinc-300 transition hover:bg-zinc-900 hover:text-emerald-400 sm:min-h-0 sm:p-0">
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /><span>{label}</span>
            </button>
          ))}
          <a href={`${import.meta.env.BASE_URL}THIRD_PARTY_NOTICES.md`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center rounded-lg px-2 text-zinc-300 underline underline-offset-4 sm:min-h-0 sm:p-0">{language === 'kk' ? 'Лицензиялар' : language === 'en' ? 'Licences' : 'Лицензии'}</a>
          <a href="https://t.me/Chach_ruina" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-zinc-300 transition hover:bg-zinc-900 hover:text-emerald-400 sm:min-h-0 sm:p-0">
            <MessageCircle className="w-3.5 h-3.5" />
            <span>{t('support')}</span>
          </a>
        </div>
      </div>
    </footer>
  );
};
