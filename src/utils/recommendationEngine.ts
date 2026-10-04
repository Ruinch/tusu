import type { UserProfile, UniversityProgram, ScoredRecommendation, DiagnosticReport, RecommendationTier } from '../types/index.js';
import { UNIVERSITIES } from '../data/universities.js';
import { getEntCombination } from '../data/entCombinations.js';
import { getLocalizedUniversityData, studyFieldLabels } from '../i18n/localizedData.js';
import { isSourceCheckedForTargetCycle } from './catalogEvidence.js';
import { getAituIeltsBenefit, getTvetAdmissionAssessment, isTvetUniversityApplicant } from '../data/kzUniversityPathways.js';

type AppLanguage = 'ru' | 'kk' | 'en';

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
  // The catalogue currently stores only IELTS thresholds. Never invent a
  // universal TOEFL/DET conversion or assume a programme accepts either test.
  return profile.ielts === null
    ? null
    : { label: `IELTS ${profile.ielts}`, ieltsEquivalent: profile.ielts };
}

const hasReportedAchievement = (level: UserProfile['sportsAchievementLevel'] | UserProfile['musicAchievementLevel']) => (
  Boolean(level && level !== 'none')
);

const achievementFitPoints = (level: UserProfile['sportsAchievementLevel'] | UserProfile['musicAchievementLevel']) => (
  level === 'national' || level === 'international' ? 5 : 3
);

/**
 * Deterministic profile-preparation index used by diagnostics and what-if scenarios.
 * These are internal planning benchmarks, not programme requirements or an
 * admission probability.
 */
export function calculateReadinessScore(profile: UserProfile): number {
  // A readiness score is meaningful only after the learner has started a real
  // route. The default profile contains technical placeholder values (such as
  // GPA 3.0), which must not make a brand-new account look partly prepared.
  const isShortenedTipoRoute = (profile.level === 'college_student' || profile.level === 'college_graduate')
    && (profile.universityRouteVariant ?? 'full') !== 'full';
  const needsUniversityTarget = (profile.educationGoal ?? 'university') === 'university' && !isShortenedTipoRoute;
  if (!profile.name.trim()
    || profile.fields.length === 0
    || (needsUniversityTarget && profile.targetCountries.length === 0)) return 0;

  const normGpa = normalizeGpa(profile.gpa, profile.gpaScale);
  const languageTest = getBestLanguageTest(profile);
  let readiness = 45;

  if (normGpa >= 4.5) readiness += 15;
  if (languageTest && languageTest.ieltsEquivalent >= 6.5) readiness += 15;
  if (profile.sat && profile.sat >= 1300) readiness += 15;
  if (profile.ent && profile.ent >= 105) readiness += 10;
  if (profile.olympiadLevel !== 'none') readiness += 10;
  if (profile.hasVolunteeringOrProjects) readiness += 5;

  return Math.min(95, Math.max(35, readiness));
}

