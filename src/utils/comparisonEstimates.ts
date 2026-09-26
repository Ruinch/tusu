import type { ScholarshipCoverage, UniversityProgram } from '../types/index.js';
import { isSourceCheckedForTargetCycle } from './catalogEvidence.js';

export type ComparisonLanguage = 'ru' | 'kk' | 'en';
export type ComparisonEstimateKind = 'exact' | 'catalog_estimate';
export type ComparisonEstimateField = 'tuition' | 'living' | 'tests' | 'deadline' | 'funding';
export type AdmissionTestCode = 'ent' | 'ielts' | 'sat';

interface ComparisonEstimateBase {
  field: ComparisonEstimateField;
  kind: ComparisonEstimateKind;
  badge: string;
  display: string;
  notice: string;
  targetYear: number;
  basisCycle: number | null;
  sourceUrl: string;
}

export interface MoneyComparisonEstimate extends ComparisonEstimateBase {
  field: 'tuition' | 'living';
  currency: 'USD';
  period: 'year';
  catalogValueUsd: number;
  minimumUsd: number;
  maximumUsd: number;
}

export interface TestEstimateBand {
  code: AdmissionTestCode;
  label: string;
  catalogValue: number;
  minimum: number;
  maximum: number;
}

export interface TestsComparisonEstimate extends ComparisonEstimateBase {
  field: 'tests';
  bands: TestEstimateBand[];
}

export interface DeadlineComparisonEstimate extends ComparisonEstimateBase {
  field: 'deadline';
  month: number | null;
  windowStart: string | null;
  windowEnd: string | null;
}

export interface FundingComparisonEstimate extends ComparisonEstimateBase {
  field: 'funding';
  available: boolean;
  coverage: ScholarshipCoverage;
  routeName: string;
}

export interface ComparisonEstimates {
  exactForTargetCycle: boolean;
  tuition: MoneyComparisonEstimate;
  living: MoneyComparisonEstimate;
  tests: TestsComparisonEstimate;
  deadline: DeadlineComparisonEstimate;
  funding: FundingComparisonEstimate;
}

type LocalizedCopy = {
  exactBadge: string;
  estimateBadge: string;
  perYear: string;
  exactNotice: (year: number) => string;
  moneyEstimate: (value: string) => string;
  zeroTuition: string;
  zeroLiving: string;
  moneyEstimateNotice: (year: number) => string;
  exactTests: (value: string) => string;
  estimatedTests: (value: string) => string;
  noTestEstimate: string;
  testEstimateNotice: (year: number) => string;
  expectedWindow: (month: string, year: number) => string;
  unknownWindow: (year: number) => string;
  deadlineEstimateNotice: string;
  exactDeadline: (date: string) => string;
  possibleFunding: (coverage: ScholarshipCoverage, route: string) => string;
  noFundingRoute: string;
  fundingEstimateNotice: (year: number) => string;
  exactFunding: (coverage: ScholarshipCoverage, route: string, available: boolean) => string;
  ent: string;
};

