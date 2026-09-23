import { UserProfile, UniversityProgram, ScoredRecommendation, DiagnosticReport, RecommendationTier } from '../types';
import { UNIVERSITIES } from '../data/universities';
import { getEntCombination } from '../data/entCombinations';
import type { AppLanguage } from '../context/LanguageContext';
import { getLocalizedUniversityData, studyFieldLabels } from '../i18n/localizedData';

const localized = <Value,>(language: AppLanguage, values: Record<AppLanguage, Value>) => values[language];

/**
 * Нормализация GPA к 5-балльной шкале для сопоставления
 */
export function normalizeGpa(gpa: number, scale: '4.0' | '5.0'): number {
  if (scale === '4.0') {
    return Math.min(5.0, (gpa / 4.0) * 5.0);
  }
  return gpa;
}

export function getBestLanguageTest(profile: UserProfile): { label: string; ieltsEquivalent: number } | null {
  const tests: { label: string; ieltsEquivalent: number }[] = [];
  if (profile.ielts !== null) tests.push({ label: `IELTS ${profile.ielts}`, ieltsEquivalent: profile.ielts });
  if (profile.toefl !== null) {
    const equivalent = profile.toefl >= 110 ? 7.5 : profile.toefl >= 100 ? 7 : profile.toefl >= 90 ? 6.5 : profile.toefl >= 78 ? 6 : profile.toefl >= 60 ? 5.5 : 5;
    tests.push({ label: `TOEFL iBT ${profile.toefl}`, ieltsEquivalent: equivalent });
  }
  if (profile.duolingo !== null) {
    const equivalent = profile.duolingo >= 135 ? 7.5 : profile.duolingo >= 125 ? 7 : profile.duolingo >= 115 ? 6.5 : profile.duolingo >= 105 ? 6 : profile.duolingo >= 95 ? 5.5 : 5;
    tests.push({ label: `Duolingo English Test ${profile.duolingo}`, ieltsEquivalent: equivalent });
  }
  return tests.sort((a, b) => b.ieltsEquivalent - a.ieltsEquivalent)[0] ?? null;
}

/**
 * Анализ профиля и расчет скоринга рекомендаций
 */
