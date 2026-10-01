import React, { useEffect, useRef, useState } from 'react';
import { isEducationRouteComplete, useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { LanguageSwitcher } from './LanguageSwitcher';
import {
  Calendar,
  RotateCcw,
  FileText,
  UserRound,
  Building2,
  Compass,
  MoreHorizontal,
  Moon,
  Sun
} from 'lucide-react';

type NavbarProps = { theme: 'dark' | 'light'; onToggleTheme: () => void };

export const Navbar: React.FC<NavbarProps> = ({ theme, onToggleTheme }) => {
  const { t } = useLanguage();
  const [mobileActionsOpen, setMobileActionsOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const mobileActionsRef = useRef<HTMLDivElement>(null);
  const actionsTriggerRef = useRef<HTMLButtonElement>(null);
  const actionsPanelRef = useRef<HTMLDivElement>(null);
  const {
    currentStage,
    profile,
    setCurrentStage,
    resetAll,
    setIsCalendarModalOpen,
    setIsEssayModalOpen,
    setCampusExplorerOpen,
    setDiscoveryLabOpen,
    progressPercentage
  } = useApp();
  const hasRouteTools = isEducationRouteComplete(profile) || currentStage > 1;

  const restartRoute = async () => {
    if (isResetting || !window.confirm(t('resetConfirm'))) return;
    setIsResetting(true);
    const didReset = await resetAll();
    setIsResetting(false);
    if (!didReset) window.alert(t('resetFailed'));
  };

  useEffect(() => {
    if (!mobileActionsOpen) return;
    actionsPanelRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
    const closeOnOutsidePress = (event: PointerEvent) => {
      if (!mobileActionsRef.current?.contains(event.target as Node)) setMobileActionsOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileActionsOpen(false);
        actionsTriggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', closeOnOutsidePress);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePress);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [mobileActionsOpen]);

  return (
    <header className="punch-header product-header sticky top-0 z-40 w-full border-b border-zinc-800/80 backdrop-blur-md">
      <div className="product-header__inner max-w-7xl mx-auto min-h-[4rem] px-3 py-1 sm:min-h-[4.25rem] sm:px-6 sm:py-0 lg:px-8 flex items-center justify-between gap-2">
        {/* Brand */}
        <button
          type="button"
          onClick={() => setCurrentStage(1)}
          aria-label="TYSU"
          className="group flex min-h-11 shrink-0 items-center gap-2 sm:gap-3 cursor-pointer"
        >
          <div className="brand-lockup h-11 w-11 sm:h-12 sm:w-12">
            <img
              src="/brand/tysu-mark-transparent.png"
              alt=""
              aria-hidden="true"
              width="48"
              height="48"
              className="brand-lockup__image"
            />
          </div>
          <span className="hidden sm:inline font-bold text-[15px] tracking-[-0.02em] text-zinc-100">
            TYSU
          </span>
        </button>

        {/* Keep the header focused: account stays visible, secondary tools live in one menu. */}
        <div className="flex min-w-0 items-center justify-end gap-1.5 sm:gap-2">
          <LanguageSwitcher />
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event('open-account-hub'))}
            className="product-header__control flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/90 text-zinc-300 transition-colors hover:border-zinc-700 hover:bg-zinc-800 sm:w-auto sm:gap-2 sm:px-3 sm:text-xs sm:font-medium"
            title={t('openAccount')}
            aria-label={t('openAccount')}
          >
            <UserRound className="h-4 w-4 text-emerald-400" />
            <span className="hidden md:inline">{t('account')}</span>
          </button>

          {!hasRouteTools ? <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? t('themeLight') : t('themeDark')}
            title={theme === 'dark' ? t('lightTheme') : t('darkTheme')}
            className="product-header__control flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/90 text-zinc-300 transition-colors hover:border-emerald-700 hover:text-emerald-400"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button> : <div ref={mobileActionsRef} className="relative">
            <button
              ref={actionsTriggerRef}
              type="button"
              onClick={() => setMobileActionsOpen((open) => !open)}
              aria-label={t('moreActions')}
              aria-expanded={mobileActionsOpen}
              aria-controls="product-actions-popover"
              className="product-header__control flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/90 text-zinc-300 transition-colors hover:border-zinc-700 hover:bg-zinc-800"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
            {mobileActionsOpen && (
              <div ref={actionsPanelRef} id="product-actions-popover" className="product-actions-popover absolute right-0 top-12 z-50 max-h-[calc(100dvh-5rem)] w-[min(18rem,calc(100vw-1rem))] overflow-y-auto rounded-2xl border border-zinc-700 bg-zinc-950 p-2 shadow-2xl">
                {hasRouteTools && <>
                  <button
                    type="button"
                    onClick={() => { setDiscoveryLabOpen(true, 'overview'); setMobileActionsOpen(false); }}
                    className="flex w-full items-center gap-3 rounded-xl bg-sky-400/10 px-3 py-2.5 text-left text-sm font-semibold text-sky-200 transition-colors hover:bg-sky-400/15"
                  >
                    <Compass className="h-4 w-4 text-sky-300" />
                    {t('openCompass')}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setCampusExplorerOpen(true); setMobileActionsOpen(false); }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-zinc-100 transition-colors hover:bg-zinc-900"
                  >
                    <Building2 className="h-4 w-4 text-emerald-400" />
                    {t('openCampus')}
                  </button>
                  <div className="my-1 border-t border-zinc-800" />
                  <button
                    type="button"
                    onClick={() => { setIsEssayModalOpen(true); setMobileActionsOpen(false); }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-zinc-200 transition-colors hover:bg-zinc-900"
                  >
                    <FileText className="h-4 w-4 text-emerald-400" />
                    {t('essayAdvisor')}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setIsCalendarModalOpen(true); setMobileActionsOpen(false); }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-zinc-200 transition-colors hover:bg-zinc-900"
                  >
                    <Calendar className="h-4 w-4 text-emerald-400" />
                    {t('calendar')}
                  </button>
                </>}
                <button
                  type="button"
                  onClick={() => { onToggleTheme(); setMobileActionsOpen(false); }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-zinc-100 transition-colors hover:bg-zinc-900"
                >
                  {theme === 'dark' ? <Sun className="h-4 w-4 text-emerald-400" /> : <Moon className="h-4 w-4 text-emerald-400" />}
                  {theme === 'dark' ? t('lightTheme') : t('darkTheme')}
                </button>
                {hasRouteTools && <button
                  type="button"
                  onClick={() => { void restartRoute(); setMobileActionsOpen(false); }}
                  disabled={isResetting}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-zinc-300 transition-colors hover:bg-zinc-900"
                >
                  <RotateCcw className={`h-4 w-4 ${isResetting ? 'animate-spin' : ''}`} />
                  {t('startOver')}
                </button>}
                {hasRouteTools && currentStage >= 3 && (
                  <div className="mt-1 rounded-xl border border-zinc-800 bg-zinc-900/60 px-3 py-2.5">
                    <div className="flex items-center justify-between text-xs text-zinc-400"><span>{t('progress')}</span><strong className="font-mono text-zinc-100">{progressPercentage}%</strong></div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-800"><div className="h-full rounded-full bg-emerald-400" style={{ width: `${progressPercentage}%` }} /></div>
                  </div>
                )}
              </div>
            )}
          </div>}
        </div>
      </div>
    </header>
  );
};
