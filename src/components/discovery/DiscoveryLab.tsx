import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Compass,
  MessageCircle,
  RotateCcw,
  Timer,
} from 'lucide-react';
import { useApp, type DiscoveryTool } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { accountContent, type QuizQuestion } from '../../i18n/accountContent';
import {
  assessmentDimensionCopy,
  BIG_FIVE_DIMENSIONS,
  BIG_FIVE_ITEMS,
  RIASEC_DIMENSIONS,
  RIASEC_ITEMS,
  type BigFiveDimension,
  type RiasecDimension,
} from '../../data/discoveryAssessments';
import { scoreBigFive, scoreRiasec, type BigFiveProfile, type RiasecProfile } from '../../utils/discoveryScoring';
import { buildBigFiveInsights, buildCombinedInsights, buildRiasecInsights, type DiscoveryInsight } from '../../utils/discoveryInterpretation';
import { buildCompassAnalysisPrompt, getBigFiveProfileLabel, getRiasecProfileLabel } from '../../utils/compassAnalysis';
import {
  DISCOVERY_CHANGED_EVENT,
  readCareerSignalProfile,
  readCareerTrack,
  hasLegacyRiasecProfile,
  hasLegacyThinkingProfile,
  readRiasecProfile,
  readThinkingProfile,
  readThinkingType,
  saveRiasecProfile,
  saveThinkingProfile,
} from '../../utils/discoveryProfile';
import '../../styles/landing-compass.css';
import { ActionButton } from '../ui/ActionButton';