function computeTvetUniversityRecommendations(
  profile: UserProfile,
  universities: UniversityProgram[],
  language: AppLanguage,
): ScoredRecommendation[] {
  const targetProgrammes = universities.filter(university => (
    university.country === 'kz' && profile.fields.includes(university.field)
  ));

  return targetProgrammes.map(university => {
    const localizedUniversity = getLocalizedUniversityData(university, language);
    const pathway = getTvetAdmissionAssessment(profile, university, language);
    const reasons: string[] = [localized(language, {
      ru: `Целевая программа совпадает с выбранным направлением: ${localizedUniversity.programName}`,
      kk: `Мақсатты бағдарлама таңдалған бағытпен сәйкес: ${localizedUniversity.programName}`,
      en: `The target programme matches your chosen direction: ${localizedUniversity.programName}`,
    })];
    const risks: string[] = [];
    let score = 58;

    if (pathway.relatedness === 'preliminary_match') {
      score += 12;
      reasons.push(localized(language, {
        ru: 'Направление диплома предварительно совпадает; точную родственность всё равно подтверждает вуз.',
        kk: 'Диплом бағыты алдын ала сәйкес; нақты туыстықты ЖОО растайды.',
        en: 'The broad diploma field is a preliminary match; the university still confirms exact relatedness.',
      }));
    } else if (pathway.relatedness === 'unknown') {
      score -= 8;
      risks.push(localized(language, {
        ru: 'Не указано направление диплома колледжа — родственность пока неизвестна.',
        kk: 'Колледж дипломының бағыты көрсетілмеген — туыстық әзірге белгісіз.',
        en: 'The college diploma field is missing, so relatedness is still unknown.',
      }));
    } else {
      score -= 25;
      risks.push(localized(language, {
        ru: 'Диплом относится к другой крупной группе: сокращённый срок не подтверждён, рассматривайте полный маршрут.',
        kk: 'Диплом басқа кең топқа жатады: қысқартылған мерзім расталмаған, толық бағытты қарастырыңыз.',
        en: 'The diploma belongs to a different broad field: shortened study is not confirmed, so consider the full route.',
      }));
    }

    if (pathway.routeStatus === 'source_backed') {
      score += 10;
      reasons.push(localized(language, {
        ru: 'У вуза опубликован отдельный маршрут поступления после колледжа.',
        kk: 'ЖОО колледжден кейінгі жеке қабылдау бағытын жариялаған.',
        en: 'The university publishes a dedicated after-college admission route.',
      }));
    } else if (pathway.routeStatus === 'institution_check') {
      risks.push(localized(language, {
        ru: 'TYSU не нашёл подтверждённой карточки сокращённого маршрута этого вуза: запросите письменный ответ приёмной комиссии.',
        kk: 'TYSU бұл ЖОО-ның расталған қысқартылған бағытын таппады: қабылдау комиссиясынан жазбаша жауап сұраңыз.',
        en: 'TYSU has no verified shortened-route record for this university; request a written answer from admissions.',
      }));
    }

    if ((profile.universityRouteVariant ?? 'full') === 'shortened_grant') {
      const required = pathway.requiredTvetUntScore;
      if (required !== undefined && profile.tvetUntScore !== null && profile.tvetUntScore !== undefined) {
        if (profile.tvetUntScore >= required) {
          score += 10;
          reasons.push(localized(language, {
            ru: `ЕНТ ТиПО ${profile.tvetUntScore}/70 закрывает опубликованный порог ${required}/70; конкурс грантов остаётся отдельным.`,
            kk: `ТжКБ ҰБТ ${profile.tvetUntScore}/70 жарияланған ${required}/70 шегін жабады; грант конкурсы бөлек қалады.`,
            en: `TVET UNT ${profile.tvetUntScore}/70 meets the published ${required}/70 threshold; grant competition remains separate.`,
          }));
        } else {
          score -= 15;
          risks.push(localized(language, {
            ru: `ЕНТ ТиПО ${profile.tvetUntScore}/70 ниже опубликованного порога вуза ${required}/70.`,
            kk: `ТжКБ ҰБТ ${profile.tvetUntScore}/70 ЖОО жариялаған ${required}/70 шегінен төмен.`,
            en: `TVET UNT ${profile.tvetUntScore}/70 is below the university's published ${required}/70 threshold.`,
          }));
        }
      } else if (required !== undefined) {
        risks.push(localized(language, {
          ru: `Для грантового маршрута нужен результат ЕНТ ТиПО; опубликованный ориентир этого вуза — ${required}/70.`,
          kk: `Грант бағыты үшін ТжКБ ҰБТ нәтижесі керек; осы ЖОО жариялаған шек — ${required}/70.`,
          en: `The grant route needs a TVET UNT result; this university publishes a ${required}/70 threshold.`,
        }));
      } else {
        risks.push(localized(language, {
          ru: 'Порог ЕНТ ТиПО для этой конкретной программы нужно подтвердить у вуза.',
          kk: 'Осы нақты бағдарламаға арналған ТжКБ ҰБТ шегін ЖОО-дан растау керек.',
          en: 'Confirm the programme-specific TVET UNT threshold with the university.',
        }));
      }
    }

    if (pathway.languageBenefit) reasons.push(pathway.languageBenefit);
    if (university.field === 'sports_tourism' && hasReportedAchievement(profile.sportsAchievementLevel)) {
      score += achievementFitPoints(profile.sportsAchievementLevel);
      reasons.push(localized(language, {
        ru: 'Спортивное достижение добавляет профильный материал для этого направления; правила его учёта и подтверждающие документы нужно проверить у вуза.',
        kk: 'Спорттық жетістік бұл бағытқа қатысты профильдік материал береді; оны есепке алу ережесі мен растайтын құжаттарды ЖОО-дан тексеру керек.',
        en: 'Your sports achievement adds field-relevant portfolio evidence; verify how the university evaluates it and which proof it accepts.',
      }));
    }
    if (university.field === 'creative_arts' && hasReportedAchievement(profile.musicAchievementLevel)) {
      score += achievementFitPoints(profile.musicAchievementLevel);
      reasons.push(localized(language, {
        ru: 'Музыкальное достижение добавляет материал для творческого портфолио; оно не заменяет прослушивание или творческий экзамен.',
        kk: 'Музыкалық жетістік шығармашылық портфолиоға материал береді; ол тыңдалым немесе шығармашылық емтиханды алмастырмайды.',
        en: 'Your music achievement adds creative-portfolio evidence; it does not replace an audition or creative examination.',
      }));
    }
    const cap = pathway.routeStatus === 'source_backed' ? 92 : pathway.routeStatus === 'institution_check' ? 76 : 55;
    const finalScore = Math.max(20, Math.min(cap, Math.round(score)));

    return {
      university,
      tier: finalScore >= 65 ? 'target' : 'dream',
      matchScore: finalScore,
      chanceCategory: 'competition_uncertain',
      whyItFits: {
        title: localized(language, { ru: 'Почему программа попала в shortlist:', kk: 'Бағдарлама shortlist-ке неге кірді:', en: 'Why this programme is on the shortlist:' }),
        points: reasons.slice(0, 4),
        academicFit: `${pathway.summary}${pathway.languageBenefit ? ` ${pathway.languageBenefit}` : ''}`,
        financialFit: (profile.universityRouteVariant ?? 'full') === 'shortened_grant'
          ? localized(language, { ru: 'Выбран государственный грант: нужен ЕНТ ТиПО и отдельный конкурс; минимальный порог не означает зачисление.', kk: 'Мемлекеттік грант таңдалды: ТжКБ ҰБТ және бөлек конкурс қажет; ең төменгі шек түсуге кепілдік бермейді.', en: 'State grant selected: TVET UNT and a separate competition apply; meeting the minimum does not mean admission.' })
          : localized(language, { ru: 'Выбрано платное обучение: стоимость, собеседование и договор проверяются у конкретного вуза.', kk: 'Ақылы оқу таңдалды: құн, сұхбат және шарт нақты ЖОО-да тексеріледі.', en: 'Paid study selected: verify tuition, interview and contract with the university.' }),
        careerFit: localizedUniversity.careerProspects,
      },
      risksAndBottlenecks: risks.length ? risks : [localized(language, {
        ru: 'Даже опубликованный маршрут не заменяет подтверждение родственности диплома и итоговый конкурс.',
        kk: 'Жарияланған бағыттың өзі диплом туыстығын растау мен қорытынды конкурсты алмастырмайды.',
        en: 'A published route still does not replace diploma-relatedness confirmation or final competition.',
      })],
      scholarshipOpportunities: [],
      tvetPathway: pathway,
    } satisfies ScoredRecommendation;
  }).sort((a, b) => b.matchScore - a.matchScore);
}

