import React, { useState } from 'react';
import { ArrowUpRight, Check, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { DiscoverySpotlight } from '../discovery/DiscoveryLab';
import { ActionButton } from '../ui/ActionButton';
import campusLife from '../../assets/tysu-campus-life.webp';
import '../../styles/landing-youth.css';

type IntentIndex = 0 | 1 | 2;

export const Stage1Hero: React.FC = () => {
  const { profile, setCurrentStage, setCampusExplorerOpen, setDiscoveryLabOpen } = useApp();
  const { language } = useLanguage();
  const [activeIntent, setActiveIntent] = useState<IntentIndex>(0);
  const [studyPreview, setStudyPreview] = useState<0 | 1>(0);
  const copy = language === 'kk' ? {
    lead: 'Жолыңды', end: 'таңда',
    description: 'Саған сай мамандық пен оқу орнын тап. TYSU Қазақстанда не шетелде оқуға түсу жоспарын құруға көмектеседі.',
    start: 'Жолымды құру', atlas: 'Оқу орындарын көру',
    photoAlt: 'Кампус баспалдағында әңгімелесіп отырған екі жас студент',
    photoCaption: 'Сенің келесі тарауың', year: 'Оқуға түсу',
    masthead: 'Таңдаудан оқуға түсуге дейін', previewLabel: 'Қайдан бастайтыныңды көр',
    studyChoices: ['Университет', 'Колледж'], previewEyebrow: 'Бастау нүктесі',
    previewTitles: ['Университетке жолың', 'Колледжге жолың'],
    previewFields: [
      [['Қызығушылық', 'Өзіңе сай бағыт'], ['Емтихандар', 'ҰБТ не халықаралық'], ['Бюджет', 'Грант не ақылы оқу']],
      [['Қызығушылық', 'Саған жақын мамандық'], ['Оқу', '9 не 11-сыныптан кейін'], ['Қабылдау', 'Аттестат пен талаптар']],
    ],
    shortSteps: ['Өзің туралы', 'Бағыт', 'Салыстыру', 'Жоспар'],
    routeTitle: 'Таңдауыңнан баста', routeText: 'Өзің туралы білгенің нақты жоспарға айналады.',
    steps: [
      ['Өзің туралы айт', 'Оқу, емтихан, қызығушылық және бюджет'],
      ['Бағытты таңда', 'Қазақстан не шетел, университет не колледж'],
      ['Нұсқаларды салыстыр', 'Бағдарламалар, талаптар және дереккөздер'],
      ['Өз жоспарыңмен жүр', 'Міндеттер, мерзімдер және келесі қадам'],
    ],
    evidence: 'Талаптарды бастапқы дереккөзден тексеруге болады.',
    intentTitle: 'Неден бастаймыз?', intentDescription: 'Барлық жауабын бірден білудің қажеті жоқ. Қазір өзіңе маңыздысын таңда.',
    choices: ['Өзімді түсіну', 'Оқу орнын таңдау', 'Жоспар құру'],
    intents: [
      { title: 'Саған не қызық?', text: 'Compass қызығушылығың мен әдеттеріңді зерттеуге көмектеседі. Өз жолың туралы ойлануға жақсы бастау.', action: 'Compass-ты ашу', detail: 'Екі сауалнама: мінез-құлық және кәсіби қызығушылық' },
      { title: 'Қайда оқығың келеді?', text: 'Atlas-та университеттер мен колледждерді ізде. Бағдарламаларға, кампусқа және бастапқы дереккөздерге қара.', action: 'Atlas-ты ашу', detail: 'Университеттер, колледждер және кампус материалдары' },
      { title: 'Келесі қадамың қандай?', text: 'Оқу, емтихан және бюджет туралы айт. Содан кейін нұсқаларды салыстырып, өз жоспарыңды құра аласың.', action: 'Профильді толтыру', detail: 'Сенің профиліңе сай бағдарламалар мен міндеттер' },
    ],
  } : language === 'en' ? {
    lead: 'Apply', end: 'your way',
    description: 'Find a subject and a place that fit you. TYSU helps you plan your next step in Kazakhstan or abroad.',
    start: 'Build my route', atlas: 'Explore places to study',
    photoAlt: 'Two young adult students talking together on campus steps',
    photoCaption: 'Your next chapter', year: 'Study year',
    masthead: 'From first choice to application', previewLabel: 'See where your route starts',
    studyChoices: ['University', 'College'], previewEyebrow: 'Your starting point',
    previewTitles: ['Your university route', 'Your college route'],
    previewFields: [
      [['Interests', 'A subject that fits'], ['Exams', 'UNT or international'], ['Budget', 'Grant or tuition']],
      [['Interests', 'A profession for you'], ['Education', 'After grade 9 or 11'], ['Admission', 'School record and criteria']],
    ],
    shortSteps: ['Your profile', 'Direction', 'Compare', 'Your plan'],
    routeTitle: 'Start with your choice', routeText: 'Turn what you know about yourself into a plan.',
    steps: [
      ['Start with your profile', 'Education, exams, interests and budget'],
      ['Choose your direction', 'Kazakhstan or abroad, university or college'],
      ['Compare your options', 'Programmes, requirements and their sources'],
      ['Follow your plan', 'Tasks, deadlines and your next action'],
    ],
    evidence: 'Check requirements against their original sources.',
    intentTitle: 'Where shall we start?', intentDescription: 'You do not need every answer yet. Choose what matters to you right now.',
    choices: ['Find my interests', 'Find a place', 'Make a plan'],
    intents: [
      { title: 'What drives you?', text: 'Explore your interests and everyday habits with Compass. Give yourself a starting point for deciding what comes next.', action: 'Open Compass', detail: 'Two questionnaires: behaviour and career interests' },
      { title: 'Where could you study?', text: 'Find universities and colleges in Atlas. Look at programmes, campus materials and their original sources.', action: 'Open Atlas', detail: 'Universities, colleges and campus materials' },
      { title: 'What is your next step?', text: 'Tell us about your studies, exams and budget. Then compare your options and put your application plan together.', action: 'Start my profile', detail: 'Programmes and tasks based on your profile' },
    ],
  } : {
    lead: 'Поступай', end: 'по-своему',
    description: 'Найди своё направление и место, где захочется учиться. TYSU поможет собрать план поступления в Казахстане или за рубежом.',
    start: 'Построить мой маршрут', atlas: 'Посмотреть, где учиться',
    photoAlt: 'Двое молодых студентов разговаривают на ступенях кампуса',
    photoCaption: 'Твоя следующая глава', year: 'Поступление',
    masthead: 'От выбора до поступления', previewLabel: 'Посмотри, с чего начнётся маршрут',
    studyChoices: ['Университет', 'Колледж'], previewEyebrow: 'Точка старта',
    previewTitles: ['Твой маршрут в вуз', 'Твой маршрут в колледж'],
    previewFields: [
      [['Интересы', 'Направление по душе'], ['Экзамены', 'ЕНТ или международные'], ['Бюджет', 'Грант или платное']],
      [['Интересы', 'Близкая тебе профессия'], ['Учёба', 'После 9 или 11 класса'], ['Поступление', 'Аттестат и требования']],
    ],
    shortSteps: ['О себе', 'Направление', 'Сравнение', 'Твой план'],
    routeTitle: 'Всё начинается с тебя', routeText: 'То, что ты знаешь о себе, превращается в понятный план.',
    steps: [
      ['Расскажи о себе', 'Учёба, экзамены, интересы и бюджет'],
      ['Выбери направление', 'Казахстан или зарубежье, вуз или колледж'],
      ['Сравни варианты', 'Программы, требования и их источники'],
      ['Двигайся по плану', 'Задачи, дедлайны и следующий шаг'],
    ],
    evidence: 'Требования можно проверить по первоисточникам.',
    intentTitle: 'С чего начнём?', intentDescription: 'Необязательно сразу знать все ответы. Выбери то, что волнует тебя сейчас.',
    choices: ['Найти своё', 'Выбрать место', 'Собрать план'],
    intents: [
      { title: 'А что тебе интересно?', text: 'Посмотри на свои интересы и привычки с Compass. Это отправная точка, чтобы подумать, какое направление тебе ближе.', action: 'Открыть Compass', detail: 'Две анкеты: поведение и профессиональные интересы' },
      { title: 'Где ты хочешь учиться?', text: 'Найди вузы и колледжи в Atlas. Посмотри программы, материалы о кампусе и первоисточники, прежде чем выбирать.', action: 'Открыть Atlas', detail: 'Вузы, колледжи и материалы о студенческой жизни' },
      { title: 'Что делать дальше?', text: 'Расскажи об учёбе, экзаменах и бюджете. Потом сможешь сравнить варианты и собрать свой план поступления.', action: 'Заполнить профиль', detail: 'Программы и задачи с опорой на твой профиль' },
    ],
  };
  const intent = copy.intents[activeIntent];
  const openIntent = () => {
    if (activeIntent === 0) setDiscoveryLabOpen(true, 'overview');
    else if (activeIntent === 1) setCampusExplorerOpen(true);
    else setCurrentStage(2);
  };

  return (
    <div className="youth-landing">
      <section className="youth-poster" aria-labelledby="youth-hero-title">
        <header className="youth-poster__masthead">
          <span className="youth-poster__signature"><svg width="44" height="20" viewBox="0 0 44 20" fill="none" aria-hidden="true"><circle cx="4" cy="15" r="3" /><path d="M8 15h12a6 6 0 0 0 6-6 6 6 0 0 1 6-6h9m-5-2 5 2-5 3" /></svg>{copy.masthead}</span>
          <span className="youth-poster__year"><span>{copy.year}</span><strong>{profile.targetYear}</strong></span>
        </header>
        <div className="youth-poster__content">
          <h1 id="youth-hero-title" className="youth-poster__title">
            <span><span>{copy.lead}</span></span>{' '}<span><span>{copy.end}</span></span>
          </h1>
          <p className="youth-poster__description">{copy.description}</p>
          <div className="youth-study-choice" role="group" aria-label={copy.previewLabel}>
            <p>{copy.previewLabel}</p>
            <div>{copy.studyChoices.map((choice, index) => <button key={choice} type="button" aria-pressed={studyPreview === index} aria-controls="youth-route-preview" onClick={() => setStudyPreview(index as 0 | 1)}><span>{choice}</span><Check aria-hidden="true" size={16} /></button>)}</div>
          </div>
          <div className="youth-poster__actions">
            <ActionButton type="button" tone="lime" onClick={() => setCurrentStage(2)}>{copy.start}</ActionButton>
            <button type="button" onClick={() => setCampusExplorerOpen(true)} className="youth-poster__secondary">{copy.atlas}<ArrowUpRight aria-hidden="true" size={18} /></button>
          </div>
        </div>
        <figure className="youth-poster__visual">
          <div className="youth-poster__photo"><img src={campusLife} alt={copy.photoAlt} width="1448" height="1086" fetchPriority="high" /></div>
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
            {copy.choices.map((choice, index) => <button key={choice} type="button" aria-pressed={activeIntent === index} aria-controls="youth-intent" onClick={() => setActiveIntent(index as IntentIndex)}>
              <span>{choice}</span>{activeIntent === index ? <Check aria-hidden="true" size={20} /> : <ArrowUpRight aria-hidden="true" size={20} />}
            </button>)}
          </div>
          <div id="youth-intent" className="youth-start__preview" aria-live="polite" aria-atomic="true">
            <h3>{intent.title}</h3><p>{intent.text}</p>
            <ActionButton type="button" tone="brand" onClick={openIntent} className="youth-start__action">{intent.action}</ActionButton>
            <p className="youth-start__detail">{intent.detail}</p>
          </div>
        </div>
      </section>
      <DiscoverySpotlight variant="landing" />
    </div>
  );
};