const COPY: Record<ComparisonLanguage, LocalizedCopy> = {
  ru: {
    exactBadge: 'Проверено для целевого цикла',
    estimateBadge: 'Каталожный прогноз',
    perYear: 'в год',
    exactNotice: year => `Данные проверены для цикла ${year}.`,
    moneyEstimate: value => `Ориентировочный диапазон: ${value}`,
    zeroTuition: 'Каталог указывает возможный маршрут без платы за обучение',
    zeroLiving: 'Каталог указывает возможное покрытие расходов на проживание',
    moneyEstimateNotice: year => `Это плановый ориентир, а не подтверждённая сумма для ${year} года.`,
    exactTests: value => `Проверенные требования: ${value}`,
    estimatedTests: value => `Ориентиры по каталогу: ${value}`,
    noTestEstimate: 'Каталог не даёт числового ориентира по тестам',
    testEstimateNotice: year => `Это не официальные минимумы для ${year} года; требования нужно проверить на странице программы.`,
    expectedWindow: (month, year) => `Ожидаемое окно подачи: ${month} ${year} года`,
    unknownWindow: year => `Ожидаемое окно подачи на ${year} год пока нельзя определить`,
    deadlineEstimateNotice: 'Окно рассчитано только по месяцу каталожной даты и не является официальным дедлайном.',
    exactDeadline: date => `Проверенный дедлайн: ${date}`,
    possibleFunding: (coverage, route) => `${fundingPrefix('ru', coverage)}: ${route}`,
    noFundingRoute: 'Конкретный маршрут финансирования в каталоге не указан',
    fundingEstimateNotice: year => `Наличие, условия и конкурс для ${year} года нужно проверить отдельно.`,
    exactFunding: (coverage, route, available) => available
      ? `${fundingPrefix('ru', coverage)}: ${route}`
      : 'Для целевого цикла подтверждённый маршрут финансирования не указан',
    ent: 'ЕНТ',
  },
  kk: {
    exactBadge: 'Мақсатты цикл үшін тексерілген',
    estimateBadge: 'Каталогтық болжам',
    perYear: 'жылына',
    exactNotice: year => `${year} қабылдау циклі үшін дерек тексерілген.`,
    moneyEstimate: value => `Болжамды ауқым: ${value}`,
    zeroTuition: 'Каталогта оқу ақысын толық жабуы мүмкін жол көрсетілген',
    zeroLiving: 'Каталогта тұру шығындарын жабуы мүмкін жол көрсетілген',
    moneyEstimateNotice: year => `Бұл жоспарлау бағдары ғана, ${year} жылға расталған сома емес.`,
    exactTests: value => `Тексерілген талаптар: ${value}`,
    estimatedTests: value => `Каталог бойынша бағдарлар: ${value}`,
    noTestEstimate: 'Каталогта тесттер бойынша сандық бағдар жоқ',
    testEstimateNotice: year => `Бұл ${year} жылға арналған ресми минимумдар емес; талаптарды бағдарлама бетінен тексеру керек.`,
    expectedWindow: (month, year) => `Өтініш берудің болжамды кезеңі: ${year} жылғы ${month}`,
    unknownWindow: year => `${year} жылға өтініш беру кезеңін әзірге анықтау мүмкін емес`,
    deadlineEstimateNotice: 'Кезең каталогтағы күннің айы бойынша ғана есептелді және ресми мерзім емес.',
    exactDeadline: date => `Тексерілген мерзім: ${date}`,
    possibleFunding: (coverage, route) => `${fundingPrefix('kk', coverage)}: ${route}`,
    noFundingRoute: 'Каталогта нақты қаржыландыру жолы көрсетілмеген',
    fundingEstimateNotice: year => `${year} жылға қолжетімділігін, шарттары мен конкурсын бөлек тексеру керек.`,
    exactFunding: (coverage, route, available) => available
      ? `${fundingPrefix('kk', coverage)}: ${route}`
      : 'Мақсатты цикл үшін расталған қаржыландыру жолы көрсетілмеген',
    ent: 'ҰБТ',
  },
  en: {
    exactBadge: 'Checked for the target cycle',
    estimateBadge: 'Catalogue estimate',
    perYear: 'per year',
    exactNotice: year => `The data was source-checked for the ${year} cycle.`,
    moneyEstimate: value => `Indicative range: ${value}`,
    zeroTuition: 'The catalogue indicates a possible zero-tuition route',
    zeroLiving: 'The catalogue indicates possible living-cost coverage',
    moneyEstimateNotice: year => `This is a planning estimate, not a confirmed amount for ${year}.`,
    exactTests: value => `Source-checked requirements: ${value}`,
    estimatedTests: value => `Catalogue guide ranges: ${value}`,
    noTestEstimate: 'The catalogue does not provide a numeric test guide',
    testEstimateNotice: year => `These are not official minimums for ${year}; check the programme page for current requirements.`,
    expectedWindow: (month, year) => `Expected application window: ${month} ${year}`,
    unknownWindow: year => `The expected application window for ${year} cannot yet be inferred`,
    deadlineEstimateNotice: 'This window uses only the month of the catalogue date and is not an official deadline.',
    exactDeadline: date => `Source-checked deadline: ${date}`,
    possibleFunding: (coverage, route) => `${fundingPrefix('en', coverage)}: ${route}`,
    noFundingRoute: 'The catalogue does not identify a specific funding route',
    fundingEstimateNotice: year => `Availability, terms and competition for ${year} must be checked separately.`,
    exactFunding: (coverage, route, available) => available
      ? `${fundingPrefix('en', coverage)}: ${route}`
      : 'No source-checked funding route is listed for the target cycle',
    ent: 'UNT',
  },
};