export function computeRecommendations(
  profile: UserProfile,
  universities: UniversityProgram[] = UNIVERSITIES,
  language: AppLanguage = 'ru',
): ScoredRecommendation[] {
  const normGpa = normalizeGpa(profile.gpa, profile.gpaScale);
  const languageTest = getBestLanguageTest(profile);
  const extraExams = profile.additionalExams ?? {};
  const entCombination = getEntCombination(profile.entCombination);
  const scopedUniversities = universities.filter(uni => {
    if (profile.admissionScope === 'kz' && uni.country !== 'kz') return false;
    if (profile.admissionScope === 'international' && uni.country === 'kz') return false;
    // A Kazakhstan application is valid only when the program belongs to the
    // field family opened by the selected ENT subject combination.
    if (uni.country === 'kz' && entCombination && !entCombination.fields.includes(uni.field)) return false;
    return true;
  });

  const scoredList: ScoredRecommendation[] = scopedUniversities.map((uni) => {
    const localizedUniversity = getLocalizedUniversityData(uni, language);
    let score = 50; // Базовый скор
    const matchReasons: string[] = [];
    const risks: string[] = [];
    const scholarships: string[] = [];

    // 1. Совпадение по направлению
    const fieldMatch = profile.fields.includes(uni.field);
    if (fieldMatch) {
      score += 20;
      matchReasons.push(localized(language, {
        ru: `Программа точно соответствует интересу: ${uni.programName}`,
        kk: `Бағдарлама таңдалған бағытқа дәл сәйкес келеді: ${uni.programName}`,
        en: `The programme directly matches your chosen field: ${uni.programName}`,
      }));
    } else {
      score -= 15;
    }

    // 2. Совпадение по стране
    const countryMatch = profile.targetCountries.includes(uni.country);
    if (countryMatch) {
      score += 15;
    } else {
      score -= 25; // Если страна вообще не выбрана пользователем
    }

    // 3. Академическая успеваемость (GPA)
    if (normGpa >= uni.minGpa) {
      score += 15;
      matchReasons.push(localized(language, {
        ru: `Ваш средний балл (${profile.gpa.toFixed(2)}) выше проходного (${uni.minGpa})`,
        kk: `Орташа балыңыз (${profile.gpa.toFixed(2)}) ең төменгі талаптан (${uni.minGpa}) жоғары`,
        en: `Your GPA (${profile.gpa.toFixed(2)}) is above the minimum (${uni.minGpa})`,
      }));
    } else {
      score -= 20;
      risks.push(localized(language, {
        ru: `Текущий GPA (${profile.gpa.toFixed(2)}) ниже желаемого минимума вуза (${uni.minGpa})`,
        kk: `Қазіргі GPA (${profile.gpa.toFixed(2)}) университеттің қалаған минимумынан (${uni.minGpa}) төмен`,
        en: `Your current GPA (${profile.gpa.toFixed(2)}) is below the university’s preferred minimum (${uni.minGpa})`,
      }));
    }

    // 4. Языковой тест (IELTS)
    if (uni.country !== 'kz' && uni.minIelts > 0 && languageTest && languageTest.ieltsEquivalent >= uni.minIelts) {
      score += 15;
      matchReasons.push(localized(language, {
        ru: `${languageTest.label} закрывает языковое требование (эквивалент IELTS ${uni.minIelts}+)`,
        kk: `${languageTest.label} тіл талабын орындайды (IELTS баламасы ${uni.minIelts}+)`,
        en: `${languageTest.label} meets the language requirement (IELTS equivalent ${uni.minIelts}+)`,
      }));
    } else if (uni.country !== 'kz' && uni.minIelts > 0 && languageTest) {
      score -= 15;
      risks.push(localized(language, {
        ru: `${languageTest.label} ниже требуемого языкового уровня (эквивалент IELTS ${uni.minIelts}+)`,
        kk: `${languageTest.label} қажетті тіл деңгейінен төмен (IELTS баламасы ${uni.minIelts}+)`,
        en: `${languageTest.label} is below the required language level (IELTS equivalent ${uni.minIelts}+)`,
      }));
    } else if (uni.country !== 'kz' && uni.minIelts > 0) {
      // IELTS не сдан
      risks.push(localized(language, {
        ru: `Сертификат IELTS пока не сдан (для поступления нужен балл от ${uni.minIelts})`,
        kk: `IELTS сертификаты әлі жоқ (оқуға түсу үшін кемінде ${uni.minIelts} балл қажет)`,
        en: `No IELTS certificate yet (the programme requires at least ${uni.minIelts})`,
      }));
      score -= 10;
    }

    // 5. Тесты SAT и ЕНТ
    if (uni.minSat && uni.country !== 'kz') {
      if (profile.sat && profile.sat >= uni.minSat) {
        score += 15;
        matchReasons.push(localized(language, { ru: `Балл SAT ${profile.sat} конкурентен для отбора (мин. ${uni.minSat})`, kk: `SAT ${profile.sat} конкурстық іріктеуге сай (мин. ${uni.minSat})`, en: `SAT ${profile.sat} is competitive for selection (minimum ${uni.minSat})` }));
      } else if (profile.sat && profile.sat < uni.minSat) {
        score -= 15;
        risks.push(localized(language, { ru: `Балл SAT ${profile.sat} ниже медианы зачисленных (${uni.minSat})`, kk: `SAT ${profile.sat} қабылданғандардың медианасынан (${uni.minSat}) төмен`, en: `SAT ${profile.sat} is below the admitted-student benchmark (${uni.minSat})` }));
      } else {
        risks.push(localized(language, { ru: `Программа требует или рекомендует SAT (от ${uni.minSat})`, kk: `Бағдарлама SAT нәтижесін талап етеді немесе ұсынады (${uni.minSat} бастап)`, en: `The programme requires or recommends SAT (${uni.minSat}+)` }));
        score -= 5;
      }
    }

    // NUET — отдельный трек NU. Он не объявляется автоматической заменой SAT:
    // проходной балл и доступные способы подачи меняются по циклам приема.
    if (uni.admissionRoute === 'nu_internal' && extraExams.nuet) {
      score += 8;
      matchReasons.push(localized(language, { ru: `В профиле указан NUET ${extraExams.nuet}: проверьте актуальные правила применения результата в приёмном цикле.`, kk: `Профильде NUET ${extraExams.nuet} көрсетілген: нәтижені қолданудың осы циклдегі ережесін тексеріңіз.`, en: `Your profile includes NUET ${extraExams.nuet}; check how this score is used in the current admission cycle.` }));
    }

    // Международные школьные квалификации усиливают академический профиль, но не
    // заменяют опубликованные университетом обязательные пороги.
    if (extraExams.ib && extraExams.ib >= 30) {
      score += 6;
      matchReasons.push(localized(language, { ru: `IB Diploma (${extraExams.ib}/45) добавляет академический контекст заявке.`, kk: `IB Diploma (${extraExams.ib}/45) өтінімнің академиялық бөлігін күшейтеді.`, en: `The IB Diploma (${extraExams.ib}/45) adds useful academic context to your application.` }));
    }
    if (extraExams.a_level_ucas && extraExams.a_level_ucas >= 96) {
      score += 6;
      matchReasons.push(localized(language, { ru: `A-Level / UCAS Tariff (${extraExams.a_level_ucas}) усиливает академический профиль.`, kk: `A-Level / UCAS Tariff (${extraExams.a_level_ucas}) академиялық профильді күшейтеді.`, en: `A-Level / UCAS Tariff (${extraExams.a_level_ucas}) strengthens your academic profile.` }));
    }

    if (uni.country === 'kz' && uni.minEnt) {
      if (profile.ent && profile.ent >= uni.minEnt) {
        score += 20;
        matchReasons.push(localized(language, { ru: `Балл ЕНТ ${profile.ent} выше ориентира программы; конкурс грантов остаётся отдельным конкурсом`, kk: `ҰБТ ${profile.ent} бағдарлама бағдарынан жоғары; грант конкурсы бөлек өткізіледі`, en: `UNT ${profile.ent} is above the programme benchmark; the state-grant competition remains separate` }));
      } else if (profile.ent && profile.ent < uni.minEnt) {
        score -= 20;
        risks.push(localized(language, { ru: `Балл ЕНТ ${profile.ent} рискован для гранта (желательно ${uni.minEnt}+)`, kk: `ҰБТ ${profile.ent} грант үшін тәуекелді (ұсынылатын нәтиже ${uni.minEnt}+)`, en: `UNT ${profile.ent} is risky for a grant (recommended ${uni.minEnt}+)` }));
      }
    }

    // 6. Олимпиады и внеучебная деятельность
    if (profile.olympiadLevel === 'republic' || profile.olympiadLevel === 'international') {
      score += 15;
      matchReasons.push(localized(language, { ru: 'Олимпиадный опыт даёт преимущество при конкурсной оценке портфолио', kk: 'Олимпиада тәжірибесі портфолионы конкурстық бағалауда артықшылық береді', en: 'Olympiad experience can strengthen a portfolio-based selection' }));
    }

    // У творческих, спортивных и военных треков есть обязательные этапы,
    // которые нельзя сводить только к GPA и ЕНТ.
    if (uni.field === 'creative_arts' || uni.field === 'design_media') {
      risks.push(localized(language, { ru: 'Нужны творческий экзамен и/или портфолио: сверьте формат, дедлайны и требования выбранной программы.', kk: 'Шығармашылық емтихан және/немесе портфолио қажет: форматты, мерзімді және талаптарды тексеріңіз.', en: 'A creative exam and/or portfolio is required; check the format, deadlines and programme rules.' }));
    }
    if (uni.field === 'sports_tourism') {
      risks.push(localized(language, { ru: 'Для спортивных программ могут потребоваться медзаключение, нормативы или подтверждение спортивных достижений.', kk: 'Спорт бағдарламаларына медициналық қорытынды, нормативтер немесе жетістіктерді растау қажет болуы мүмкін.', en: 'Sport programmes may require medical clearance, performance standards or proof of achievements.' }));
    }
    if (uni.field === 'aviation_transport') {
      risks.push(localized(language, { ru: 'Для части авиационных и морских программ нужны профильные медосмотры, языковые требования или психофизиологический допуск.', kk: 'Кейбір авиация және теңіз бағдарламаларына арнайы медициналық тексеру, тіл талабы немесе психофизиологиялық рұқсат қажет.', en: 'Some aviation and maritime programmes require specialist medical checks, language credentials or psychophysiological clearance.' }));
    }
    if (uni.admissionRoute === 'military_service') {
      risks.push(localized(language, { ru: 'Военный трек требует отдельного допуска: eGov-заявка, медкомиссия, психотбор, физподготовка и проверка критериев кандидата.', kk: 'Әскери бағыт бөлек рұқсатты талап етеді: eGov өтінімі, медкомиссия, психологиялық іріктеу, дене дайындығы және кандидат талаптары.', en: 'The military route has a separate selection: eGov application, medical review, psychological screening, fitness and eligibility checks.' }));
    }

    // 7. Финансовое соответствие (Бюджет)
    if (uni.scholarshipAvailable) {
      scholarships.push(`${uni.scholarshipName}: ${localizedUniversity.scholarshipDetails}`);
    }

    const hasFullFundingPath = uni.tuitionUsdPerYear === 0 || uni.scholarshipCoverage === 'full';

    if (profile.budget === 'grant_only') {
      if (hasFullFundingPath) {
        score += 15;
        matchReasons.push(localized(language, { ru: 'Есть путь к обучению без оплаты за счёт гранта или стипендии', kk: 'Грант немесе шәкіртақы арқылы оқу ақысын толық жабу мүмкіндігі бар', en: 'There is a potential fully funded route through a grant or scholarship' }));
      } else {
        score -= 35;
        risks.push(
          uni.scholarshipAvailable
            ? localized(language, { ru: 'Стипендия доступна только на конкурсной или частичной основе и не гарантирует 100% покрытия.', kk: 'Шәкіртақы конкурстық немесе ішінара негізде беріледі және толық жабуға кепілдік бермейді.', en: 'Funding is competitive or partial and does not guarantee full coverage.' })
            : localized(language, { ru: `Стоимость обучения ($${uni.tuitionUsdPerYear}/год) не соответствует нулевому бюджету`, kk: `Оқу құны ($${uni.tuitionUsdPerYear}/жыл) нөлдік бюджетке сәйкес келмейді`, en: `Tuition ($${uni.tuitionUsdPerYear}/year) does not fit a zero-tuition budget` })
        );
      }
    } else if (profile.budget === 'low_5k') {
      if (uni.tuitionUsdPerYear <= 5000) {
        score += 10;
      } else if (!hasFullFundingPath) {
        score -= 20;
        risks.push(localized(language, { ru: `Стоимость программы ($${uni.tuitionUsdPerYear}) превышает комфортный лимит ($5,000/год), а полного покрытия нет.`, kk: `Бағдарлама құны ($${uni.tuitionUsdPerYear}) қолайлы шектен ($5,000/жыл) жоғары және толық қаржыландыру жоқ.`, en: `Programme tuition ($${uni.tuitionUsdPerYear}) exceeds the comfortable limit ($5,000/year), with no full-funding path.` }));
      }
    }

    // Нормализация скора в диапазон 20 - 98
    const finalScore = Math.max(20, Math.min(98, Math.round(score)));

    // Определение категории (Dream / Target / Safety)
    let tier: RecommendationTier = 'target';
    let chanceCategory: ScoredRecommendation['chanceCategory'] = 'competition_uncertain';

    const hasUnmetRequirement = risks.length > 0;

    if (!hasUnmetRequirement && finalScore >= 75) {
      tier = 'safety';
      chanceCategory = 'requirements_met';
    } else if (finalScore >= 60) {
      tier = 'target';
      chanceCategory = 'requirements_missing';
    } else {
      tier = 'dream';
      chanceCategory = 'competition_uncertain';
    }

    return {
      university: uni,
      tier,
      matchScore: finalScore,
      chanceCategory,
      whyItFits: {
        title: localized(language, { ru: `Почему ${uni.name} подходит под ваш профиль:`, kk: `${uni.name} профиліңізге неге сәйкес келеді:`, en: `Why ${uni.name} fits your profile:` }),
        points: matchReasons.length > 0 ? matchReasons.slice(0, 3) : [localized(language, { ru: 'Совпадение по профилю и академическому треку', kk: 'Профиль мен академиялық бағытқа сәйкес келеді', en: 'Matches your profile and academic pathway' })],
        academicFit: normGpa >= uni.minGpa
          ? localized(language, { ru: `Ваш GPA (${profile.gpa.toFixed(2)}) полностью удовлетворяет академическому порогу программы.`, kk: `GPA (${profile.gpa.toFixed(2)}) бағдарламаның академиялық шегіне толық сәйкес келеді.`, en: `Your GPA (${profile.gpa.toFixed(2)}) meets the programme’s academic threshold.` })
          : localized(language, { ru: `Требуется усилить академический средний балл (порог ${uni.minGpa}).`, kk: `Академиялық орташа балды көтеру қажет (шек ${uni.minGpa}).`, en: `Your academic average needs improvement (threshold ${uni.minGpa}).` }),
        financialFit: uni.scholarshipAvailable
          ? `${uni.scholarshipName}: ${localized(language, {
            ru: uni.scholarshipCoverage === 'full' ? 'есть путь к полному покрытию.' : uni.scholarshipCoverage === 'partial' ? 'покрывает часть расходов.' : 'конкурсное финансирование, его получение не гарантировано.',
            kk: uni.scholarshipCoverage === 'full' ? 'толық қаржыландыру жолы бар.' : uni.scholarshipCoverage === 'partial' ? 'шығындардың бір бөлігін жабады.' : 'қаржыландыру конкурстық, берілуі кепілдендірілмейді.',
            en: uni.scholarshipCoverage === 'full' ? 'a full-funding route may be available.' : uni.scholarshipCoverage === 'partial' ? 'it may cover part of the costs.' : 'funding is competitive and not guaranteed.',
          })}`
          : localized(language, { ru: `Обучение стоит около $${uni.tuitionUsdPerYear} в год, проживание — около $${uni.livingCostUsdPerYear}.`, kk: `Оқу құны жылына шамамен $${uni.tuitionUsdPerYear}, тұру — шамамен $${uni.livingCostUsdPerYear}.`, en: `Tuition is about $${uni.tuitionUsdPerYear} per year, plus about $${uni.livingCostUsdPerYear} for living costs.` }),
        careerFit: localizedUniversity.careerProspects,
      },
      risksAndBottlenecks: risks.length > 0 ? risks : [localized(language, {
        ru: uni.country === 'kz' ? 'Конкурс на грант зависит от результатов других абитуриентов и ежегодных правил.' : 'Высокая конкуренция среди иностранных абитуриентов.',
        kk: uni.country === 'kz' ? 'Грант конкурсы басқа талапкерлердің нәтижелері мен жыл сайынғы ережелерге байланысты.' : 'Шетелдік талапкерлер арасында бәсеке жоғары.',
        en: uni.country === 'kz' ? 'Grant results depend on the applicant pool and annually updated rules.' : 'Competition among international applicants is high.',
      })],
      scholarshipOpportunities: scholarships
    };
  });

  // Сортировка: сначала с наивысшим matchScore
  return scoredList.sort((a, b) => b.matchScore - a.matchScore);
}

