import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { AppProvider, isEducationRouteComplete, useApp } from './context/AppContext';
import { Navbar } from './components/layout/Navbar';
import { Stepper } from './components/layout/Stepper';
import { Footer } from './components/layout/Footer';
import { Stage1Hero } from './components/stages/Stage1Hero';
import { Stage2Profile } from './components/stages/Stage2Profile';
import { Stage3Diagnostic } from './components/stages/Stage3Diagnostic';
import { Stage4Recommendations } from './components/stages/Stage4Recommendations';
import { Stage5Compare } from './components/stages/Stage5Compare';
import { Stage6Roadmap } from './components/stages/Stage6Roadmap';
import { Stage7NextAction } from './components/stages/Stage7NextAction';
import { AccountHub } from './components/extra/AccountHub';
import { AuthGate } from './components/extra/AuthGate';
import { PrivacyPolicyModal } from './components/extra/PrivacyPolicyModal';
import { TermsOfServiceModal } from './components/extra/TermsOfServiceModal';
import { CookieConsentBanner } from './components/extra/CookieConsentBanner';
import { DataRightsModal } from './components/extra/DataRightsModal';
import { KeyboardHelpModal } from './components/extra/KeyboardHelpModal';
import { useKeyboardNavigation } from './hooks/useKeyboardNavigation';
import { usePageSeo } from './hooks/usePageSeo';
import { Dashboard } from './components/dashboard/Dashboard';
import { CampusExplorer } from './components/campus/CampusExplorer';
import { DiscoveryLab } from './components/discovery/DiscoveryLab';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { AlternativeComparisonStage, AlternativeDiagnosticStage, AlternativeRecommendationsStage } from './components/college/AlternativeAdmissionStages';
import { AdmissionRegistryProvider } from './context/AdmissionRegistryContext';
import { StageExperience, type StageExperienceVariant } from './components/experience/StageExperience';
import { StageInsightRibbon } from './components/experience/StageInsightRibbon';
import './styles/experience.css';
import './styles/mobile-workspace.css';
import './styles/product-polish.css';

const EssayAdvisorModal = lazy(() => import('./components/extra/EssayAdvisorModal').then(module => ({ default: module.EssayAdvisorModal })));
const CalendarExportModal = lazy(() => import('./components/extra/CalendarExportModal').then(module => ({ default: module.CalendarExportModal })));
const UniversityDetailModal = lazy(() => import('./components/extra/UniversityDetailModal').then(module => ({ default: module.UniversityDetailModal })));
type ColorTheme = 'dark' | 'light';
const THEME_STORAGE_KEY = 'tysu_theme_v1';