const LOCALES: Record<ComparisonLanguage, string> = {
  ru: 'ru-RU',
  kk: 'kk-KZ',
  en: 'en-US',
};

function fundingPrefix(language: ComparisonLanguage, coverage: ScholarshipCoverage) {
  const values: Record<ComparisonLanguage, Record<ScholarshipCoverage, string>> = {
    ru: {
      full: 'Возможен маршрут с полным покрытием',
      partial: 'Возможен маршрут с частичным покрытием',
      competitive: 'Возможно конкурсное финансирование',
    },
    kk: {
      full: 'Толық қаржыландыру жолы болуы мүмкін',
      partial: 'Ішінара қаржыландыру жолы болуы мүмкін',
      competitive: 'Конкурстық қаржыландыру болуы мүмкін',
    },
    en: {
      full: 'A full-coverage route may be available',
      partial: 'A partial-coverage route may be available',
      competitive: 'Competitive funding may be available',
    },
  };
  return values[language][coverage];
}

function safeNonNegative(value: number) {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function moneyRoundingStep(value: number) {
  if (value >= 10_000) return 500;
  if (value >= 1_000) return 100;
  if (value >= 100) return 10;
  return 5;
}

function moneyRange(value: number, spread: number) {
  const safeValue = safeNonNegative(value);
  if (safeValue === 0) return { minimum: 0, maximum: 0 };
  const step = moneyRoundingStep(safeValue);
  const minimum = Math.max(0, Math.floor((safeValue * (1 - spread)) / step) * step);
  const maximum = Math.ceil((safeValue * (1 + spread)) / step) * step;
  return { minimum, maximum: Math.max(maximum, minimum + step) };
}

function formatNumber(value: number, language: ComparisonLanguage, maximumFractionDigits = 0) {
  return new Intl.NumberFormat(LOCALES[language], {
    maximumFractionDigits,
    minimumFractionDigits: maximumFractionDigits,
  }).format(value);
}

function formatMoneyRange(minimum: number, maximum: number, language: ComparisonLanguage) {
  if (minimum === maximum) return `${formatNumber(minimum, language)} USD`;
  return `${formatNumber(minimum, language)}–${formatNumber(maximum, language)} USD`;
}

function parseIsoDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year
    || date.getUTCMonth() !== month - 1
    || date.getUTCDate() !== day
  ) return null;
  return { year, month, day, date };
}

function isoDate(year: number, month: number, day: number) {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function monthWindow(year: number, month: number) {
  const finalDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    start: isoDate(year, month, 1),
    end: isoDate(year, month, finalDay),
  };
}

function localizedMonth(month: number, language: ComparisonLanguage) {
  return new Intl.DateTimeFormat(LOCALES[language], { month: 'long', timeZone: 'UTC' })
    .format(new Date(Date.UTC(2000, month - 1, 1)));
}

