import React from 'react';
import { Building2, LayoutDashboard, ListChecks, UserRound } from 'lucide-react';
import { StageNumber, useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';

interface WorkspacePage {
  stage: StageNumber;
  label: string;
}

interface WorkspaceSection {
  id: 'overview' | 'profile' | 'choice' | 'plan';
  label: string;
  description: string;
  pages: WorkspacePage[];
  icon: React.ComponentType<{ className?: string }>;
}

export const Stepper: React.FC = () => {
  const { currentStage, setCurrentStage, profile } = useApp();
  const { language } = useLanguage();
  const alternative = (profile.educationGoal ?? 'university') !== 'university';
  const tipo = !alternative
    && (profile.level === 'college_student' || profile.level === 'college_graduate')
    && (profile.universityRouteVariant ?? 'full') !== 'full';

  const copy = language === 'kk'
    ? {
        overview: 'Шолу', overviewDescription: 'Жеке маршрут', home: 'Басты бет',
        profile: 'Профиль', profileDescription: 'Деректер мен дайындық', form: 'Сауалнама', readiness: 'Дайындықты тексеру',
        choice: 'Таңдау', choiceDescription: 'Нұсқалар мен салыстыру', options: tipo ? 'Колледжден кейінгі ЖОО' : alternative ? 'Бағыттар' : 'ЖОО таңдау', compare: 'Салыстыру',
        plan: 'Жоспар', planDescription: 'Міндеттер мен фокус', roadmap: 'Түсу жоспары', focus: 'Келесі қадам',
        navigation: 'Жұмыс кеңістігінің навигациясы', page: 'Ағымдағы бөлім'
      }
    : language === 'en'
      ? {
          overview: 'Overview', overviewDescription: 'Your route', home: 'Home',
          profile: 'Profile', profileDescription: 'Details and readiness', form: 'Questionnaire', readiness: 'Readiness check',
          choice: 'Choices', choiceDescription: 'Options and comparison', options: tipo ? 'Universities after college' : alternative ? 'Pathways' : 'University shortlist', compare: 'Compare',
          plan: 'Plan', planDescription: 'Tasks and focus', roadmap: 'Admissions plan', focus: 'Next action',
          navigation: 'Workspace navigation', page: 'Current page'
        }
      : {
          overview: 'Обзор', overviewDescription: 'Твой маршрут', home: 'Главная',
          profile: 'Профиль', profileDescription: 'Данные и готовность', form: 'Анкета', readiness: 'Проверка готовности',
          choice: 'Выбор', choiceDescription: 'Варианты и сравнение', options: tipo ? 'Вузы после колледжа' : alternative ? 'Траектории' : 'Подбор вузов', compare: 'Сравнение',
          plan: 'План', planDescription: 'Задачи и фокус', roadmap: 'План поступления', focus: 'Следующий шаг',
          navigation: 'Навигация по рабочему пространству', page: 'Текущий раздел'
        };

  const sections: WorkspaceSection[] = [
    { id: 'overview', label: copy.overview, description: copy.overviewDescription, icon: LayoutDashboard, pages: [{ stage: 1, label: copy.home }] },
    { id: 'profile', label: copy.profile, description: copy.profileDescription, icon: UserRound, pages: [{ stage: 2, label: copy.form }, { stage: 3, label: copy.readiness }] },
    { id: 'choice', label: copy.choice, description: copy.choiceDescription, icon: Building2, pages: [{ stage: 4, label: copy.options }, { stage: 5, label: copy.compare }] },
    { id: 'plan', label: copy.plan, description: copy.planDescription, icon: ListChecks, pages: [{ stage: 6, label: copy.roadmap }, { stage: 7, label: copy.focus }] }
  ];
  const activeSection = sections.find(section => section.pages.some(page => page.stage === currentStage)) ?? sections[0];

  return (
    <div className={`workspace-navigation ${activeSection.pages.length === 1 ? 'workspace-navigation--mobile-contextless' : ''}`}>
      <div className="workspace-navigation__inner">
        <nav className="workspace-navigation__primary" aria-label={copy.navigation}>
          {sections.map(section => {
            const Icon = section.icon;
            const isActive = section.id === activeSection.id;
            return (
              <button
                key={section.id}
                type="button"
                onClick={() => setCurrentStage(section.pages[0].stage)}
                className={`workspace-navigation__section ${isActive ? 'workspace-navigation__section--active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon className="workspace-navigation__icon" />
                <span>
                  <strong>{section.label}</strong>
                  <small>{section.description}</small>
                </span>
              </button>
            );
          })}
        </nav>

        {activeSection.pages.length > 1 && <nav className="workspace-navigation__secondary" aria-label={copy.page}>
          {activeSection.pages.map(page => (
            <button
              key={page.stage}
              type="button"
              onClick={() => setCurrentStage(page.stage)}
              className={currentStage === page.stage ? 'workspace-navigation__page--active' : ''}
              aria-current={currentStage === page.stage ? 'page' : undefined}
            >
              {page.label}
            </button>
          ))}
        </nav>}

        <div className="workspace-navigation__mobile">
          {activeSection.pages.length > 1 && (
            <nav className="workspace-navigation__mobile-pages" aria-label={copy.page}>
              {activeSection.pages.map(page => (
                <button
                  key={page.stage}
                  type="button"
                  onClick={() => setCurrentStage(page.stage)}
                  className={currentStage === page.stage ? 'workspace-navigation__mobile-page--active' : ''}
                  aria-current={currentStage === page.stage ? 'page' : undefined}
                >
                  {page.label}
                </button>
              ))}
            </nav>
          )}

          <nav className="workspace-navigation__mobile-dock" aria-label={copy.navigation}>
            {sections.map(section => {
              const Icon = section.icon;
              const isActive = section.id === activeSection.id;
              const destination = isActive
                ? section.pages.find(page => page.stage === currentStage)?.stage ?? section.pages[0].stage
                : section.pages[0].stage;
              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => setCurrentStage(destination)}
                  className={isActive ? 'workspace-navigation__mobile-section--active' : ''}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <Icon aria-hidden="true" />
                  <span>{section.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </div>
  );
};
