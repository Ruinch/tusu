export type PublishedComparisonLanguage = 'ru' | 'kk' | 'en';

export type PublishedComparisonFieldName =
  | 'tuition'
  | 'funding'
  | 'livingCost'
  | 'requirements'
  | 'deadline';

export type PublishedComparisonField = {
  status: 'web_source';
  basis: 'published_reference';
  value: string;
  sourceYear: number;
  cycleLabel: string;
  sourceTitle: string;
  sourceUrl: string;
};

export type PublishedComparisonEvidence = {
  id: 'karaganda-medical' | 'west-kazakhstan-medical' | 'skma-medicine';
  tuition: PublishedComparisonField;
  funding: PublishedComparisonField;
  livingCost: PublishedComparisonField;
  requirements: PublishedComparisonField;
  deadline: PublishedComparisonField;
};

type LocalizedText = Record<PublishedComparisonLanguage, string>;
type PublishedFieldDefinition = {
  values: LocalizedText;
  sourceYear: number;
  cycleLabels: LocalizedText;
  sourceTitle: string;
  sourceUrl: string;
};

const ACADEMIC_YEAR_2026_27: LocalizedText = {
  ru: '2026–2027 учебный год',
  kk: '2026–2027 оқу жылы',
  en: '2026–2027 academic year',
};

const ACADEMIC_YEAR_2025_26: LocalizedText = {
  ru: '2025–2026 учебный год',
  kk: '2025–2026 оқу жылы',
  en: '2025–2026 academic year',
};

const ADMISSIONS_2026: LocalizedText = {
  ru: 'Опубликованные данные приёма 2026 года',
  kk: '2026 жылы жарияланған қабылдау деректері',
  en: 'Admissions information published for 2026',
};

const QMU_ADMISSIONS_URL = 'https://qmu.edu.kz/ru/postupayushchim/vysshee-obrazovanie/';
const QMU_ADMISSIONS_TITLE = 'Бакалавриат — Карагандинский медицинский университет';
const OSPANOV_ADMISSIONS_URL = 'https://ospanov.university/priem/bakalavr-ru.html';
const OSPANOV_ADMISSIONS_TITLE = 'Приемная комиссия — Бакалавриат';
const SKMA_ADMISSIONS_URL = 'https://new.skma.edu.kz/ru/pages/dlya-postupayuschih-bakalavriat';
const SKMA_ADMISSIONS_TITLE = 'Для поступающих (Бакалавриат)';

