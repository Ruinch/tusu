import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { type AppLanguage, useLanguage } from '../../context/LanguageContext';
import { ChanceCategory, RecommendationTier, TargetCountry } from '../../types';
import { getDeadlineForTargetYear } from '../../utils/admissionCycle';
import { getAdmissionRoute } from '../../utils/admissionRoute';
import { evaluateAdmissionDataTrust } from '../../utils/admissionDataRegistry';
import { useAdmissionRegistry } from '../../context/AdmissionRegistryContext';
import {
  readAdmissionFieldObject,
  readAdmissionNumber,
  readAdmissionString,
} from '../../lib/admissionRegistry';
import { countryLabels, formatDate, getLocalizedUniversityData, studyFieldLabels } from '../../i18n/localizedData';
import { WhatIfSimulator } from '../recommendations/WhatIfSimulator';
import {
  ExternalLink,
  GitCompare,
  Check,
  Calendar,
  DollarSign,
  GraduationCap,
  FileText,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Filter,
  ChevronDown,
  Building2
} from 'lucide-react';

const COUNTRY_FILTER_OPTIONS: TargetCountry[] = ['kz', 'usa', 'canada', 'eu_uk', 'eu_germany', 'eu_italy', 'eu_france', 'eu_netherlands', 'eu_finland', 'eu_sweden', 'eu_poland', 'eu_czech', 'eu_hungary', 'turkey', 'uae', 'asia_korea', 'china', 'japan', 'singapore', 'malaysia', 'hong_kong', 'australia'];
const recommendationBatchSize = () => window.matchMedia('(max-width: 640px)').matches ? 6 : 12;

