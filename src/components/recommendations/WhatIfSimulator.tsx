import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Minus, RotateCcw, Sparkles } from 'lucide-react';
import type { AppLanguage } from '../../context/LanguageContext';
import type { BudgetTier, RecommendationTier, ScoredRecommendation, UserProfile } from '../../types';
import { isSourceCheckedForTargetCycle } from '../../utils/catalogEvidence';
import { computeRecommendations } from '../../utils/recommendationEngine';

type NumericScenarioKey = 'ielts' | 'sat' | 'ent';
type Scenario = Pick<UserProfile, NumericScenarioKey | 'budget' | 'olympiadLevel' | 'hasVolunteeringOrProjects'>;

interface WhatIfSimulatorProps {
  profile: UserProfile;
  recommendations: ScoredRecommendation[];
  language: AppLanguage;
}

const COPY = {
  ru: {
    eyebrow: 'СЦЕНАРИЙ · ПЕРЕСЧЁТ ПО ПРАВИЛАМ', title: 'Что изменится, если…',
    description: 'Измените параметры — система пересчитает рекомендации по тем же проверяемым правилам.',
    ielts: 'IELTS', sat: 'SAT', ent: 'ЕНТ', budget: 'Бюджет', olympiad: 'Олимпиада', projects: 'Проекты / волонтёрство',
    notSet: 'Не указан', no: 'Нет', yes: 'Есть', reset: 'Сбросить сценарий', current: 'сейчас', scenario: 'сценарий',
    budgetOptions: { grant_only: 'Только полное финансирование', low_5k: 'До $5 000 в год', mid_15k: 'До $15 000 в год', high_30k_plus: '$30 000+ в год' },
    olympiadOptions: { none: 'Нет', school: 'Школьная', city: 'Городская', republic: 'Республиканская', international: 'Международная' },
    unchangedTitle: 'Задайте новый сценарий', unchanged: 'Пока параметры совпадают с профилем. Измените хотя бы один показатель, чтобы увидеть пересчёт.',
    summary: 'Объяснение результата', improved: (n: number) => `Программ с ростом индекса: ${n}`, weakened: (n: number) => `Программ со снижением индекса: ${n}`,
    noScoreChanges: 'По текущим правилам выбранные изменения не повлияли на индекс соответствия.',
    topChanges: 'Первые результаты после пересчёта', rank: 'место', newEntry: 'вошёл в топ', scoreIndex: 'индекс соответствия',
    tier: { dream: 'Амбициозный', target: 'Целевой', safety: 'Базовые требования закрыты' },
    cycleNotice: (year: number, fields: string) => `Это не ошибка профиля. Для поступления в ${year} году в каталоге пока не подтверждены актуальные данные по полям: ${fields}. Они отключены, чтобы система не сравнивала вас с устаревшими требованиями.`,
    disclaimer: 'Это симуляция индекса соответствия, а не вероятность поступления. Числовые требования учитываются только при проверенных данных целевого цикла; олимпиада и проекты — общие профильные сигналы, а не подтверждённые требования конкретного вуза. Конкурс, гранты и решения приёмной комиссии заранее неизвестны.',
    reasons: {
      ielts: (from: string, to: string) => `Языковой результат изменён: ${from} → ${to}. Пересчитаны только программы с проверенным IELTS-порогом этого цикла.`,
      sat: (from: string, to: string) => `SAT изменён: ${from} → ${to}. Пересчитаны только программы с проверенным SAT-порогом этого цикла.`,
      ent: (from: string, to: string) => `ЕНТ изменён: ${from} → ${to}. Пересчитаны только программы с проверенным порогом этого цикла.`,
      budget: 'Изменён финансовый фильтр: пересчитаны только программы с проверенной стоимостью и покрытием для этого цикла.',
      olympiad: 'Изменён уровень олимпиады: он учтён только как общий профильный сигнал; проверьте, рассматривает ли его конкретная программа.',
      projects: 'Изменено наличие проектов или волонтёрства: это общий профильный сигнал, а не требование конкретной программы.',
    },
  },
  kk: {
    eyebrow: 'СЦЕНАРИЙ · ЕРЕЖЕ БОЙЫНША ҚАЙТА ЕСЕПТЕУ', title: 'Егер… не өзгереді?',
    description: 'Параметрлерді өзгертіңіз — жүйе ұсыныстарды сол тексерілетін ережелермен қайта есептейді.',
    ielts: 'IELTS', sat: 'SAT', ent: 'ҰБТ', budget: 'Бюджет', olympiad: 'Олимпиада', projects: 'Жобалар / волонтёрлік',
    notSet: 'Көрсетілмеген', no: 'Жоқ', yes: 'Бар', reset: 'Сценарийді қалпына келтіру', current: 'қазір', scenario: 'сценарий',
    budgetOptions: { grant_only: 'Тек толық қаржыландыру', low_5k: 'Жылына $5 000 дейін', mid_15k: 'Жылына $15 000 дейін', high_30k_plus: 'Жылына $30 000+' },
    olympiadOptions: { none: 'Жоқ', school: 'Мектептік', city: 'Қалалық', republic: 'Республикалық', international: 'Халықаралық' },
    unchangedTitle: 'Жаңа сценарийді көрсетіңіз', unchanged: 'Әзірге параметрлер профильмен бірдей. Қайта есептеуді көру үшін кемінде бір көрсеткішті өзгертіңіз.',
    summary: 'Нәтижені түсіндіру', improved: (n: number) => `${n} бағдарламаның профильге сәйкестігі артты`, weakened: (n: number) => `${n} бағдарламаның сәйкестігі төмендеді`,
    noScoreChanges: 'Қолданыстағы ережелер бойынша таңдалған өзгерістер сәйкестік индексіне әсер етпеді.',
    topChanges: 'Қайта есептеуден кейінгі алғашқы нәтижелер', rank: 'орын', newEntry: 'үздік тізімге кірді', scoreIndex: 'сәйкестік индексі',
    tier: { dream: 'Амбициялық', target: 'Мақсатты', safety: 'Негізгі талаптар орындалған' },
    cycleNotice: (year: number, fields: string) => `Бұл профиль қатесі емес. ${year} жылы оқуға түсу үшін каталогта мына өрістер бойынша өзекті дерек әлі расталмаған: ${fields}. Ескірген талаптармен салыстырмау үшін олар өшірілді.`,
    disclaimer: 'Бұл — оқуға түсу ықтималдығы емес, профиль сәйкестігі индексінің симуляциясы. Сандық талаптар тек мақсатты циклге тексерілген дерек бар кезде есептеледі; олимпиада мен жобалар — нақты университеттің расталған талабы емес, жалпы профильдік белгілер. Конкурс, гранттар және қабылдау шешімі алдын ала белгісіз.',
    reasons: {
      ielts: (from: string, to: string) => `Тіл нәтижесі өзгертілді: ${from} → ${to}. Тек осы циклге тексерілген IELTS шегі бар бағдарламалар қайта есептелді.`,
      sat: (from: string, to: string) => `SAT өзгертілді: ${from} → ${to}. Тек осы циклге тексерілген SAT шегі бар бағдарламалар қайта есептелді.`,
      ent: (from: string, to: string) => `ҰБТ өзгертілді: ${from} → ${to}. Тек осы циклге тексерілген шегі бар бағдарламалар қайта есептелді.`,
      budget: 'Қаржылық сүзгі өзгертілді: тек осы циклге құны мен қаржыландыруы тексерілген бағдарламалар қайта есептелді.',
      olympiad: 'Олимпиада деңгейі өзгертілді: ол тек жалпы профильдік белгі ретінде есептелді; нақты бағдарлама оны бағалай ма — тексеріңіз.',
      projects: 'Жобалар немесе волонтёрлік өзгертілді: бұл нақты бағдарламаның талабы емес, жалпы профильдік белгі.',
    },
  },
  en: {
    eyebrow: 'SCENARIO · RULE-BASED RECALCULATION', title: 'What changes if…',
    description: 'Change the inputs and the same verifiable rules will recalculate recommendations.',
    ielts: 'IELTS', sat: 'SAT', ent: 'UNT', budget: 'Budget', olympiad: 'Olympiad', projects: 'Projects / volunteering',
    notSet: 'Not provided', no: 'No', yes: 'Yes', reset: 'Reset scenario', current: 'now', scenario: 'scenario',
    budgetOptions: { grant_only: 'Full funding only', low_5k: 'Up to $5,000/year', mid_15k: 'Up to $15,000/year', high_30k_plus: '$30,000+/year' },
    olympiadOptions: { none: 'None', school: 'School', city: 'City', republic: 'National', international: 'International' },
    unchangedTitle: 'Set a new scenario', unchanged: 'The inputs still match your profile. Change at least one item to see a recalculation.',
    summary: 'Result explanation', improved: (n: number) => `Programmes with a higher fit index: ${n}`, weakened: (n: number) => `Programmes with a lower fit index: ${n}`,
    noScoreChanges: 'Under the current rules, these changes do not alter the profile-fit index.',
    topChanges: 'Top results after recalculation', rank: 'rank', newEntry: 'entered the top results', scoreIndex: 'profile-fit index',
    tier: { dream: 'Reach', target: 'Target', safety: 'Baseline requirements met' },
    cycleNotice: (year: number, fields: string) => `This is not a profile error. The catalogue does not yet have current, source-checked ${year} data for: ${fields}. Those controls are disabled so the system does not compare you with outdated requirements.`,
    disclaimer: 'This simulates a profile-fit index, not an admission probability. Numeric requirements count only when target-cycle data is source-checked; olympiads and projects are general profile signals, not confirmed requirements of a particular university. Competition, funding and admission decisions cannot be known in advance.',
    reasons: {
      ielts: (from: string, to: string) => `Language score changed: ${from} → ${to}. Only programmes with a source-checked IELTS threshold for this cycle were recalculated.`,
      sat: (from: string, to: string) => `SAT changed: ${from} → ${to}. Only programmes with a source-checked SAT threshold for this cycle were recalculated.`,
      ent: (from: string, to: string) => `UNT changed: ${from} → ${to}. Only programmes with a source-checked threshold for this cycle were recalculated.`,
      budget: 'The financial filter changed. Only programmes with source-checked cost and funding data for this cycle were recalculated.',
      olympiad: 'The olympiad level changed. It is counted only as a general profile signal; check whether a particular programme considers it.',
      projects: 'The projects or volunteering answer changed. This is a general profile signal, not a confirmed programme requirement.',
    },
  },
} as const;

