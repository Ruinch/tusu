import type { MouseEvent, ReactNode } from 'react';
import { ArrowUpRight, Check, ShieldCheck } from 'lucide-react';
import { publicLandingCopy, PUBLIC_LANDING_YEAR, type PublicLandingLanguage, type IntentIndex, type StudyPreviewIndex } from './publicLandingCopy';
import '../../styles/landing-youth.css';
import '../../styles/action-button.css';

export type PublicLandingProps = {
  language?: PublicLandingLanguage;
  heroImage: string;
  targetYear?: number;
  activeIntent?: IntentIndex;
  studyPreview?: StudyPreviewIndex;
  onIntentChange?: (intent: IntentIndex) => void;
  onStudyPreviewChange?: (preview: StudyPreviewIndex) => void;
  onStart?: () => void;
  onAtlas?: () => void;
  onIntentAction?: (intent: IntentIndex) => void;
  children?: ReactNode;
};

function activate(action?: () => void) {
  return (event: MouseEvent<HTMLAnchorElement>) => {
    if (!action) return;
    event.preventDefault();
    action();
  };
}

function LandingAction({ children, tone, onActivate, className = '' }: { children: ReactNode; tone: 'brand' | 'lime'; onActivate?: () => void; className?: string }) {
  return <a href="#account" onClick={activate(onActivate)} data-tone={tone} className={`tysu-action ${className}`}>
    <span className="tysu-action__label">{children}</span><span className="tysu-action__icon" aria-hidden="true"><ArrowUpRight /></span>
  </a>;
}

/** The public marketing content is identical in the browser and static HTML.
 * Applicant state, storage and protected tools stay in the Stage1 client wrapper.
 */
export function PublicLanding({ language = 'ru', heroImage, targetYear = PUBLIC_LANDING_YEAR, activeIntent = 0, studyPreview = 0, onIntentChange, onStudyPreviewChange, onStart, onAtlas, onIntentAction, children }: PublicLandingProps) {
  const copy = publicLandingCopy(language);
  const intent = copy.intents[activeIntent];
  return (
    <div className="youth-landing">
      <section className="youth-poster" aria-labelledby="youth-hero-title">
        <header className="youth-poster__masthead">
          <span className="youth-poster__signature"><svg width="44" height="20" viewBox="0 0 44 20" fill="none" aria-hidden="true"><circle cx="4" cy="15" r="3" /><path d="M8 15h12a6 6 0 0 0 6-6 6 6 0 0 1 6-6h9m-5-2 5 2-5 3" /></svg>{copy.masthead}</span>
          <span className="youth-poster__year"><span>{copy.year}</span><strong>{targetYear}</strong></span>
        </header>
        <div className="youth-poster__content">
          <h1 id="youth-hero-title" className="youth-poster__title">
            <span><span>{copy.lead}</span></span>{' '}<span><span>{copy.end}</span></span>
          </h1>
          <p className="youth-poster__description">{copy.description}</p>
          <div className="youth-study-choice" role="group" aria-label={copy.previewLabel}>
            <p>{copy.previewLabel}</p>
            <div>{copy.studyChoices.map((choice, index) => <button key={choice} type="button" aria-pressed={studyPreview === index} aria-controls="youth-route-preview" onClick={() => onStudyPreviewChange?.(index as StudyPreviewIndex)}><span>{choice}</span><Check aria-hidden="true" size={16} /></button>)}</div>
          </div>
          <div className="youth-poster__actions">
            <LandingAction tone="lime" onActivate={onStart}>{copy.start}</LandingAction>
            <a href="#account" onClick={activate(onAtlas)} className="youth-poster__secondary">{copy.atlas}<ArrowUpRight aria-hidden="true" size={18} /></a>
          </div>
        </div>
        <figure className="youth-poster__visual">
          <div className="youth-poster__photo"><img src={heroImage} alt={copy.photoAlt} width="1448" height="1086" fetchPriority="high" /></div>
          <div id="youth-route-preview" className="youth-route-preview" aria-live="polite" aria-atomic="true">
            <div className="youth-route-preview__heading"><span>01</span><p>{copy.previewEyebrow}</p><ArrowUpRight aria-hidden="true" size={20} /></div>
            <h2>{copy.previewTitles[studyPreview]}</h2>
            <dl>{copy.previewFields[studyPreview].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          </div>
          <figcaption>{copy.photoCaption}<ArrowUpRight aria-hidden="true" size={18} /></figcaption>
        </figure>
        <ol className="youth-poster__path" aria-hidden="true">{copy.shortSteps.map((step, index) => <li key={step}><span>{`0${index + 1}`}</span><p>{step}</p></li>)}</ol>
      </section>
      <section className="youth-route" aria-labelledby="youth-route-title">
        <header><h2 id="youth-route-title">{copy.routeTitle}</h2><p>{copy.routeText}</p></header>
        <ol>{copy.steps.map(([title, description], index) => <li key={title}><span className="youth-route__number">{`0${index + 1}`}<ArrowUpRight aria-hidden="true" size={22} /></span><strong>{title}</strong><p>{description}</p></li>)}</ol>
        <p className="youth-route__source"><ShieldCheck aria-hidden="true" size={18} />{copy.evidence}</p>
      </section>
      <section className="youth-start" aria-labelledby="youth-start-title">
        <header><h2 id="youth-start-title">{copy.intentTitle}</h2><p>{copy.intentDescription}</p></header>
        <div className="youth-start__workspace">
          <div className="youth-start__choices" role="group" aria-label={copy.intentTitle}>
            {copy.choices.map((choice, index) => <button key={choice} type="button" aria-pressed={activeIntent === index} aria-controls="youth-intent" onClick={() => onIntentChange?.(index as IntentIndex)}>
              <span>{choice}</span>{activeIntent === index ? <Check aria-hidden="true" size={20} /> : <ArrowUpRight aria-hidden="true" size={20} />}
            </button>)}
          </div>
          <div id="youth-intent" className="youth-start__preview" aria-live="polite" aria-atomic="true">
            <h3>{intent.title}</h3><p>{intent.text}</p>
            <LandingAction tone="brand" onActivate={onIntentAction ? () => onIntentAction(activeIntent) : undefined} className="youth-start__action">{intent.action}</LandingAction>
            <p className="youth-start__detail">{intent.detail}</p>
          </div>
        </div>
      </section>
      {children}
    </div>
  );
}
