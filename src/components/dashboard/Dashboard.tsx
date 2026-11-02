import React from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { DiscoverySpotlight } from '../discovery/DiscoveryLab';
import { RoutePulse } from './RoutePulse';
import { ActionButton } from '../ui/ActionButton';

export const Dashboard: React.FC = () => {
  const {
    profile,
    recommendations,
    collegeRecommendations,
    diagnostics,
    roadmapTasks,
    progressPercentage,
    comparedUniIds,
    comparedCollegeIds,
    setCurrentStage,
    setCampusExplorerOpen,
  } = useApp();
  const { language } = useLanguage();
  const copy = language === 'kk' ? {
    workspace: 'Жеке кабинет', routeTitle: 'Сенің маршрутың', route: 'Бағдарламаларың, мерзімдерің және келесі қадамың - бір жерде', edit: 'Маршрутты өзгерту',
    next: 'Сенің келесі қадамың', allDone: 'Жоспардағы барлық тапсырма орындалды', results: 'Өтінім нәтижелерін тексеріңіз', openTask: 'Тапсырманы ашу',
    noPlan: 'Түсу жоспарын құрыңыз', noPlanText: 'Бағдарламаларды таңдағаннан кейін тапсырмалар мен мерзімдер осы жерде пайда болады',
    fitting: 'Ұсынылған бағдарламалар', continue: 'Бағдарламаларды таңдаңыз', allOptions: 'Барлық нұсқалар', emptyOptions: 'Ұсыныстарды көру үшін профильді толтырыңыз',
    manage: 'Тапсыру мерзімдері', manageText: 'Тапсырмаларды белгілеңіз, күнтізбені экспорттаңыз және өтінімнің маңызды кезеңдерін бақылаңыз', planTitle: 'Күнтізбе және тапсырмалар', openPlan: 'Жоспарды ашу',
    tools: 'Жеке кабинет', toolsText: 'Маршрут барысы, портфолио және Chach кеңестері', openAccount: 'Кабинетті ашу',
    chance: { requirements_met: 'Талаптар орындалды', requirements_missing: 'Талаптарды аяқтау керек', competition_uncertain: 'Конкурс нәтижесі белгісіз' },
    campusCode: 'TYSU Atlas', campusTitle: 'Өзіңді кампуста елестет', campusText: 'Жатақхана, аудиториялар, кітапхана - студенттік өмірің қандай болуы мүмкін екенін зертте', sourcePhoto: 'Авторы мен дереккөзі көрсетілген', licensed: 'Лицензиясы тексерілген', compareCampuses: 'Университеттерді салыстыру', exploreCampus: 'Atlas-ты ашу',
  } : language === 'en' ? {
    workspace: 'Personal workspace', routeTitle: 'Your route', route: 'Your programmes, deadlines and next move - all in one place', edit: 'Edit route',
    next: 'Your next move', allDone: 'Every task in your plan is complete', results: 'Check your application results', openTask: 'Open task',
    noPlan: 'Build your admissions plan', noPlanText: 'Choose programmes to see your tasks and deadlines here',
    fitting: 'Recommended programmes', continue: 'Choose your programmes', allOptions: 'All options', emptyOptions: 'Complete your profile to see recommendations',
    manage: 'Application deadlines', manageText: 'Complete tasks, export your calendar and keep track of your application milestones', planTitle: 'Calendar and tasks', openPlan: 'Open plan',
    tools: 'Your workspace', toolsText: 'Route progress, your portfolio and advice from Chach', openAccount: 'Open workspace',
    chance: { requirements_met: 'Requirements met', requirements_missing: 'Requirements to complete', competition_uncertain: 'Competition outcome uncertain' },
    campusCode: 'TYSU Atlas', campusTitle: 'Picture yourself on campus', campusText: 'Explore dorms, classrooms and libraries to get a feel for student life', sourcePhoto: 'Author and source included', licensed: 'Licence checked', compareCampuses: 'Compare universities', exploreCampus: 'Open Atlas',
  } : {
    workspace: 'Личный кабинет', routeTitle: 'Твой маршрут', route: 'Твои программы, сроки и следующий шаг - в одном месте', edit: 'Изменить маршрут',
    next: 'Твой следующий шаг', allDone: 'Все задачи плана выполнены', results: 'Проверь результаты заявок', openTask: 'Открыть задачу',
    noPlan: 'Собери план поступления', noPlanText: 'Выбери программы, чтобы увидеть здесь задачи и сроки подачи',
    fitting: 'Рекомендованные программы', continue: 'Выбери программы', allOptions: 'Все варианты', emptyOptions: 'Заполни профиль, чтобы увидеть рекомендации',
    manage: 'Сроки подачи', manageText: 'Отмечай задачи, экспортируй календарь и следи за этапами поступления', planTitle: 'Календарь и задачи', openPlan: 'Открыть план',
    tools: 'Личный кабинет', toolsText: 'Прогресс маршрута, портфолио и советы Chach', openAccount: 'Открыть кабинет',
    chance: { requirements_met: 'Требования закрыты', requirements_missing: 'Нужно закрыть требования', competition_uncertain: 'Результат конкурса неизвестен' },
    campusCode: 'TYSU Atlas', campusTitle: 'Представь себя в кампусе', campusText: 'Общежитие, аудитории, библиотека - посмотри, какой может быть твоя студенческая жизнь', sourcePhoto: 'С автором и первоисточником', licensed: 'Лицензия проверена', compareCampuses: 'Сравнение вузов', exploreCampus: 'Открыть Atlas',
  };

  const nextTask = roadmapTasks.find(task => !task.isCompleted);
  const taskDate = nextTask?.dueDate ? new Date(nextTask.dueDate) : null;
  const validTaskDate = taskDate && Number.isFinite(taskDate.getTime()) ? taskDate : null;
  const dateLocale = language === 'kk' ? 'kk-KZ' : language === 'en' ? 'en-GB' : 'ru-RU';
  const planningLabel = language === 'kk' ? 'Жеке жоспарыңда' : language === 'en' ? 'In your own plan' : 'По твоему плану';
  const completedTasks = roadmapTasks.filter(task => task.isCompleted).length;
  const hasTasks = roadmapTasks.length > 0;
  const topPrograms = recommendations.slice(0, 3);
  const topCollegePathways = collegeRecommendations.slice(0, 3);
  const isTipoRoute = (profile.level === 'college_student' || profile.level === 'college_graduate')
    && (profile.universityRouteVariant ?? 'full') !== 'full';
  const isAlternativeRoute = (profile.educationGoal ?? 'university') !== 'university';
  const optionCount = isAlternativeRoute ? collegeRecommendations.length : recommendations.length;
  const comparedCount = isAlternativeRoute ? comparedCollegeIds.length : comparedUniIds.length;
  const profileName = profile.name.trim();
  const hasPersonalName = Boolean(profileName)
    && !['имя', 'name', 'аты', 'есім'].includes(profileName.toLocaleLowerCase());
  const routeLabels = language === 'kk'
    ? { fitting: 'Ұсынылған бағыттар', evidence: 'Atlas · Қазақстан колледждері', evidenceTitle: 'Мамандық бойынша колледждерді табыңыз', evidenceText: 'ТжКБ ресми каталогын мамандық коды бойынша сүзіп, оқу орны туралы ашық дереккөздерді тексеріңіз', evidenceAction: 'Колледждерді табу', evidenceSource: 'Talap ресми картасы' }
    : language === 'en'
      ? { fitting: 'Matched directions', evidence: 'Atlas · Kazakhstan colleges', evidenceTitle: 'Find colleges by specialty', evidenceText: 'Filter the official TVET catalogue by specialty code and check each institution against open sources', evidenceAction: 'Find colleges', evidenceSource: 'Official Talap map' }
      : { fitting: 'Подходящие направления', evidence: 'Atlas · колледжи Казахстана', evidenceTitle: 'Найди колледжи по специальности', evidenceText: 'Отфильтруй официальный каталог ТиПО по коду специальности и проверь учебное заведение по открытым источникам', evidenceAction: 'Найти колледжи', evidenceSource: 'Официальная карта Talap' };

  return (
    <div className="dashboard-page admissions-dashboard">
      <header className="admissions-dashboard__intro">
        <div className="admissions-dashboard__intro-copy">
          <p className="admissions-dashboard__context">{copy.workspace}{hasPersonalName && <span> / {profileName}</span>}</p>
          <h1>{copy.routeTitle} <span>{profile.targetYear}</span></h1>
          <p className="admissions-dashboard__description">{copy.route}</p>
        </div>
        <button type="button" onClick={() => setCurrentStage(2)} className="admissions-dashboard__button admissions-dashboard__button--secondary">{copy.edit}</button>
      </header>

      <section className="admissions-dashboard__command" aria-label={copy.next}>
        <article className="admissions-dashboard__next">
          <div className="admissions-dashboard__next-copy">
            <div className="admissions-dashboard__next-meta">
              <span>{copy.next}</span>
              {nextTask?.dueLabel && !validTaskDate && <time dateTime={nextTask.dueDate}>{nextTask.dueLabel}</time>}
            </div>
            <h2>{nextTask?.title || (hasTasks ? copy.allDone : copy.noPlan)}</h2>
            <p>{nextTask?.description || (hasTasks ? copy.results : copy.noPlanText)}</p>
          </div>
          <div className="admissions-dashboard__next-side">
            {validTaskDate && <div className="admissions-dashboard__date-note">
              <span>{planningLabel}</span>
              <time dateTime={nextTask?.dueDate}><strong>{new Intl.DateTimeFormat(dateLocale, { day: '2-digit', timeZone: 'UTC' }).format(validTaskDate)}</strong><span>{new Intl.DateTimeFormat(dateLocale, { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(validTaskDate)}</span></time>
            </div>}
            <ActionButton tone="lime" onClick={() => setCurrentStage(nextTask ? 7 : hasTasks ? 6 : 4)} className="admissions-dashboard__next-action">
              {nextTask ? copy.openTask : hasTasks ? copy.openPlan : copy.allOptions}
            </ActionButton>
          </div>
        </article>

        <RoutePulse
          language={language}
          readinessScore={diagnostics.readinessScore}
          optionCount={optionCount}
          comparedCount={comparedCount}
          progressPercentage={progressPercentage}
          completedTasks={completedTasks}
          totalTasks={roadmapTasks.length}
          nextTask={nextTask}
          onNavigate={setCurrentStage}
        />
      </section>

      <section className="admissions-dashboard__content">
        <article className="admissions-dashboard__panel admissions-dashboard__programmes">
          <header className="admissions-dashboard__panel-header">
            <div><p className="admissions-dashboard__eyebrow">{isAlternativeRoute ? routeLabels.fitting : copy.fitting}</p><h2>{copy.continue}</h2></div>
            <button type="button" onClick={() => setCurrentStage(4)} className="admissions-dashboard__text-action">{copy.allOptions}<ArrowRight aria-hidden="true" /></button>
          </header>
          <div className="admissions-dashboard__programme-list">
            {isAlternativeRoute ? topCollegePathways.map(rec => (
              <button key={rec.pathway.id} type="button" onClick={() => setCurrentStage(4)} className="admissions-dashboard__programme">
                <span className="admissions-dashboard__programme-copy"><strong>{rec.pathway.title[language]}</strong><small>{rec.pathway.qualification[language]}</small></span>
                <span className="admissions-dashboard__programme-meta">{rec.matchScore}<span aria-hidden="true"> / 100</span></span>
              </button>
            )) : topPrograms.map(rec => (
              <button key={rec.university.id} type="button" onClick={() => setCurrentStage(4)} className="admissions-dashboard__programme">
                <span className="admissions-dashboard__programme-copy"><strong>{rec.university.name}</strong><small>{rec.university.programName}</small>{isTipoRoute && rec.tvetPathway && <small>{rec.tvetPathway.title}</small>}</span>
                <span className="admissions-dashboard__programme-meta">{isTipoRoute ? `${language === 'kk' ? 'Сәйкестік' : language === 'en' ? 'Fit' : 'Индекс'} ${rec.matchScore}` : copy.chance[rec.chanceCategory]}</span>
              </button>
            ))}
            {optionCount === 0 && <p className="admissions-dashboard__empty">{copy.emptyOptions}</p>}
          </div>
        </article>

        <article className="admissions-dashboard__panel admissions-dashboard__deadlines">
          <div><p className="admissions-dashboard__eyebrow">{copy.manage}</p><h2>{copy.planTitle}</h2><p>{copy.manageText}</p></div>
          <button type="button" onClick={() => setCurrentStage(6)} className="admissions-dashboard__text-action">{copy.openPlan}<ArrowRight aria-hidden="true" /></button>
        </article>
      </section>

      <DiscoverySpotlight />

      <section className="admissions-dashboard__features">
        {isAlternativeRoute && !isTipoRoute ? (
          <article className="admissions-dashboard__panel admissions-dashboard__atlas">
            <div className="admissions-dashboard__atlas-content">
              <p className="admissions-dashboard__eyebrow">{routeLabels.evidence}</p>
              <h2>{routeLabels.evidenceTitle}</h2>
              <p>{routeLabels.evidenceText}</p>
              <div className="admissions-dashboard__actions">
                <button type="button" onClick={() => setCampusExplorerOpen(true, { name: topCollegePathways[0]?.pathway.title[language] || '', kind: 'college', specialtyCode: topCollegePathways[0]?.pathway.specialtyCode, country: 'Kazakhstan' })} className="admissions-dashboard__button admissions-dashboard__button--secondary">{routeLabels.evidenceAction}<ArrowRight aria-hidden="true" /></button>
                <a href="https://map.talap.edu.kz/map/" target="_blank" rel="noreferrer" className="admissions-dashboard__text-action">{routeLabels.evidenceSource}<ArrowUpRight aria-hidden="true" /></a>
              </div>
            </div>
          </article>
        ) : (
          <article className="admissions-dashboard__panel admissions-dashboard__atlas">
            <div className="admissions-dashboard__atlas-content">
              <p className="admissions-dashboard__eyebrow">{copy.campusCode}</p>
              <h2>{copy.campusTitle}</h2>
              <p>{copy.campusText}</p>
              <ul className="admissions-dashboard__atlas-sources"><li>{copy.sourcePhoto}</li><li>{copy.licensed}</li><li>{copy.compareCampuses}</li></ul>
              <button type="button" onClick={() => setCampusExplorerOpen(true, isTipoRoute ? { name: '', kind: 'university', country: 'Kazakhstan' } : undefined)} className="admissions-dashboard__button admissions-dashboard__button--secondary">{copy.exploreCampus}<ArrowRight aria-hidden="true" /></button>
            </div>
          </article>
        )}

        <article className="admissions-dashboard__panel admissions-dashboard__account">
          <div><p className="admissions-dashboard__eyebrow">TYSU</p><h2>{copy.tools}</h2><p>{copy.toolsText}</p></div>
          <button type="button" onClick={() => window.dispatchEvent(new Event('open-account-hub'))} className="admissions-dashboard__text-action">{copy.openAccount}<ArrowRight aria-hidden="true" /></button>
        </article>
      </section>
    </div>
  );
};
