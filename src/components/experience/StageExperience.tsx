import { useRef, type ReactElement, type ReactNode } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP);

export type StageExperienceVariant =
  | 'dashboard'
  | 'profile'
  | 'diagnostic'
  | 'recommendations'
  | 'compare'
  | 'roadmap'
  | 'focus'
  | 'atlas'
  | 'compass';

type StageExperienceProps = {
  children: ReactNode;
  variant: StageExperienceVariant;
  animate?: boolean;
};

const svgProps = {
  viewBox: '0 0 1600 1000',
  preserveAspectRatio: 'xMidYMid slice',
  focusable: 'false',
  'aria-hidden': true,
} as const;

function DashboardScene() {
  return (
    <svg {...svgProps} className="stage-experience__svg stage-experience__svg--dashboard">
      <g className="stage-experience__grid stage-experience__detail">
        {Array.from({ length: 8 }, (_, index) => <path key={`v-${index}`} d={`M${180 + index * 180} 70V930`} />)}
        {Array.from({ length: 5 }, (_, index) => <path key={`h-${index}`} d={`M70 ${170 + index * 165}H1530`} />)}
      </g>
      <path className="stage-experience__route stage-experience__route--draw" d="M90 790C300 770 330 520 565 535S835 740 1030 565 1265 260 1510 300" />
      <g className="stage-experience__nodes">
        <circle cx="90" cy="790" r="8" />
        <circle cx="565" cy="535" r="8" />
        <circle cx="1030" cy="565" r="8" />
        <circle cx="1510" cy="300" r="8" />
      </g>
      <g className="stage-experience__orbital stage-experience__float">
        <circle cx="1320" cy="190" r="86" />
        <circle cx="1320" cy="190" r="132" />
        <path d="M1188 190h264M1320 58v264" />
      </g>
    </svg>
  );
}

function ProfileScene() {
  return (
    <svg {...svgProps} className="stage-experience__svg stage-experience__svg--profile">
      <g className="stage-experience__profile-orbits stage-experience__float">
        <path d="M-110 260C230 50 520 120 665 420" />
        <path d="M-180 340C210 75 570 120 760 455" />
        <path d="M940 545C1135 870 1420 930 1710 690" />
        <path d="M865 580C1080 955 1470 1020 1770 740" />
      </g>
      <g className="stage-experience__profile-dots stage-experience__detail">
        <circle cx="178" cy="182" r="6" />
        <circle cx="292" cy="152" r="4" />
        <circle cx="1398" cy="830" r="6" />
        <circle cx="1260" cy="858" r="4" />
        <path d="M178 182l114-30M1260 858l138-28" />
      </g>
      <path className="stage-experience__profile-bracket" d="M95 390v-92h92M1413 702h92v-92" />
    </svg>
  );
}

function DiagnosticScene() {
  return (
    <svg {...svgProps} className="stage-experience__svg stage-experience__svg--diagnostic">
      <g className="stage-experience__diagnostic-radar stage-experience__float">
        <circle cx="1315" cy="290" r="190" />
        <circle cx="1315" cy="290" r="128" />
        <circle cx="1315" cy="290" r="66" />
        <path d="M1125 290h380M1315 100v380M1180 155l270 270M1450 155l-270 270" />
        <path className="stage-experience__sweep" d="M1315 290L1439 158A190 190 0 0 1 1505 290Z" />
      </g>
      <g className="stage-experience__diagnostic-bars stage-experience__detail">
        <rect x="115" y="695" width="38" height="150" rx="19" />
        <rect x="174" y="620" width="38" height="225" rx="19" />
        <rect x="233" y="738" width="38" height="107" rx="19" />
        <path d="M94 875h205" />
      </g>
      <path className="stage-experience__signal" d="M60 420h138l42-72 70 146 55-74h174" />
    </svg>
  );
}

function RecommendationsScene() {
  return (
    <svg {...svgProps} className="stage-experience__svg stage-experience__svg--recommendations">
      <g className="stage-experience__card-stack stage-experience__float">
        <rect x="1190" y="148" width="286" height="392" rx="28" transform="rotate(8 1333 344)" />
        <rect x="1134" y="184" width="286" height="392" rx="28" transform="rotate(2 1277 380)" />
        <rect x="1078" y="226" width="286" height="392" rx="28" transform="rotate(-5 1221 422)" />
        <path d="M1130 330h178M1112 380h206M1098 430h152" />
        <circle cx="1135" cy="505" r="21" />
        <path d="M1172 505h118" />
      </g>
      <g className="stage-experience__recommendation-sparks stage-experience__detail">
        <path d="M210 182v66M177 215h66" />
        <path d="M340 774v48M316 798h48" />
        <circle cx="450" cy="162" r="8" />
        <circle cx="252" cy="686" r="5" />
      </g>
      <path className="stage-experience__route stage-experience__route--draw" d="M80 830C260 700 370 735 520 620S745 365 940 405" />
    </svg>
  );
}

function CompareScene() {
  return (
    <svg {...svgProps} className="stage-experience__svg stage-experience__svg--compare">
      <g className="stage-experience__compare-columns stage-experience__float">
        <rect x="103" y="152" width="315" height="650" rx="30" />
        <rect x="1182" y="152" width="315" height="650" rx="30" />
        <path d="M160 270h198M160 346h142M160 422h218M160 498h164M1240 270h198M1240 346h142M1240 422h218M1240 498h164" />
      </g>
      <g className="stage-experience__compare-links stage-experience__detail">
        <path d="M418 270C660 210 940 210 1182 270" />
        <path d="M418 422C660 485 940 485 1182 422" />
        <path d="M418 610C675 725 925 725 1182 610" />
        <circle cx="800" cy="240" r="9" />
        <circle cx="800" cy="455" r="9" />
        <circle cx="800" cy="690" r="9" />
      </g>
      <path className="stage-experience__compare-axis" d="M800 112v776M758 154l42-42 42 42M758 846l42 42 42-42" />
    </svg>
  );
}

