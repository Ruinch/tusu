import { COLLEGE_PATHWAYS } from '../data/collegePathways.js';
import type { AppLanguage } from '../i18n/messages.js';
import type { CollegeAdmissionRule, DiagnosticReport, ScoredCollegePathway, ScoredRecommendation, UserProfile } from '../types/index.js';

const copy = {
  ru: {
    field: 'Совпадает с выбранным направлением', grades: 'Средний балл аттестата будет участвовать в конкурсе', activity: 'Проекты и практика помогут проверить интерес до подачи',
    mismatch: 'Направление не выбрано в профиле — проверьте интерес через профпробу', special: 'Для этого направления предусмотрено отдельное испытание или собеседование',
    summary: 'Колледжный маршрут оценивается по интересам, среднему баллу аттестата и формату отбора. Это ориентир для выбора специальности, а не прогноз зачисления.',
    goal: 'Выбрать до 4 специальностей и 4 колледжей, проверить госзаказ и правила конкретной программы',
    strengths: ['Направления сопоставлены с интересами профиля', 'Поступление строится вокруг аттестата и правил специальности', 'После колледжа можно отдельно проверить родственный маршрут в вуз'],
    limits: ['Госзаказ, язык, длительность и общежитие зависят от конкретного колледжа', 'Для медицинских, педагогических и творческих программ возможны отдельные испытания', 'Даты следующего цикла нужно проверять по официальному источнику'],
    strategy: 'Сначала выберите 2–4 направления, затем найдите по каждому реальные колледжи на карте ТиПО и соберите shortlist не более чем из четырёх колледжей.',
  },
  kk: {
    field: 'Таңдалған бағытпен сәйкес келеді', grades: 'Аттестаттың орташа балы конкурсқа қатысады', activity: 'Жобалар мен практика өтінішке дейін қызығушылықты тексеруге көмектеседі',
    mismatch: 'Бағыт профильде таңдалмаған — кәсіби сынақ арқылы қызығушылықты тексеріңіз', special: 'Бұл бағыт үшін бөлек сынақ немесе әңгімелесу қарастырылған',
    summary: 'Колледж бағыты қызығушылық, аттестаттың орташа балы және іріктеу форматы бойынша бағаланады. Бұл түсу болжамы емес.',
    goal: '4 мамандық пен 4 колледжге дейін таңдап, мемлекеттік тапсырыс пен нақты бағдарлама ережесін тексеру',
    strengths: ['Бағыттар профиль қызығушылығымен салыстырылды', 'Қабылдау аттестат пен мамандық ережесіне сүйенеді', 'Колледжден кейін ЖОО-дағы туыстас бағытты бөлек тексеруге болады'],
    limits: ['Мемлекеттік тапсырыс, тіл, оқу мерзімі және жатақхана колледжге байланысты', 'Медицина, педагогика және шығармашылық бағдарламаларда бөлек сынақ болуы мүмкін', 'Келесі цикл күндерін ресми дереккөзден тексеру қажет'],
    strategy: 'Алдымен 2–4 бағыт таңдаңыз, кейін ТжКБ картасынан нақты колледждерді тауып, төрт колледжге дейін shortlist жасаңыз.',
  },
  en: {
    field: 'Matches a selected study interest', grades: 'Certificate grades form part of the competition', activity: 'Projects and practical trials help validate interest before applying',
    mismatch: 'This field is not selected in the profile — validate it through a practical trial', special: 'This direction uses an additional test or interview',
    summary: 'The college route is assessed through interests, certificate grades and the selection format. It is guidance for choosing a specialty, not an admission forecast.',
    goal: 'Choose up to four specialties and four colleges, then verify state-order places and programme rules',
    strengths: ['Directions are matched to profile interests', 'Admission is structured around the certificate and specialty rules', 'A related university route can be checked separately after college'],
    limits: ['State-order places, language, duration and dormitory depend on the college', 'Medical, teacher-training and creative programmes may use additional assessments', 'Dates for the next cycle must be checked at the official source'],
    strategy: 'Choose two to four directions first, then use the official TVET map to identify real colleges and build a shortlist of no more than four institutions.',
  },
} as const;

const ruleNeedsAssessment = (rule: CollegeAdmissionRule) => rule !== 'certificate_gpa';