const PUBLISHED_EVIDENCE = {
  'karaganda-medical': {
    tuition: {
      values: {
        ru: 'Медицина: 1 380 000–1 550 000 ₸ в год в зависимости от курса. Фармация и общественное здоровье: 1 курс — 1 400 000 ₸.',
        kk: 'Медицина: курсқа байланысты жылына 1 380 000–1 550 000 ₸. Фармация және қоғамдық денсаулық: 1-курс — 1 400 000 ₸.',
        en: 'Medicine: ₸1,380,000–1,550,000 per year depending on study year. Pharmacy and public health: year 1 — ₸1,400,000.',
      },
      sourceYear: 2026,
      cycleLabels: ACADEMIC_YEAR_2026_27,
      sourceTitle: 'Прейскурант цен на платные образовательные услуги на 2026–2027 учебный год',
      sourceUrl: 'https://qmu.edu.kz/upload/medialibrary/muk-official/ofitsialnye-dokumenty/platnye-uslugi/2026-2027/%D0%BF%D1%80%D0%B5%D0%B9%D1%81%D0%BA%D1%83%D1%80%D0%B0%D0%BD%D1%82%202026-2027%20%D1%83%D1%87.%20%D0%B3%D0%BE%D0%B4%20%D0%92%D0%9E%20%D0%B8%20%D0%9F%D0%92%D0%9E%20RU.pdf',
    },
    funding: {
      values: {
        ru: 'Государственный образовательный грант доступен как конкурсный маршрут; получение и проходной балл следующего цикла не гарантированы.',
        kk: 'Мемлекеттік білім гранты конкурстық мүмкіндік ретінде бар; келесі циклдегі грант пен өту балына кепілдік берілмейді.',
        en: 'A state education grant is available as a competitive route; an award and the next cycle’s cutoff are not guaranteed.',
      },
      sourceYear: 2026,
      cycleLabels: ADMISSIONS_2026,
      sourceTitle: QMU_ADMISSIONS_TITLE,
      sourceUrl: QMU_ADMISSIONS_URL,
    },
    livingCost: {
      values: {
        ru: 'Общежитие: 30 000–45 000 ₸ за место в месяц, в зависимости от корпуса.',
        kk: 'Жатақхана: корпусқа байланысты бір орынға айына 30 000–45 000 ₸.',
        en: 'Dormitory: ₸30,000–45,000 per bed per month, depending on the building.',
      },
      sourceYear: 2026,
      cycleLabels: ACADEMIC_YEAR_2026_27,
      sourceTitle: 'Прейскурант цен общежитий на 2026–2027 год',
      sourceUrl: 'https://qmu.edu.kz/upload/medialibrary/muk-official/ofitsialnye-dokumenty/platnye-uslugi/2026-2027/obshchezhitie/%D0%9F%D1%80%D0%B5%D0%B9%D1%81%D0%BA%D1%83%D1%80%D0%B0%D0%BD%D1%82%20%D1%86%D0%B5%D0%BD%20%D0%BD%D0%B0%202026-2027%20%D1%83%D1%87%D0%B5%D0%B1%D0%BD%D1%8B%D0%B9%20%D0%B3%D0%BE%D0%B4.pdf',
    },
    requirements: {
      values: {
        ru: 'Минимум ЕНТ для участия в конкурсе грантов и платного поступления — 70. Для медицины, педиатрии, стоматологии, медико-профилактического дела и сестринского дела нужен психометрический экзамен.',
        kk: 'Грант конкурсына және ақылы оқуға қатысу үшін ҰБТ минимумы — 70. Медицина, педиатрия, стоматология, медициналық-профилактикалық іс және мейіргер ісі үшін психометриялық емтихан қажет.',
        en: 'The minimum UNT score for the grant competition and paid admission is 70. Medicine, paediatrics, dentistry, preventive medicine and nursing require a psychometric exam.',
      },
      sourceYear: 2026,
      cycleLabels: ADMISSIONS_2026,
      sourceTitle: QMU_ADMISSIONS_TITLE,
      sourceUrl: QMU_ADMISSIONS_URL,
    },
    deadline: {
      values: {
        ru: 'Психометрический экзамен: 20 июня–13 июля для гранта и 20 июня–20 августа для платного обучения. Заявления на конкурс грантов: 13–20 июля; заявления на зачисление: 20 июня–25 августа.',
        kk: 'Психометриялық емтихан: грант үшін 20 маусым–13 шілде, ақылы оқу үшін 20 маусым–20 тамыз. Грант конкурсына өтініш: 13–20 шілде; оқуға қабылдау өтініші: 20 маусым–25 тамыз.',
        en: 'Psychometric exam: 20 June–13 July for the grant route and 20 June–20 August for paid study. Grant applications: 13–20 July; enrolment applications: 20 June–25 August.',
      },
      sourceYear: 2026,
      cycleLabels: ADMISSIONS_2026,
      sourceTitle: QMU_ADMISSIONS_TITLE,
      sourceUrl: QMU_ADMISSIONS_URL,
    },
  },
  'west-kazakhstan-medical': {
    tuition: {
      values: {
        ru: '1 курс: медицина и педиатрия — 1 686 487 ₸ в год; стоматология — 1 821 406 ₸; общественное здоровье, фармация и сестринское дело — 1 146 811 ₸; медико-профилактическое дело — 1 350 539 ₸.',
        kk: '1-курс: медицина және педиатрия — жылына 1 686 487 ₸; стоматология — 1 821 406 ₸; қоғамдық денсаулық, фармация және мейіргер ісі — 1 146 811 ₸; медициналық-профилактикалық іс — 1 350 539 ₸.',
        en: 'Year 1: medicine and paediatrics — ₸1,686,487 per year; dentistry — ₸1,821,406; public health, pharmacy and nursing — ₸1,146,811; preventive medicine — ₸1,350,539.',
      },
      sourceYear: 2026,
      cycleLabels: ACADEMIC_YEAR_2026_27,
      sourceTitle: 'Размер оплаты за обучение по образовательным программам на 2026–2027 учебный год',
      sourceUrl: 'https://ospanov.university/priem/pdf/price/price2026-2027_ru.pdf',
    },
    funding: {
      values: {
        ru: 'Государственный образовательный грант указан как конкурсный маршрут; его получение и проходной балл будущего цикла не гарантированы.',
        kk: 'Мемлекеттік білім гранты конкурстық мүмкіндік ретінде көрсетілген; келесі циклдегі грант пен өту балына кепілдік берілмейді.',
        en: 'The state education grant is listed as a competitive route; an award and a future cycle’s cutoff are not guaranteed.',
      },
      sourceYear: 2025,
      cycleLabels: ACADEMIC_YEAR_2025_26,
      sourceTitle: OSPANOV_ADMISSIONS_TITLE,
      sourceUrl: OSPANOV_ADMISSIONS_URL,
    },
    livingCost: {
      values: {
        ru: 'Общежития №1, №2 и №4 — 25 000 ₸ за место в месяц; №3 — 25 000 ₸ в двухместной или 20 000 ₸ в трёхместной комнате; №5 — 16 000–22 000 ₸ по вместимости комнаты.',
        kk: '№1, №2 және №4 жатақханалар — бір орынға айына 25 000 ₸; №3 — екі орындық бөлмеде 25 000 ₸ немесе үш орындықта 20 000 ₸; №5 — бөлме сыйымдылығына қарай 16 000–22 000 ₸.',
        en: 'Dormitories 1, 2 and 4 cost ₸25,000 per bed per month; dormitory 3 costs ₸25,000 in a double or ₸20,000 in a triple room; dormitory 5 costs ₸16,000–22,000 depending on room capacity.',
      },
      sourceYear: 2026,
      cycleLabels: ACADEMIC_YEAR_2026_27,
      sourceTitle: 'Прейскурант цен на проживание в общежитиях на 2026–2027 учебный год',
      sourceUrl: 'https://ospanov.university/priem/pdf/price/price_dormitory-26-ru.pdf',
    },
    requirements: {
      values: {
        ru: 'Для платного поступления: медицина, педиатрия и стоматология — ЕНТ от 80; остальные направления здравоохранения — от 70. Для медицины, стоматологии, педиатрии, сестринского и медико-профилактического дела нужен психометрический экзамен.',
        kk: 'Ақылы оқуға түсу үшін: медицина, педиатрия және стоматология — ҰБТ 80-нен; денсаулық сақтаудың басқа бағыттары — 70-тен. Медицина, стоматология, педиатрия, мейіргер және медициналық-профилактикалық іс үшін психометриялық емтихан қажет.',
        en: 'For paid admission, medicine, paediatrics and dentistry require UNT 80 or above; other health programmes require 70 or above. Medicine, dentistry, paediatrics, nursing and preventive medicine require a psychometric exam.',
      },
      sourceYear: 2025,
      cycleLabels: ACADEMIC_YEAR_2025_26,
      sourceTitle: OSPANOV_ADMISSIONS_TITLE,
      sourceUrl: OSPANOV_ADMISSIONS_URL,
    },
    deadline: {
      values: {
        ru: 'Документы на специальный экзамен: 20 июня–1 июля; экзамен: 1–12 июля; конкурс госгрантов: 13–20 июля; платный специальный экзамен: 21 июля–20 августа; зачисление: 10–25 августа.',
        kk: 'Арнайы емтихан құжаттары: 20 маусым–1 шілде; емтихан: 1–12 шілде; мемлекеттік грант конкурсы: 13–20 шілде; ақылы арнайы емтихан: 21 шілде–20 тамыз; қабылдау: 10–25 тамыз.',
        en: 'Special-exam documents: 20 June–1 July; exam: 1–12 July; state-grant competition: 13–20 July; paid-route special exam: 21 July–20 August; enrolment: 10–25 August.',
      },
      sourceYear: 2025,
      cycleLabels: ACADEMIC_YEAR_2025_26,
      sourceTitle: OSPANOV_ADMISSIONS_TITLE,
      sourceUrl: OSPANOV_ADMISSIONS_URL,
    },
  },
  'skma-medicine': {
    tuition: {
      values: {
        ru: 'Медицина — 1 300 000 ₸ в год; педиатрия — 1 200 000 ₸; фармация — 1 000 000 ₸.',
        kk: 'Медицина — жылына 1 300 000 ₸; педиатрия — 1 200 000 ₸; фармация — 1 000 000 ₸.',
        en: 'Medicine — ₸1,300,000 per year; paediatrics — ₸1,200,000; pharmacy — ₸1,000,000.',
      },
      sourceYear: 2025,
      cycleLabels: ACADEMIC_YEAR_2025_26,
      sourceTitle: 'Тарифы платных образовательных услуг АО «Южно-Казахстанская медицинская академия» на 2025–2026 учебный год',
      sourceUrl: 'https://skma.edu.kz/files/abiturientu/%D0%A2%D0%B0%D1%80%D0%B8%D1%84%20%D0%BD%D0%B0%202025-2026%20%D1%83%D1%87_%D0%B3%D0%BE%D0%B4%20%D0%AE%D0%9A%D0%9C%D0%90.pdf',
    },
    funding: {
      values: {
        ru: 'Для медицины, педиатрии и фармации государственный грант указан как конкурсный маршрут; опубликованный порог участия 2026 года — ЕНТ 70. Получение гранта не гарантировано.',
        kk: 'Медицина, педиатрия және фармация үшін мемлекеттік грант конкурстық мүмкіндік ретінде көрсетілген; 2026 жылғы жарияланған қатысу шегі — ҰБТ 70. Грантқа кепілдік берілмейді.',
        en: 'For medicine, paediatrics and pharmacy, the state grant is listed as a competitive route; the published 2026 participation threshold is UNT 70. A grant is not guaranteed.',
      },
      sourceYear: 2026,
      cycleLabels: ADMISSIONS_2026,
      sourceTitle: SKMA_ADMISSIONS_TITLE,
      sourceUrl: SKMA_ADMISSIONS_URL,
    },
    livingCost: {
      values: {
        ru: 'Общежитие: 200 000 ₸ за учебный год для местных обучающихся, 250 000 ₸ для иностранных; краткосрочное проживание — 5 000 ₸ в сутки.',
        kk: 'Жатақхана: жергілікті білім алушыларға оқу жылына 200 000 ₸, шетелдік білім алушыларға 250 000 ₸; қысқа мерзімді тұру — тәулігіне 5 000 ₸.',
        en: 'Dormitory: ₸200,000 per academic year for domestic students and ₸250,000 for international students; short stays cost ₸5,000 per day.',
      },
      sourceYear: 2025,
      cycleLabels: ACADEMIC_YEAR_2025_26,
      sourceTitle: 'Тарифы платных образовательных услуг АО «Южно-Казахстанская медицинская академия» на 2025–2026 учебный год',
      sourceUrl: 'https://skma.edu.kz/files/abiturientu/%D0%A2%D0%B0%D1%80%D0%B8%D1%84%20%D0%BD%D0%B0%202025-2026%20%D1%83%D1%87_%D0%B3%D0%BE%D0%B4%20%D0%AE%D0%9A%D0%9C%D0%90.pdf',
    },
    requirements: {
      values: {
        ru: 'Медицина, педиатрия и фармация: ЕНТ от 70 для конкурса грантов и платного обучения. Для медицины и педиатрии также нужен психометрический экзамен.',
        kk: 'Медицина, педиатрия және фармация: грант конкурсына және ақылы оқуға ҰБТ 70-тен. Медицина мен педиатрия үшін психометриялық емтихан да қажет.',
        en: 'Medicine, paediatrics and pharmacy require UNT 70 or above for the grant competition and paid study. Medicine and paediatrics also require a psychometric exam.',
      },
      sourceYear: 2026,
      cycleLabels: ADMISSIONS_2026,
      sourceTitle: SKMA_ADMISSIONS_TITLE,
      sourceUrl: SKMA_ADMISSIONS_URL,
    },
    deadline: {
      values: {
        ru: 'Конкурс государственных грантов: 13–20 июля; приём на платное обучение: 20 июня–20 августа.',
        kk: 'Мемлекеттік грант конкурсы: 13–20 шілде; ақылы оқуға қабылдау: 20 маусым–20 тамыз.',
        en: 'State-grant competition: 13–20 July; paid admission: 20 June–20 August.',
      },
      sourceYear: 2026,
      cycleLabels: ADMISSIONS_2026,
      sourceTitle: SKMA_ADMISSIONS_TITLE,
      sourceUrl: SKMA_ADMISSIONS_URL,
    },
  },
} as const satisfies Record<PublishedComparisonEvidence['id'], Record<PublishedComparisonFieldName, PublishedFieldDefinition>>;

function localizeField(
  field: PublishedFieldDefinition,
  language: PublishedComparisonLanguage,
): PublishedComparisonField {
  return {
    status: 'web_source',
    basis: 'published_reference',
    value: field.values[language],
    sourceYear: field.sourceYear,
    cycleLabel: field.cycleLabels[language],
    sourceTitle: field.sourceTitle,
    sourceUrl: field.sourceUrl,
  };
}

export function getPublishedComparisonEvidence(
  id: string,
  language: PublishedComparisonLanguage,
): PublishedComparisonEvidence | null {
  if (!Object.hasOwn(PUBLISHED_EVIDENCE, id)) return null;
  const supportedId = id as PublishedComparisonEvidence['id'];
  const evidence = PUBLISHED_EVIDENCE[supportedId];
  return {
    id: supportedId,
    tuition: localizeField(evidence.tuition, language),
    funding: localizeField(evidence.funding, language),
    livingCost: localizeField(evidence.livingCost, language),
    requirements: localizeField(evidence.requirements, language),
    deadline: localizeField(evidence.deadline, language),
  };
}
