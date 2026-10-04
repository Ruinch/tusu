import React, { useMemo, useState } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import { StageNumber, useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';

type StageInsightRibbonProps = {
  stage: StageNumber;
};

type InsightModel = {
  eyebrow: string;
  title: string;
  description: string;
  metric: string;
  metricLabel: string;
  signals: Array<{ label: string; value: string; strength: number }>;
  tips: string[];
};

const clamp = (value: number) => Math.max(0, Math.min(100, value));

export const StageInsightRibbon: React.FC<StageInsightRibbonProps> = ({ stage }) => {
  const {
    profile,
    diagnostics,
    recommendations,
    collegeRecommendations,
    comparedUniIds,
    comparedCollegeIds,
    roadmapTasks,
    progressPercentage,
  } = useApp();
  const { language } = useLanguage();
  const [tipState, setTipState] = useState<{ stage: StageNumber; index: number }>({ stage, index: 0 });

  const insight = useMemo<InsightModel | null>(() => {
    const isAlternative = (profile.educationGoal ?? 'university') !== 'university';
    const comparedCount = isAlternative ? comparedCollegeIds.length : comparedUniIds.length;
    const optionCount = isAlternative ? collegeRecommendations.length : recommendations.length;

    const common = language === 'kk'
      ? {
          profile: 'ПРОФИЛЬ ПУЛЬСІ', diagnostic: 'СТРАТЕГИЯЛЫҚ СИГНАЛ', recommendations: 'НҰСҚАЛАР БАЛАНСЫ', compare: 'ШЕШІМ ЛИНЗАСЫ', roadmap: 'АПТА ҚАРҚЫНЫ',
          filled: 'бағыт сипатталды', readiness: 'дайындық индексі', options: 'нұсқа табылды', selected: 'салыстыруда', progress: 'жоспар орындалды',
          next: 'Келесі нақтылау', support: 'Қазір тірек', lever: 'Негізгі рычаг', compareReady: 'Салыстыруға материал жеткілікті.', compareNeed: 'Нақты айырмашылықты көру үшін кемінде екі нұсқа таңдаңыз.',
          topFit: 'Ең жоғары ішкі сәйкестік', noSelection: 'Әзірге салыстыруға нұсқалар қосылмады.', dueSoon: 'Келесі 14 күнде', tasks: 'міндет', nextTask: 'Келесі фокус',
          fields: ['бағытты', 'елдерді не маршрутты', 'емтихандарды', 'жетістіктерді'],
          tipButton: 'Басқа кеңес',
          tips: {
            profile: ['Алдымен шешімге шынымен әсер ететін деректерді толтырыңыз: бағыт, география және емтихан.', 'Спорт, музыка, жобалар мен волонтёрлікті тек атаумен емес, рөліңіз және нәтижеңізбен сипаттаңыз.'],
            diagnostic: ['Дайындық индексі — түсу ықтималдығы емес; ол маршруттағы жабық және ашық тармақтарды көрсетеді.', 'Бір уақытта барлық әлсіз тұсты емес, келесі таңдауға кедергі болып тұрған бір белгісіздікті жабыңыз.'],
            recommendations: ['Салыстыруға ұқсас үш нұсқаны емес, бір негізгі, бір амбициялы және бір резервтік бағытты қосыңыз.', 'Жоғары сәйкестік ресми талаптарды алмастырмайды: карточкадағы дереккөз мәртебесін тексеріңіз.'],
            compare: ['Алдымен екі басымдықты бекітіңіз: мысалы, қаржыландыру мен бағдарлама мазмұны.', 'Айырмашылық аз болса, шешімді атаумен емес, оқу форматы мен тексерілген шығындармен жасаңыз.'],
            roadmap: ['Әр міндеттің нәтижесі көрінетін болсын: файл, балл, жіберілген өтінім немесе расталған жауап.', 'Ресми дедлайнды қозғамаңыз; өзіңіздің ертерек бақылау күніңізді бөлек жоспарлаңыз.'],
          },
        }
      : language === 'en'
        ? {
            profile: 'PROFILE PULSE', diagnostic: 'STRATEGY SIGNAL', recommendations: 'OPTION BALANCE', compare: 'DECISION LENS', roadmap: 'WEEKLY TEMPO',
            filled: 'of the route described', readiness: 'readiness index', options: 'options found', selected: 'in comparison', progress: 'of the plan complete',
            next: 'Clarify next', support: 'Current support', lever: 'Main lever', compareReady: 'There is enough material for a meaningful comparison.', compareNeed: 'Select at least two options to reveal real differences.',
            topFit: 'Highest internal fit', noSelection: 'No options have been added to comparison yet.', dueSoon: 'In the next 14 days', tasks: 'tasks', nextTask: 'Next focus',
            fields: ['study direction', 'countries or route', 'exams', 'achievements'],
            tipButton: 'Another tip',
            tips: {
              profile: ['Start with facts that change the route: direction, geography and exams.', 'Describe sport, music, projects and volunteering through your role and result, not just a title.'],
              diagnostic: ['The readiness index is not an admission probability; it shows what is settled and what is still open.', 'Do not fix every weakness at once. Close the one unknown that blocks the next decision.'],
              recommendations: ['Compare a main, ambitious and fallback route instead of three nearly identical options.', 'A high fit score never replaces official requirements; check each card’s source status.'],
              compare: ['Lock two priorities first — for example funding and programme substance.', 'When options look similar, compare learning format and verified cost rather than brand names.'],
              roadmap: ['Give every task a visible output: a file, score, submitted form or confirmed answer.', 'Keep official deadlines fixed and plan a separate earlier personal checkpoint.'],
            },
          }
        : {
            profile: 'ПУЛЬС ПРОФИЛЯ', diagnostic: 'СТРАТЕГИЧЕСКИЙ СИГНАЛ', recommendations: 'БАЛАНС ВАРИАНТОВ', compare: 'ЛИНЗА РЕШЕНИЯ', roadmap: 'ТЕМП НЕДЕЛИ',
            filled: 'маршрута описано', readiness: 'индекс готовности', options: 'вариантов найдено', selected: 'в сравнении', progress: 'плана выполнено',
            next: 'Следующее уточнение', support: 'Опора сейчас', lever: 'Главный рычаг', compareReady: 'Материала уже достаточно для осмысленного сравнения.', compareNeed: 'Выберите минимум два варианта, чтобы увидеть реальные различия.',
            topFit: 'Самый высокий внутренний индекс', noSelection: 'В сравнение пока ничего не добавлено.', dueSoon: 'В ближайшие 14 дней', tasks: 'задач', nextTask: 'Следующий фокус',
            fields: ['направление', 'страны или маршрут', 'экзамены', 'достижения'],
            tipButton: 'Другая подсказка',
            tips: {
              profile: ['Сначала заполните то, что реально меняет маршрут: направление, географию и экзамены.', 'Спорт, музыку, проекты и волонтёрство описывайте через свою роль и результат, а не только названием.'],
              diagnostic: ['Индекс готовности — не вероятность поступления: он показывает, что в маршруте уже закрыто, а что ещё нет.', 'Не пытайтесь исправить всё сразу — закройте одну неизвестную, которая мешает следующему решению.'],
              recommendations: ['Добавьте в сравнение не три похожих варианта, а основной, амбициозный и запасной маршрут.', 'Высокий индекс соответствия не заменяет официальные требования — проверяйте статус источника в карточке.'],
              compare: ['Сначала зафиксируйте два приоритета — например, финансирование и содержание программы.', 'Если варианты похожи, сравнивайте формат обучения и проверенную стоимость, а не только названия вузов.'],
              roadmap: ['У каждой задачи должен быть видимый результат: файл, балл, отправленная заявка или подтверждённый ответ.', 'Официальный дедлайн не двигайте — планируйте отдельную, более раннюю личную контрольную дату.'],
            },
          };

    if (stage === 2) {
      const routeReady = (profile.educationGoal ?? 'university') !== 'university'
        ? true
        : profile.targetCountries.length > 0 && (!profile.targetCountries.includes('kz') || Boolean(profile.entCombination));
      const examsReady = [profile.ielts, profile.sat, profile.ent, profile.toefl, profile.duolingo, profile.tvetUntScore].some(value => value != null);
      const achievementsReady = profile.olympiadLevel !== 'none'
        || profile.hasVolunteeringOrProjects
        || (profile.sportsAchievementLevel ?? 'none') !== 'none'
        || (profile.musicAchievementLevel ?? 'none') !== 'none';
      const checks = [Boolean(profile.name.trim()), profile.fields.length > 0, routeReady, examsReady, achievementsReady, Boolean(profile.budget)];
      const score = Math.round((checks.filter(Boolean).length / checks.length) * 100);
      const missing = [
        profile.fields.length === 0 ? common.fields[0] : '',
        !routeReady ? common.fields[1] : '',
        !examsReady ? common.fields[2] : '',
        !achievementsReady ? common.fields[3] : '',
      ].filter(Boolean);
      return {
        eyebrow: common.profile,
        title: `${score}% ${common.filled}`,
        description: missing.length ? `${common.next}: ${missing.slice(0, 2).join(', ')}.` : common.compareReady,
        metric: `${score}%`, metricLabel: common.filled,
        signals: [
          { label: common.fields[0], value: profile.fields.length ? `${profile.fields.length}` : '—', strength: profile.fields.length ? 100 : 18 },
          { label: common.fields[2], value: examsReady ? '✓' : '—', strength: examsReady ? 100 : 18 },
          { label: common.fields[3], value: achievementsReady ? '✓' : '—', strength: achievementsReady ? 100 : 18 },
        ],
        tips: common.tips.profile,
      };
    }

    if (stage === 3) {
      return {
        eyebrow: common.diagnostic,
        title: diagnostics.limitations[0] || diagnostics.recommendedStrategy,
        description: `${common.support}: ${diagnostics.strengths[0] || diagnostics.summary}`,
        metric: `${diagnostics.readinessScore}`,
        metricLabel: common.readiness,
        signals: [
          { label: common.support, value: `${diagnostics.strengths.length}`, strength: clamp(diagnostics.strengths.length * 25) },
          { label: common.lever, value: `${diagnostics.limitations.length}`, strength: clamp(100 - diagnostics.limitations.length * 14) },
          { label: common.readiness, value: `${diagnostics.readinessScore}`, strength: diagnostics.readinessScore },
        ],
        tips: common.tips.diagnostic,
      };
    }

    if (stage === 4) {
      const tierCounts = recommendations.reduce((counts, item) => ({ ...counts, [item.tier]: counts[item.tier] + 1 }), { dream: 0, target: 0, safety: 0 });
      return {
        eyebrow: common.recommendations,
        title: `${optionCount} ${common.options} · ${comparedCount} ${common.selected}`,
        description: comparedCount >= 2 ? common.compareReady : common.compareNeed,
        metric: `${optionCount}`,
        metricLabel: common.options,
        signals: isAlternative
          ? [
              { label: common.options, value: `${optionCount}`, strength: clamp(optionCount * 18) },
              { label: common.selected, value: `${comparedCount}`, strength: clamp(comparedCount * 25) },
              { label: common.lever, value: `${collegeRecommendations.filter(item => item.cautions.length === 0).length}`, strength: clamp(collegeRecommendations.filter(item => item.cautions.length === 0).length * 25) },
            ]
          : [
              { label: language === 'en' ? 'Ambitious' : language === 'kk' ? 'Амбициялы' : 'Амбициозные', value: `${tierCounts.dream}`, strength: optionCount ? clamp((tierCounts.dream / optionCount) * 100) : 0 },
              { label: language === 'en' ? 'Main' : language === 'kk' ? 'Негізгі' : 'Основные', value: `${tierCounts.target}`, strength: optionCount ? clamp((tierCounts.target / optionCount) * 100) : 0 },
              { label: language === 'en' ? 'Fallback' : language === 'kk' ? 'Резерв' : 'Запасные', value: `${tierCounts.safety}`, strength: optionCount ? clamp((tierCounts.safety / optionCount) * 100) : 0 },
            ],
        tips: common.tips.recommendations,
      };
    }

    if (stage === 5) {
      const selected = recommendations.filter(item => comparedUniIds.includes(item.university.id));
      const selectedAlternative = collegeRecommendations.filter(item => comparedCollegeIds.includes(item.pathway.id));
      const selectedItems = isAlternative ? selectedAlternative : selected;
      const strongest = selectedItems.slice().sort((a, b) => b.matchScore - a.matchScore)[0];
      const strongestName = strongest
        ? ('university' in strongest ? strongest.university.name : strongest.pathway.title[language])
        : '';
      return {
        eyebrow: common.compare,
        title: strongestName ? `${common.topFit}: ${strongestName}` : common.noSelection,
        description: comparedCount >= 2 ? common.compareReady : common.compareNeed,
        metric: `${comparedCount}`,
        metricLabel: common.selected,
        signals: selectedItems.slice(0, 3).map(item => ({
          label: 'university' in item ? item.university.name : item.pathway.title[language],
          value: `${item.matchScore}`,
          strength: item.matchScore,
        })),
        tips: common.tips.compare,
      };
    }

    if (stage === 6) {
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      const soon = roadmapTasks.filter(task => {
        if (task.isCompleted) return false;
        const due = new Date(`${task.dueDate}T00:00:00`);
        const days = Math.ceil((due.getTime() - now.getTime()) / 86_400_000);
        return days >= 0 && days <= 14;
      });
      const open = roadmapTasks.filter(task => !task.isCompleted);
      const critical = open.filter(task => task.priority === 'critical');
      return {
        eyebrow: common.roadmap,
        title: `${common.dueSoon}: ${soon.length} ${common.tasks}`,
        description: `${common.nextTask}: ${open[0]?.title || (language === 'en' ? 'all checkpoints are complete' : language === 'kk' ? 'барлық міндет жабылды' : 'все контрольные точки закрыты')}.`,
        metric: `${progressPercentage}%`,
        metricLabel: common.progress,
        signals: [
          { label: language === 'en' ? 'Open' : language === 'kk' ? 'Ашық' : 'Открыто', value: `${open.length}`, strength: roadmapTasks.length ? clamp((open.length / roadmapTasks.length) * 100) : 0 },
          { label: language === 'en' ? 'Next 14 days' : language === 'kk' ? '14 күн' : '14 дней', value: `${soon.length}`, strength: clamp(soon.length * 24) },
          { label: language === 'en' ? 'Critical' : language === 'kk' ? 'Сыни' : 'Критично', value: `${critical.length}`, strength: clamp(critical.length * 34) },
        ],
        tips: common.tips.roadmap,
      };
    }

    return null;
  }, [collegeRecommendations, comparedCollegeIds, comparedUniIds, diagnostics, language, profile, progressPercentage, recommendations, roadmapTasks, stage]);

  if (!insight) return null;
  const tipIndex = tipState.stage === stage ? tipState.index : 0;
  const currentTip = insight.tips[tipIndex % insight.tips.length];

  return (
    <section className="stage-insight" data-stage={stage} aria-label={insight.eyebrow}>
      <div className="stage-insight__meter" aria-hidden="true">
        <span>{insight.metric}</span>
        <small>{insight.metricLabel}</small>
        <i />
      </div>

      <div className="stage-insight__main">
        <div className="stage-insight__eyebrow"><Sparkles aria-hidden="true" />{insight.eyebrow}</div>
        <h2>{insight.title}</h2>
        <p>{insight.description}</p>
        {insight.signals.length > 0 && <div className="stage-insight__signals">
          {insight.signals.map(signal => (
            <div key={signal.label} className="stage-insight__signal">
              <span><b>{signal.label}</b><strong>{signal.value}</strong></span>
              <i><em style={{ width: `${Math.max(6, signal.strength)}%` }} /></i>
            </div>
          ))}
        </div>}
      </div>

      <aside className="stage-insight__tip" key={`${stage}-${tipIndex}`}>
        <span>{currentTip}</span>
        <button type="button" onClick={() => setTipState({ stage, index: (tipIndex + 1) % insight.tips.length })}>
          <RefreshCw aria-hidden="true" />
          <span>{language === 'kk' ? 'Басқа кеңес' : language === 'en' ? 'Another tip' : 'Другая подсказка'}</span>
        </button>
      </aside>
    </section>
  );
};
