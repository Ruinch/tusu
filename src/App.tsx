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
import { Dashboard } from './components/dashboard/Dashboard';
import { CampusExplorer } from './components/campus/CampusExplorer';
import { DiscoveryLab } from './components/discovery/DiscoveryLab';
import { LanguageProvider } from './context/LanguageContext';
import { AlternativeComparisonStage, AlternativeDiagnosticStage, AlternativeRecommendationsStage } from './components/college/AlternativeAdmissionStages';

const EssayAdvisorModal = lazy(() => import('./components/extra/EssayAdvisorModal').then(module => ({ default: module.EssayAdvisorModal })));
const CalendarExportModal = lazy(() => import('./components/extra/CalendarExportModal').then(module => ({ default: module.CalendarExportModal })));
const UniversityDetailModal = lazy(() => import('./components/extra/UniversityDetailModal').then(module => ({ default: module.UniversityDetailModal })));
type ColorTheme = 'dark' | 'light';
const THEME_STORAGE_KEY = 'tysu_theme_v1';

const MainContent: React.FC = () => {
  const { currentStage, profile, isCampusExplorerOpen, isDiscoveryLabOpen } = useApp();
  const mainRef = useRef<HTMLElement>(null);
  const initialRender = useRef(true);
  const hasRoute = isEducationRouteComplete(profile);
  // University applicants coming from college use the real university
  // recommendation and comparison screens. Only college/Grade 9 decisions use
  // the alternative institution flow.
  const usesAlternativeAdmissionsFlow = (profile.educationGoal ?? 'university') !== 'university';

  useEffect(() => {
    if (initialRender.current) {
      initialRender.current = false;
      return;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    mainRef.current?.focus({ preventScroll: true });
  }, [currentStage, isCampusExplorerOpen, isDiscoveryLabOpen]);

  return (
    <main id="main-content" ref={mainRef} tabIndex={-1} className="flex-1 w-full flex flex-col outline-none">
      <div key={currentStage} className="anim-fade-in-up">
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
    </main>
  );
};

const AppFrame: React.FC = () => {
  const { currentStage, profile, isCampusExplorerOpen, isDiscoveryLabOpen } = useApp();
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
    document.querySelector<HTMLMetaElement>('#app-theme-color')?.setAttribute('content', theme === 'dark' ? '#071426' : '#f6f8fb');
  }, [theme]);
  return (
      <div className={`punch-shell product-shell theme-${theme} oxide-shell ${!isCampusExplorerOpen && !isDiscoveryLabOpen && currentStage >= 2 ? 'has-stage-actions' : ''} min-h-screen selection:bg-blue-200 selection:text-slate-950 font-sans`}>
        <a className="skip-link" href="#main-content">Перейти к содержанию</a>
        <div className="punch-terminal min-h-screen flex flex-col">
          <Navbar theme={theme} onToggleTheme={() => setTheme(current => current === 'dark' ? 'light' : 'dark')} />
          {!isCampusExplorerOpen && !isDiscoveryLabOpen && (currentStage !== 1 || hasRoute) && <Stepper />}
          <MainContent />
          <Footer />
          <AccountHub />
          <AuthGate />
          <PrivacyPolicyModal />

          {/* These are loaded only when a user opens the corresponding action. */}
          <Suspense fallback={null}>
            <EssayAdvisorModal />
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
    <AppProvider>
      <AppFrame />
    </AppProvider>
    </LanguageProvider>
  );
}

export default App;
