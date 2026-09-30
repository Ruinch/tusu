import React from 'react';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { DiscoverySpotlight } from '../discovery/DiscoveryLab';
import {
  Building2
} from 'lucide-react';

export const Stage1Hero: React.FC = () => {
  const { setCurrentStage, setCampusExplorerOpen } = useApp();
  const { t, language } = useLanguage();
  const eyebrow = language === 'kk'
    ? 'Жеке түсу бағыты'
    : language === 'en'
      ? 'Personal admissions workspace'
      : 'Личный маршрут поступления';

  return (
    <div className="product-landing mx-auto w-full max-w-7xl space-y-8 px-4 py-6 sm:px-6 sm:py-10 lg:px-8 lg:py-14">
      <section className="punch-card product-hero overflow-hidden">
        <div className="product-hero__content">
          <div className="product-hero__eyebrow anim-fade-in-up">TYSU · {eyebrow}</div>
          <h1 className="product-hero__title anim-fade-in-up anim-delay-1">
            {t('routeLead')} <span>{t('routeAccent')}</span>
          </h1>
          <p className="product-hero__description anim-fade-in-up anim-delay-2">
            {t('routeDescription')}
          </p>
          <div className="product-hero__actions anim-fade-in-up anim-delay-3">
            <button
              onClick={() => setCurrentStage(2)}
              className="punch-primary product-hero__primary cursor-pointer"
            >
              {t('buildRoute')}
            </button>
            <button
              onClick={() => setCampusExplorerOpen(true)}
              className="product-hero__secondary"
            >
              <Building2 className="h-4 w-4" />
              <span>{t('viewCampus')}</span>
            </button>
          </div>
        </div>
        <div className="product-hero__brand" aria-hidden="true">
          <div className="product-hero__brand-halo" />
          <img src="/brand/tysu-mark-transparent.png" alt="" />
        </div>
      </section>

      <DiscoverySpotlight compact />
    </div>
  );
};