const STAGE4_COPY = {
  ru: {
    code: 'Подбор программ', mode: 'Матрица соответствия', type: 'Тип:', selectedSuffix: 'выбрано',
    tiers: { all: 'Все', target: 'Целевые', dream: 'Амбициозные', safety: 'Базовые требования закрыты' },
    badges: { dream: 'Требуется усиление', target: 'Требования в работе', safety: 'Базовые требования закрыты' },
    chance: { requirements_met: 'Требования закрыты', requirements_missing: 'Нужно закрыть требования', competition_uncertain: 'Высокая неопределённость конкурса' },
    campus: 'Кампус', exploreCampus: 'Исследовать кампус', selected: 'Выбран', compare: 'Сравнить', collapse: 'Свернуть', details: 'Детали', requirementStatus: 'Статус требований:',
    applicationRoute: 'Маршрут подачи', nextActions: 'Что сделать дальше', profileFit: 'Обоснование соответствия профилю:', academic: 'Академический критерий:', financial: 'Финансовая модель:', career: 'Карьерный трек:',
    annualTuition: 'Стоимость в год', fullGrant: '100% грант ($0)', tests: 'Пороги тестов', noLanguageTest: 'Языковой тест не заявлен', minGpa: 'Мин. GPA:', deadline: 'Дедлайн', verification: 'Верификация', universitySite: 'Сайт вуза', verifiedProgramme: 'Данные программы проверены по официальному источнику',
    inComparison: 'В сравнении', addComparison: 'Добавить к сравнению', essayGuide: 'Гид по эссе', officialRules: 'Официальные правила приёма',
    loadMore: (count: number, left: number) => `Показать ещё ${count} из ${left}`, back: 'Назад к диагностике', forward: 'Сравнить варианты',
    scholarship: { full: 'Полное финансирование', partial: 'Частичное финансирование', competitive: 'Конкурсное финансирование' },
    tvetTitle: 'Вузы после колледжа - по реальным маршрутам', tvetDescription: 'Сначала TYSU сопоставляет направление диплома, затем отделяет опубликованные маршруты от тех, которые нужно подтвердить у приёмной комиссии.', tvetNotProbability: 'Индекс показывает соответствие профиля, а не вероятность зачисления. Минимальный порог не гарантирует грант.',
    tvetStatus: { source_backed: 'Маршрут опубликован вузом', institution_check: 'Нужно подтверждение вуза', full_route_only: 'Полный маршрут безопаснее' },
    diplomaDirection: 'Направление диплома', programmeGroup: 'Группа программы', routeSteps: 'Порядок поступления', routeSource: 'Источник маршрута', unknown: 'не указано',
  },
  kk: {
    code: 'Бағдарлама таңдау', mode: 'Сәйкестік матрицасы', type: 'Санат:', selectedSuffix: 'таңдалды',
    tiers: { all: 'Барлығы', target: 'Мақсатты', dream: 'Амбициялы', safety: 'Негізгі талаптар орындалған' },
    badges: { dream: 'Профильді күшейту қажет', target: 'Талаптар орындалу үстінде', safety: 'Негізгі талаптар орындалды' },
    chance: { requirements_met: 'Талаптар орындалды', requirements_missing: 'Талаптарды аяқтау керек', competition_uncertain: 'Конкурс нәтижесі белгісіз' },
    campus: 'Кампус', exploreCampus: 'Кампусты зерттеу', selected: 'Таңдалды', compare: 'Салыстыру', collapse: 'Жинау', details: 'Толығырақ', requirementStatus: 'Талаптар мәртебесі:',
    applicationRoute: 'Өтінім беру жолы', nextActions: 'Келесі әрекеттер', profileFit: 'Профильге сәйкестік негіздемесі:', academic: 'Академиялық өлшем:', financial: 'Қаржылық модель:', career: 'Мансап бағыты:',
    annualTuition: 'Жылдық оқу құны', fullGrant: '100% грант ($0)', tests: 'Емтихан шектері', noLanguageTest: 'Тіл тесті көрсетілмеген', minGpa: 'Мин. GPA:', deadline: 'Мерзім', verification: 'Тексеру', universitySite: 'Университет сайты', verifiedProgramme: 'Бағдарлама деректері ресми дереккөзбен тексерілді',
    inComparison: 'Салыстыруда', addComparison: 'Салыстыруға қосу', essayGuide: 'Эссе нұсқаулығы', officialRules: 'Ресми қабылдау ережелері',
    loadMore: (count: number, left: number) => `Тағы ${count} көрсету, қалғаны ${left}`, back: 'Диагностикаға оралу', forward: 'Нұсқаларды салыстыру',
    scholarship: { full: 'Толық қаржыландыру', partial: 'Ішінара қаржыландыру', competitive: 'Конкурстық қаржыландыру' },
    tvetTitle: 'Колледжден кейінгі ЖОО - нақты маршруттар бойынша', tvetDescription: 'TYSU алдымен диплом бағытын сәйкестендіреді, содан кейін жарияланған маршруттарды ЖОО-дан растауды қажет ететін нұсқалардан бөледі.', tvetNotProbability: 'Индекс профиль сәйкестігін көрсетеді, түсу ықтималдығын емес. Ең төменгі шек грантқа кепілдік бермейді.',
    tvetStatus: { source_backed: 'Маршрутты ЖОО жариялаған', institution_check: 'ЖОО растауы қажет', full_route_only: 'Толық бағыт қауіпсіздеу' },
    diplomaDirection: 'Диплом бағыты', programmeGroup: 'Бағдарлама тобы', routeSteps: 'Қабылдау тәртібі', routeSource: 'Маршрут дереккөзі', unknown: 'көрсетілмеген',
  },
  en: {
    code: 'Programme selection', mode: 'Fit matrix', type: 'Type:', selectedSuffix: 'selected',
    tiers: { all: 'All', target: 'Target', dream: 'Reach', safety: 'Baseline requirements met' },
    badges: { dream: 'Profile needs strengthening', target: 'Requirements in progress', safety: 'Core requirements met' },
    chance: { requirements_met: 'Requirements met', requirements_missing: 'Requirements still to complete', competition_uncertain: 'Competition outcome uncertain' },
    campus: 'Campus', exploreCampus: 'Explore campus', selected: 'Selected', compare: 'Compare', collapse: 'Collapse', details: 'Details', requirementStatus: 'Requirement status:',
    applicationRoute: 'Application route', nextActions: 'What to do next', profileFit: 'Why this fits your profile:', academic: 'Academic fit:', financial: 'Financial model:', career: 'Career path:',
    annualTuition: 'Annual tuition', fullGrant: '100% grant ($0)', tests: 'Test thresholds', noLanguageTest: 'No language test published', minGpa: 'Min. GPA:', deadline: 'Deadline', verification: 'Verification', universitySite: 'University website', verifiedProgramme: 'Programme data checked against an official source',
    inComparison: 'In comparison', addComparison: 'Add to comparison', essayGuide: 'Essay guide', officialRules: 'Official admission rules',
    loadMore: (count: number, left: number) => `Show ${count} more of ${left}`, back: 'Back to diagnostics', forward: 'Compare options',
    scholarship: { full: 'Full funding', partial: 'Partial funding', competitive: 'Competitive funding' },
    tvetTitle: 'University after college - route by route', tvetDescription: 'TYSU first checks the broad diploma field, then separates published pathways from options that still need written confirmation from admissions.', tvetNotProbability: 'The index measures profile fit, not admission probability. Meeting a minimum never guarantees a grant.',
    tvetStatus: { source_backed: 'Route published by university', institution_check: 'University confirmation needed', full_route_only: 'Full route is safer' },
    diplomaDirection: 'Diploma field', programmeGroup: 'Programme group', routeSteps: 'Admission steps', routeSource: 'Route source', unknown: 'not provided',
  },
} satisfies Record<AppLanguage, Record<string, unknown>>;