const makeScenario = (profile: UserProfile): Scenario => ({
  ielts: profile.ielts,
  sat: profile.sat,
  ent: profile.ent,
  budget: profile.budget,
  olympiadLevel: profile.olympiadLevel,
  hasVolunteeringOrProjects: profile.hasVolunteeringOrProjects,
});

const sameScenario = (left: Scenario, right: Scenario) =>
  left.ielts === right.ielts && left.sat === right.sat && left.ent === right.ent && left.budget === right.budget
  && left.olympiadLevel === right.olympiadLevel && left.hasVolunteeringOrProjects === right.hasVolunteeringOrProjects;

export const WhatIfSimulator: React.FC<WhatIfSimulatorProps> = ({ profile, recommendations, language }) => {
  const copy = COPY[language];
  const baseline = useMemo(() => makeScenario(profile), [profile]);
  const [scenario, setScenario] = useState<Scenario>(() => makeScenario(profile));
  useEffect(() => setScenario(baseline), [baseline]);
  const changed = !sameScenario(baseline, scenario);
  const evidenceAvailability = useMemo(() => {
    const checked = recommendations.filter(({ university }) => isSourceCheckedForTargetCycle(university, profile.targetYear));
    return {
      ielts: checked.some(({ university }) => university.minIelts > 0),
      sat: checked.some(({ university }) => Boolean(university.minSat)),
      ent: checked.some(({ university }) => university.country === 'kz' && Boolean(university.minEnt)),
      budget: checked.length > 0,
    };
  }, [profile.targetYear, recommendations]);
  const unavailableEvidenceLabels = [
    !evidenceAvailability.ielts ? copy.ielts : '',
    !evidenceAvailability.sat ? copy.sat : '',
    !evidenceAvailability.ent ? copy.ent : '',
    !evidenceAvailability.budget ? copy.budget : '',
  ].filter(Boolean);

  const scenarioRecommendations = useMemo(
    () => computeRecommendations({ ...profile, ...scenario }, undefined, language),
    [language, profile, scenario],
  );

  const comparison = useMemo(() => {
    const currentById = new Map(recommendations.map((item, index) => [item.university.id, { item, rank: index + 1 }]));
    let improved = 0;
    let weakened = 0;
    scenarioRecommendations.forEach(item => {
      const previous = currentById.get(item.university.id)?.item.matchScore;
      if (previous === undefined) return;
      if (item.matchScore > previous) improved += 1;
      if (item.matchScore < previous) weakened += 1;
    });
    return {
      improved,
      weakened,
      top: scenarioRecommendations.slice(0, 5).map((item, index) => {
        const previous = currentById.get(item.university.id);
        return { item, rank: index + 1, previousRank: previous?.rank, scoreDelta: item.matchScore - (previous?.item.matchScore ?? item.matchScore), previousTier: previous?.item.tier };
      }),
    };
  }, [recommendations, scenarioRecommendations]);

  const reasons = useMemo(() => {
    const value = (score: number | null) => score === null ? copy.notSet : String(score);
    const items: string[] = [];
    if (baseline.ielts !== scenario.ielts) items.push(copy.reasons.ielts(value(baseline.ielts), value(scenario.ielts)));
    if (baseline.sat !== scenario.sat) items.push(copy.reasons.sat(value(baseline.sat), value(scenario.sat)));
    if (baseline.ent !== scenario.ent) items.push(copy.reasons.ent(value(baseline.ent), value(scenario.ent)));
    if (baseline.budget !== scenario.budget) items.push(copy.reasons.budget);
    if (baseline.olympiadLevel !== scenario.olympiadLevel) items.push(copy.reasons.olympiad);
    if (baseline.hasVolunteeringOrProjects !== scenario.hasVolunteeringOrProjects) items.push(copy.reasons.projects);
    return items;
  }, [baseline, copy, scenario]);

  const setNumeric = (key: NumericScenarioKey, raw: string) => {
    const limits = { ielts: [0, 9], sat: [400, 1600], ent: [0, 140] } as const;
    const numeric = raw === '' ? null : Number(raw);
    const next = numeric === null || Number.isNaN(numeric) ? null : Math.max(limits[key][0], Math.min(limits[key][1], numeric));
    setScenario(current => ({ ...current, [key]: next }));
  };

  const numericInput = (key: NumericScenarioKey, label: string, min: number, max: number, step: number) => (
    <label className="space-y-1.5 text-xs text-zinc-400">
      <span>{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={scenario[key] ?? ''}
        placeholder={copy.notSet}
        disabled={!evidenceAvailability[key]}
        onChange={event => setNumeric(key, event.target.value)}
        className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none transition focus:border-emerald-600 disabled:cursor-not-allowed disabled:opacity-45"
      />
    </label>
  );

  return (
    <section className="overflow-hidden rounded-2xl border border-emerald-900/60 bg-gradient-to-br from-emerald-950/30 via-zinc-900/70 to-zinc-950">
      <div className="border-b border-zinc-800/80 p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <div className="mb-2 flex items-center gap-2 font-mono text-[10px] tracking-wider text-emerald-400"><Sparkles className="h-3.5 w-3.5" />{copy.eyebrow}</div>
            <h2 className="text-xl font-bold text-white">{copy.title}</h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-zinc-400">{copy.description}</p>
          </div>
          <button type="button" onClick={() => setScenario(makeScenario(profile))} disabled={!changed} className="flex shrink-0 items-center gap-1.5 rounded-lg border border-zinc-700 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40">
            <RotateCcw className="h-3.5 w-3.5" />{copy.reset}
          </button>
        </div>

        {unavailableEvidenceLabels.length > 0 && (
          <div role="note" className="mt-5 rounded-xl border border-amber-900/60 bg-amber-950/25 px-3.5 py-3 text-xs leading-relaxed text-amber-200">
            {copy.cycleNotice(profile.targetYear, unavailableEvidenceLabels.join(', '))}
          </div>
        )}

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {numericInput('ielts', copy.ielts, 0, 9, 0.5)}
          {numericInput('sat', copy.sat, 400, 1600, 10)}
          {numericInput('ent', copy.ent, 0, 140, 1)}
          <label className="space-y-1.5 text-xs text-zinc-400">
            <span>{copy.budget}</span>
            <select value={scenario.budget} disabled={!evidenceAvailability.budget} onChange={event => setScenario(current => ({ ...current, budget: event.target.value as BudgetTier }))} className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-emerald-600 disabled:cursor-not-allowed disabled:opacity-45">
              {(Object.keys(copy.budgetOptions) as BudgetTier[]).map(option => <option key={option} value={option}>{copy.budgetOptions[option]}</option>)}
            </select>
          </label>
          <label className="space-y-1.5 text-xs text-zinc-400">
            <span>{copy.olympiad}</span>
            <select value={scenario.olympiadLevel} onChange={event => setScenario(current => ({ ...current, olympiadLevel: event.target.value as UserProfile['olympiadLevel'] }))} className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-emerald-600">
              {(Object.keys(copy.olympiadOptions) as UserProfile['olympiadLevel'][]).map(option => <option key={option} value={option}>{copy.olympiadOptions[option]}</option>)}
            </select>
          </label>
          <label className="space-y-1.5 text-xs text-zinc-400">
            <span>{copy.projects}</span>
            <select value={scenario.hasVolunteeringOrProjects ? 'yes' : 'no'} onChange={event => setScenario(current => ({ ...current, hasVolunteeringOrProjects: event.target.value === 'yes' }))} className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-emerald-600">
              <option value="no">{copy.no}</option><option value="yes">{copy.yes}</option>
            </select>
          </label>
        </div>
      </div>

      {!changed ? (
        <div className="p-5 sm:p-6"><div className="font-semibold text-zinc-200">{copy.unchangedTitle}</div><p className="mt-1 text-sm text-zinc-400">{copy.unchanged}</p></div>
      ) : (
        <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <h3 className="text-sm font-semibold text-zinc-100">{copy.summary}</h3>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              {comparison.improved > 0 && <span className="rounded-full border border-emerald-800 bg-emerald-950/50 px-2.5 py-1 text-emerald-300">+ {copy.improved(comparison.improved)}</span>}
              {comparison.weakened > 0 && <span className="rounded-full border border-amber-800 bg-amber-950/40 px-2.5 py-1 text-amber-300">− {copy.weakened(comparison.weakened)}</span>}
              {comparison.improved === 0 && comparison.weakened === 0 && <span className="rounded-full border border-zinc-700 px-2.5 py-1 text-zinc-300">{copy.noScoreChanges}</span>}
            </div>
            <ul className="mt-4 space-y-2 text-xs leading-relaxed text-zinc-300">
              {reasons.map((reason, index) => <li key={index} className="flex gap-2"><Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />{reason}</li>)}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-zinc-100">{copy.topChanges}</h3>
            <div className="mt-3 space-y-2">
              {comparison.top.map(({ item, rank, previousRank, scoreDelta, previousTier }) => {
                const rankDelta = previousRank === undefined ? null : previousRank - rank;
                const tierChanged = previousTier !== undefined && previousTier !== item.tier;
                return <div key={item.university.id} className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-3">
                  <div className="w-8 text-center font-mono text-sm font-bold text-zinc-300">#{rank}</div>
                  <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold text-zinc-100">{item.university.name}</div><div className="mt-0.5 text-[11px] text-zinc-500">{tierChanged ? `${previousTier ? copy.tier[previousTier as RecommendationTier] : ''} → ${copy.tier[item.tier]}` : copy.tier[item.tier]} · {copy.scoreIndex} {item.matchScore}</div></div>
                  <div className="text-right text-[11px]">
                    {rankDelta === null ? <span className="text-emerald-400">{copy.newEntry}</span> : rankDelta > 0 ? <span className="flex items-center gap-1 text-emerald-400"><ArrowUp className="h-3 w-3" />{rankDelta} {copy.rank}</span> : rankDelta < 0 ? <span className="flex items-center gap-1 text-amber-400"><ArrowDown className="h-3 w-3" />{Math.abs(rankDelta)} {copy.rank}</span> : <span className="flex items-center justify-end gap-1 text-zinc-500"><Minus className="h-3 w-3" />0</span>}
                    {scoreDelta !== 0 && <div className={scoreDelta > 0 ? 'text-emerald-400' : 'text-amber-400'}>{scoreDelta > 0 ? '+' : ''}{scoreDelta}</div>}
                  </div>
                </div>;
              })}
            </div>
          </div>
        </div>
      )}
      <div className="border-t border-zinc-800/80 bg-zinc-950/40 px-5 py-3 text-[11px] leading-relaxed text-zinc-500 sm:px-6">{copy.disclaimer}</div>
    </section>
  );
};
