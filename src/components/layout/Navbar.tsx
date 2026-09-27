import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { DEMO_PRESETS } from '../../data/presets';
import { LanguageSwitcher } from './LanguageSwitcher';
import {
  Calendar,
  RotateCcw,
  FileText,
  UserRound,
  ChevronDown,
  Sparkles,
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
  const {
    currentStage,
    setCurrentStage,
    loadPreset,
    resetAll,
    setIsCalendarModalOpen,
    setIsEssayModalOpen,
    setCampusExplorerOpen,
    setDiscoveryLabOpen,
    progressPercentage
  } = useApp();

  const restartRoute = async () => {
    if (isResetting || !window.confirm(t('resetConfirm'))) return;
    setIsResetting(true);
    const didReset = await resetAll();
    setIsResetting(false);
    if (!didReset) window.alert(t('resetFailed'));
  };

  useEffect(() => {
    if (!mobileActionsOpen) return;
    const closeOnOutsidePress = (event: PointerEvent) => {
      if (!mobileActionsRef.current?.contains(event.target as Node)) setMobileActionsOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileActionsOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsidePress);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePress);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [mobileActionsOpen]);

  return (
    <header className="punch-header sticky top-0 z-40 w-full backdrop-blur-md bg-[#09090b]/90 border-b border-zinc-800/80 transition-all">
      <div className="max-w-7xl mx-auto min-h-[4.125rem] px-3 py-1.5 sm:min-h-[4.5rem] sm:px-6 sm:py-0 lg:px-8 flex items-center justify-between gap-2">
        {/* Brand */}
        <button
          type="button"
          onClick={() => setCurrentStage(1)}
          aria-label="TYSU.AI"
          className="group flex min-h-11 shrink-0 items-center gap-2 sm:gap-3 cursor-pointer"
        >
          <div className="punch-logo brand-mark h-12 w-12 overflow-hidden rounded-xl sm:h-[3.25rem] sm:w-[3.25rem]">
            <img
              src={`/brand/tysu-mark-${theme}.png`}
              alt=""
              aria-hidden="true"
              className={`block h-full w-full object-cover ${theme === 'light' ? 'scale-[1.43]' : 'scale-[1.55]'}`}
            />
          </div>
          <span className="hidden sm:inline font-extrabold text-base tracking-tight text-zinc-100">
            TYSU<span className="text-emerald-400 font-semibold">.AI</span>
          </span>
        </button>

        {/* Action Controls */}
        <div className="flex min-w-0 items-center justify-end gap-1.5 sm:gap-3">
          <LanguageSwitcher />
          <button
            type="button"
            onClick={() => setDiscoveryLabOpen(true, 'overview')}
            aria-label={t('openCompass')}
            title={t('openCompass')}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-700/70 bg-sky-400 text-zinc-950 shadow-[0_0_24px_rgba(56,189,248,.16)] transition hover:bg-sky-300 sm:h-9 sm:w-auto sm:gap-2 sm:px-3 sm:text-xs sm:font-bold"
          >
            <Compass className="h-4 w-4" />
            <span className="hidden xl:inline">{t('compass')}</span>
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? t('themeLight') : t('themeDark')}
            title={theme === 'dark' ? t('lightTheme') : t('darkTheme')}
            className="punch-theme-toggle hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900/90 text-zinc-300 transition hover:border-emerald-700 hover:text-emerald-400 sm:flex"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            onClick={() => setCampusExplorerOpen(true)}
            className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900/90 text-zinc-300 transition-colors hover:border-zinc-700 hover:bg-zinc-800 sm:flex sm:w-auto sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs sm:font-medium cursor-pointer"
            title={t('openCampus')}
          >
            <Building2 className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden lg:inline">{t('campus')}</span>
          </button>

          <div className="hidden items-center gap-2 lg:flex lg:gap-3">
          {/* Quick Jury Presets Dropdown */}
          <div className="hidden relative group">
            <button
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 border border-zinc-700/80 hover:border-zinc-600 transition-colors cursor-pointer"
              title="Готовые профили абитуриентов для быстрой проверки жюри"
            >
              <Sparkles className="w-3.5 h-3.5 text-zinc-400" />
              <span className="hidden xs:inline">Демо-профили</span>
              <span className="text-[10px] bg-zinc-800 text-zinc-300 px-1.5 py-0.5 rounded font-mono font-semibold">Жюри</span>
              <ChevronDown className="w-3 h-3 text-zinc-500 ml-0.5" />
            </button>

            {/* Menu */}
            <div className="absolute right-0 mt-1.5 w-80 rounded-xl bg-zinc-900 border border-zinc-800 shadow-2xl p-1.5 hidden group-hover:block group-focus-within:block animate-in fade-in zoom-in-95 duration-150 z-50">
              <div className="px-2.5 py-1.5 text-[10px] font-mono uppercase tracking-wider text-zinc-500 border-b border-zinc-800/80">
                Тестовые сценарии проверки (1 клик)
              </div>
              <div className="space-y-1 mt-1">
                {DEMO_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => loadPreset(preset)}
                    className="w-full text-left p-2.5 rounded-lg hover:bg-zinc-800/70 transition-colors group/item cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-zinc-200 group-hover/item:text-white">
                        {preset.title.split('—')[0]}
                      </span>
                      <span className="text-[10px] font-mono text-zinc-400">
                        {preset.profile.budget === 'grant_only' ? '100% грант' : 'бюджет'}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-0.5 line-clamp-1">
                      {preset.tagline}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* AI Essay Advisor */}
          <button
            onClick={() => setIsEssayModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 hover:border-zinc-700 transition-colors cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-zinc-400" />
            <span className="hidden md:inline">{t('essayAdvisor')}</span>
          </button>

          {/* Calendar Export */}
          <button
            onClick={() => setIsCalendarModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 hover:border-zinc-700 transition-colors cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5 text-zinc-400" />
            <span className="hidden sm:inline">{t('calendar')}</span>
          </button>

          {/* Progress bar */}
          {currentStage >= 3 && (
            <div className="hidden lg:flex items-center gap-2 pl-3 border-l border-zinc-800">
              <div className="text-right">
                <div className="text-[10px] font-mono text-zinc-400">{t('progress')}</div>
                <div className="text-xs font-mono font-bold text-zinc-200">{progressPercentage}%</div>
              </div>
              <div className="w-14 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-zinc-100 transition-all duration-300 rounded-full"
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>
            </div>
          )}

          {/* Reset */}
          <button
            onClick={restartRoute}
            disabled={isResetting}
            title={t('resetTitle')}
            aria-label={t('resetTitle')}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">{t('startOver')}</span>
          </button>

          <button
            onClick={() => window.dispatchEvent(new Event('open-account-hub'))}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 hover:border-zinc-700 transition-colors cursor-pointer"
            title={t('openAccount')}
          >
            <UserRound className="w-3.5 h-3.5 text-zinc-400" />
            <span className="hidden md:inline">{t('account')}</span>
          </button>
          </div>

          <div ref={mobileActionsRef} className="relative lg:hidden">
            <button
              type="button"
              onClick={() => setMobileActionsOpen((open) => !open)}
              aria-label={t('moreActions')}
              aria-expanded={mobileActionsOpen}
              aria-haspopup="menu"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/90 text-zinc-300 transition-colors hover:border-zinc-700 hover:bg-zinc-800"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
            {mobileActionsOpen && (
              <div role="menu" className="absolute right-0 top-12 z-50 max-h-[calc(100dvh-5rem)] w-[min(18rem,calc(100vw-1rem))] overflow-y-auto rounded-2xl border border-zinc-700 bg-zinc-950 p-2 shadow-2xl">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => { setDiscoveryLabOpen(true, 'thinking'); setMobileActionsOpen(false); }}
                  className="flex w-full items-center gap-3 rounded-xl bg-sky-400/10 px-3 py-2.5 text-left text-sm font-semibold text-sky-200 transition-colors hover:bg-sky-400/15"
                >
                  <Compass className="h-4 w-4 text-sky-300" />
                  {t('compass')} · {t('thinkingStyle')}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => { setDiscoveryLabOpen(true, 'career'); setMobileActionsOpen(false); }}
                  className="flex w-full items-center gap-3 rounded-xl bg-sky-400/10 px-3 py-2.5 text-left text-sm font-semibold text-sky-200 transition-colors hover:bg-sky-400/15"
                >
                  <Compass className="h-4 w-4 text-sky-300" />
                  {t('compass')} · {t('careerGuidance')}
                </button>
                <div className="my-1 border-t border-zinc-800" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => { setCampusExplorerOpen(true); setMobileActionsOpen(false); }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-zinc-100 transition-colors hover:bg-zinc-900"
                >
                  <Building2 className="h-4 w-4 text-emerald-400" />
                  {t('openCampus')}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => { window.dispatchEvent(new Event('open-account-hub')); setMobileActionsOpen(false); }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-zinc-100 transition-colors hover:bg-zinc-900"
                >
                  <UserRound className="h-4 w-4 text-emerald-400" />
                  {t('account')}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => { onToggleTheme(); setMobileActionsOpen(false); }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-zinc-100 transition-colors hover:bg-zinc-900"
                >
                  {theme === 'dark' ? <Sun className="h-4 w-4 text-emerald-400" /> : <Moon className="h-4 w-4 text-emerald-400" />}
                  {theme === 'dark' ? t('lightTheme') : t('darkTheme')}
                </button>
                <div className="my-1 border-t border-zinc-800" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => { setIsEssayModalOpen(true); setMobileActionsOpen(false); }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-zinc-200 transition-colors hover:bg-zinc-900"
                >
                  <FileText className="h-4 w-4 text-emerald-400" />
                  {t('essayAdvisor')}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => { setIsCalendarModalOpen(true); setMobileActionsOpen(false); }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-zinc-200 transition-colors hover:bg-zinc-900"
                >
                  <Calendar className="h-4 w-4 text-emerald-400" />
                  {t('calendar')}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => { void restartRoute(); setMobileActionsOpen(false); }}
                  disabled={isResetting}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-zinc-300 transition-colors hover:bg-zinc-900"
                >
                  <RotateCcw className={`h-4 w-4 ${isResetting ? 'animate-spin' : ''}`} />
                  {t('startOver')}
                </button>
                {currentStage >= 3 && (
                  <div className="mt-1 rounded-xl border border-zinc-800 bg-zinc-900/60 px-3 py-2.5">
                    <div className="flex items-center justify-between text-xs text-zinc-400"><span>{t('progress')}</span><strong className="font-mono text-zinc-100">{progressPercentage}%</strong></div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-800"><div className="h-full rounded-full bg-emerald-400" style={{ width: `${progressPercentage}%` }} /></div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