const discoveryCopy = {
  ru: {
    kicker: 'TYSU Compass · Самонаблюдение',
    title: 'Как вы действуете и что вам интересно',
    description: 'Две расширенные анкеты соединяют привычное поведение и профессиональные интересы в один подробный, проверяемый на практике профиль.',
    thinkingTitle: 'Психотест', thinkingText: 'Расширенный профиль по пяти шкалам: как вы исследуете новое, организуете работу, общаетесь, сотрудничаете и справляетесь с нагрузкой.', thinkingMeta: '40 утверждений · 9–12 минут',
    careerTitle: 'Профориентация по модели Голланда', careerText: '42 реальные учебные и рабочие ситуации раскрывают профиль RIASEC: что именно вам интересно делать, в какой среде и в какой роли.', careerMeta: '42 ситуации · 6 типов интереса · 9–12 минут',
    hollandKicker: 'Модель Голланда · RIASEC', hollandTitle: 'Шесть профессиональных сред - одна ведущая комбинация', hollandText: 'Результат показывает не «единственную профессию», а сочетание интересов к практическим, исследовательским, творческим, социальным, инициативным и организационным задачам.', hollandCode: 'Код интересов', hollandMethod: '42 авторские ситуации TYSU: по 7 на каждую шкалу. Считается интерес к самой деятельности, а не текущие навыки, оценки или престиж.',
    psychSubtitle: 'Оцените, как часто вы действительно ведёте себя так в последние 6–12 месяцев. Выбирайте обычное поведение, а не идеальный образ.',
    careerSubtitle: 'Оценивайте только интерес к деятельности - независимо от зарплаты, престижа, оценок и того, умеете ли вы это сейчас.',
    start: 'Начать', continue: 'Продолжить', completed: 'Результат сохранён', legacy: 'Есть результат старой версии - пройдите новую методику',
    combinedKicker: 'Совмещённый профиль', combinedTitle: 'Твой персональный компас', combinedEmpty: 'Пройди обе анкеты - Compass соединит привычный стиль поведения и профессиональные интересы в одну практическую карту.',
    thinkingLabel: 'Психологический профиль', careerLabel: 'Профиль интересов', thinkingResultLabel: 'Профиль по пяти шкалам', detailedTitle: 'Что это говорит о вашем способе действовать', combinedDetailTitle: 'Совмещённый разбор двух анкет',
    programmeAction: 'При выборе программы', programmeText: 'Сопоставляй профиль не с названием профессии, а с реальными задачами, средой и форматом обучения.',
    portfolioAction: 'Проверка реальностью', portfolioText: 'Сделай два коротких проекта из ведущих направлений и сравни не успех, а устойчивый интерес к процессу.',
    chachAction: 'Для следующего шага', chachText: 'Попроси Chach сопоставить шкалы с твоим маршрутом, но не превращать их в жёсткий профессиональный вердикт.',
    askChach: 'Разобрать профиль с Chach', backRoute: 'Вернуться к маршруту', overview: 'К обзору Compass', retake: 'Пройти заново',
    savedTitle: 'Профиль рассчитан', savedText: 'Результат сохранён в этом браузере и доступен в кабинете и контексте Chach.',
    agreement: ['Почти никогда', 'Редко', 'Иногда', 'Часто', 'Почти всегда'],
    interest: ['Совсем не нравится', 'Скорее не нравится', 'Нейтрально', 'Скорее нравится', 'Очень нравится'],
    scoreNotice: 'Проценты показывают выраженность ответов внутри этой анкеты. Это не клинический тест, не диагноз, не оценка способностей и не прогноз успеха.',
    qualityWarning: 'Все ответы одинаковы, поэтому анкета почти не различает направления. Это допустимый результат; если вы отвечали на автомате, анкету можно пройти ещё раз.',
    qualityNeutral: 'Большая часть ответов нейтральна, поэтому различия между шкалами слабее. Результат сохранён, но практические пробы будут особенно важны.',
    qualityGood: 'Анкета заполнена полностью; шкалы рассчитаны с учётом прямых и обратных утверждений.',
  },
  kk: {
    kicker: 'TYSU Compass · Өзін-өзі бақылау',
    title: 'Сіздің әрекет ету тәсіліңіз бен қызығушылықтарыңыз',
    description: 'Екі кеңейтілген сауалнама әдеттегі мінез-құлық пен кәсіби қызығушылықтарды бір егжей-тегжейлі, тәжірибеде тексерілетін профильге біріктіреді.',
    thinkingTitle: 'Психологиялық тест', thinkingText: 'Бес шкала бойынша кеңейтілген профиль: жаңаны зерттеу, жұмысты ұйымдастыру, қарым-қатынас, ынтымақтастық және жүктемеге төзімділік.', thinkingMeta: '40 тұжырым · 9–12 минут',
    careerTitle: 'Холланд моделі бойынша кәсіби бағдар', careerText: '42 нақты оқу және жұмыс жағдайы RIASEC профилін көрсетеді: қандай әрекет, орта және рөл сізге қызығырақ.', careerMeta: '42 жағдай · 6 қызығушылық түрі · 9–12 минут',
    hollandKicker: 'Холланд моделі · RIASEC', hollandTitle: 'Алты кәсіби орта - бір жетекші комбинация', hollandText: 'Нәтиже «жалғыз мамандықты» емес, практикалық, зерттеушілік, шығармашылық, әлеуметтік, бастамашыл және ұйымдастырушылық міндеттерге қызығушылық үйлесімін көрсетеді.', hollandCode: 'Қызығушылық коды', hollandMethod: 'TYSU әзірлеген 42 жағдай: әр шкалаға 7-ден. Қазіргі дағды, баға немесе бедел емес, әрекеттің өзіне қызығушылық есептеледі.',
    psychSubtitle: 'Соңғы 6–12 айда шынымен қаншалықты жиі осылай әрекет ететініңізді бағалаңыз. Мінсіз бейнені емес, әдеттегі мінез-құлықты таңдаңыз.',
    careerSubtitle: 'Жалақыны, беделді, бағаларды және қазіргі дағдыңызды есептемей, тек әрекеттің өзіне қызығушылығыңызды бағалаңыз.',
    start: 'Бастау', continue: 'Жалғастыру', completed: 'Нәтиже сақталды', legacy: 'Ескі нұсқаның нәтижесі бар - жаңа әдістемеден өтіңіз',
    combinedKicker: 'Біріккен профиль', combinedTitle: 'Сіздің жеке компасыңыз', combinedEmpty: 'Екі сауалнаманы да өтіңіз - Compass әдеттегі әрекет стилі мен кәсіби қызығушылықтарды бір практикалық картаға біріктіреді.',
    thinkingLabel: 'Психологиялық профиль', careerLabel: 'Қызығушылық профилі', thinkingResultLabel: 'Бес шкала бойынша профиль', detailedTitle: 'Бұл сіздің әрекет ету тәсіліңіз туралы не айтады', combinedDetailTitle: 'Екі сауалнаманың біріктірілген талдауы',
    programmeAction: 'Бағдарлама таңдағанда', programmeText: 'Профильді мамандық атауымен емес, нақты міндеттермен, ортамен және оқу форматымен салыстырыңыз.',
    portfolioAction: 'Тәжірибемен тексеру', portfolioText: 'Жетекші бағыттар бойынша екі шағын жоба жасап, жетістікті емес, үдеріске тұрақты қызығушылықты салыстырыңыз.',
    chachAction: 'Келесі қадам үшін', chachText: 'Chach-тан шкалаларды маршрутыңызбен салыстыруды сұраңыз, бірақ оларды қатаң кәсіби үкімге айналдырмаңыз.',
    askChach: 'Профильді Chach-пен талдау', backRoute: 'Маршрутқа оралу', overview: 'Compass шолуына', retake: 'Қайта өту',
    savedTitle: 'Профиль есептелді', savedText: 'Нәтиже осы браузерде сақталды және кабинет пен Chach контекстінде қолжетімді.',
    agreement: ['Ешқашан дерлік', 'Сирек', 'Кейде', 'Жиі', 'Әрдайым дерлік'],
    interest: ['Мүлде ұнамайды', 'Көбіне ұнамайды', 'Бейтарап', 'Көбіне ұнайды', 'Өте ұнайды'],
    scoreNotice: 'Пайыздар осы сауалнама ішіндегі жауаптардың айқындылығын көрсетеді. Бұл клиникалық тест те, диагноз да, қабілет бағасы немесе жетістік болжамы да емес.',
    qualityWarning: 'Барлық жауап бірдей болғандықтан, сауалнама бағыттарды ажырата алмайды. Бұл қалыпты нәтиже; егер автоматты түрде жауап берген болсаңыз, қайта өтуге болады.',
    qualityNeutral: 'Жауаптардың басым бөлігі бейтарап, сондықтан шкалалар арасындағы айырма әлсіз. Нәтиже сақталды, бірақ тәжірибелік сынақтар ерекше маңызды болады.',
    qualityGood: 'Сауалнама толық толтырылды; шкалалар тікелей және кері тұжырымдарды ескеріп есептелді.',
  },
  en: {
    kicker: 'TYSU Compass · Self-report profile',
    title: 'How you act and what interests you',
    description: 'Two extended questionnaires connect usual behaviour and vocational interests into one detailed profile designed for practical checking.',
    thinkingTitle: 'Psychological test', thinkingText: 'An extended five-scale profile: how you explore, organise work, communicate, cooperate, and respond to pressure.', thinkingMeta: '40 statements · 9–12 minutes',
    careerTitle: 'Holland-model career guidance', careerText: '42 realistic study and work situations reveal your RIASEC profile: the activities, environments, and roles that interest you.', careerMeta: '42 activities · 6 interest types · 9–12 minutes',
    hollandKicker: 'Holland model · RIASEC', hollandTitle: 'Six work environments, one leading combination', hollandText: 'The result does not prescribe one career. It shows a combination of interest in practical, investigative, creative, social, enterprising, and organising tasks.', hollandCode: 'Interest code', hollandMethod: '42 original TYSU situations, seven per scale. Scoring reflects interest in the activity itself-not current skill, grades, or prestige.',
    psychSubtitle: 'Rate how often you have actually behaved this way during the last 6–12 months. Choose your usual behaviour, not an ideal version of yourself.',
    careerSubtitle: 'Rate your interest in the activity itself, regardless of salary, prestige, grades, or whether you already have the skill.',
    start: 'Start', continue: 'Continue', completed: 'Result saved', legacy: 'An old-version result exists-complete the new method',
    combinedKicker: 'Combined profile', combinedTitle: 'Your personal compass', combinedEmpty: 'Complete both questionnaires and Compass will connect your usual behavioural style with your vocational interests in one practical map.',
    thinkingLabel: 'Personality profile', careerLabel: 'Interest profile', thinkingResultLabel: 'Profile across five scales', detailedTitle: 'What this says about how you tend to act', combinedDetailTitle: 'Combined interpretation of both questionnaires',
    programmeAction: 'When choosing a programme', programmeText: 'Compare the profile with real tasks, environments, and learning formats-not just degree titles.',
    portfolioAction: 'Reality check', portfolioText: 'Try two short projects from your leading areas and compare sustained interest in the process, not just performance.',
    chachAction: 'For your next move', chachText: 'Ask Chach to compare the scales with your route without turning them into a rigid career verdict.',
    askChach: 'Review my profile with Chach', backRoute: 'Back to my route', overview: 'Compass overview', retake: 'Retake',
    savedTitle: 'Profile calculated', savedText: 'The result is stored in this browser and is available in your workspace and Chach context.',
    agreement: ['Almost never', 'Rarely', 'Sometimes', 'Often', 'Almost always'],
    interest: ['Strongly dislike', 'Dislike', 'Neutral', 'Like', 'Strongly like'],
    scoreNotice: 'Percentages show how strongly your answers lean within this questionnaire. This is not a clinical test, diagnosis, ability score, or prediction of success.',
    qualityWarning: 'Every answer is the same, so the questionnaire cannot distinguish between areas. That can be a valid result; retake it only if you answered on autopilot.',
    qualityNeutral: 'Most answers are neutral, so the differences between scales are weaker. The result is saved, but practical trials will be especially important.',
    qualityGood: 'The questionnaire is complete; scoring accounts for both direct and reverse-keyed statements.',
  },
} as const;