/**
 * Анализ профиля и расчет скоринга рекомендаций
 */
export function computeRecommendations(
  profile: UserProfile,
  universities: UniversityProgram[] = UNIVERSITIES,
  language: AppLanguage = 'ru',
): ScoredRecommendation[] {
  // Direction and geography are the minimum inputs needed to call catalogue
  // rows recommendations. Without them, showing the entire catalogue is
  // misleading and also pollutes the context sent to the assistant.
  if (profile.fields.length === 0) return [];
  if (isTvetUniversityApplicant(profile)) {
    return computeTvetUniversityRecommendations(profile, universities, language);
  }
  if (profile.targetCountries.length === 0) return [];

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
    const sourceCheckedForTargetCycle = isSourceCheckedForTargetCycle(uni, profile.targetYear);
    let score = 50; // Базовый скор
    const matchReasons: string[] = [];
    const risks: string[] = [];
    const scholarships: string[] = [];

    // 1. Совпадение по направлению
    const fieldMatch = profile.fields.includes(uni.field);
    if (fieldMatch) {
      score += 20;
      matchReasons.push(localized(language, {
        ru: `Программа точно соответствует интересу: ${localizedUniversity.programName}`,
        kk: `Бағдарлама таңдалған бағытқа дәл сәйкес келеді: ${localizedUniversity.programName}`,
        en: `The programme directly matches your chosen field: ${localizedUniversity.programName}`,
      }));
    } else {
      score -= 15;
    }

    // AITU publishes IELTS as an AET-module exemption, not as a generic
    // admission-score bonus. Keep it visible even when the rest of the
    // catalogue record is planning-only.
    if (uni.id.startsWith('aitu-')) {
      matchReasons.push(getAituIeltsBenefit(profile, language));
    }

    // 2. Совпадение по стране
    const countryMatch = profile.targetCountries.includes(uni.country);
    if (countryMatch) {
      score += 15;
    } else {
      score -= 25; // Если страна вообще не выбрана пользователем
    }

    // Numeric requirements affect the fit index only when this exact target
    // cycle was source-checked. Planning catalogue placeholders never do.
    if (sourceCheckedForTargetCycle) {
    // 3. Академическая успеваемость (GPA)
    if (normGpa >= uni.minGpa) {
      score += 15;
      matchReasons.push(localized(language, {
        ru: `Ваш GPA, приведённый к шкале 5 (${normGpa.toFixed(2)}/5), не ниже каталогового минимума (${uni.minGpa}/5)`,
        kk: `5 балдық шкалаға келтірілген GPA (${normGpa.toFixed(2)}/5) каталог минимумынан (${uni.minGpa}/5) төмен емес`,
        en: `Your GPA normalized to a 5-point scale (${normGpa.toFixed(2)}/5) meets the catalogue minimum (${uni.minGpa}/5)`,
      }));
    } else {
      score -= 20;
      risks.push(localized(language, {
        ru: `GPA по шкале 5 (${normGpa.toFixed(2)}/5) ниже каталогового минимума (${uni.minGpa}/5)`,
        kk: `5 балдық шкаладағы GPA (${normGpa.toFixed(2)}/5) каталог минимумынан (${uni.minGpa}/5) төмен`,
        en: `Your GPA on a 5-point scale (${normGpa.toFixed(2)}/5) is below the catalogue minimum (${uni.minGpa}/5)`,
      }));
    }

    // 4. Языковой тест (IELTS)
    if (uni.minIelts > 0 && languageTest && languageTest.ieltsEquivalent >= uni.minIelts) {
      score += 15;
      matchReasons.push(localized(language, {
        ru: `${languageTest.label} закрывает языковое требование (эквивалент IELTS ${uni.minIelts}+)`,
        kk: `${languageTest.label} тіл талабын орындайды (IELTS баламасы ${uni.minIelts}+)`,
        en: `${languageTest.label} meets the language requirement (IELTS equivalent ${uni.minIelts}+)`,
      }));
    } else if (uni.minIelts > 0 && languageTest) {
      score -= 15;
      risks.push(localized(language, {
        ru: `${languageTest.label} ниже требуемого языкового уровня (эквивалент IELTS ${uni.minIelts}+)`,
        kk: `${languageTest.label} қажетті тіл деңгейінен төмен (IELTS баламасы ${uni.minIelts}+)`,
        en: `${languageTest.label} is below the required language level (IELTS equivalent ${uni.minIelts}+)`,
      }));
    } else if (uni.minIelts > 0) {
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
    } else {
      risks.push(localized(language, {
        ru: `Требования, стоимость и дедлайн для цикла ${profile.targetYear} ещё не сверены с актуальным источником; текущий индекс учитывает только направление, географию и данные вашего профиля.`,
        kk: `${profile.targetYear} цикліне арналған талаптар, құн және мерзім өзекті дереккөзбен әлі тексерілмеген; қазіргі индекс тек бағытты, географияны және профиль деректерін ескереді.`,
        en: `Requirements, costs and the deadline for the ${profile.targetYear} cycle have not yet been source-checked; the current index uses only field, geography and your own profile data.`,
      }));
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

    if (sourceCheckedForTargetCycle && uni.country === 'kz' && uni.minEnt) {
      if (profile.ent && profile.ent >= uni.minEnt) {
        score += 20;
        matchReasons.push(localized(language, { ru: `Балл ЕНТ ${profile.ent} выше ориентира программы; конкурс грантов остаётся отдельным конкурсом`, kk: `ҰБТ ${profile.ent} бағдарлама бағдарынан жоғары; грант конкурсы бөлек өткізіледі`, en: `UNT ${profile.ent} is above the programme benchmark; the state-grant competition remains separate` }));
      } else if (profile.ent && profile.ent < uni.minEnt) {
        score -= 20;
        risks.push(localized(language, { ru: `Балл ЕНТ ${profile.ent} рискован для гранта (желательно ${uni.minEnt}+)`, kk: `ҰБТ ${profile.ent} грант үшін тәуекелді (ұсынылатын нәтиже ${uni.minEnt}+)`, en: `UNT ${profile.ent} is risky for a grant (recommended ${uni.minEnt}+)` }));
      } else {
        score -= 10;
        risks.push(localized(language, { ru: `Результат ЕНТ не указан; для этого маршрута в каталоге есть порог ${uni.minEnt}+`, kk: `ҰБТ нәтижесі көрсетілмеген; каталогта бұл бағыт үшін ${uni.minEnt}+ шегі бар`, en: `No UNT result is recorded; the catalogue lists a ${uni.minEnt}+ threshold for this route` }));
      }
    }

    // 6. Олимпиады и внеучебная деятельность
    if (profile.olympiadLevel === 'republic' || profile.olympiadLevel === 'international') {
      score += 15;
      matchReasons.push(localized(language, { ru: 'Олимпиадный опыт учтён как общий профильный сигнал; проверьте, рассматривает ли его эта программа', kk: 'Олимпиада тәжірибесі жалпы профильдік белгі ретінде есептелді; бұл бағдарлама оны қарастыра ма — тексеріңіз', en: 'Olympiad experience is counted as a general profile signal; verify whether this programme considers it' }));
    }

    if (profile.hasVolunteeringOrProjects) {
      score += 5;
      matchReasons.push(localized(language, {
        ru: 'Проекты или волонтёрство учтены как общий профильный сигнал, а не подтверждённое требование программы',
        kk: 'Жобалар немесе волонтёрлік жалпы профильдік белгі ретінде есептелді, бұл бағдарламаның расталған талабы емес',
        en: 'Projects or volunteering are counted as a general profile signal, not a confirmed programme requirement',
      }));
    }

    if (uni.field === 'sports_tourism' && hasReportedAchievement(profile.sportsAchievementLevel)) {
      score += achievementFitPoints(profile.sportsAchievementLevel);
      matchReasons.push(localized(language, {
        ru: 'Спортивное достижение совпадает с направлением и может стать подтверждаемым материалом портфолио; оно не считается автоматической льготой.',
        kk: 'Спорттық жетістік бағытпен сәйкеседі және расталатын портфолио материалы бола алады; ол автоматты артықшылық болып саналмайды.',
        en: 'Your sports achievement aligns with this field and can become documented portfolio evidence; it is not treated as an automatic admission advantage.',
      }));
    }

    if (uni.field === 'creative_arts' && hasReportedAchievement(profile.musicAchievementLevel)) {
      score += achievementFitPoints(profile.musicAchievementLevel);
      matchReasons.push(localized(language, {
        ru: 'Музыкальное достижение совпадает с творческим направлением и может войти в портфолио; условия конкурса и прослушивания проверяются отдельно.',
        kk: 'Музыкалық жетістік шығармашылық бағытпен сәйкеседі және портфолиоға кіре алады; конкурс пен тыңдалым шарттары бөлек тексеріледі.',
        en: 'Your music achievement aligns with this creative field and can support a portfolio; competition and audition rules still need separate verification.',
      }));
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
    if (sourceCheckedForTargetCycle) {
    if (uni.scholarshipAvailable) {
      scholarships.push(`${uni.scholarshipName}: ${localizedUniversity.scholarshipDetails}`);
    }

    const hasFullFundingPath = uni.scholarshipCoverage === 'full';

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
    } else {
      const annualLimit = profile.budget === 'low_5k' ? 5_000 : profile.budget === 'mid_15k' ? 15_000 : Number.POSITIVE_INFINITY;
      if (uni.tuitionUsdPerYear <= annualLimit) {
        score += 10;
      } else if (!hasFullFundingPath) {
        score -= 20;
        risks.push(localized(language, { ru: `Стоимость программы ($${uni.tuitionUsdPerYear}) превышает выбранный лимит ($${annualLimit.toLocaleString('en-US')}/год), а полного покрытия нет.`, kk: `Бағдарлама құны ($${uni.tuitionUsdPerYear}) таңдалған шектен ($${annualLimit.toLocaleString('en-US')}/жыл) жоғары және толық қаржыландыру жоқ.`, en: `Programme tuition ($${uni.tuitionUsdPerYear}) exceeds the selected limit ($${annualLimit.toLocaleString('en-US')}/year), with no full-funding path.` }));
      }
    }
    }

    // Нормализация скора в диапазон 20 - 98
    const finalScore = Math.max(20, Math.min(sourceCheckedForTargetCycle ? 98 : 70, Math.round(score)));

    // Определение категории (Dream / Target / Safety)
    let tier: RecommendationTier = 'target';
    let chanceCategory: ScoredRecommendation['chanceCategory'] = 'competition_uncertain';

    const hasUnmetRequirement = risks.length > 0;

    if (!sourceCheckedForTargetCycle) {
      tier = finalScore >= 60 ? 'target' : 'dream';
      chanceCategory = 'competition_uncertain';
    } else if (!hasUnmetRequirement && finalScore >= 75) {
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
        academicFit: uni.id.startsWith('aitu-')
          ? `${getAituIeltsBenefit(profile, language)} ${sourceCheckedForTargetCycle
            ? (normGpa >= uni.minGpa
              ? localized(language, { ru: 'Каталоговый академический порог закрыт.', kk: 'Каталогтағы академиялық шек орындалды.', en: 'The catalogue academic threshold is met.' })
              : localized(language, { ru: 'Академический средний балл стоит усилить.', kk: 'Академиялық орташа балды күшейткен жөн.', en: 'The academic average should be strengthened.' }))
            : localized(language, { ru: `Остальные числовые требования цикла ${profile.targetYear} нужно перепроверить.`, kk: `${profile.targetYear} циклінің басқа сандық талаптарын қайта тексеру керек.`, en: `Recheck the other numeric requirements for the ${profile.targetYear} cycle.` })}`
          : !sourceCheckedForTargetCycle
          ? localized(language, {
            ru: `Числовые требования для цикла ${profile.targetYear} не используются до повторной проверки источника.`,
            kk: `${profile.targetYear} цикліне арналған сандық талаптар дереккөз қайта тексерілгенше қолданылмайды.`,
            en: `Numeric requirements for the ${profile.targetYear} cycle are not used until the source is checked again.`,
          })
          : normGpa >= uni.minGpa
          ? localized(language, { ru: `Ваш GPA (${profile.gpa.toFixed(2)}) полностью удовлетворяет академическому порогу программы.`, kk: `GPA (${profile.gpa.toFixed(2)}) бағдарламаның академиялық шегіне толық сәйкес келеді.`, en: `Your GPA (${profile.gpa.toFixed(2)}) meets the programme’s academic threshold.` })
          : localized(language, { ru: `Требуется усилить академический средний балл (порог ${uni.minGpa}).`, kk: `Академиялық орташа балды көтеру қажет (шек ${uni.minGpa}).`, en: `Your academic average needs improvement (threshold ${uni.minGpa}).` }),
        financialFit: !sourceCheckedForTargetCycle
          ? localized(language, {
            ru: `Стоимость и финансирование для цикла ${profile.targetYear} требуют проверки на странице программы.`,
            kk: `${profile.targetYear} цикліне арналған құн мен қаржыландыру бағдарлама бетінде тексерілуі керек.`,
            en: `Costs and funding for the ${profile.targetYear} cycle must be verified on the programme page.`,
          })
          : uni.scholarshipAvailable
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
    strengths.push(localized(language, { ru: `Высокий текущий GPA (${profile.gpa.toFixed(2)}); способ пересчёта и вес оценки нужно подтвердить по правилам каждой программы.`, kk: `Қазіргі GPA (${profile.gpa.toFixed(2)}) жоғары; бағалауды қайта есептеу тәсілі мен салмағын әр бағдарламаның ережесінен тексеріңіз.`, en: `The current GPA (${profile.gpa.toFixed(2)}) is strong; verify how each programme recalculates and weighs it.` }));
  } else if (normGpa >= 4.0) {
    strengths.push(localized(language, { ru: `Текущий GPA (${profile.gpa.toFixed(2)}) даёт рабочую академическую базу, но сам по себе не подтверждает требования конкретной программы.`, kk: `Қазіргі GPA (${profile.gpa.toFixed(2)}) бастапқы академиялық негіз береді, бірақ нақты бағдарлама талабына сәйкестікті өздігінен растамайды.`, en: `The current GPA (${profile.gpa.toFixed(2)}) provides a useful academic baseline, but does not by itself confirm eligibility for a particular programme.` }));
  }

  if (languageTest && languageTest.ieltsEquivalent >= 7.0) {
    strengths.push(localized(language, { ru: `В профиле указан сильный результат ${languageTest.label}; принимаемый сертификат и порог всё равно нужно проверить у каждой программы.`, kk: `Профильде ${languageTest.label} жоғары нәтижесі көрсетілген; қабылданатын сертификат пен шекті әр бағдарламадан тексеру қажет.`, en: `The profile includes a strong ${languageTest.label} result; verify the accepted certificate and threshold for every programme.` }));
  } else if (languageTest && languageTest.ieltsEquivalent >= 6.0) {
    strengths.push(localized(language, { ru: `В профиле указан ${languageTest.label}; это полезный ориентир, но не подтверждение языкового требования конкретной программы.`, kk: `Профильде ${languageTest.label} көрсетілген; бұл пайдалы бағдар, бірақ нақты бағдарламаның тіл талабын растау емес.`, en: `The profile includes ${languageTest.label}; this is a useful planning signal, not confirmation of a particular programme’s language requirement.` }));
  }

  if (profile.sat && profile.sat >= 1350) {
    strengths.push(localized(language, { ru: `В профиле указан SAT ${profile.sat}; его роль в отборе и финансировании зависит от правил конкретной программы и цикла.`, kk: `Профильде SAT ${profile.sat} көрсетілген; оның іріктеу мен қаржыландырудағы рөлі нақты бағдарлама мен цикл ережесіне байланысты.`, en: `The profile includes SAT ${profile.sat}; its role in selection or funding depends on the programme and current cycle.` }));
  }

  if (profile.additionalExams?.ib && profile.additionalExams.ib >= 30) {
    strengths.push(localized(language, { ru: `В профиле указан IB Diploma (${profile.additionalExams.ib}/45); порядок его учёта нужно проверить у выбранных программ.`, kk: `Профильде IB Diploma (${profile.additionalExams.ib}/45) көрсетілген; оның қалай есептелетінін таңдалған бағдарламалардан тексеріңіз.`, en: `The profile includes an IB Diploma score (${profile.additionalExams.ib}/45); verify how each selected programme evaluates it.` }));
  }
  if (profile.additionalExams?.a_level_ucas && profile.additionalExams.a_level_ucas >= 96) {
    strengths.push(localized(language, { ru: `В профиле указан A-Level / UCAS Tariff (${profile.additionalExams.a_level_ucas}); применимость результата зависит от правил программы.`, kk: `Профильде A-Level / UCAS Tariff (${profile.additionalExams.a_level_ucas}) көрсетілген; нәтижені қолдану бағдарлама ережесіне байланысты.`, en: `The profile includes an A-Level / UCAS Tariff score (${profile.additionalExams.a_level_ucas}); its use depends on programme rules.` }));
  }

  if (profile.ent && profile.ent >= 110) {
    strengths.push(localized(language, { ru: `В профиле указан ЕНТ ${profile.ent}; значение результата для грантового конкурса зависит от группы программ, правил цикла и других участников.`, kk: `Профильде ҰБТ ${profile.ent} көрсетілген; грант конкурсында оның мәні бағдарлама тобына, цикл ережесіне және басқа қатысушыларға байланысты.`, en: `The profile includes UNT ${profile.ent}; its relevance to the state-grant competition depends on the programme group, cycle rules and applicant pool.` }));
  }

  if (profile.olympiadLevel === 'republic' || profile.olympiadLevel === 'international') {
    strengths.push(localized(language, { ru: 'Олимпиадный опыт может быть дополнительным сигналом там, где программа действительно оценивает такие достижения.', kk: 'Олимпиада тәжірибесі бағдарлама мұндай жетістіктерді бағалайтын жағдайда ғана қосымша белгі бола алады.', en: 'Olympiad experience can be an additional signal where a programme explicitly considers such achievements.' }));
  }

  if (profile.hasVolunteeringOrProjects) {
    strengths.push(localized(language, { ru: 'Проекты и волонтёрство могут дать дополнительный контекст, если программа использует целостную оценку заявки.', kk: 'Бағдарлама өтінімді тұтас бағаласа, жобалар мен волонтёрлік қосымша контекст бере алады.', en: 'Projects and volunteering can add context when a programme uses holistic application review.' }));
  }

  if (hasReportedAchievement(profile.sportsAchievementLevel)) {
    strengths.push(localized(language, {
      ru: 'Спортивное достижение можно превратить в подтверждаемую часть портфолио: сохраните диплом, протокол, уровень соревнования и год. Льгота зависит только от правил конкретной программы.',
      kk: 'Спорттық жетістікті расталатын портфолио бөлігіне айналдыруға болады: дипломды, хаттаманы, жарыс деңгейі мен жылын сақтаңыз. Артықшылық нақты бағдарлама ережесіне ғана байланысты.',
      en: 'The sports achievement can become documented portfolio evidence: keep the certificate, result record, competition level and year. Any admission benefit depends on the programme rules.',
    }));
  }

  if (hasReportedAchievement(profile.musicAchievementLevel)) {
    strengths.push(localized(language, {
      ru: 'Музыкальное достижение можно использовать как материал творческого портфолио: зафиксируйте конкурс, результат, год и ссылку на запись. Условия оценки устанавливает программа.',
      kk: 'Музыкалық жетістікті шығармашылық портфолио материалы ретінде қолдануға болады: байқауды, нәтижені, жылды және жазба сілтемесін белгілеңіз. Бағалау шарттарын бағдарлама белгілейді.',
      en: 'The music achievement can support a creative portfolio: record the competition, result, year and a performance link. The programme decides how it is evaluated.',
    }));
  }

  if (strengths.length === 0) {
    strengths.push(localized(language, { ru: 'Базовые параметры профиля заполнены; преимущества для конкретных программ нужно подтверждать их актуальными правилами.', kk: 'Профильдің негізгі параметрлері толтырылған; нақты бағдарламаға артықшылықтарды оның өзекті ережесімен растау қажет.', en: 'The core profile fields are complete; any programme-specific advantage still needs confirmation from current rules.' }));
  }

  // Ограничения и риски
  if (normGpa < 3.0) {
    limitations.push(localized(language, { ru: `Текущий GPA (${profile.gpa.toFixed(2)}/${profile.gpaScale}) требует осторожного подбора программ; вывод о соответствии возможен только после проверки опубликованного порога.`, kk: `Қазіргі GPA (${profile.gpa.toFixed(2)}/${profile.gpaScale}) бағдарламаларды мұқият таңдауды қажет етеді; сәйкестік туралы қорытындыны жарияланған шекті тексергеннен кейін ғана жасауға болады.`, en: `The current GPA (${profile.gpa.toFixed(2)}/${profile.gpaScale}) calls for careful programme selection; eligibility cannot be inferred without a published, source-checked threshold.` }));
  }

  if (!languageTest || languageTest.ieltsEquivalent < 6.0) {
    limitations.push(localized(language, { ru: 'IELTS не указан либо ниже внутреннего ориентира диагностики. Нужный тест и порог проверьте отдельно для каждой зарубежной программы.', kk: 'IELTS көрсетілмеген немесе диагностиканың ішкі бағдарынан төмен. Қажетті тест пен шекті әр шетелдік бағдарламадан бөлек тексеріңіз.', en: 'IELTS is missing or below the diagnostic planning benchmark. Check the accepted test and threshold separately for every international programme.' }));
  }

  if (profile.budget === 'grant_only') {
    limitations.push(localized(language, { ru: 'При нулевом бюджете нужны программы с полным финансированием: государственные гранты или полные стипендии.', kk: 'Нөлдік бюджет кезінде толық қаржыландырылатын бағдарламалар қажет: мемлекеттік гранттар немесе толық шәкіртақылар.', en: 'A zero-tuition budget requires fully funded programmes, state grants or full scholarships.' }));
  }

  if (!profile.hasVolunteeringOrProjects && profile.targetCountries.includes('usa')) {
    limitations.push(localized(language, { ru: 'Для выбранных программ США проверьте, оценивают ли они внеучебную активность и лидерство: это не универсальное требование.', kk: 'АҚШ-тағы таңдалған бағдарламалар сабақтан тыс белсенділік пен көшбасшылықты бағалай ма — тексеріңіз; бұл әмбебап талап емес.', en: 'Check whether the selected US programmes assess extracurricular activity or leadership; this is not a universal requirement.' }));
  }

  if (profile.level === 'grade_11' && (!profile.sat || !languageTest)) {
    limitations.push(localized(language, { ru: 'В 11 классе полезно заранее составить план экзаменов, но конкретные даты определяйте только после проверки дедлайнов выбранных программ.', kk: '11-сыныпта емтихан жоспарын алдын ала құрған дұрыс, ал нақты күндерді таңдалған бағдарламалардың мерзімдерін тексергеннен кейін ғана белгілеңіз.', en: 'In Grade 11, plan exams early, but set specific dates only after checking the selected programmes’ current deadlines.' }));
  }

  if (limitations.length === 0) {
    limitations.push(localized(language, { ru: 'Даже при заполненном профиле требования, финансирование и конкурс нужно проверять отдельно для каждой программы и цикла.', kk: 'Профиль толық болса да, талаптарды, қаржыландыруды және конкурсты әр бағдарлама мен цикл үшін бөлек тексеру қажет.', en: 'Even with a complete profile, requirements, funding and competition must be checked for each programme and cycle.' }));
  }

  const finalReadiness = calculateReadinessScore(profile);

  const selectedFields = profile.fields.map(field => studyFieldLabels[language][field]).join(' / ');
  const goal = localized(language, {
    ru: `Поступление на бакалавриат по направлению «${selectedFields}» в ${profile.targetYear} году с максимальным покрытием расходов через гранты и стипендии.`,
    kk: `${profile.targetYear} жылы «${selectedFields}» бағыты бойынша бакалавриатқа гранттар мен шәкіртақылар арқылы шығындарды барынша жабумен түсу.`,
    en: `Start a bachelor’s degree in ${selectedFields} in ${profile.targetYear}, maximising grant and scholarship coverage.`,
  });

  const topTierUni = recommendations[0]?.university.name || localized(language, { ru: 'целевые университеты', kk: 'мақсатты университеттер', en: 'target universities' });

  const strategy = profile.budget === 'grant_only'
    ? localized(language, {
      ru: `Собрать сбалансированный портфель: амбициозный вариант (например, ${topTierUni}), несколько целевых и запасной вариант. Финансирование, языковые требования и сроки подтвердить по источникам текущего цикла до подачи.`,
      kk: `Теңгерімді портфель құрыңыз: амбициялық нұсқа (мысалы, ${topTierUni}), бірнеше мақсатты және қосалқы нұсқа. Өтінімге дейін қаржыландыруды, тіл талаптарын және мерзімдерді ағымдағы цикл дереккөздерімен растаңыз.`,
      en: `Build a balanced portfolio with a reach option (for example, ${topTierUni}), several target options and a fallback. Verify funding, language requirements and dates from current-cycle sources before applying.`,
    })
    : localized(language, {
      ru: 'Подайте документы в 3–5 программ с разным уровнем риска и опорой на практическое портфолио.',
      kk: 'Тәуекел деңгейі әртүрлі 3–5 бағдарламаға өтінім беріп, практикалық портфолиоға сүйеніңіз.',
      en: 'Apply to 3–5 programmes across different risk levels and support the applications with a practical portfolio.',
    });

  return {
    summary: localized(language, {
      ru: `${profile.name || 'Абитуриент'} рассматривает направление ${selectedFields}. В профиле указан GPA ${profile.gpa.toFixed(2)}/${profile.gpaScale}; соответствие требованиям конкретных программ оценивается только после проверки источников. Старт обучения запланирован на ${profile.targetYear} год.`,
      kk: `${profile.name || 'Талапкер'} ${selectedFields} бағытын қарастырады. Профильде GPA ${profile.gpa.toFixed(2)}/${profile.gpaScale} көрсетілген; нақты бағдарлама талаптарына сәйкестік дереккөз тексерілгеннен кейін ғана бағаланады. Оқу ${profile.targetYear} жылы басталады.`,
      en: `${profile.name || 'The applicant'} is considering ${selectedFields}. The profile records a GPA of ${profile.gpa.toFixed(2)}/${profile.gpaScale}; programme eligibility is assessed only against source-checked requirements. University entry is planned for ${profile.targetYear}.`,
    }),
    strengths,
    limitations,
    educationalGoal: goal,
    readinessScore: finalReadiness,
    recommendedStrategy: strategy
  };
}
