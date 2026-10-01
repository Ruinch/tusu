import React from 'react';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  ArrowRight,
  BookOpen,
  Building2,
  CalendarDays,
  Compass,
  Map,
  Sparkles,
  Target,
} from 'lucide-react';
import { DiscoverySpotlight } from '../discovery/DiscoveryLab';

export const Dashboard: React.FC = () => {
  const {
    profile,
    recommendations,
    collegeRecommendations,
    roadmapTasks,
    progressPercentage,
    setCurrentStage,
    setCampusExplorerOpen,
  } = useApp();
  const { language } = useLanguage();
  const copy = language === 'kk' ? {
    workspace: 'Жеке кабинет', hello: 'Сәлем', route: 'Бағдарламалар, әрекеттер мен мерзімдер сіздің жеке түсу бағытыңызға жиналды.', edit: 'Маршрутты өзгерту',
    progress: 'Түсу жоспары', complete: 'тапсырма орындалды', next: 'Жақын міндет', allDone: 'Барлық тапсырма орындалды', results: 'Өтінім нәтижелерін тексеріңіз',
    programmes: 'Сәйкес бағдарламалар', variants: 'әртүрлі өтініш жолы бар нұсқа', fitting: 'Ұсынылған бағдарламалар', continue: 'Іріктеуді жалғастыру', allOptions: 'Барлық нұсқалар',
    manage: 'Мерзімдер бақылауда', manageText: 'Тапсырмаларды белгілеңіз, күнтізбені экспорттаңыз және өтінімнің маңызды кезеңдерін жіберіп алмаңыз.', openPlan: 'Жоспарды ашу',
    tools: 'Түсу штабы', toolsText: 'Келесі қадам, бағыт барысы, жеке сигнал, портфолио және Chach бір жұмыс кеңістігінде.', openAccount: 'Штабты ашу',
    chance: { requirements_met: 'Талаптар орындалды', requirements_missing: 'Талаптарды аяқтау керек', competition_uncertain: 'Конкурс нәтижесі белгісіз' },
    campusCode: 'TYSU Atlas', campusTitle: 'Университетті таңдамай тұрып кампусты көріңіз', campusText: 'Жатақхана, аудитория, кітапхана және студенттік өмір туралы материалдар авторы, лицензиясы және бастапқы дереккөзімен көрсетіледі.', sourcePhoto: 'Дереккөзі бар фото', licensed: 'Лицензиясы тексерілген', compareCampuses: 'Университеттерді салыстыру', exploreCampus: 'Atlas-ты ашу',
  } : language === 'en' ? {
    workspace: 'Personal workspace', hello: 'Hello', route: 'Programmes, actions and deadlines are organised around your personal admissions route.', edit: 'Edit route',
    progress: 'Admissions plan', complete: 'tasks completed', next: 'Next priority', allDone: 'All tasks completed', results: 'Check application results',
    programmes: 'Matched programmes', variants: 'options with different application routes', fitting: 'Recommended programmes', continue: 'Continue your shortlist', allOptions: 'All options',
    manage: 'Keep deadlines under control', manageText: 'Complete tasks, export your calendar and keep every important application milestone in view.', openPlan: 'Open plan',
    tools: 'Admissions command centre', toolsText: 'Your next action, route progress, personal signal, portfolio and Chach in one focused workspace.', openAccount: 'Open command centre',
    chance: { requirements_met: 'Requirements met', requirements_missing: 'Requirements to complete', competition_uncertain: 'Competition outcome uncertain' },
    campusCode: 'TYSU Atlas', campusTitle: 'See the campus before choosing a university', campusText: 'Dorms, classrooms, libraries and student life are shown with the author, licence and original source for every material.', sourcePhoto: 'Sourced photos', licensed: 'Licence checked', compareCampuses: 'Compare universities', exploreCampus: 'Open Atlas',
  } : {
    workspace: 'Личный кабинет', hello: 'Привет', route: 'Программы, действия и дедлайны собраны вокруг твоего личного маршрута поступления.', edit: 'Изменить маршрут',
    progress: 'План поступления', complete: 'задач выполнено', next: 'Ближайшая задача', allDone: 'Все задачи выполнены', results: 'Проверь результаты заявок',
    programmes: 'Подходящие программы', variants: 'вариантов с разными маршрутами подачи', fitting: 'Рекомендованные программы', continue: 'Продолжить подбор', allOptions: 'Все варианты',
    manage: 'Держи дедлайны под контролем', manageText: 'Отмечай задачи, экспортируй календарь и не теряй важные этапы подачи.', openPlan: 'Открыть план',
    tools: 'Штаб поступления', toolsText: 'Следующий шаг, прогресс маршрута, личный сигнал, портфолио и Chach в одном рабочем пространстве.', openAccount: 'Открыть штаб',
    chance: { requirements_met: 'Требования закрыты', requirements_missing: 'Нужно закрыть требования', competition_uncertain: 'Высокая неопределённость конкурса' },
    campusCode: 'TYSU Atlas', campusTitle: 'Посмотри кампус до того, как выберешь вуз', campusText: 'Общежития, аудитории, библиотеки и студенческая жизнь показываются с автором, лицензией и первоисточником каждого материала.', sourcePhoto: 'Фото с источником', licensed: 'Лицензия проверена', compareCampuses: 'Сравнение вузов', exploreCampus: 'Открыть Atlas',
  };

  const nextTask = roadmapTasks.find(task => !task.isCompleted);
  const completedTasks = roadmapTasks.filter(task => task.isCompleted).length;
  const topPrograms = recommendations.slice(0, 3);
  const topCollegePathways = collegeRecommendations.slice(0, 3);
  const isTipoRoute = (profile.level === 'college_student' || profile.level === 'college_graduate')
    && (profile.universityRouteVariant ?? 'full') !== 'full';
  const isAlternativeRoute = (profile.educationGoal ?? 'university') !== 'university';
  const optionCount = isAlternativeRoute ? collegeRecommendations.length : recommendations.length;
  const routeLabels = language === 'kk'
    ? { options: 'Бағыттар', variants: 'профильге сәйкес мамандық бағыты', fitting: 'Ұсынылған бағыттар', evidence: 'Atlas · Қазақстан колледждері', evidenceTitle: 'Мамандық бойынша нақты колледждерді табыңыз', evidenceText: 'Atlas ресми ТжКБ каталогын мамандық коды бойынша сүзеді, содан кейін оқу орнын ашық дереккөздер арқылы тексеруге көмектеседі.', evidenceAction: 'Колледждерді табу', evidenceSource: 'Talap ресми картасы' }
    : language === 'en'
      ? { options: 'Directions', variants: 'specialty directions matched to the profile', fitting: 'Matched directions', evidence: 'Atlas · Kazakhstan colleges', evidenceTitle: 'Find real colleges by specialty', evidenceText: 'Atlas filters the official TVET catalogue by specialty code, then helps verify each institution against open sources.', evidenceAction: 'Find colleges', evidenceSource: 'Official Talap map' }
      : { options: 'Направления', variants: 'направлений специальностей под профиль', fitting: 'Подходящие направления', evidence: 'Atlas · колледжи Казахстана', evidenceTitle: 'Найди реальные колледжи по специальности', evidenceText: 'Atlas фильтрует официальный каталог ТиПО по коду специальности, а затем помогает проверить учреждение по открытым источникам.', evidenceAction: 'Найти колледжи', evidenceSource: 'Официальная карта Talap' };

  return (
    <div className="dashboard-page mx-auto w-full max-w-7xl space-y-6 px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
      <header className="dashboard-intro">
        <div className="dashboard-intro__copy">
          <div className="punch-kicker">{copy.workspace}</div>
          <h1>{copy.hello}, {profile.name}</h1>
          <p>{copy.route} {profile.targetYear}.</p>
        </div>
        <button type="button" onClick={() => setCurrentStage(2)} className="dashboard-route-button">
          <Compass aria-hidden="true" />
          {copy.edit}
        </button>
      </header>

      <section className="dashboard-command-grid" aria-label={copy.workspace}>
        <button type="button" onClick={() => setCurrentStage(7)} className="dashboard-next-card">
          <span className="dashboard-next-card__topline"><span>{copy.next}</span><Target aria-hidden="true" /></span>
          <strong>{nextTask?.title || copy.allDone}</strong>
          <span className="dashboard-next-card__footer"><span>{nextTask?.dueLabel || copy.results}</span><ArrowRight aria-hidden="true" /></span>
        </button>

        <div className="dashboard-metrics">
          <button type="button" onClick={() => setCurrentStage(6)} className="dashboard-metric-card">
            <span className="dashboard-metric-card__header"><span>{copy.progress}</span><Map aria-hidden="true" /></span>
            <span className="dashboard-metric-card__value">{progressPercentage}%</span>
            <span className="dashboard-metric-card__caption">{completedTasks} / {roadmapTasks.length} {copy.complete}</span>
            <span className="dashboard-progress-track" role="progressbar" aria-label={copy.progress} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressPercentage}>
              <span style={{ width: `${progressPercentage}%` }} />
            </span>
          </button>
          <button type="button" onClick={() => setCurrentStage(4)} className="dashboard-metric-card">
            <span className="dashboard-metric-card__header"><span>{isAlternativeRoute ? routeLabels.options : copy.programmes}</span><BookOpen aria-hidden="true" /></span>
            <span className="dashboard-metric-card__value">{optionCount}</span>
            <span className="dashboard-metric-card__caption">{isAlternativeRoute ? routeLabels.variants : copy.variants}</span>
          </button>
        </div>
      </section>

      <DiscoverySpotlight />

      <section className="dashboard-content-grid">
        <article className="dashboard-panel dashboard-programmes">
          <header className="dashboard-panel__header">
            <div><div className="dashboard-panel__eyebrow">{isAlternativeRoute ? routeLabels.fitting : copy.fitting}</div><h2>{copy.continue}</h2></div>
            <button type="button" onClick={() => setCurrentStage(4)} className="dashboard-text-action">{copy.allOptions}<ArrowRight aria-hidden="true" /></button>
          </header>
          <div className="dashboard-programme-list">
            {isAlternativeRoute ? topCollegePathways.map(rec => (
              <button key={rec.pathway.id} type="button" onClick={() => setCurrentStage(4)} className="dashboard-programme-row">
                <span><strong>{rec.pathway.title[language]}</strong><small>{rec.pathway.qualification[language]}</small></span>
                <span className="dashboard-programme-row__meta">{rec.matchScore}</span>
              </button>
            )) : topPrograms.map(rec => (
              <button key={rec.university.id} type="button" onClick={() => setCurrentStage(4)} className="dashboard-programme-row">
                <span><strong>{rec.university.name}</strong><small>{rec.university.programName}</small>{isTipoRoute && rec.tvetPathway && <small className="dashboard-programme-row__path">{rec.tvetPathway.title}</small>}</span>
                <span className="dashboard-programme-row__meta">{isTipoRoute ? `${language === 'kk' ? 'сәйкестік' : language === 'en' ? 'fit' : 'индекс'} ${rec.matchScore}` : copy.chance[rec.chanceCategory]}</span>
              </button>
            ))}
          </div>
        </article>

        <article className="dashboard-panel dashboard-deadlines">
          <div className="dashboard-panel__icon"><CalendarDays aria-hidden="true" /></div>
          <h2>{copy.manage}</h2>
          <p>{copy.manageText}</p>
          <button type="button" onClick={() => setCurrentStage(6)} className="dashboard-text-action">{copy.openPlan}<ArrowRight aria-hidden="true" /></button>
        </article>
      </section>

      <section className="dashboard-feature-grid">
        {isAlternativeRoute && !isTipoRoute ? (
          <article className="dashboard-atlas-card">
            <div className="dashboard-atlas-card__content">
              <div className="dashboard-panel__eyebrow"><Map aria-hidden="true" />{routeLabels.evidence}</div>
              <h2>{routeLabels.evidenceTitle}</h2>
              <p>{routeLabels.evidenceText}</p>
              <div className="dashboard-atlas-card__actions">
                <button type="button" onClick={() => setCampusExplorerOpen(true, { name: topCollegePathways[0]?.pathway.title[language] || '', kind: 'college', specialtyCode: topCollegePathways[0]?.pathway.specialtyCode, country: 'Kazakhstan' })} className="dashboard-primary-action">{routeLabels.evidenceAction}<ArrowRight aria-hidden="true" /></button>
                <a href="https://map.talap.edu.kz/map/" target="_blank" rel="noreferrer" className="dashboard-secondary-action">{routeLabels.evidenceSource}<span aria-hidden="true">↗</span></a>
              </div>
            </div>
          </article>
        ) : (
          <article className="dashboard-atlas-card">
            <div className="dashboard-atlas-card__content">
              <div className="dashboard-panel__eyebrow"><Building2 aria-hidden="true" />{copy.campusCode}</div>
              <h2>{copy.campusTitle}</h2>
              <p>{copy.campusText}</p>
              <div className="dashboard-atlas-card__signals"><span>{copy.sourcePhoto}</span><span>{copy.licensed}</span><span>{copy.compareCampuses}</span></div>
              <button type="button" onClick={() => setCampusExplorerOpen(true, isTipoRoute ? { name: '', kind: 'university', country: 'Kazakhstan' } : undefined)} className="dashboard-primary-action">{copy.exploreCampus}<ArrowRight aria-hidden="true" /></button>
            </div>
          </article>
        )}

        <article className="dashboard-panel dashboard-tools-card">
          <div className="dashboard-panel__icon"><Sparkles aria-hidden="true" /></div>
          <h2>{copy.tools}</h2>
          <p>{copy.toolsText}</p>
          <button type="button" onClick={() => window.dispatchEvent(new Event('open-account-hub'))} className="dashboard-text-action">{copy.openAccount}<ArrowRight aria-hidden="true" /></button>
        </article>
      </section>
    </div>
  );
};