const MainContent: React.FC = () => {
  const { currentStage, profile, isCampusExplorerOpen, isDiscoveryLabOpen, workspacePage } = useApp();
  const mainRef = useRef<HTMLElement>(null);
  const initialRender = useRef(true);
  const hasRoute = isEducationRouteComplete(profile);
  // University applicants coming from college use the real university
  // recommendation and comparison screens. Only college/Grade 9 decisions use
  // the alternative institution flow.
  const usesAlternativeAdmissionsFlow = (profile.educationGoal ?? 'university') !== 'university';
  const experienceVariant: StageExperienceVariant = isDiscoveryLabOpen
    ? 'compass'
    : isCampusExplorerOpen
      ? 'atlas'
      : currentStage === 2
        ? 'profile'
        : currentStage === 3
          ? 'diagnostic'
          : currentStage === 4
            ? 'recommendations'
            : currentStage === 5
              ? 'compare'
              : currentStage === 6
                ? 'roadmap'
                : currentStage === 7
                  ? 'focus'
                  : 'dashboard';

  useEffect(() => {
    if (initialRender.current) {
      initialRender.current = false;
      return;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    mainRef.current?.focus({ preventScroll: true });
    // A departing auth or programme dialog restores its saved scroll in a
    // microtask. Apply the new page position after that cleanup has finished.
    const frame = window.requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'auto' }));
    return () => window.cancelAnimationFrame(frame);
  }, [currentStage, isCampusExplorerOpen, isDiscoveryLabOpen, workspacePage]);

  return (
    <main id="main-content" ref={mainRef} tabIndex={-1} className="flex-1 w-full flex flex-col outline-none">
      {workspacePage === 'route' && <StageExperience
        variant={experienceVariant}
        animate={hasRoute || currentStage !== 1 || isDiscoveryLabOpen || isCampusExplorerOpen}
      >
        {!isDiscoveryLabOpen && !isCampusExplorerOpen && currentStage >= 2 && currentStage <= 6 && (
          <StageInsightRibbon stage={currentStage} />
        )}
        <div key={`${currentStage}-${experienceVariant}`} className="stage-experience__scene">
          {isDiscoveryLabOpen ? <DiscoveryLab /> : isCampusExplorerOpen ? <CampusExplorer /> : <>
          {currentStage === 1 && (hasRoute ? <Dashboard /> : <Stage1Hero />)}
          {currentStage === 2 && <Stage2Profile />}
          {currentStage === 3 && (usesAlternativeAdmissionsFlow ? <AlternativeDiagnosticStage /> : <Stage3Diagnostic />)}
          {currentStage === 4 && (usesAlternativeAdmissionsFlow ? <AlternativeRecommendationsStage /> : <Stage4Recommendations />)}
          {currentStage === 5 && (usesAlternativeAdmissionsFlow ? <AlternativeComparisonStage /> : <Stage5Compare />)}
          {currentStage === 6 && <Stage6Roadmap />}
          {currentStage === 7 && <Stage7NextAction />}
          </>}
        </div>
      </StageExperience>}
      <AccountHub />
      <Suspense fallback={workspacePage === 'essay' ? <p className="workspace-page-loading" role="status">TYSU...</p> : null}>
        <EssayAdvisorModal />
      </Suspense>
    </main>
  );
};

const AppFrame: React.FC = () => {
  useKeyboardNavigation();
  usePageSeo();
  const { language } = useLanguage();
  const { currentStage, profile, isCampusExplorerOpen, isDiscoveryLabOpen, workspacePage } = useApp();
  const hasRoute = isEducationRouteComplete(profile);
  const [theme, setTheme] = useState<ColorTheme>(() => {
    const storedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    return storedTheme === 'dark' || storedTheme === 'light' ? storedTheme : 'light';
  });
  useEffect(() => {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.classList.toggle('light', theme === 'light');
    document.querySelector<HTMLMetaElement>('#app-theme-color')?.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--product-bg').trim());
  }, [theme]);
  const showWorkspaceNavigation = workspacePage === 'route' && !isCampusExplorerOpen && !isDiscoveryLabOpen && (currentStage !== 1 || hasRoute);
  return (
      <div className={`punch-shell product-shell theme-${theme} ${showWorkspaceNavigation ? 'has-workspace-navigation' : ''} ${workspacePage === 'route' && !isCampusExplorerOpen && !isDiscoveryLabOpen && currentStage >= 2 ? 'has-stage-actions' : ''} min-h-screen font-sans`}>
        <a className="skip-link" href="#main-content" onClick={event => {
          event.preventDefault();
          const main = document.getElementById('main-content');
          main?.focus();
          main?.scrollIntoView({ block: 'start' });
        }}>{language === 'kk' ? 'Негізгі мазмұнға өту' : language === 'en' ? 'Skip to content' : 'Перейти к содержанию'}</a>
        <div className="punch-terminal min-h-screen flex flex-col">
          <Navbar theme={theme} onToggleTheme={() => setTheme(current => current === 'dark' ? 'light' : 'dark')} />
          {showWorkspaceNavigation && <Stepper />}
          <MainContent />
          <Footer />
          <AuthGate />
          <PrivacyPolicyModal />
          <TermsOfServiceModal />
          <DataRightsModal />
          <KeyboardHelpModal />
          <CookieConsentBanner />

          {/* These are loaded only when a user opens the corresponding action. */}
          <Suspense fallback={null}>
            <CalendarExportModal />
            <UniversityDetailModal />
          </Suspense>
        </div>
      </div>
  );
};

export function App() {
  return (
    <LanguageProvider>
      <AdmissionRegistryProvider>
        <AppProvider>
          <AppFrame />
        </AppProvider>
      </AdmissionRegistryProvider>
    </LanguageProvider>
  );
}

export default App;
