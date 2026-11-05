import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { DiscoverySpotlight } from '../discovery/DiscoveryLab';
import { PublicLanding } from '../landing/PublicLanding';
import type { IntentIndex, StudyPreviewIndex } from '../landing/publicLandingCopy';
import campusLife from '../../assets/tysu-campus-life.webp';

export function Stage1Hero() {
  const { profile, setCurrentStage, setCampusExplorerOpen, setDiscoveryLabOpen } = useApp();
  const { language } = useLanguage();
  const [activeIntent, setActiveIntent] = useState<IntentIndex>(0);
  const [studyPreview, setStudyPreview] = useState<StudyPreviewIndex>(0);
  const openIntent = (intent: IntentIndex) => {
    if (intent === 0) setDiscoveryLabOpen(true, 'overview');
    else if (intent === 1) setCampusExplorerOpen(true);
    else setCurrentStage(2);
  };
  return <PublicLanding
    language={language} heroImage={campusLife} targetYear={profile.targetYear}
    activeIntent={activeIntent} studyPreview={studyPreview}
    onIntentChange={setActiveIntent} onStudyPreviewChange={setStudyPreview}
    onStart={() => setCurrentStage(2)} onAtlas={() => setCampusExplorerOpen(true)} onIntentAction={openIntent}
  ><DiscoverySpotlight variant="landing" /></PublicLanding>;
}