/**
 * Генерация AI-диагностики профиля абитуриента
 */
export function generateDiagnostics(
  profile: UserProfile,
  recommendations: ScoredRecommendation[],
  language: AppLanguage = 'ru',
): DiagnosticReport {
  const normGpa = normalizeGpa(profile.gpa, profile.gpaScale);
  const languageTest = getBestLanguageTest(profile);
  const strengths: string[] = [];
  const limitations: string[] = [];

  // Сильные стороны
  if (normGpa >= 4.5) {
    strengths.push(localized(language, { ru: `Отличный академический показатель: GPA ${profile.gpa.toFixed(2)} открывает доступ к селективным грантам.`, kk: `Өте жақсы академиялық нәтиже: GPA ${profile.gpa.toFixed(2)} іріктеуі жоғары гранттарға жол ашады.`, en: `Excellent academic performance: GPA ${profile.gpa.toFixed(2)} opens access to selective grants.` }));
  } else if (normGpa >= 4.0) {
    strengths.push(localized(language, { ru: `Уверенный средний балл (GPA ${profile.gpa.toFixed(2)}), достаточный для большинства бакалаврских программ.`, kk: `Сенімді орташа балл (GPA ${profile.gpa.toFixed(2)}), бакалавриат бағдарламаларының көбі үшін жеткілікті.`, en: `A solid GPA (${profile.gpa.toFixed(2)}) that meets the baseline for most bachelor’s programmes.` }));
  }

  if (languageTest && languageTest.ieltsEquivalent >= 7.0) {
    strengths.push(localized(language, { ru: `Высокий уровень английского (${languageTest.label}) даёт преимущество при поступлении.`, kk: `Ағылшын тілінің жоғары деңгейі (${languageTest.label}) оқуға түсуде артықшылық береді.`, en: `A strong English level (${languageTest.label}) supports a competitive application.` }));
  } else if (languageTest && languageTest.ieltsEquivalent >= 6.0) {
    strengths.push(localized(language, { ru: `Рабочий уровень английского (${languageTest.label}), покрывающий стандартные требования.`, kk: `Стандартты талаптарды орындайтын ағылшын тілі деңгейі (${languageTest.label}).`, en: `A practical English level (${languageTest.label}) that meets standard requirements.` }));
  }

  if (profile.sat && profile.sat >= 1350) {
    strengths.push(localized(language, { ru: `Сильный результат SAT (${profile.sat}) помогает конкурировать за стипендии в США, Корее и NU.`, kk: `SAT (${profile.sat}) жоғары нәтижесі АҚШ, Корея және NU шәкіртақыларына бәсекелесуге көмектеседі.`, en: `A strong SAT score (${profile.sat}) supports scholarship applications in the US, Korea and NU.` }));
  }

  if (profile.additionalExams?.ib && profile.additionalExams.ib >= 30) {
    strengths.push(localized(language, { ru: `IB Diploma (${profile.additionalExams.ib}/45) подтверждает готовность к международной учебной нагрузке.`, kk: `IB Diploma (${profile.additionalExams.ib}/45) халықаралық оқу жүктемесіне дайындықты көрсетеді.`, en: `The IB Diploma (${profile.additionalExams.ib}/45) demonstrates readiness for an international academic workload.` }));
  }
  if (profile.additionalExams?.a_level_ucas && profile.additionalExams.a_level_ucas >= 96) {
    strengths.push(localized(language, { ru: `A-Level / UCAS Tariff (${profile.additionalExams.a_level_ucas}) усиливает академическую часть заявки.`, kk: `A-Level / UCAS Tariff (${profile.additionalExams.a_level_ucas}) өтінімнің академиялық бөлігін күшейтеді.`, en: `A-Level / UCAS Tariff (${profile.additionalExams.a_level_ucas}) strengthens the academic part of the application.` }));
  }

  if (profile.ent && profile.ent >= 110) {
    strengths.push(localized(language, { ru: `Высокий балл ЕНТ (${profile.ent}) усиливает позицию в конкурсе грантов РК.`, kk: `ҰБТ-ның жоғары балы (${profile.ent}) ҚР грант конкурсында позицияны күшейтеді.`, en: `A high UNT score (${profile.ent}) strengthens your position in Kazakhstan’s state-grant competition.` }));
  }

  if (profile.olympiadLevel === 'republic' || profile.olympiadLevel === 'international') {
    strengths.push(localized(language, { ru: 'Победы на республиканских и международных олимпиадах заметно выделяют профиль.', kk: 'Республикалық және халықаралық олимпиада жеңістері профильді айқын ерекшелейді.', en: 'National and international olympiad achievements clearly differentiate the profile.' }));
  }

  if (profile.hasVolunteeringOrProjects) {
    strengths.push(localized(language, { ru: 'Внеучебные проекты и волонтёрство усиливают профиль при целостной оценке.', kk: 'Сабақтан тыс жобалар мен волонтёрлік тәжірибе тұтас бағалауда профильді күшейтеді.', en: 'Extracurricular projects and volunteering strengthen the profile in holistic review.' }));
  }

  if (strengths.length === 0) {
    strengths.push(localized(language, { ru: 'Есть чёткая мотивация и готовность к поступлению на профильные программы.', kk: 'Бейіндік бағдарламаларға түсуге айқын уәж бен дайындық бар.', en: 'You have a clear goal and are ready to prepare for relevant programmes.' }));
  }

  // Ограничения и риски
  if (!languageTest || languageTest.ieltsEquivalent < 6.0) {
    limitations.push(localized(language, { ru: 'Отсутствие подтверждённого IELTS 6.5+ сейчас ограничивает выбор зарубежных программ и грантов.', kk: 'Расталған IELTS 6.5+ нәтижесінің болмауы шетелдік бағдарламалар мен гранттар таңдауын шектейді.', en: 'Without a verified IELTS 6.5+, access to many international programmes and scholarships is limited.' }));
  }

  if (profile.budget === 'grant_only') {
    limitations.push(localized(language, { ru: 'При нулевом бюджете нужны программы с полным финансированием: государственные гранты или полные стипендии.', kk: 'Нөлдік бюджет кезінде толық қаржыландырылатын бағдарламалар қажет: мемлекеттік гранттар немесе толық шәкіртақылар.', en: 'A zero-tuition budget requires fully funded programmes, state grants or full scholarships.' }));
  }

  if (!profile.hasVolunteeringOrProjects && profile.targetCountries.includes('usa')) {
    limitations.push(localized(language, { ru: 'Для вузов США нужно усилить внеклассную активность и лидерское портфолио.', kk: 'АҚШ университеттері үшін сабақтан тыс белсенділік пен көшбасшылық портфолионы күшейту керек.', en: 'US applications need stronger extracurricular activity and a clearer leadership portfolio.' }));
  }

  if (profile.level === 'grade_11' && (!profile.sat || !languageTest)) {
    limitations.push(localized(language, { ru: 'Сроки сжаты: в 11 классе экзамены лучше закрыть до основных дедлайнов первой половины учебного года.', kk: 'Уақыт тығыз: 11-сыныпта емтихандарды оқу жылының алғашқы жартысындағы негізгі мерзімдерге дейін аяқтау керек.', en: 'The timeline is tight in Grade 11: complete key exams before the main first-semester deadlines.' }));
  }

  if (limitations.length === 0) {
    limitations.push(localized(language, { ru: 'Конкуренция за ведущие грантовые места остаётся высокой.', kk: 'Жетекші грант орындары үшін бәсеке жоғары болып қалады.', en: 'Competition for leading scholarship places remains high.' }));
  }

  // Расчет индекса готовности (Readiness Score)
  let readiness = 45;
  if (normGpa >= 4.5) readiness += 15;
  if (languageTest && languageTest.ieltsEquivalent >= 6.5) readiness += 15;
  if (profile.sat && profile.sat >= 1300) readiness += 15;
  if (profile.ent && profile.ent >= 105) readiness += 10;
  if (profile.olympiadLevel !== 'none') readiness += 10;
  if (profile.hasVolunteeringOrProjects) readiness += 5;

  const finalReadiness = Math.min(95, Math.max(35, readiness));

  const selectedFields = profile.fields.map(field => studyFieldLabels[language][field]).join(' / ');
  const goal = localized(language, {
    ru: `Поступление на бакалавриат по направлению «${selectedFields}» в ${profile.targetYear} году с максимальным покрытием расходов через гранты и стипендии.`,
    kk: `${profile.targetYear} жылы «${selectedFields}» бағыты бойынша бакалавриатқа гранттар мен шәкіртақылар арқылы шығындарды барынша жабумен түсу.`,
    en: `Start a bachelor’s degree in ${selectedFields} in ${profile.targetYear}, maximising grant and scholarship coverage.`,
  });

  const topTierUni = recommendations[0]?.university.name || localized(language, { ru: 'целевые университеты', kk: 'мақсатты университеттер', en: 'target universities' });

  const strategy = profile.budget === 'grant_only'
    ? localized(language, {
      ru: `Собрать сбалансированный портфель: один амбициозный вариант (например, ${topTierUni}), два целевых и один резервный с реальным путём к финансированию. Сначала закрыть языковые требования и ранние дедлайны.`,
      kk: `Теңгерімді портфель құрыңыз: бір амбициялық нұсқа (мысалы, ${topTierUni}), екі мақсатты және қаржыландыру жолы нақты бір резервтік нұсқа. Алдымен тіл талаптары мен ерте мерзімдерді жабыңыз.`,
      en: `Build a balanced portfolio: one reach option (for example, ${topTierUni}), two target options and one safety with a realistic funding route. Prioritise language requirements and early deadlines.`,
    })
    : localized(language, {
      ru: 'Подайте документы в 3–5 программ с разным уровнем риска и опорой на практическое портфолио.',
      kk: 'Тәуекел деңгейі әртүрлі 3–5 бағдарламаға өтінім беріп, практикалық портфолиоға сүйеніңіз.',
      en: 'Apply to 3–5 programmes across different risk levels and support the applications with a practical portfolio.',
    });

  return {
    summary: localized(language, {
      ru: `${profile.name || 'Абитуриент'} рассматривает направление ${selectedFields}. Академический профиль ${normGpa >= 4.5 ? 'высокий' : 'уверенный'}, старт обучения запланирован на ${profile.targetYear} год.`,
      kk: `${profile.name || 'Талапкер'} ${selectedFields} бағытын қарастырады. Академиялық профилі ${normGpa >= 4.5 ? 'жоғары' : 'сенімді'}, оқу ${profile.targetYear} жылы басталады.`,
      en: `${profile.name || 'The applicant'} is considering ${selectedFields}. The academic profile is ${normGpa >= 4.5 ? 'strong' : 'solid'}, with university entry planned for ${profile.targetYear}.`,
    }),
    strengths,
    limitations,
    educationalGoal: goal,
    readinessScore: finalReadiness,
    recommendedStrategy: strategy
  };
}