export function computeCollegeRecommendations(profile: UserProfile, language: AppLanguage): ScoredCollegePathway[] {
  const text = copy[language];
  const normalizedGpa = profile.gpaScale === '4.0' ? profile.gpa / 4 : profile.gpa / 5;
  const basis = profile.level === 'grade_9' ? 'grade_9' : 'grade_11';

  return COLLEGE_PATHWAYS
    .filter(pathway => pathway.entryBases.includes(basis))
    .map(pathway => {
      const fieldMatch = profile.fields.includes(pathway.field);
      const score = Math.round(Math.min(96, 32 + (fieldMatch ? 45 : 8) + normalizedGpa * 15 + (profile.hasVolunteeringOrProjects ? 4 : 0)));
      return {
        pathway,
        matchScore: score,
        reasons: [fieldMatch ? text.field : text.mismatch, text.grades, ...(profile.hasVolunteeringOrProjects ? [text.activity] : [])],
        cautions: ruleNeedsAssessment(pathway.admissionRule) ? [text.special] : [],
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore || a.pathway.specialtyCode.localeCompare(b.pathway.specialtyCode));
}

export function generateGrade9DecisionDiagnostics(profile: UserProfile, language: AppLanguage): DiagnosticReport {
  const localized = {
    ru: {
      summary: 'После 9 класса нет универсально «лучшего» варианта. Сравниваем две полноценные траектории: 10–11 класс и колледж.',
      goal: 'Принять решение на основе профессии, формата обучения, бюджета, переезда и дальнейшего пути в вуз',
      strengths: ['Интересы уже можно связать с реальными направлениями', 'Есть время провести профпробы до решения', 'Обе траектории оставляют возможность продолжить образование'],
      limits: ['Одного среднего балла недостаточно для выбора', 'Нужно проверить конкретные школы, колледжи и госзаказ', 'Решение зависит от профессии: некоторым целям обязательно высшее образование'],
      strategy: 'За 7–14 дней выполните практическую и академическую профпробы, затем сравните 2–4 колледжные специальности с профильными предметами 10–11 класса.',
    },
    kk: {
      summary: '9-сыныптан кейін бәріне бірдей «ең жақсы» нұсқа жоқ. 10–11 сынып пен колледж — екі толыққанды бағыт.',
      goal: 'Мамандық, оқу форматы, бюджет, көшу және кейінгі ЖОО бағыты бойынша шешім қабылдау',
      strengths: ['Қызығушылықты нақты бағыттармен байланыстыруға болады', 'Шешімге дейін кәсіби сынақ өткізуге уақыт бар', 'Екі бағыт та білімді жалғастыруға мүмкіндік береді'],
      limits: ['Тек орташа балл шешімге жеткіліксіз', 'Нақты мектеп, колледж және мемлекеттік тапсырысты тексеру керек', 'Кей мамандықтарға міндетті түрде жоғары білім қажет'],
      strategy: '7–14 күнде практикалық және академиялық сынақ өткізіп, 2–4 колледж мамандығын 10–11 сыныптың бейіндік пәндерімен салыстырыңыз.',
    },
    en: {
      summary: 'There is no universally “better” route after Grade 9. Grades 10–11 and college are both valid trajectories.',
      goal: 'Decide using career requirements, learning format, budget, relocation and the later university path',
      strengths: ['Interests can already be linked to real directions', 'There is time to run learning trials before deciding', 'Both routes preserve options for further education'],
      limits: ['Average grades alone cannot decide the route', 'Specific schools, colleges and state-order places need verification', 'Some target professions require higher education'],
      strategy: 'Over 7–14 days, run one practical and one academic trial, then compare two to four college specialties with Grade 10–11 profile subjects.',
    },
  }[language];
  // This is readiness to make the route decision, not academic admission
  // readiness. GPA and budget can still be untouched form defaults here.
  return { summary: localized.summary, educationalGoal: localized.goal, strengths: localized.strengths, limitations: localized.limits, readinessScore: Math.round(45 + Math.min(30, profile.fields.length * 6)), recommendedStrategy: localized.strategy };
}

export function generateTipoDiagnostics(profile: UserProfile, language: AppLanguage, recommendations: ScoredRecommendation[] = []): DiagnosticReport {
  const route = profile.universityRouteVariant ?? 'full';
  const localized = {
    ru: { summary: route === 'shortened_grant' ? 'Выбран родственный сокращённый маршрут с конкурсом на государственный грант и отдельным ЕНТ ТиПО.' : 'Выбран платный сокращённый маршрут через правила и приёмную комиссию конкретного вуза.', goal: 'Подтвердить родственность диплома ТиПО и программы вуза до подготовки к экзаменам или оплаты', strengths: ['Диплом ТиПО даёт профессиональную базу', 'Сокращённый срок может уменьшить повторение изученного'], limitations: ['Не каждая программа признаётся родственной', 'Срок и внутренние испытания определяет вуз', 'Каталог не должен автоматически обещать сокращённый срок'], strategy: route === 'shortened_grant' ? 'Сначала подтвердите родственную группу программ, затем выберите две дисциплины ЕНТ и проверьте порог выбранного вуза.' : 'Запросите у 2–4 вузов письменные правила: родственность, срок, внутреннее испытание, стоимость и даты.' },
    kk: { summary: route === 'shortened_grant' ? 'Мемлекеттік грант конкурсы және бөлек ТжКБ ҰБТ-сы бар туыстас қысқартылған бағыт таңдалды.' : 'Нақты ЖОО ережесі мен қабылдау комиссиясы арқылы ақылы қысқартылған бағыт таңдалды.', goal: 'Емтиханға немесе төлемге дейін ТжКБ дипломы мен ЖОО бағдарламасының туыстығын растау', strengths: ['ТжКБ дипломы кәсіби база береді', 'Қысқартылған мерзім оқылған материалды қайталауды азайтуы мүмкін'], limitations: ['Әр бағдарлама туыстас болып саналмайды', 'Мерзім мен ішкі сынақты ЖОО анықтайды', 'Каталог қысқартылған мерзімді автоматты түрде уәде етпеуі керек'], strategy: route === 'shortened_grant' ? 'Алдымен туыстас бағдарлама тобын растаңыз, кейін ҰБТ-ның екі пәнін және ЖОО шегін тексеріңіз.' : '2–4 ЖОО-дан туыстық, мерзім, ішкі сынақ, құн және күндер туралы жазбаша ереже сұраңыз.' },
    en: { summary: route === 'shortened_grant' ? 'A related shortened route with a state-grant competition and separate TVET UNT has been selected.' : 'A paid shortened route through university-specific rules and its admissions office has been selected.', goal: 'Confirm that the TVET diploma and university programme are related before preparing for tests or paying', strengths: ['The TVET diploma provides a professional foundation', 'Shortened study can reduce repetition of prior learning'], limitations: ['Not every programme is recognised as related', 'The university controls duration and internal selection', 'A catalogue must not automatically promise shortened study'], strategy: route === 'shortened_grant' ? 'Confirm the related programme group first, then choose the two UNT disciplines and verify the university threshold.' : 'Ask two to four universities for written rules covering relatedness, duration, internal tests, fees and dates.' },
  }[language];
  const sourceBacked = recommendations.filter(item => item.tvetPathway?.routeStatus === 'source_backed').length;
  const extra = language === 'kk' ? {
    diploma: 'Колледж дипломының бағыты профильде көрсетілген',
    candidates: `${recommendations.length} ЖОО бағдарламасы алдын ала shortlist-ке енгізілді`,
    sourced: `${sourceBacked} маршрут ЖОО-ның ресми парағымен расталған`,
    missingDiploma: 'Диплом бағытынсыз туыстықты алдын ала бағалау мүмкін емес',
    sourceGap: 'Көп ЖОО үшін қысқартылған маршрутты қабылдау комиссиясынан жазбаша растау керек',
    ielts: 'IELTS нәтижесі тілдік артықшылықтар мен босатуларды тексеруге қосылды',
  } : language === 'en' ? {
    diploma: 'The college diploma field is recorded in the profile',
    candidates: `${recommendations.length} university programmes are in the preliminary shortlist`,
    sourced: `${sourceBacked} route records are backed by an official university page`,
    missingDiploma: 'Without the diploma field, relatedness cannot be assessed even preliminarily',
    sourceGap: 'Most shortened routes still need written confirmation from the university admissions office',
    ielts: 'The IELTS result is included when checking language requirements and exemptions',
  } : {
    diploma: 'Направление диплома колледжа зафиксировано в профиле',
    candidates: `${recommendations.length} программ вузов вошли в предварительный shortlist`,
    sourced: `${sourceBacked} маршрутов подтверждены официальной страницей вуза`,
    missingDiploma: 'Без направления диплома нельзя даже предварительно оценить родственность',
    sourceGap: 'Для большинства вузов сокращённый маршрут нужно письменно подтвердить у приёмной комиссии',
    ielts: 'Результат IELTS включён в проверку языковых требований и освобождений',
  };
  const strengths = [
    ...localized.strengths,
    ...(profile.tvetField ? [extra.diploma] : []),
    ...(recommendations.length ? [extra.candidates] : []),
    ...(sourceBacked ? [extra.sourced] : []),
    ...(profile.ielts ? [extra.ielts] : []),
  ];
  const limitations = [
    ...localized.limitations,
    ...(!profile.tvetField ? [extra.missingDiploma] : []),
    ...(recommendations.length > sourceBacked ? [extra.sourceGap] : []),
  ];
  let readinessScore = 35;
  if (profile.fields.length) readinessScore += 10;
  if (profile.tvetField) readinessScore += 15;
  if (profile.tvetSpecialty?.trim()) readinessScore += 5;
  if (recommendations.length) readinessScore += 5;
  if (sourceBacked) readinessScore += 10;
  if (route === 'shortened_grant' && profile.tvetUntScore !== null && profile.tvetUntScore !== undefined) readinessScore += 10;
  if (profile.ielts) readinessScore += 5;
  return { ...localized, strengths, limitations, educationalGoal: localized.goal, readinessScore: Math.min(90, readinessScore), recommendedStrategy: localized.strategy };
}

export function generateCollegeDiagnostics(profile: UserProfile, recommendations: ScoredCollegePathway[], language: AppLanguage): DiagnosticReport {
  const text = copy[language];
  const normalizedGpa = profile.gpaScale === '4.0' ? profile.gpa / 4 : profile.gpa / 5;
  const readinessScore = Math.round(Math.min(92, 35 + (profile.fields.length ? 22 : 0) + normalizedGpa * 25 + (recommendations.length ? 8 : 0)));
  return {
    summary: text.summary,
    educationalGoal: text.goal,
    strengths: [...text.strengths],
    limitations: [...text.limits],
    readinessScore,
    recommendedStrategy: text.strategy,
  };
}