function RoadmapScene() {
  return (
    <svg {...svgProps} className="stage-experience__svg stage-experience__svg--roadmap">
      <path className="stage-experience__roadmap-track" d="M-70 790C170 870 305 700 360 550S500 250 720 335 930 740 1120 620 1295 205 1680 248" />
      <path className="stage-experience__roadmap-progress stage-experience__route--draw" d="M-70 790C170 870 305 700 360 550S500 250 720 335" />
      <g className="stage-experience__milestones">
        <circle cx="179" cy="790" r="18" />
        <circle cx="360" cy="550" r="18" />
        <circle cx="720" cy="335" r="18" />
        <circle cx="1120" cy="620" r="18" />
        <circle cx="1450" cy="250" r="18" />
      </g>
      <g className="stage-experience__roadmap-coordinates stage-experience__detail">
        <path d="M90 120h190M90 145h112M1320 850h190M1398 825h112" />
      </g>
    </svg>
  );
}

function FocusScene() {
  return (
    <svg {...svgProps} className="stage-experience__svg stage-experience__svg--focus">
      <g className="stage-experience__focus-target stage-experience__float">
        <circle cx="1300" cy="490" r="245" />
        <circle cx="1300" cy="490" r="165" />
        <circle cx="1300" cy="490" r="82" />
        <circle cx="1300" cy="490" r="12" />
        <path d="M1015 490h570M1300 205v570" />
      </g>
      <g className="stage-experience__focus-arrows stage-experience__detail">
        <path d="M80 650h320l-70-70M400 650l-70 70" />
        <path d="M170 760h320l-70-70M490 760l-70 70" />
      </g>
      <path className="stage-experience__focus-beam" d="M440 650L1300 490" />
    </svg>
  );
}

function AtlasScene() {
  return (
    <svg {...svgProps} className="stage-experience__svg stage-experience__svg--atlas">
      <g className="stage-experience__atlas-contours stage-experience__float">
        <path d="M-80 276C112 102 334 105 455 236S606 502 460 620 136 790-58 658" />
        <path d="M-22 315C132 175 298 174 393 275S507 488 402 574 160 697 4 604" />
        <path d="M46 352C154 250 265 251 329 319S408 465 336 523 178 604 72 544" />
      </g>
      <g className="stage-experience__atlas-frame">
        <rect x="1120" y="170" width="355" height="494" rx="30" />
        <path d="M1168 586l98-104 78 72 52-48 79 80" />
        <circle cx="1370" cy="290" r="42" />
        <path d="M1170 725h250M1170 770h174" />
      </g>
      <g className="stage-experience__atlas-pins stage-experience__detail">
        <path d="M610 188c0-36 29-65 65-65s65 29 65 65c0 50-65 112-65 112s-65-62-65-112Z" />
        <circle cx="675" cy="188" r="20" />
        <path d="M820 735c0-25 20-45 45-45s45 20 45 45c0 35-45 78-45 78s-45-43-45-78Z" />
        <circle cx="865" cy="735" r="13" />
      </g>
    </svg>
  );
}

function CompassScene() {
  return (
    <svg {...svgProps} className="stage-experience__svg stage-experience__svg--compass">
      <g className="stage-experience__compass-rose stage-experience__float">
        <circle cx="1270" cy="500" r="250" />
        <circle cx="1270" cy="500" r="180" />
        <path d="M1270 208l42 250 250 42-250 42-42 250-42-250-250-42 250-42Z" />
        <path d="M1064 294l174 174M1302 532l174 174M1476 294l-174 174M1238 532l-174 174" />
        <circle cx="1270" cy="500" r="16" />
      </g>
      <g className="stage-experience__compass-radar stage-experience__detail">
        <path d="M310 195l157 91 0 181-157 91-157-91V286Z" />
        <path d="M310 245l114 66v132l-114 66-114-66V311Z" />
        <path d="M310 195v363M153 286l314 181M467 286L153 467" />
        <path className="stage-experience__radar-value" d="M310 236l118 68-32 121-104 78-91-71-14-132Z" />
      </g>
    </svg>
  );
}

const SCENES: Record<StageExperienceVariant, () => ReactElement> = {
  dashboard: DashboardScene,
  profile: ProfileScene,
  diagnostic: DiagnosticScene,
  recommendations: RecommendationsScene,
  compare: CompareScene,
  roadmap: RoadmapScene,
  focus: FocusScene,
  atlas: AtlasScene,
  compass: CompassScene,
};

export function StageExperience({ animate = true, children, variant }: StageExperienceProps) {
  const Scene = SCENES[variant];
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (!animate) return;

    const motion = gsap.matchMedia();

    motion.add('(prefers-reduced-motion: no-preference)', () => {
      const targets = gsap.utils.toArray<HTMLElement>(
        '.stage-experience__content > .stage-insight, .stage-experience__scene',
        rootRef.current,
      );

      if (!targets.length) return;

      gsap.fromTo(
        targets,
        { autoAlpha: 0, y: 12 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.42,
          ease: 'power2.out',
          stagger: 0.055,
          overwrite: 'auto',
          clearProps: 'opacity,visibility,transform',
        },
      );
    });

    return () => motion.revert();
  }, { scope: rootRef, dependencies: [animate, variant], revertOnUpdate: true });

  return (
    <div ref={rootRef} className={`stage-experience stage-experience--${variant}`} data-experience={variant}>
      <div className="stage-experience__ambient" aria-hidden="true">
        <Scene />
      </div>
      <div className="stage-experience__content">{children}</div>
    </div>
  );
}
