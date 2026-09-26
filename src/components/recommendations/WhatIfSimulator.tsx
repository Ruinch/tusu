import React, { useMemo, useState } from 'react';
import { ArrowRight, Gauge, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react';
import type { AppLanguage } from '../../context/LanguageContext';
import type { BudgetTier, ScoredRecommendation, UserProfile } from '../../types';
import { isSourceCheckedForTargetCycle } from '../../utils/catalogEvidence';
import { calculateReadinessScore, computeRecommendations } from '../../utils/recommendationEngine';

type NumericScenarioKey = 'ielts' | 'sat' | 'ent';
type Scenario = Pick<UserProfile, NumericScenarioKey | 'budget' | 'olympiadLevel' | 'hasVolunteeringOrProjects'>;
const NUMERIC_LIMITS = { ielts: [0, 9], sat: [400, 1600], ent: [0, 140] } as const;

interface WhatIfSimulatorProps {
  profile: UserProfile;
  recommendations: ScoredRecommendation[];
  language: AppLanguage;
}

const COPY = {
  ru: {
    eyebrow: 'СЦЕНАРИЙ · ПЛАНИРОВАНИЕ ПО ПРАВИЛАМ',
    title: 'Что изменится, если…',
    description: 'Меняйте личные параметры: готовность пересчитается сразу, а выводы по программам — только по проверенным данным.',
    ielts: 'IELTS', sat: 'SAT', ent: 'ЕНТ', budget: 'Бюджет', olympiad: 'Олимпиада', projects: 'Проекты / волонтёрство',
    notSet: 'Не указан', no: 'Нет', yes: 'Есть', reset: 'Сбросить сценарий',
    budgetOptions: { grant_only: 'Только полное финансирование', low_5k: 'До $5 000 в год', mid_15k: 'До $15 000 в год', high_30k_plus: '$30 000+ в год' },
    olympiadOptions: { none: 'Нет', school: 'Школьная', city: 'Городская', republic: 'Республиканская', international: 'Международная' },
    unchangedTitle: 'Задайте новый сценарий',
    unchanged: 'Измените хотя бы один показатель. Все поля доступны даже до загрузки требований вузов.',
    cycleNotice: (year: number, fields: string) => `Поля активны, но для цикла ${year} пока нет проверенных данных по: ${fields}. Они повлияют на личный план, однако система не будет угадывать требования или стоимость программ.`,
    readinessTitle: 'Личная готовность',
    readinessDescription: 'Внутренний ориентир для планирования, не шанс поступления и не проходной балл.',
    changedParameters: 'Что вы изменили',
    readinessUnchanged: 'Индекс готовности остался тем же: параметр учтён в сценарии, но по текущим правилам он не меняет итоговый индекс.',
    readinessUp: (delta: number) => `Готовность по внутреннему чек-листу выросла на ${delta}.`,
    readinessDown: (delta: number) => `Готовность по внутреннему чек-листу снизилась на ${delta}.`,
    programmeTitle: 'Влияние на программы',
    withheld: (year: number) => `Для цикла ${year} нет программ с полным набором проверенных требований, стоимости, финансирования и дедлайна. Поэтому рейтинг, соответствие требованиям и доступность бюджета не пересчитываются.`,
    verified: (count: number) => `Проверенных программ в этом сценарии: ${count}. Ниже показаны только реальные изменения их индекса по правилам.`,
    noProgrammeChanges: 'У проверенных программ индекс не изменился. Личный сценарий всё равно остаётся полезным для планирования.',
    fitIndex: 'индекс соответствия',
    verifyTitle: 'Что проверить дальше',
    verifyItems: {
      ielts: 'Требование IELTS для вашей программы и цикла на официальной странице.',
      sat: 'Требование SAT и допустимый маршрут поступления для вашей программы.',
      ent: 'Порог ЕНТ для программы, гранта и выбранной комбинации предметов.',
      budget: 'Стоимость обучения, проживания и условия полного финансирования.',
    },
    disclaimer: 'Симулятор разделяет личную готовность и факты конкретных программ. Он не показывает вероятность поступления и не подменяет неизвестные требования предположениями.',
  },
  kk: {
    eyebrow: 'СЦЕНАРИЙ · ЕРЕЖЕ БОЙЫНША ЖОСПАРЛАУ',
    title: 'Егер… не өзгереді?',
    description: 'Жеке параметрлерді өзгертіңіз: дайындық бірден есептеледі, ал бағдарлама қорытындылары тек тексерілген деректермен көрсетіледі.',
    ielts: 'IELTS', sat: 'SAT', ent: 'ҰБТ', budget: 'Бюджет', olympiad: 'Олимпиада', projects: 'Жобалар / волонтёрлік',
    notSet: 'Көрсетілмеген', no: 'Жоқ', yes: 'Бар', reset: 'Сценарийді қалпына келтіру',
    budgetOptions: { grant_only: 'Тек толық қаржыландыру', low_5k: 'Жылына $5 000 дейін', mid_15k: 'Жылына $15 000 дейін', high_30k_plus: 'Жылына $30 000+' },
    olympiadOptions: { none: 'Жоқ', school: 'Мектептік', city: 'Қалалық', republic: 'Республикалық', international: 'Халықаралық' },
    unchangedTitle: 'Жаңа сценарий құрыңыз',
    unchanged: 'Кемінде бір көрсеткішті өзгертіңіз. Университет талаптары жүктелмесе де, барлық өріс қолжетімді.',
    cycleNotice: (year: number, fields: string) => `Өрістер белсенді, бірақ ${year} циклі үшін мына деректер әлі тексерілмеген: ${fields}. Олар жеке жоспарға әсер етеді, алайда жүйе бағдарлама талаптарын немесе құнын болжамайды.`,
    readinessTitle: 'Жеке дайындық',
    readinessDescription: 'Бұл — жоспарлауға арналған ішкі бағдар, түсу ықтималдығы немесе өту балы емес.',
    changedParameters: 'Сіз өзгерткен параметрлер',
    readinessUnchanged: 'Дайындық индексі өзгермеді: параметр сценарийде ескерілді, бірақ қолданыстағы ереже бойынша қорытынды индекске әсер етпейді.',
    readinessUp: (delta: number) => `Ішкі чек-лист бойынша дайындық ${delta} ұпайға өсті.`,
    readinessDown: (delta: number) => `Ішкі чек-лист бойынша дайындық ${delta} ұпайға төмендеді.`,
    programmeTitle: 'Бағдарламаларға әсері',
    withheld: (year: number) => `${year} циклі үшін талаптары, құны, қаржыландыруы және дедлайны толық тексерілген бағдарламалар жоқ. Сондықтан рейтинг, талаптарға сәйкестік және бюджет қолжетімділігі қайта есептелмейді.`,
    verified: (count: number) => `Осы сценарийдегі тексерілген бағдарламалар: ${count}. Төменде олардың ереже бойынша нақты индекс өзгерістері ғана көрсетілген.`,
    noProgrammeChanges: 'Тексерілген бағдарламалардың индексі өзгермеді. Жеке сценарий жоспарлау үшін бәрібір пайдалы.',
    fitIndex: 'сәйкестік индексі',
    verifyTitle: 'Әрі қарай нені тексеру керек',
    verifyItems: {
      ielts: 'Бағдарламаңыз бен цикліңіз үшін IELTS талабын ресми беттен.',
      sat: 'Бағдарлама үшін SAT талабы мен рұқсат етілген түсу бағытын.',
      ent: 'Бағдарлама, грант және пәндер комбинациясы үшін ҰБТ шегін.',
      budget: 'Оқу мен тұру құнын және толық қаржыландыру шарттарын.',
    },
    disclaimer: 'Симулятор жеке дайындық пен нақты бағдарлама деректерін бөлек көрсетеді. Ол түсу ықтималдығын есептемейді және белгісіз талаптарды болжаммен алмастырмайды.',
  },
  en: {
    eyebrow: 'SCENARIO · RULE-BASED PLANNING',
    title: 'What changes if…',
    description: 'Change personal inputs to update readiness now; programme conclusions appear only when the underlying data is verified.',
    ielts: 'IELTS', sat: 'SAT', ent: 'UNT', budget: 'Budget', olympiad: 'Olympiad', projects: 'Projects / volunteering',
    notSet: 'Not provided', no: 'No', yes: 'Yes', reset: 'Reset scenario',
    budgetOptions: { grant_only: 'Full funding only', low_5k: 'Up to $5,000/year', mid_15k: 'Up to $15,000/year', high_30k_plus: '$30,000+/year' },
    olympiadOptions: { none: 'None', school: 'School', city: 'City', republic: 'National', international: 'International' },
    unchangedTitle: 'Set a new scenario',
    unchanged: 'Change at least one input. Every field remains usable before university requirements are loaded.',
    cycleNotice: (year: number, fields: string) => `The fields are active, but source-checked ${year} data is still missing for: ${fields}. They can change your personal plan, but the system will not guess programme requirements or costs.`,
    readinessTitle: 'Personal readiness',
    readinessDescription: 'An internal planning guide, not an admission chance or a programme cutoff.',
    changedParameters: 'What you changed',
    readinessUnchanged: 'The readiness index stayed the same: the input is included in the scenario, but it does not change the final index under the current rules.',
    readinessUp: (delta: number) => `Readiness on the internal checklist increased by ${delta}.`,
    readinessDown: (delta: number) => `Readiness on the internal checklist decreased by ${delta}.`,
    programmeTitle: 'Programme impact',
    withheld: (year: number) => `No programme has a complete, source-checked set of requirements, costs, funding and deadlines for ${year}. Rankings, requirements and affordability are therefore not recalculated.`,
    verified: (count: number) => `Verified programmes in this scenario: ${count}. Only their actual rule-based index changes are shown below.`,
    noProgrammeChanges: 'No verified programme index changed. The personal scenario is still useful for planning.',
    fitIndex: 'fit index',
    verifyTitle: 'What to verify next',
    verifyItems: {
      ielts: 'The IELTS requirement for your programme and cycle on its official page.',
      sat: 'The SAT requirement and eligible admission route for your programme.',
      ent: 'The UNT threshold for the programme, grant and chosen subject combination.',
      budget: 'Tuition, living costs and the eligibility rules for full funding.',
    },
    disclaimer: 'The simulator keeps personal readiness separate from programme facts. It does not predict admission and never replaces unknown requirements with assumptions.',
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

const isPresent = <Value,>(value: Value | null): value is Value => value !== null;

export const WhatIfSimulator: React.FC<WhatIfSimulatorProps> = ({ profile, recommendations, language }) => {
  const copy = COPY[language];
  const baseline = useMemo(() => makeScenario(profile), [profile]);
  const baselineKey = JSON.stringify({ targetYear: profile.targetYear, ...baseline });
  const [scenarioState, setScenarioState] = useState(() => ({ baselineKey, value: baseline }));
  const scenario = scenarioState.baselineKey === baselineKey ? scenarioState.value : baseline;
  const updateScenario = (updater: (current: Scenario) => Scenario) => {
    setScenarioState(current => {
      const currentValue = current.baselineKey === baselineKey ? current.value : baseline;
      return { baselineKey, value: updater(currentValue) };
    });
  };
  const changed = !sameScenario(baseline, scenario);
  const scenarioProfile = useMemo(() => ({ ...profile, ...scenario }), [profile, scenario]);
  const programmeScenarioProfile = useMemo(() => ({
    ...scenarioProfile,
    // Activities remain personal readiness signals until a programme source
    // explicitly describes how they are evaluated.
    olympiadLevel: baseline.olympiadLevel,
    hasVolunteeringOrProjects: baseline.hasVolunteeringOrProjects,
  }), [baseline.hasVolunteeringOrProjects, baseline.olympiadLevel, scenarioProfile]);
  const currentReadiness = useMemo(() => calculateReadinessScore(profile), [profile]);
  const scenarioReadiness = useMemo(() => calculateReadinessScore(scenarioProfile), [scenarioProfile]);
  const readinessDelta = scenarioReadiness - currentReadiness;

  const evidenceAvailability = useMemo(() => {
    const checked = recommendations.filter(({ university }) => isSourceCheckedForTargetCycle(university, profile.targetYear));
    return {
      checked,
      ielts: checked.some(({ university }) => university.minIelts > 0),
      sat: checked.some(({ university }) => university.minSat !== undefined),
      ent: checked.some(({ university }) => university.country === 'kz' && university.minEnt !== undefined),
      budget: checked.length > 0,
    };
  }, [profile.targetYear, recommendations]);

  const missingEvidence = [
    !evidenceAvailability.ielts ? copy.ielts : '',
    !evidenceAvailability.sat ? copy.sat : '',
    !evidenceAvailability.ent ? copy.ent : '',
    !evidenceAvailability.budget ? copy.budget : '',
  ].filter(Boolean);

  const scenarioRecommendations = useMemo(() => {
    if (evidenceAvailability.checked.length === 0) return [];
    const originalCatalogue = recommendations.map(({ university }) => university);
    return computeRecommendations(programmeScenarioProfile, originalCatalogue, language)
      .filter(({ university }) => isSourceCheckedForTargetCycle(university, profile.targetYear));
  }, [evidenceAvailability.checked.length, language, profile.targetYear, programmeScenarioProfile, recommendations]);

  const programmeChanges = useMemo(() => {
    const currentById = new Map(
      evidenceAvailability.checked.map(item => [item.university.id, item]),
    );
    return scenarioRecommendations.flatMap(item => {
      const current = currentById.get(item.university.id);
      if (!current || current.matchScore === item.matchScore) return [];
      return [{
        id: item.university.id,
        name: item.university.name,
        before: current.matchScore,
        after: item.matchScore,
      }];
    });
  }, [evidenceAvailability.checked, scenarioRecommendations]);

  const formatNumber = (value: number | null) => value === null ? copy.notSet : String(value);
  const changedParameters = [
    baseline.ielts !== scenario.ielts ? { label: copy.ielts, before: formatNumber(baseline.ielts), after: formatNumber(scenario.ielts) } : null,
    baseline.sat !== scenario.sat ? { label: copy.sat, before: formatNumber(baseline.sat), after: formatNumber(scenario.sat) } : null,
    baseline.ent !== scenario.ent ? { label: copy.ent, before: formatNumber(baseline.ent), after: formatNumber(scenario.ent) } : null,
    baseline.budget !== scenario.budget ? { label: copy.budget, before: copy.budgetOptions[baseline.budget], after: copy.budgetOptions[scenario.budget] } : null,
    baseline.olympiadLevel !== scenario.olympiadLevel ? { label: copy.olympiad, before: copy.olympiadOptions[baseline.olympiadLevel], after: copy.olympiadOptions[scenario.olympiadLevel] } : null,
    baseline.hasVolunteeringOrProjects !== scenario.hasVolunteeringOrProjects ? { label: copy.projects, before: baseline.hasVolunteeringOrProjects ? copy.yes : copy.no, after: scenario.hasVolunteeringOrProjects ? copy.yes : copy.no } : null,
  ].filter(isPresent);

  const verificationItems = [
    baseline.ielts !== scenario.ielts && !evidenceAvailability.ielts ? copy.verifyItems.ielts : '',
    baseline.sat !== scenario.sat && !evidenceAvailability.sat ? copy.verifyItems.sat : '',
    baseline.ent !== scenario.ent && !evidenceAvailability.ent ? copy.verifyItems.ent : '',
    baseline.budget !== scenario.budget && !evidenceAvailability.budget ? copy.verifyItems.budget : '',
  ].filter(Boolean);

  const setNumeric = (key: NumericScenarioKey, raw: string) => {
    const parsed = raw === '' ? null : Number(raw);
    const next = parsed === null || Number.isNaN(parsed) ? null : Math.max(0, Math.min(NUMERIC_LIMITS[key][1], parsed));
    updateScenario(current => ({ ...current, [key]: next }));
  };

  const normalizeNumeric = (key: NumericScenarioKey) => {
    updateScenario(current => {
      const value = current[key];
      if (value === null || value >= NUMERIC_LIMITS[key][0]) return current;
      return { ...current, [key]: NUMERIC_LIMITS[key][0] };
    });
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
        onChange={event => setNumeric(key, event.target.value)}
        onBlur={() => normalizeNumeric(key)}
        className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none transition focus:border-emerald-600"
      />
    </label>
  );

  return (
    <section className="theme-accent-panel overflow-hidden rounded-2xl border border-emerald-900/60 bg-gradient-to-br from-emerald-950/30 via-zinc-900/70 to-zinc-950">
      <div className="border-b border-zinc-800/80 p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <div className="mb-2 flex items-center gap-2 font-mono text-[10px] tracking-wider text-emerald-400"><Sparkles className="h-3.5 w-3.5" />{copy.eyebrow}</div>
            <h2 className="text-xl font-bold text-white">{copy.title}</h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-zinc-400">{copy.description}</p>
          </div>
          <button type="button" onClick={() => setScenarioState({ baselineKey, value: baseline })} disabled={!changed} className="flex shrink-0 items-center gap-1.5 rounded-lg border border-zinc-700 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40">
            <RotateCcw className="h-3.5 w-3.5" />{copy.reset}
          </button>
        </div>

        {missingEvidence.length > 0 && (
          <div role="note" className="mt-5 rounded-xl border border-amber-900/60 bg-amber-950/25 px-3.5 py-3 text-xs leading-relaxed text-amber-200">
            {copy.cycleNotice(profile.targetYear, missingEvidence.join(', '))}
          </div>
        )}

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {numericInput('ielts', copy.ielts, 0, 9, 0.5)}
          {numericInput('sat', copy.sat, 400, 1600, 10)}
          {numericInput('ent', copy.ent, 0, 140, 1)}
          <label className="space-y-1.5 text-xs text-zinc-400">
            <span>{copy.budget}</span>
            <select value={scenario.budget} onChange={event => updateScenario(current => ({ ...current, budget: event.target.value as BudgetTier }))} className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-emerald-600">
              {(Object.keys(copy.budgetOptions) as BudgetTier[]).map(option => <option key={option} value={option}>{copy.budgetOptions[option]}</option>)}
            </select>
          </label>
          <label className="space-y-1.5 text-xs text-zinc-400">
            <span>{copy.olympiad}</span>
            <select value={scenario.olympiadLevel} onChange={event => updateScenario(current => ({ ...current, olympiadLevel: event.target.value as UserProfile['olympiadLevel'] }))} className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-emerald-600">
              {(Object.keys(copy.olympiadOptions) as UserProfile['olympiadLevel'][]).map(option => <option key={option} value={option}>{copy.olympiadOptions[option]}</option>)}
            </select>
          </label>
          <label className="space-y-1.5 text-xs text-zinc-400">
            <span>{copy.projects}</span>
            <select value={scenario.hasVolunteeringOrProjects ? 'yes' : 'no'} onChange={event => updateScenario(current => ({ ...current, hasVolunteeringOrProjects: event.target.value === 'yes' }))} className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-emerald-600">
              <option value="no">{copy.no}</option><option value="yes">{copy.yes}</option>
            </select>
          </label>
        </div>
      </div>

      {!changed ? (
        <div className="p-5 sm:p-6"><div className="font-semibold text-zinc-200">{copy.unchangedTitle}</div><p className="mt-1 text-sm text-zinc-400">{copy.unchanged}</p></div>
      ) : (
        <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-2">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/45 p-4">
            <div className="flex items-start gap-3">
              <Gauge className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-zinc-100">{copy.readinessTitle}</h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-500">{copy.readinessDescription}</p>
                <div className="mt-3 flex items-center gap-2 font-mono text-lg font-bold text-white">
                  <span>{currentReadiness}</span><ArrowRight className="h-4 w-4 text-zinc-500" /><span className={readinessDelta > 0 ? 'text-emerald-400' : readinessDelta < 0 ? 'text-amber-400' : 'text-zinc-200'}>{scenarioReadiness}</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-zinc-300">{readinessDelta > 0 ? copy.readinessUp(readinessDelta) : readinessDelta < 0 ? copy.readinessDown(Math.abs(readinessDelta)) : copy.readinessUnchanged}</p>
              </div>
            </div>
            <h4 className="mt-5 text-xs font-semibold uppercase tracking-wide text-zinc-500">{copy.changedParameters}</h4>
            <div className="mt-2 space-y-2">
              {changedParameters.map(item => (
                <div key={item.label} className="flex items-center justify-between gap-3 rounded-lg border border-zinc-800 px-3 py-2 text-xs">
                  <span className="text-zinc-400">{item.label}</span>
                  <span className="flex items-center gap-1.5 text-right text-zinc-200"><span>{item.before}</span><ArrowRight className="h-3 w-3 text-zinc-600" /><span>{item.after}</span></span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950/45 p-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-zinc-100">{copy.programmeTitle}</h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">{evidenceAvailability.checked.length === 0 ? copy.withheld(profile.targetYear) : copy.verified(evidenceAvailability.checked.length)}</p>
              </div>
            </div>

            {evidenceAvailability.checked.length > 0 && (
              <div className="mt-4 space-y-2">
                {programmeChanges.length === 0 ? <p className="text-xs leading-relaxed text-zinc-400">{copy.noProgrammeChanges}</p> : programmeChanges.map(item => (
                  <div key={item.id} className="rounded-lg border border-zinc-800 px-3 py-2">
                    <div className="truncate text-sm font-medium text-zinc-100">{item.name}</div>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] text-zinc-500"><span>{copy.fitIndex}: {item.before}</span><ArrowRight className="h-3 w-3" /><span className={item.after > item.before ? 'text-emerald-400' : 'text-amber-400'}>{item.after}</span></div>
                  </div>
                ))}
              </div>
            )}

            {verificationItems.length > 0 && (
              <div className="mt-5 border-t border-zinc-800 pt-4">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{copy.verifyTitle}</h4>
                <ul className="mt-2 space-y-2 text-xs leading-relaxed text-zinc-300">
                  {verificationItems.map(item => <li key={item} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />{item}</li>)}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="border-t border-zinc-800/80 bg-zinc-950/40 px-5 py-3 text-[11px] leading-relaxed text-zinc-500 sm:px-6">{copy.disclaimer}</div>
    </section>
  );
};