function useDiscoveryResults() {
  const [thinkingProfile, setThinkingProfile] = useState<BigFiveProfile | null>(readThinkingProfile);
  const [riasecProfile, setRiasecProfile] = useState<RiasecProfile | null>(readRiasecProfile);
  const [hasLegacyThinking, setHasLegacyThinking] = useState(() => Boolean(readThinkingType()) || hasLegacyThinkingProfile());
  const [hasLegacyCareer, setHasLegacyCareer] = useState(() => Boolean(readCareerSignalProfile() || readCareerTrack()) || hasLegacyRiasecProfile());

  useEffect(() => {
    const refresh = () => {
      setThinkingProfile(readThinkingProfile());
      setRiasecProfile(readRiasecProfile());
      setHasLegacyThinking(Boolean(readThinkingType()) || hasLegacyThinkingProfile());
      setHasLegacyCareer(Boolean(readCareerSignalProfile() || readCareerTrack()) || hasLegacyRiasecProfile());
    };
    window.addEventListener(DISCOVERY_CHANGED_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(DISCOVERY_CHANGED_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  return { thinkingProfile, riasecProfile, hasLegacyThinking, hasLegacyCareer };
}

const riasecLabel = (profile: RiasecProfile, language: 'ru' | 'kk' | 'en') => (
  getRiasecProfileLabel(profile, language)
);

export function DiscoverySpotlight({ compact = false, headingLevel = 2, variant = 'default' }: { compact?: boolean; headingLevel?: 1 | 2; variant?: 'default' | 'landing' }) {
  const { language } = useLanguage();
  const { setDiscoveryLabOpen } = useApp();
  const copy = discoveryCopy[language];
  const Heading = headingLevel === 1 ? 'h1' : 'h2';
  const { thinkingProfile, riasecProfile, hasLegacyThinking, hasLegacyCareer } = useDiscoveryResults();
  const cards = [
    { tool: 'thinking' as const, title: copy.thinkingTitle, text: copy.thinkingText, meta: copy.thinkingMeta, value: thinkingProfile ? getBigFiveProfileLabel(thinkingProfile, language) : hasLegacyThinking ? copy.legacy : null, completed: Boolean(thinkingProfile) },
    { tool: 'career' as const, title: copy.careerTitle, text: copy.careerText, meta: copy.careerMeta, value: riasecProfile ? riasecLabel(riasecProfile, language) : hasLegacyCareer ? copy.legacy : null, completed: Boolean(riasecProfile) },
  ];

  if (variant === 'landing') {
    const landingCopy = {
      ru: {
        title: 'Узнай себя ближе',
        description: 'TYSU Compass помогает разобраться в своих привычках и интересах, чтобы выбирать направление с опорой на себя.',
        thinkingTitle: 'Как ты действуешь',
        thinkingText: 'Что тебе ближе: исследовать новое, общаться или всё раскладывать по полочкам?',
        careerTitle: 'Что тебе интересно',
        careerText: 'Примерь учебные и рабочие ситуации. Какие задачи ты выберешь для себя?',
        thinkingMeta: '40 утверждений',
        careerMeta: '42 ситуации',
        time: '9–12 минут',
        overview: 'Открыть Compass',
      },
      kk: {
        title: 'Өзіңді таны',
        description: 'TYSU Compass әдеттерің мен қызығушылықтарыңды түсініп, өзіңе сай бағыт таңдауға көмектеседі.',
        thinkingTitle: 'Қалай әрекет етесің',
        thinkingText: 'Жаңаны зерттеу, адамдармен араласу немесе бәрін реттеу - саған қайсысы жақын?',
        careerTitle: 'Сені не қызықтырады',
        careerText: 'Оқу мен жұмыстағы жағдайларды байқап көр. Өзің үшін қандай міндеттерді таңдар едің?',
        thinkingMeta: '40 тұжырым',
        careerMeta: '42 жағдай',
        time: '9–12 минут',
        overview: 'Compass ашу',
      },
      en: {
        title: 'Know yourself',
        description: 'TYSU Compass helps you understand your habits and interests, so you can choose a direction that feels like you.',
        thinkingTitle: 'How you approach things',
        thinkingText: 'Exploring something new, connecting with people, or getting things organised - what comes naturally?',
        careerTitle: 'What interests you',
        careerText: 'Try out study and work situations. Which tasks would you choose for yourself?',
        thinkingMeta: '40 statements',
        careerMeta: '42 situations',
        time: '9–12 minutes',
        overview: 'Explore Compass',
      },
    }[language];

    return (
      <section className="landing-compass">
        <div className="landing-compass-intro">
          <Heading className="landing-compass-heading">{landingCopy.title}</Heading>
          <p className="landing-compass-description">{landingCopy.description}</p>
          <ActionButton className="landing-compass-overview" onClick={() => setDiscoveryLabOpen(true, 'overview')}>
            {landingCopy.overview}
          </ActionButton>
        </div>
        <div className="landing-compass-tools">
          {cards.map(({ tool, value, completed }) => (
            <button key={tool} type="button" className="landing-compass-tool" onClick={() => setDiscoveryLabOpen(true, tool)}>
              <span className="landing-compass-tool-content">
                <strong className="landing-compass-tool-title">{tool === 'thinking' ? landingCopy.thinkingTitle : landingCopy.careerTitle}</strong>
                <span className="landing-compass-tool-description">{value || (tool === 'thinking' ? landingCopy.thinkingText : landingCopy.careerText)}</span>
                <span className="landing-compass-tool-meta">
                  <span>{tool === 'thinking' ? landingCopy.thinkingMeta : landingCopy.careerMeta}</span>
                  <span>{landingCopy.time}</span>
                  {completed && <span className="landing-compass-tool-completed">{copy.completed}</span>}
                </span>
              </span>
              <ArrowRight className="landing-compass-tool-arrow" aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className={`tools-workspace discovery-spotlight overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/40 ${compact ? 'p-4 sm:p-5' : 'p-5 sm:p-8'}`}>
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 font-sans text-xs normal-case tracking-normal text-sky-300"><Compass className="h-4 w-4" />{copy.kicker}</div>
          <Heading className={`${compact ? 'mt-2 text-xl' : 'mt-3 text-2xl sm:text-3xl'} font-semibold text-white`}>{copy.title}</Heading>
          {!compact && <p className="mt-2 text-sm leading-relaxed text-zinc-400">{copy.description}</p>}
        </div>
        <button type="button" onClick={() => setDiscoveryLabOpen(true, headingLevel === 1 ? 'thinking' : 'overview')} className="discovery-start-action inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-colors">
          {thinkingProfile || riasecProfile ? copy.continue : copy.start}<ArrowRight className="h-4 w-4" />
        </button>
      </div>
      <div className="discovery-assessments mt-6">
        {cards.map(({ tool, title, text: cardText, meta, value, completed }) => {
          const content = <>
            <span className="discovery-assessment-copy min-w-0 flex-1">
              <span className="discovery-assessment-heading flex flex-wrap items-center justify-between gap-2"><strong className="text-sm text-zinc-100">{title}</strong>{completed && <span className="rounded-full border border-emerald-800/70 bg-emerald-950/35 px-2 py-1 text-xs font-semibold text-emerald-300">{copy.completed}</span>}</span>
              <span className="mt-1 block text-sm leading-relaxed text-zinc-400">{value || cardText}</span>
              <span className="mt-3 flex items-center gap-2 font-sans text-xs text-zinc-500"><Timer className="h-3.5 w-3.5" />{meta}</span>
            </span>
          </>;
          const className = "discovery-tool-card group flex w-full items-start gap-4 py-5 text-left";
          return compact
            ? <article key={tool} className={className}>{content}</article>
            : <button key={tool} type="button" onClick={() => setDiscoveryLabOpen(true, tool)} className={`${className} transition-colors hover:border-sky-500/70 hover:bg-zinc-900/80`}>{content}</button>;
        })}
      </div>
    </section>
  );
}

export function DiscoveryLab() {
  const { language } = useLanguage();
  const { discoveryTool, setDiscoveryLabOpen } = useApp();
  const copy = discoveryCopy[language];
  const dimensions = assessmentDimensionCopy[language];
  const { thinkingProfile, riasecProfile } = useDiscoveryResults();
  const [retaking, setRetaking] = useState<DiscoveryTool | null>(null);

  const thinkingQuestions = useMemo<QuizQuestion[]>(() => BIG_FIVE_ITEMS.map(item => [item.prompt[language], [...copy.agreement]]), [copy.agreement, language]);
  const careerQuestions = useMemo<QuizQuestion[]>(() => RIASEC_ITEMS.map(item => [item.prompt[language], [...copy.interest]]), [copy.interest, language]);

  const finishThinking = (answers: string[]) => {
    saveThinkingProfile(scoreBigFive(answers.map(Number)));
    setRetaking(null);
  };

  const finishCareer = (answers: string[]) => {
    saveRiasecProfile(scoreRiasec(answers.map(Number)));
    setRetaking(null);
  };

  const thinkingLabel = thinkingProfile ? getBigFiveProfileLabel(thinkingProfile, language) : '-';
  const careerLabel = riasecProfile ? riasecLabel(riasecProfile, language) : '-';
  const hollandCode = riasecProfile
    ? riasecProfile.code || riasecProfile.ranking.slice(0, 2)
      .map(dimension => dimensions.riasec[dimension].code)
      .join('–')
    : '';
  const activeResult = discoveryTool === 'thinking' ? thinkingProfile : discoveryTool === 'career' ? riasecProfile : null;
  const shouldQuiz = discoveryTool !== 'overview' && (!activeResult || retaking === discoveryTool);

  const askChach = () => {
    window.dispatchEvent(new CustomEvent('open-chach', {
      detail: {
        prompt: buildCompassAnalysisPrompt(thinkingProfile, riasecProfile, language),
        action: 'compass_analysis',
      },
    }));
  };

  const activeProfile = discoveryTool === 'thinking' ? thinkingProfile : riasecProfile;
  const qualityConcern = Boolean(activeProfile?.quality.straightLine || (activeProfile?.quality.neutralShare ?? 0) >= 70);
  const qualityText = activeProfile?.quality.straightLine
    ? copy.qualityWarning
    : (activeProfile?.quality.neutralShare ?? 0) >= 70
      ? copy.qualityNeutral
      : copy.qualityGood;
  const activeInsights = discoveryTool === 'thinking' && thinkingProfile
    ? buildBigFiveInsights(thinkingProfile, language)
    : discoveryTool === 'career' && riasecProfile
      ? buildRiasecInsights(riasecProfile, language)
      : [];
  const combinedInsights = thinkingProfile && riasecProfile
    ? buildCombinedInsights(thinkingProfile, riasecProfile, language)
    : [];

  return (
    <div className="tools-workspace discovery-workspace mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={() => setDiscoveryLabOpen(false)} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-zinc-400 transition-colors hover:bg-zinc-900 hover:text-white"><ArrowLeft className="h-4 w-4" />{copy.backRoute}</button>
        {discoveryTool !== 'overview' && <button type="button" onClick={() => { setRetaking(null); setDiscoveryLabOpen(true, 'overview'); }} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-zinc-800 px-3 text-sm text-zinc-300 hover:bg-zinc-900"><Compass className="h-4 w-4" />{copy.overview}</button>}
      </div>

      {discoveryTool === 'overview' ? (
        <div className="space-y-6">
          <DiscoverySpotlight headingLevel={1} />
          <section className="discovery-profile-layout grid gap-6 lg:grid-cols-[.85fr_1.15fr]">
            <article className="rounded-2xl border border-zinc-800 bg-zinc-900/45 p-5 sm:p-6">
              <div className="font-sans text-xs normal-case tracking-normal text-emerald-400">{copy.combinedKicker}</div>
              <h2 className="mt-2 text-2xl font-semibold text-white">{copy.combinedTitle}</h2>
              {thinkingProfile || riasecProfile ? <div className="mt-5 grid gap-3">
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/55 p-4"><div className="text-xs font-sans normal-case text-zinc-500">{copy.thinkingLabel}</div><div className="mt-1 font-semibold text-zinc-100">{thinkingLabel}</div></div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/55 p-4"><div className="text-xs font-sans normal-case text-zinc-500">{copy.careerLabel}</div><div className="mt-1 font-semibold text-zinc-100">{careerLabel}</div>{riasecProfile?.code && <p className="mt-1 text-sm leading-relaxed text-zinc-400">{dimensions.riasec[riasecProfile.ranking[0]].description}</p>}</div>
              </div> : <p className="mt-4 text-sm leading-relaxed text-zinc-400">{copy.combinedEmpty}</p>}
            </article>
            <article className="rounded-2xl border border-zinc-800 bg-zinc-900/35 p-5 sm:p-6">
              <div className="discovery-next-steps grid gap-4">
                {[[copy.programmeAction, copy.programmeText], [copy.portfolioAction, copy.portfolioText], [copy.chachAction, copy.chachText]].map(([title, itemText], index) => <div key={title} className="discovery-next-step"><div className="discovery-step-number text-xs text-zinc-500">0{index + 1}</div><h3 className="text-sm font-semibold text-zinc-100">{title}</h3><p className="mt-1 text-sm leading-relaxed text-zinc-400">{itemText}</p></div>)}
              </div>
              <button type="button" onClick={askChach} disabled={!thinkingProfile && !riasecProfile} className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 text-sm font-semibold text-zinc-950 disabled:cursor-not-allowed disabled:opacity-40"><MessageCircle className="h-4 w-4" />{copy.askChach}</button>
            </article>
          </section>
          {combinedInsights.length > 0 && <section className="rounded-2xl border border-sky-900/60 bg-zinc-900/35 p-5 sm:p-6">
            <h2 className="text-xl font-semibold text-zinc-100">{copy.combinedDetailTitle}</h2>
            <InsightGrid insights={combinedInsights} />
          </section>}
        </div>
      ) : shouldQuiz ? (
        <DiscoveryQuiz
          key={`${discoveryTool}-${retaking ?? 'new'}`}
          title={discoveryTool === 'thinking' ? copy.thinkingTitle : copy.careerTitle}
          subtitle={discoveryTool === 'thinking' ? copy.psychSubtitle : copy.careerSubtitle}
          questions={discoveryTool === 'thinking' ? thinkingQuestions : careerQuestions}
          draftKey={discoveryTool}
          onDone={discoveryTool === 'thinking' ? finishThinking : finishCareer}
        />
      ) : (
        <section className="mx-auto max-w-3xl rounded-2xl border border-emerald-900/60 bg-zinc-900/45 p-5 sm:p-8">
          <CheckCircle2 className="h-10 w-10 text-emerald-400" />
          <div className="mt-5 font-sans text-xs normal-case tracking-normal text-emerald-400">{copy.savedTitle}</div>
          <h1 className="mt-2 break-words text-2xl font-semibold text-white sm:text-3xl">{discoveryTool === 'thinking' ? thinkingLabel : careerLabel}</h1>
          {discoveryTool === 'career' && riasecProfile && <div className="mt-5 rounded-2xl border border-sky-800/70 bg-sky-950/30 p-4 sm:p-5">
            <div className="font-sans text-xs normal-case tracking-normal text-sky-300">{copy.hollandKicker}</div>
            <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="max-w-xl">
                <h2 className="text-lg font-semibold text-zinc-100">{copy.hollandTitle}</h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400 sm:text-sm">{copy.hollandText}</p>
              </div>
              <div className="shrink-0 rounded-xl border border-sky-700/70 bg-zinc-950/55 px-4 py-3">
                <div className="font-sans text-xs normal-case text-zinc-500">{copy.hollandCode}</div>
                <div className="mt-1 font-sans text-xl font-semibold tracking-normal text-sky-200">{hollandCode}</div>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {RIASEC_DIMENSIONS.map(dimension => <div key={dimension} className="rounded-lg border border-zinc-800 bg-zinc-950/45 px-3 py-2 text-xs text-zinc-300"><span className="mr-2 font-sans font-semibold text-sky-300">{dimensions.riasec[dimension].code}</span>{dimensions.riasec[dimension].label}</div>)}
            </div>
            <p className="mt-4 text-sm leading-relaxed text-zinc-500 sm:text-xs">{copy.hollandMethod}</p>
          </div>}
          {discoveryTool === 'thinking' && thinkingProfile && <AssessmentBars<BigFiveDimension> ranking={BIG_FIVE_DIMENSIONS} scores={thinkingProfile.scores} getLabel={dimension => dimensions.bigFive[dimension].label} />}
          {discoveryTool === 'career' && riasecProfile && <AssessmentBars<RiasecDimension> ranking={riasecProfile.ranking} scores={riasecProfile.scores} getLabel={dimension => `${dimensions.riasec[dimension].code} · ${dimensions.riasec[dimension].label}`} />}
          <h2 className="mt-8 text-lg font-semibold text-zinc-100">{copy.detailedTitle}</h2>
          <InsightGrid insights={activeInsights} />
          <p className="mt-4 rounded-xl border border-zinc-800 bg-zinc-950/35 p-4 text-sm leading-relaxed text-zinc-400">{copy.scoreNotice}</p>
          <p className={`mt-3 rounded-xl border p-4 text-sm leading-relaxed ${qualityConcern ? 'border-amber-800/70 bg-amber-950/30 text-amber-200' : 'border-emerald-900/70 bg-emerald-950/20 text-emerald-200'}`}>{qualityText}</p>
          <p className="mt-5 text-sm leading-relaxed text-zinc-400">{copy.savedText}</p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <button type="button" onClick={() => setDiscoveryLabOpen(true, 'overview')} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 text-sm font-semibold text-zinc-950"><Compass className="h-4 w-4" />{copy.overview}</button>
            <button type="button" onClick={() => setRetaking(discoveryTool)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-zinc-700 px-4 text-sm text-zinc-300 hover:bg-zinc-900"><RotateCcw className="h-4 w-4" />{copy.retake}</button>
          </div>
        </section>
      )}
    </div>
  );
}

function InsightGrid({ insights }: { insights: DiscoveryInsight[] }) {
  return <div className="discovery-insights mt-4 grid gap-0">
    {insights.map((insight, index) => <article key={`${insight.title}-${index}`} className="discovery-insight py-5">
      <div className="font-sans text-xs text-zinc-500">{String(index + 1).padStart(2, '0')}</div>
      <h3 className="mt-3 text-sm font-semibold text-zinc-100">{insight.title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-zinc-400">{insight.text}</p>
    </article>)}
  </div>;
}

function AssessmentBars<D extends string>({ ranking, scores, getLabel }: { ranking: D[]; scores: Record<D, number>; getLabel: (dimension: D) => string }) {
  return <div className="mt-5 space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/45 p-4">
    {ranking.map(dimension => <div key={dimension}>
      <div className="mb-2 flex items-center justify-between gap-3 text-xs"><span className="min-w-0 text-zinc-300">{getLabel(dimension)}</span><span className="shrink-0 font-sans text-zinc-500">{scores[dimension]}/100</span></div>
      <div className="h-2 overflow-hidden rounded-full bg-zinc-800"><div className="discovery-progress-fill h-full rounded-full" style={{ width: `${scores[dimension]}%` }} /></div>
    </div>)}
  </div>;
}

function DiscoveryQuiz({ title, subtitle, questions, draftKey, onDone }: { title: string; subtitle: string; questions: QuizQuestion[]; draftKey: 'thinking' | 'career'; onDone: (answers: string[]) => void }) {
  const { language } = useLanguage();
  const copy = accountContent[language];
  const storageKey = `tysu_discovery_draft_v2_${draftKey}`;
  const [initialDraft] = useState(() => {
    try {
      const parsed = JSON.parse(sessionStorage.getItem(storageKey) || 'null') as { answers?: unknown; step?: unknown } | null;
      const answers = Array.isArray(parsed?.answers)
        ? parsed.answers.map(value => typeof value === 'string' && /^[0-4]$/.test(value) ? value : undefined)
        : [];
      const step = typeof parsed?.step === 'number' && Number.isInteger(parsed.step)
        ? Math.max(0, Math.min(questions.length - 1, parsed.step))
        : 0;
      return { answers: answers as string[], step };
    } catch {
      return { answers: [] as string[], step: 0 };
    }
  });
  const [answers, setAnswers] = useState<string[]>(initialDraft.answers);
  const [step, setStep] = useState(initialDraft.step);
  const [question, options] = questions[step];
  const isLast = step === questions.length - 1;
  const answeredCount = answers.filter(answer => answer !== undefined).length;

  useEffect(() => {
    try { sessionStorage.setItem(storageKey, JSON.stringify({ answers, step })); } catch { /* Draft persistence is best-effort. */ }
  }, [answers, step, storageKey]);

  const choose = (answer: string) => {
    setAnswers(current => {
      const next = [...current];
      next[step] = answer;
      return next;
    });
  };

  const finish = () => {
    const firstMissing = questions.findIndex((_, index) => answers[index] === undefined);
    if (firstMissing >= 0) {
      setStep(firstMissing);
      return;
    }
    onDone(questions.map((_, index) => answers[index]));
    try { sessionStorage.removeItem(storageKey); } catch { /* The completed profile is still saved normally. */ }
  };

  return (
    <section className="discovery-questionnaire mx-auto max-w-3xl overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/45">
      <header className="border-b border-zinc-800 p-4 sm:p-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div><div className="font-sans text-xs normal-case tracking-normal text-sky-300">{copy.questionProgress(step + 1, questions.length)}</div><h1 className="mt-2 text-2xl font-semibold text-white sm:text-3xl">{title}</h1><p className="mt-2 text-sm leading-relaxed text-zinc-400 sm:text-sm">{subtitle}</p></div>
          <div className="shrink-0 font-sans text-sm font-semibold text-zinc-300">{Math.round((answeredCount / questions.length) * 100)}%</div>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-zinc-800"><div className="discovery-progress-fill h-full rounded-full" style={{ width: `${(answeredCount / questions.length) * 100}%` }} /></div>
      </header>
      <div className="p-4 sm:p-8">
        <h2 className="text-lg font-semibold leading-relaxed text-zinc-100 sm:text-xl">{question}</h2>
        <div className="mt-5 grid gap-3 sm:mt-6 sm:gap-3">
          {options.map((option, index) => {
            const value = String(index);
            const selected = answers[step] === value;
            return <button key={option} type="button" aria-pressed={selected} onClick={() => choose(value)} className={`group flex min-h-14 w-full items-center gap-3 rounded-xl border p-4 text-left text-sm transition-colors sm:min-h-16 sm:gap-4 sm:p-4 ${selected ? 'border-sky-400 bg-sky-950/45 text-white' : 'border-zinc-800 bg-zinc-950/40 text-zinc-300 hover:border-zinc-600'}`}><span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${selected ? 'border-sky-300 bg-sky-300 text-zinc-950' : 'border-zinc-600 text-transparent'}`}>{selected && <Check className="h-4 w-4" />}</span><span className="leading-relaxed">{option}</span></button>;
          })}
        </div>
        <div className="mt-6 grid grid-cols-[auto_1fr] items-center gap-2 sm:mt-8 sm:flex sm:justify-between sm:gap-3">
          <button type="button" disabled={step === 0} onClick={() => setStep(current => current - 1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm text-zinc-400 hover:bg-zinc-900 hover:text-white disabled:opacity-30 sm:px-4"><ArrowLeft className="h-4 w-4" /><span className="hidden min-[360px]:inline">{copy.back}</span></button>
          <button type="button" disabled={answers[step] === undefined} onClick={() => isLast ? finish() : setStep(current => current + 1)} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 text-sm font-semibold text-zinc-950 disabled:opacity-40 sm:w-auto sm:px-5">{isLast ? copy.showResult : copy.nextQuestion}<ArrowRight className="h-4 w-4" /></button>
        </div>
      </div>
    </section>
  );
}