function localizedDate(date: Date, language: ComparisonLanguage) {
  return new Intl.DateTimeFormat(LOCALES[language], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function roundedBand(value: number, delta: number, minimum: number, maximum: number, step = 1) {
  const lower = Math.max(minimum, Math.floor((value - delta) / step) * step);
  const upper = Math.min(maximum, Math.ceil((value + delta) / step) * step);
  return { minimum: lower, maximum: Math.max(lower, upper) };
}

function buildTestBands(
  university: UniversityProgram,
  language: ComparisonLanguage,
  exact: boolean,
): TestEstimateBand[] {
  const bands: TestEstimateBand[] = [];
  const add = (
    code: AdmissionTestCode,
    label: string,
    rawValue: number | undefined,
    delta: number,
    minimum: number,
    maximum: number,
    step = 1,
  ) => {
    if (typeof rawValue !== 'number' || !Number.isFinite(rawValue) || rawValue <= 0) return;
    const band = exact
      ? { minimum: rawValue, maximum: rawValue }
      : roundedBand(rawValue, delta, minimum, maximum, step);
    bands.push({ code, label, catalogValue: rawValue, ...band });
  };

  add('ent', COPY[language].ent, university.minEnt, 5, 0, 140);
  add('ielts', 'IELTS', university.minIelts, 0.5, 0, 9, 0.5);
  add('sat', 'SAT', university.minSat, 50, 400, 1_600, 10);
  return bands;
}

function formatTestBands(bands: TestEstimateBand[], language: ComparisonLanguage) {
  return bands.map((band) => {
    const digits = band.code === 'ielts' ? 1 : 0;
    if (band.minimum === band.maximum) {
      return `${band.label} ${formatNumber(band.minimum, language, digits)}`;
    }
    return `${band.label} ≈ ${formatNumber(band.minimum, language, digits)}–${formatNumber(band.maximum, language, digits)}`;
  }).join('; ');
}

function inferredBasisCycle(university: UniversityProgram) {
  if (Number.isInteger(university.catalogEvidence?.sourceCycle)) {
    return university.catalogEvidence?.sourceCycle ?? null;
  }
  return parseIsoDate(university.applicationDeadline)?.year ?? null;
}

function baseEstimate<Field extends ComparisonEstimateField>(
  university: UniversityProgram,
  field: Field,
  kind: ComparisonEstimateKind,
  targetYear: number,
  language: ComparisonLanguage,
): {
  field: Field;
  kind: ComparisonEstimateKind;
  badge: string;
  targetYear: number;
  basisCycle: number | null;
  sourceUrl: string;
} {
  return {
    field,
    kind,
    badge: kind === 'exact' ? COPY[language].exactBadge : COPY[language].estimateBadge,
    targetYear,
    basisCycle: inferredBasisCycle(university),
    sourceUrl: university.officialSourceUrl,
  };
}

function buildMoneyEstimate(
  university: UniversityProgram,
  field: 'tuition' | 'living',
  targetYear: number,
  language: ComparisonLanguage,
  exact: boolean,
): MoneyComparisonEstimate {
  const value = safeNonNegative(field === 'tuition'
    ? university.tuitionUsdPerYear
    : university.livingCostUsdPerYear);
  const kind: ComparisonEstimateKind = exact ? 'exact' : 'catalog_estimate';
  const range = exact
    ? { minimum: value, maximum: value }
    : moneyRange(value, field === 'tuition' ? 0.15 : 0.2);
  const formatted = `${formatMoneyRange(range.minimum, range.maximum, language)} ${COPY[language].perYear}`;
  const zeroText = field === 'tuition' ? COPY[language].zeroTuition : COPY[language].zeroLiving;
  return {
    ...baseEstimate(university, field, kind, targetYear, language),
    display: exact
      ? formatted
      : value === 0
        ? zeroText
        : COPY[language].moneyEstimate(formatted),
    notice: exact ? COPY[language].exactNotice(targetYear) : COPY[language].moneyEstimateNotice(targetYear),
    currency: 'USD',
    period: 'year',
    catalogValueUsd: value,
    minimumUsd: range.minimum,
    maximumUsd: range.maximum,
  };
}

function buildTestsEstimate(
  university: UniversityProgram,
  targetYear: number,
  language: ComparisonLanguage,
  exact: boolean,
): TestsComparisonEstimate {
  const kind: ComparisonEstimateKind = exact ? 'exact' : 'catalog_estimate';
  const bands = buildTestBands(university, language, exact);
  const formatted = formatTestBands(bands, language);
  return {
    ...baseEstimate(university, 'tests', kind, targetYear, language),
    display: formatted
      ? exact ? COPY[language].exactTests(formatted) : COPY[language].estimatedTests(formatted)
      : COPY[language].noTestEstimate,
    notice: exact ? COPY[language].exactNotice(targetYear) : COPY[language].testEstimateNotice(targetYear),
    bands,
  };
}

function buildDeadlineEstimate(
  university: UniversityProgram,
  targetYear: number,
  language: ComparisonLanguage,
  exact: boolean,
): DeadlineComparisonEstimate {
  const parsed = parseIsoDate(university.applicationDeadline);
  const kind: ComparisonEstimateKind = exact ? 'exact' : 'catalog_estimate';
  if (!parsed) {
    return {
      ...baseEstimate(university, 'deadline', kind, targetYear, language),
      display: COPY[language].unknownWindow(targetYear),
      notice: exact ? COPY[language].exactNotice(targetYear) : COPY[language].deadlineEstimateNotice,
      month: null,
      windowStart: null,
      windowEnd: null,
    };
  }
  if (exact) {
    const value = isoDate(parsed.year, parsed.month, parsed.day);
    return {
      ...baseEstimate(university, 'deadline', kind, targetYear, language),
      display: COPY[language].exactDeadline(localizedDate(parsed.date, language)),
      notice: COPY[language].exactNotice(targetYear),
      month: parsed.month,
      windowStart: value,
      windowEnd: value,
    };
  }
  const window = monthWindow(targetYear, parsed.month);
  return {
    ...baseEstimate(university, 'deadline', kind, targetYear, language),
    display: COPY[language].expectedWindow(localizedMonth(parsed.month, language), targetYear),
    notice: COPY[language].deadlineEstimateNotice,
    month: parsed.month,
    windowStart: window.start,
    windowEnd: window.end,
  };
}

function buildFundingEstimate(
  university: UniversityProgram,
  targetYear: number,
  language: ComparisonLanguage,
  exact: boolean,
): FundingComparisonEstimate {
  const kind: ComparisonEstimateKind = exact ? 'exact' : 'catalog_estimate';
  const routeName = university.scholarshipName.trim();
  const available = university.scholarshipAvailable && Boolean(routeName);
  return {
    ...baseEstimate(university, 'funding', kind, targetYear, language),
    display: exact
      ? COPY[language].exactFunding(university.scholarshipCoverage, routeName, available)
      : available
        ? COPY[language].possibleFunding(university.scholarshipCoverage, routeName)
        : COPY[language].noFundingRoute,
    notice: exact ? COPY[language].exactNotice(targetYear) : COPY[language].fundingEstimateNotice(targetYear),
    available,
    coverage: university.scholarshipCoverage,
    routeName,
  };
}

/**
 * Produces display-only comparison values. Catalogue estimates are deliberately
 * kept separate from source-checked facts and must not be fed back into scoring.
 */
export function buildComparisonEstimates(
  university: UniversityProgram,
  targetYear: number,
  language: ComparisonLanguage,
): ComparisonEstimates {
  const exactForTargetCycle = isSourceCheckedForTargetCycle(university, targetYear);
  return {
    exactForTargetCycle,
    tuition: buildMoneyEstimate(university, 'tuition', targetYear, language, exactForTargetCycle),
    living: buildMoneyEstimate(university, 'living', targetYear, language, exactForTargetCycle),
    tests: buildTestsEstimate(university, targetYear, language, exactForTargetCycle),
    deadline: buildDeadlineEstimate(university, targetYear, language, exactForTargetCycle),
    funding: buildFundingEstimate(university, targetYear, language, exactForTargetCycle),
  };
}