export const Stage4Recommendations: React.FC = () => {
  const { language, t } = useLanguage();
  const copy = STAGE4_COPY[language];
  const evidenceCopy = language === 'kk' ? {
    planning: 'Жоспарлық жазба - осы цикл үшін қайта тексеру қажет',
    verify: 'Ағымдағы бағдарлама бетінен тексеріңіз',
    noNumbers: 'Бұл цикл үшін расталған сандық дерек жоқ',
    stale: 'Тексеру мерзімі өтті - ресми беттен жаңартыңыз',
    pending: 'Дереккөздегі өзгеріс тексеріліп жатыр',
    failed: 'Соңғы тексеру аяқталмады',
    lastChecked: 'Соңғы тексеру',
  } : language === 'en' ? {
    planning: 'Planning record - recheck for this cycle',
    verify: 'Verify on the current programme page',
    noNumbers: 'No source-checked numeric data for this cycle',
    stale: 'The check is overdue - refresh from the official page',
    pending: 'A source change is under review',
    failed: 'The latest source check did not complete',
    lastChecked: 'Last checked',
  } : {
    planning: 'Планировочная запись - нужна проверка для этого цикла',
    verify: 'Проверьте на актуальной странице программы',
    noNumbers: 'Нет проверенных числовых данных для этого цикла',
    stale: 'Срок проверки истёк - обновите по официальной странице',
    pending: 'Изменение источника проходит проверку',
    failed: 'Последняя проверка не завершилась',
    lastChecked: 'Последняя проверка',
  };
  const { getRecord } = useAdmissionRegistry();
  const {
    recommendations,
    comparedUniIds,
    toggleCompareUni,
    setCurrentStage,
    setSelectedUniForDetail,
    setIsEssayModalOpen,
    setCampusExplorerOpen,
    profile
  } = useApp();

  const [activeTierFilter, setActiveTierFilter] = useState<'all' | RecommendationTier>('all');
  const [selectedCountryFilter, setSelectedCountryFilter] = useState<string>('all');
  const [expandedUniId, setExpandedUniId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(recommendationBatchSize);
  const isTipoRoute = (profile.level === 'college_student' || profile.level === 'college_graduate')
    && (profile.universityRouteVariant ?? 'full') !== 'full';

  const filteredRecommendations = recommendations.filter(rec => {
    const matchesTier = activeTierFilter === 'all' || rec.tier === activeTierFilter;
    const matchesCountry = selectedCountryFilter === 'all' || rec.university.country === selectedCountryFilter;
    return matchesTier && matchesCountry;
  });

  const setTierFilter = (tier: 'all' | RecommendationTier) => { setActiveTierFilter(tier); setVisibleCount(recommendationBatchSize()); };
  const setCountryFilter = (country: string) => { setSelectedCountryFilter(country); setVisibleCount(recommendationBatchSize()); };

  const getTierBadge = (tier: RecommendationTier) => {
    switch (tier) {
      case 'dream':
        return (
          <span className="px-2.5 py-0.5 rounded text-xs tabular-nums font-medium bg-zinc-800 text-zinc-300 border border-zinc-700">
            {copy.badges.dream}
          </span>
        );
      case 'target':
        return (
          <span className="px-2.5 py-0.5 rounded text-xs tabular-nums font-medium bg-zinc-800 text-zinc-200 border border-zinc-600">
            {copy.badges.target}
          </span>
        );
      case 'safety':
        return (
          <span className="px-2.5 py-0.5 rounded text-xs tabular-nums font-medium bg-emerald-950/40 text-emerald-400 border border-emerald-800/60">
            {copy.badges.safety}
          </span>
        );
    }
  };

  return (
    <div className="workflow-page workflow-page--recommendations mobile-stage-shell py-8 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto space-y-8 ">
      {/* Header */}
      <div className="workflow-header flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="workflow-kicker flex items-center gap-2 tabular-nums text-sm text-zinc-400">
            <span>{copy.code}</span>
            <span>•</span>
            <span>{copy.mode}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-white ">
            {t('recommendedPrograms')}
          </h1>
          <p className="text-sm text-zinc-400">
            {t('recommendedDescription')}
          </p>
        </div>

        {/* Floating Compare Button */}
        {comparedUniIds.length > 0 && (
          <button
            onClick={() => setCurrentStage(5)}
            className="self-start md:self-auto px-4 py-2.5 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 text-sm font-semibold  flex items-center gap-2 transition-colors cursor-pointer"
          >
            <GitCompare className="w-3.5 h-3.5" />
              <span>{t('compare')} ({comparedUniIds.length}/8)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {isTipoRoute && <section className="rounded-2xl border border-sky-900/70 bg-sky-950/15 p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-3xl">
            <h2 className="text-lg font-semibold text-sky-100">{copy.tvetTitle}</h2>
            <p className="mt-1 text-sm leading-relaxed text-zinc-300">{copy.tvetDescription}</p>
          </div>
          <div className="shrink-0 rounded-xl border border-sky-900 bg-zinc-950/50 px-3 py-2 text-sm text-zinc-300">
            <span className="text-zinc-500">{copy.diplomaDirection}: </span>
            <span className="font-semibold text-zinc-100">{profile.tvetField ? studyFieldLabels[language][profile.tvetField] : copy.unknown}</span>
          </div>
        </div>
        {profile.tvetSpecialty && <p className="mt-3 text-sm text-zinc-400">{profile.tvetSpecialty}</p>}
        <p className="mt-3 text-xs leading-relaxed text-amber-300">{copy.tvetNotProbability}</p>
      </section>}

      {!isTipoRoute && <details className="workflow-disclosure workflow-disclosure--scenario">
        <summary>
          <span>{language === 'kk' ? 'Басқа сценарийді тексеру' : language === 'en' ? 'Explore another scenario' : 'Проверить другой сценарий'}</span>
          <ChevronDown aria-hidden="true" />
        </summary>
        <WhatIfSimulator profile={profile} recommendations={recommendations} language={language} />
      </details>}

      {/* Filter Toolbar */}
      {!isTipoRoute && <div className="recommendation-toolbar flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-zinc-900/60 border border-zinc-800/80">
        {/* Tier Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <span className="text-sm text-zinc-400 mr-1 tabular-nums">{copy.type}</span>
          {(['all', 'target', 'dream', 'safety'] as const).map((tier) => (
            <button
              key={tier}
              type="button"
              aria-pressed={activeTierFilter === tier}
              onClick={() => setTierFilter(tier)}
              className={`px-2.5 py-1 rounded-lg text-sm font-medium transition-colors cursor-pointer  ${
                activeTierFilter === tier
                  ? 'bg-zinc-800 text-white font-semibold'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {copy.tiers[tier]}
            </button>
          ))}
        </div>

        {/* Country Filter */}
        <div className="flex items-center gap-2">
          <Filter className="w-3 h-3 text-zinc-400" />
          <select
            aria-label={t('allRegions')}
            value={selectedCountryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-zinc-300 focus:outline-none"
          >
            <option value="all">{t('allRegions')}</option>
            {COUNTRY_FILTER_OPTIONS.map((id) => <option key={id} value={id}>{countryLabels[language][id]}{profile.targetCountries.includes(id) ? ` · ${copy.selectedSuffix}` : ''}</option>)}
          </select>
        </div>
      </div>}

      {/* Compact catalogue: details are opened only for the programme the user is studying. */}
      <div className="recommendation-list grid gap-4 lg:grid-cols-2">
        {filteredRecommendations.slice(0, visibleCount).map((rec) => {
          const uni = rec.university;
          const admissionRecord = getRecord(uni.id, profile.targetYear);
          const admissionTrust = admissionRecord
            ? evaluateAdmissionDataTrust(admissionRecord, profile.targetYear)
            : null;
          const sourceCheckedForTargetCycle = admissionTrust?.canPresentAsConfirmed ?? false;
          const sourceDeadline = admissionRecord
            ? readAdmissionString(admissionRecord, 'deadlines', 'applicationDeadline')
            : null;
          const sourceDeadlineLabel = admissionRecord
            ? readAdmissionString(admissionRecord, 'deadlines', 'label')
            : null;
          const deadline = sourceDeadline
            ? getDeadlineForTargetYear(sourceDeadline, sourceDeadlineLabel ?? sourceDeadline, profile.targetYear)
            : null;
          const formattedDeadline = sourceCheckedForTargetCycle && deadline
            ? sourceDeadlineLabel ?? formatDate(deadline.date, language)
            : evidenceCopy.verify;
          const tuition = admissionRecord && sourceCheckedForTargetCycle
            ? readAdmissionFieldObject(admissionRecord, 'tuition')
            : null;
          const tuitionAmount = typeof tuition?.amount === 'number' ? tuition.amount : null;
          const tuitionCurrency = typeof tuition?.currency === 'string' ? tuition.currency : 'USD';
          const scholarship = admissionRecord && sourceCheckedForTargetCycle
            ? readAdmissionFieldObject(admissionRecord, 'scholarships')
            : null;
          const scholarshipName = typeof scholarship?.name === 'string' ? scholarship.name : null;
          const minIelts = admissionRecord && sourceCheckedForTargetCycle
            ? readAdmissionNumber(admissionRecord, 'language_requirements', 'minIelts')
            : null;
          const minSat = admissionRecord && sourceCheckedForTargetCycle
            ? readAdmissionNumber(admissionRecord, 'admission_requirements', 'minSat')
            : null;
          const minEnt = admissionRecord && sourceCheckedForTargetCycle
            ? readAdmissionNumber(admissionRecord, 'admission_requirements', 'minEnt')
            : null;
          const minGpa = admissionRecord && sourceCheckedForTargetCycle
            ? readAdmissionNumber(admissionRecord, 'admission_requirements', 'minGpa')
            : null;
          const sourceUrl = admissionRecord?.source.url ?? uni.officialSourceUrl;
          const verificationNotice = sourceCheckedForTargetCycle
            ? copy.verifiedProgramme
            : admissionTrust?.status === 'stale'
              ? evidenceCopy.stale
              : admissionTrust?.status === 'pending_verification'
                ? evidenceCopy.pending
                : admissionTrust?.status === 'check_failed'
                  ? evidenceCopy.failed
                  : evidenceCopy.planning;
          const checkedLabel = admissionTrust?.lastCheckedAt
            ? `${evidenceCopy.lastChecked}: ${formatDate(admissionTrust.lastCheckedAt, language)}`
            : verificationNotice;
          const admissionRoute = getAdmissionRoute(uni, language);
          const localizedUniversity = getLocalizedUniversityData(uni, language);
          const isCompared = comparedUniIds.includes(uni.id);

          return (
            <div
              key={uni.id}
              className={`recommendation-card ${isCompared ? 'recommendation-card--selected' : ''} rounded-2xl border transition-all overflow-hidden bg-zinc-900/40  ${expandedUniId === uni.id ? 'recommendation-card--expanded lg:col-span-2' : ''} ${
                isCompared
                  ? 'border-zinc-500 bg-zinc-900/80 '
                  : 'border-zinc-800/90 hover:border-zinc-700'
              }`}
            >
              {/* Header */}
              <div className="recommendation-card__header p-5 sm:p-6 border-b border-zinc-800/80 flex flex-col gap-4">
                <div className="recommendation-card__identity space-y-1 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-lg text-white">{uni.name}</h3>
                    <span className="text-sm text-zinc-400">({uni.nativeName})</span>
                    {rec.tvetPathway
                      ? <span className={`rounded border px-2.5 py-0.5 text-xs tabular-nums font-medium ${rec.tvetPathway.routeStatus === 'source_backed' ? 'border-emerald-800/70 bg-emerald-950/40 text-emerald-300' : rec.tvetPathway.routeStatus === 'full_route_only' ? 'border-amber-800/70 bg-amber-950/30 text-amber-300' : 'border-sky-800/70 bg-sky-950/30 text-sky-300'}`}>{copy.tvetStatus[rec.tvetPathway.routeStatus]}</span>
                      : getTierBadge(rec.tier)}
                  </div>
                  <div className="text-sm font-semibold text-zinc-300">
                    {localizedUniversity.programName}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-sm text-zinc-400 tabular-nums pt-1">
                    <span>{localizedUniversity.city}, {localizedUniversity.countryName}</span>
                    <span>•</span>
                    <span>{localizedUniversity.language}</span>
                    <span>•</span>
                    <span>{rec.tvetPathway ? rec.tvetPathway.sourceLabel : verificationNotice}</span>
                  </div>
                </div>

                <div className="recommendation-card__actions grid w-full shrink-0 gap-2 sm:flex sm:w-auto sm:items-center">
                  <button
                    type="button"
                    onClick={() => setCampusExplorerOpen(true, { name: uni.name, city: uni.city, country: localizedUniversity.countryName })}
                    className="flex w-full items-center justify-center rounded-lg border border-emerald-900/80 bg-emerald-950/30 px-2.5 py-2 text-sm font-semibold text-emerald-300 transition-colors hover:border-emerald-700 hover:bg-emerald-950/60 sm:w-auto"
                    title={`${copy.exploreCampus}: ${uni.name}`}
                  >
                    <Building2 className="mr-1 inline h-3.5 w-3.5" />{copy.campus}
                  </button>
                  <button
                    type="button"
                    aria-pressed={isCompared}
                    onClick={() => toggleCompareUni(uni.id)}
                    className={`flex w-full items-center justify-center rounded-lg border px-2.5 py-2 text-sm font-medium transition-colors sm:w-auto ${isCompared ? 'border-zinc-100 bg-zinc-100 text-zinc-950' : 'border-zinc-700 bg-zinc-950/60 text-zinc-300 hover:bg-zinc-800'}`}
                  >
                    <GitCompare className="mr-1 inline h-3.5 w-3.5" />{isCompared ? copy.selected : copy.compare}
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandedUniId(current => current === uni.id ? null : uni.id)}
                    aria-expanded={expandedUniId === uni.id}
                    aria-controls={`programme-details-${uni.id}`}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950/60 px-2.5 py-2 text-sm text-zinc-300 hover:bg-zinc-800 sm:w-auto"
                  >
                    {expandedUniId === uni.id ? copy.collapse : copy.details} <ChevronDown className={`ml-1 inline h-3.5 w-3.5 transition-transform ${expandedUniId === uni.id ? 'rotate-180' : ''}`} />
                  </button>
                  <div className="recommendation-card__desktop-status hidden rounded-xl border border-zinc-800 bg-zinc-950/60 px-3 py-2 lg:block">
                    <div className="text-xs text-zinc-400 tabular-nums">
                      {copy.requirementStatus} <span className="text-zinc-200 font-medium">{rec.tvetPathway ? copy.tvetStatus[rec.tvetPathway.routeStatus] : copy.chance[rec.chanceCategory as ChanceCategory]}</span>
                    </div>
                  </div>
                </div>
                <div className="recommendation-card__status shrink-0 rounded-xl border border-zinc-800 bg-zinc-950/60 px-3 py-2 lg:hidden">
                  <div className="text-xs text-zinc-400 tabular-nums">
                    {copy.requirementStatus} <span className="text-zinc-200 font-medium">{rec.tvetPathway ? copy.tvetStatus[rec.tvetPathway.routeStatus] : copy.chance[rec.chanceCategory as ChanceCategory]}</span>
                  </div>
                </div>
              </div>

              {/* Detailed data is deliberately collapsed so a large catalogue is quick to scan. */}
              {expandedUniId === uni.id && <div id={`programme-details-${uni.id}`} className="recommendation-card__details p-5 sm:p-6 space-y-4">
                <div className="grid gap-3 lg:grid-cols-[1.2fr_0.8fr]">
                  <div className="p-4 rounded-xl bg-zinc-950/70 border border-zinc-800 space-y-1.5">
                    <div className="text-xs tabular-nums   text-zinc-400">{copy.applicationRoute}</div>
                    <div className="text-sm font-semibold text-zinc-100">{rec.tvetPathway?.title ?? admissionRoute.title}</div>
                    <p className="text-sm leading-relaxed text-zinc-400">{rec.tvetPathway?.summary ?? admissionRoute.steps}</p>
                    {rec.tvetPathway ? <>
                      {rec.tvetPathway.programmeGroup && <p className="text-xs text-sky-300"><span className="text-zinc-500">{copy.programmeGroup}: </span>{rec.tvetPathway.programmeGroup}</p>}
                      <a href={rec.tvetPathway.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-sky-300 hover:text-sky-200">{copy.routeSource}: {rec.tvetPathway.sourceLabel}<ExternalLink className="h-3 w-3" /></a>
                    </> : <p className="text-xs leading-relaxed text-amber-300">{admissionRoute.disclaimer}</p>}
                  </div>
                  <div className="p-4 rounded-xl bg-zinc-950/70 border border-zinc-800">
                    <div className="text-xs tabular-nums   text-zinc-400">{rec.tvetPathway ? copy.routeSteps : copy.nextActions}</div>
                    <ul className="mt-2 space-y-1.5 text-sm text-zinc-300">
                      {(rec.tvetPathway?.selectionSteps ?? rec.risksAndBottlenecks.slice(0, 3)).map((step, index) => <li key={index} className="flex gap-2"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />{step}</li>)}
                    </ul>
                  </div>
                </div>
                {/* Why it fits */}
                <div className="p-4 rounded-xl bg-zinc-950/70 border border-zinc-800/80 space-y-2.5">
                  <div className="text-xs tabular-nums   text-zinc-400">
                    {copy.profileFit}
                  </div>

                  <div className="grid sm:grid-cols-3 gap-3 text-sm text-zinc-300">
                    <div>
                      <span className="text-zinc-500 block text-xs tabular-nums ">{copy.academic}</span>
                      <p className="mt-0.5 text-zinc-300">{rec.whyItFits.academicFit}</p>
                    </div>
                    <div>
                      <span className="text-zinc-500 block text-xs tabular-nums ">{copy.financial}</span>
                      <p className="mt-0.5 text-zinc-300">{rec.whyItFits.financialFit}</p>
                    </div>
                    <div>
                      <span className="text-zinc-500 block text-xs tabular-nums ">{copy.career}</span>
                      <p className="mt-0.5 text-zinc-300">{rec.whyItFits.careerFit}</p>
                    </div>
                  </div>

                  {/* Bullet points */}
                  <div className="pt-1 flex flex-wrap gap-2">
                    {rec.whyItFits.points.map((p, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-zinc-900 border border-zinc-800 text-xs text-zinc-300"
                      >
                        <Check className="w-3 h-3 text-emerald-400" />
                        {p}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-sm">
                  <div className="p-3 rounded-xl bg-zinc-950/50 border border-zinc-800/60">
                    <div className="flex items-center gap-1.5 text-zinc-400 text-xs tabular-nums  mb-0.5">
                      <DollarSign className="w-3 h-3 text-zinc-400" />
                      <span>{copy.annualTuition}</span>
                    </div>
                    <div className="font-semibold text-zinc-100">
                      {sourceCheckedForTargetCycle
                        ? (tuitionAmount === null
                          ? evidenceCopy.noNumbers
                          : tuitionAmount === 0
                            ? copy.fullGrant
                            : `${tuitionCurrency === 'USD' ? '$' : `${tuitionCurrency} `}${tuitionAmount.toLocaleString()}`)
                        : evidenceCopy.noNumbers}
                    </div>
                    <div className="text-xs leading-relaxed text-zinc-400 sm:truncate mt-0.5">
                      {sourceCheckedForTargetCycle
                        ? (scholarshipName ?? evidenceCopy.verify)
                        : evidenceCopy.verify}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-zinc-950/50 border border-zinc-800/60">
                    <div className="flex items-center gap-1.5 text-zinc-400 text-xs tabular-nums  mb-0.5">
                      <GraduationCap className="w-3 h-3 text-zinc-400" />
                      <span>{copy.tests}</span>
                    </div>
                    <div className="font-semibold text-zinc-100">
                      {rec.tvetPathway
                        ? <>{rec.tvetPathway.requiredTvetUntScore !== undefined ? `${language === 'en' ? 'TVET UNT' : language === 'kk' ? 'ТжКБ ҰБТ' : 'ЕНТ ТиПО'} ${rec.tvetPathway.requiredTvetUntScore}/70` : copy.tvetStatus[rec.tvetPathway.routeStatus]}</>
                        : sourceCheckedForTargetCycle
                        ? <>{minIelts ? `IELTS ${minIelts}+` : copy.noLanguageTest} {minSat ? `• SAT ${minSat}+` : ''} {minEnt ? `• ${language === 'en' ? 'UNT' : language === 'kk' ? 'ҰБТ' : 'ЕНТ'} ${minEnt}+` : ''}</>
                        : evidenceCopy.noNumbers}
                    </div>
                    <div className="text-xs text-zinc-400 mt-0.5">
                      {rec.tvetPathway?.languageBenefit ?? (sourceCheckedForTargetCycle && minGpa !== null ? <>{copy.minGpa} {minGpa}</> : evidenceCopy.verify)}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-zinc-950/50 border border-zinc-800/60">
                    <div className="flex items-center gap-1.5 text-zinc-400 text-xs tabular-nums  mb-0.5">
                      <Calendar className="w-3 h-3 text-zinc-400" />
                      <span>{copy.deadline}</span>
                    </div>
                    <div className="font-semibold text-zinc-100 sm:truncate">
                      {formattedDeadline}
                    </div>
                    <div className="text-xs leading-relaxed text-zinc-400 mt-0.5 sm:truncate">
                      {formattedDeadline}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-zinc-950/50 border border-zinc-800/60">
                    <div className="flex items-center gap-1.5 text-zinc-400 text-xs tabular-nums  mb-0.5">
                      <ShieldCheck className="w-3 h-3 text-zinc-400" />
                      <span>{copy.verification}</span>
                    </div>
                    <div className="text-zinc-200 text-sm leading-relaxed sm:truncate">
                      {checkedLabel}
                    </div>
                    <a
                      href={sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-zinc-400 hover:text-zinc-200 flex items-center gap-1 mt-0.5"
                    >
                      <span>{copy.universitySite}</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-800/60">
                <div className="grid w-full gap-2 sm:flex sm:w-auto sm:items-center">
                    <button
                      type="button"
                      onClick={() => setCampusExplorerOpen(true, { name: uni.name, city: uni.city, country: localizedUniversity.countryName })}
                      className="px-3 py-1.5 rounded-lg text-sm font-medium flex w-full items-center justify-center gap-1.5 bg-emerald-950/30 hover:bg-emerald-950/60 text-emerald-300 border border-emerald-900/80 transition-colors cursor-pointer sm:w-auto"
                    >
                      <Building2 className="w-3.5 h-3.5" />
                      <span>{copy.exploreCampus}</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={isCompared}
                      onClick={() => toggleCompareUni(uni.id)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium flex w-full items-center justify-center gap-1.5 transition-colors cursor-pointer sm:w-auto ${
                        isCompared
                          ? 'bg-zinc-100 text-zinc-950 font-semibold'
                          : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-700'
                      }`}
                    >
                      <GitCompare className="w-3.5 h-3.5" />
                      <span>{isCompared ? copy.inComparison : copy.addComparison}</span>
                    </button>

                    <button
                      onClick={() => {
                        setSelectedUniForDetail(uni);
                        setIsEssayModalOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-lg text-sm font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 flex w-full items-center justify-center gap-1.5 transition-colors cursor-pointer sm:w-auto"
                    >
                      <FileText className="w-3.5 h-3.5 text-zinc-400" />
                      <span>{copy.essayGuide}</span>
                    </button>
                  </div>

                  <a
                    href={sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex min-h-11 w-full items-center justify-center gap-1 text-sm text-zinc-400 transition-colors hover:text-zinc-200 sm:w-auto"
                  >
                    <span>{copy.officialRules}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>}
            </div>
          );
        })}
      </div>
      {filteredRecommendations.length > visibleCount && <div className="flex justify-center"><button type="button" onClick={() => setVisibleCount(count => count + recommendationBatchSize())} className="rounded-xl border border-zinc-700 bg-zinc-900 px-5 py-3 text-sm font-semibold text-zinc-200 transition hover:border-emerald-700 hover:text-white">{copy.loadMore(Math.min(recommendationBatchSize(), filteredRecommendations.length - visibleCount), filteredRecommendations.length - visibleCount)}</button></div>}

      {/* Navigation */}
      <div className="mobile-stage-nav flex items-center justify-between pt-4 border-t border-zinc-800">
        <button
          onClick={() => setCurrentStage(3)}
          className="px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-sm font-medium border border-zinc-800 flex items-center gap-2 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{copy.back}</span>
        </button>

        <button
          onClick={() => setCurrentStage(5)}
          className="px-6 py-3 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 text-sm font-semibold  flex items-center gap-2 cursor-pointer transition-all "
        >
          <span>{copy.forward}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
