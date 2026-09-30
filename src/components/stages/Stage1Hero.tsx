import React from 'react';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { DiscoverySpotlight } from '../discovery/DiscoveryLab';
import {
  ArrowRight,
  Building2
} from 'lucide-react';

export const Stage1Hero: React.FC = () => {
  const { setCurrentStage, setCampusExplorerOpen } = useApp();
  const { t } = useLanguage();

  return (
    <div className="py-12 md:py-20 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-12">
      {/* Hero Header */}
      <div className="punch-card punch-hero oxide-hero text-center space-y-7 max-w-6xl mx-auto px-6 py-20 sm:px-16 sm:py-28">

        <div className="oxide-telemetry" aria-hidden="true"><i /><i /><i /><i /><i /></div>
        <h1 className="oxide-title anim-fade-in-up anim-delay-1 text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-tight">
          {t('routeLead')}<br /><span>{t('routeAccent')}</span>
        </h1>

        <p className="anim-fade-in-up anim-delay-2 text-base sm:text-lg text-zinc-400 max-w-2xl mx-auto leading-relaxed">
          {t('routeDescription')}
        </p>

        {/* CTA Buttons */}
        <div className="anim-fade-in-up anim-delay-3 flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            onClick={() => setCurrentStage(2)}
            className="punch-primary w-full sm:w-auto px-7 py-3.5 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 font-semibold text-sm shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-2 group cursor-pointer"
          >
            <span>{t('buildRoute')}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </button>

          <button
            onClick={() => setCampusExplorerOpen(true)}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 px-3 text-sm font-medium text-zinc-400 transition hover:text-zinc-100 sm:w-auto"
          >
            <Building2 className="w-4 h-4 text-emerald-400" />
            <span>{t('viewCampus')}</span>
          </button>
        </div>

      </div>

      <DiscoverySpotlight compact />
    </div>
  );
};
