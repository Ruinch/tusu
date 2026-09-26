import React, { lazy, Suspense, useEffect, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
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
import { LanguageProvider, useLanguage } from './context/LanguageContext';

const EssayAdvisorModal = lazy(() => import('./components/extra/EssayAdvisorModal').then(module => ({ default: module.EssayAdvisorModal })));
const CalendarExportModal = lazy(() => import('./components/extra/CalendarExportModal').then(module => ({ default: module.CalendarExportModal })));
const UniversityDetailModal = lazy(() => import('./components/extra/UniversityDetailModal').then(module => ({ default: module.UniversityDetailModal })));
type ColorTheme = 'dark' | 'light';
const THEME_STORAGE_KEY = 'tysu_theme_v1';

const MainContent: React.FC = () => {
  const { currentStage, profile, isCampusExplorerOpen, isDiscoveryLabOpen } = useApp();
  const hasRoute = profile.name.trim().length > 0 && profile.fields.length > 0 && profile.targetCountries.length > 0;

  return (
    <main className="flex-1 w-full flex flex-col">
      <div key={currentStage} className="anim-fade-in-up">
        {isDiscoveryLabOpen ? <DiscoveryLab /> : isCampusExplorerOpen ? <CampusExplorer /> : <>
        {currentStage === 1 && (hasRoute ? <Dashboard /> : <Stage1Hero />)}
        {currentStage === 2 && <Stage2Profile />}
        {currentStage === 3 && <Stage3Diagnostic />}
        {currentStage === 4 && <Stage4Recommendations />}
        {currentStage === 5 && <Stage5Compare />}
        {currentStage === 6 && <Stage6Roadmap />}
        {currentStage === 7 && <Stage7NextAction />}
        </>}
      </div>
    </main>
  );
};

const AppFrame: React.FC = () => {
  const { isCampusExplorerOpen, isDiscoveryLabOpen } = useApp();
  const { t } = useLanguage();
  const [theme, setTheme] = useState<ColorTheme>(() => localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark');
  useEffect(() => {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);
  return (
      <div className={`punch-shell theme-${theme} oxide-shell min-h-screen bg-[#09090b] text-zinc-100 selection:bg-amber-200 selection:text-zinc-950 font-sans`}>
        <div className="punch-terminal min-h-screen flex flex-col">
          <Navbar theme={theme} onToggleTheme={() => setTheme(current => current === 'dark' ? 'light' : 'dark')} />
          <div className="punch-masthead" aria-label={isDiscoveryLabOpen ? t('mastheadCompassLabel') : isCampusExplorerOpen ? t('mastheadCampusLabel') : t('mastheadAdmissionsLabel')}>
            <div className="punch-masthead-mark">◉</div>
            <div><div className="punch-system-title">TYSU<span>.AI</span></div><div className="punch-system-subtitle">{isDiscoveryLabOpen ? t('mastheadCompass') : isCampusExplorerOpen ? t('mastheadCampus') : t('mastheadAdmissions')}</div></div>
          </div>
          {!isCampusExplorerOpen && !isDiscoveryLabOpen && <Stepper />}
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
