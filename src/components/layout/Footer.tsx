import React from 'react';
import { MessageCircle, ShieldCheck, Info } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export const Footer: React.FC = () => {
  const { t } = useLanguage();
  return (
    <footer className="punch-footer w-full mt-auto bg-[#09090b] border-t border-zinc-800/80 py-6 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-400">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-semibold text-zinc-300">TYSU.AI</span>
          <span className="text-zinc-600">•</span>
          <span>{t('footerTagline')}</span>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[11px] text-zinc-400">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event('open-privacy-policy'))}
            className="inline-flex items-center gap-1.5 text-zinc-300 transition hover:text-emerald-400"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{t('privacy')}</span>
          </button>
          <span className="hidden sm:inline text-zinc-700">•</span>
          <a href="https://t.me/Chach_ruina" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-zinc-300 transition hover:text-emerald-400">
            <MessageCircle className="w-3.5 h-3.5" />
            <span>{t('support')}</span>
          </a>
          <span className="hidden sm:inline text-zinc-700">•</span>
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-zinc-400" />
            <span>{t('verifiedRules')}</span>
          </div>
          <span className="hidden sm:inline text-zinc-700">•</span>
          <div className="flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-zinc-400" />
            <span>{t('scoringEngine')}</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
