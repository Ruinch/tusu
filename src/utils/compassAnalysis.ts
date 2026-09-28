import {
  assessmentDimensionCopy,
  BIG_FIVE_DIMENSIONS,
  type BigFiveDimension,
  type RiasecDimension,
} from '../data/discoveryAssessments';
import {
  hasLowResponseQuality,
  isBigFiveProfileBalanced,
  isRiasecProfileBalanced,
} from './discoveryInterpretation';
import type { BigFiveProfile, RiasecProfile } from './discoveryScoring';

type Language = 'ru' | 'kk' | 'en';

const bigFiveKeys: Record<BigFiveDimension, string> = {
  openness: 'openness',
  conscientiousness: 'conscientiousness',
  extraversion: 'extraversion',
  agreeableness: 'agreeableness',
  emotionalStability: 'emotionalStability',
};

const copy = {
  ru: {
    missingThinking: 'Big Five не пройден',
    missingCareer: 'RIASEC не пройден',
    lowQuality: 'Качество ответов снижено: выводы нужно считать предварительными и перепроверить повторным прохождением или реальными задачами.',
    lowQualityLabel: 'Результат требует проверки',
    balancedBigFiveLabel: 'Шкалы близки',
    balanced: 'Разброс шкал небольшой, поэтому ведущую пару выделять рано.',
    differentiated: (leaders: string, tied: string) => `Профиль различим: ведущая пара ${leaders}.${tied ? ` Следующая позиция разделена между ${tied}, поэтому искусственная третья буква не назначена.` : ''}`,
    prompt: (thinking: string, career: string, shape: string) => `Сделай расширенный разбор моего профиля TYSU Compass и сопоставь его с вариантами моего текущего учебного маршрута.

Данные самонаблюдения:
Big Five — ${thinking}.
RIASEC — ${career}. ${shape}

Не пересказывай шкалы по очереди и не объявляй все направления одинаково подходящими. Объясняй сочетания показателей: где они усиливают друг друга, где создают напряжение и как это может проявляться в учёбе и работе. Интерес к лидерству не приравнивай к экстраверсии. Доброжелательность не приравнивай к интересу к помогающим профессиям. Отсутствие трёхбуквенного кода не называй балансом, если ведущие шкалы отделяются.

Разбор должен включать: «Портрет в работе», «Как я действую и принимаю решения», «Среда, где я раскрываюсь», «Приоритетные направления из моего маршрута», «Что может утомлять или мешать», «Три учебные пробы», «Итог». В направлениях выбери основной, второй и запасной вариант из переданных TYSU рекомендаций; для каждого укажи почему подходит, что может не совпасть и что проверить. Для каждой пробы укажи задачу, конкретный артефакт, что наблюдать в процессе и какой результат поддержит или ослабит гипотезу. Не выдумывай способности, диагнозы, сроки, требования вузов или вероятность поступления. Один короткий дисклеймер оставь только в конце.`,
  },
  kk: {
    missingThinking: 'Big Five сауалнамасы өтпеген',
    missingCareer: 'RIASEC сауалнамасы өтпеген',
    lowQuality: 'Жауап сапасы төмен: қорытындыны алдын ала деп санап, сауалнаманы қайталау немесе нақты тапсырмалармен тексеру қажет.',
    lowQualityLabel: 'Нәтижені тексеру қажет',
    balancedBigFiveLabel: 'Шкалалар жақын',
    balanced: 'Шкалалар айырмасы аз, сондықтан жетекші жұпты бөлуге әлі ерте.',
    differentiated: (leaders: string, tied: string) => `Профиль ажыратылады: жетекші жұп — ${leaders}.${tied ? ` Келесі орын ${tied} арасында тең бөлінген, сондықтан жасанды үшінші әріп берілмеді.` : ''}`,
    prompt: (thinking: string, career: string, shape: string) => `TYSU Compass профилімді кеңейтілген түрде талдап, қазіргі оқу маршрутымның нұсқаларымен салыстыр.

Өзін-өзі бақылау деректері:
Big Five — ${thinking}.
RIASEC — ${career}. ${shape}

Шкалаларды ретімен қайталама және барлық бағытты бірдей лайық деп көрсетпе. Көрсеткіштердің өзара байланысын түсіндір: қай жерде бірін-бірі күшейтеді, қай жерде қайшылық тудырады және оқу мен жұмыста қалай көрінуі мүмкін. Басшылыққа қызығуды экстраверсиямен теңестірме. Ынтымақтастықты көмектесуші мамандықтарға автоматты қызығумен шатастырма. Үш әріпті код жоқ болса да, жетекші шкалалар бөлінсе, бүкіл профильді теңгерілген деп атама.

Талдау мына бөлімдерді қамтысын: «Жұмыстағы портрет», «Қалай әрекет етемін және шешім қабылдаймын», «Маған қолайлы орта», «Маршрутымдағы басым бағыттар», «Не шаршатуы немесе кедергі келтіруі мүмкін», «Үш оқу сынағы», «Қорытынды». Бағыттарда TYSU ұсынған нұсқалардан негізгі, екінші және қосалқы нұсқаны таңда; әрқайсысына сәйкестік себебін, ықтимал қайшылықты және тексеру жолын жаз. Әр сынақта тапсырма, нақты артефакт, үдерісте бақыланатын белгі және гипотезаны күшейтетін не әлсірететін нәтиже болсын. Қабілет, диагноз, мерзім, ЖОО талабы немесе түсу ықтималдығын ойдан шығарма. Бір қысқа ескертуді тек соңында қалдыр.`,
  },
  en: {
    missingThinking: 'Big Five questionnaire not completed',
    missingCareer: 'RIASEC questionnaire not completed',
    lowQuality: 'Response quality is reduced: treat the findings as provisional and verify them through a retake or real tasks.',
    lowQualityLabel: 'Result needs verification',
    balancedBigFiveLabel: 'Closely grouped scales',
    balanced: 'The score spread is small, so it is too early to name a leading pair.',
    differentiated: (leaders: string, tied: string) => `The profile is differentiated: the leading pair is ${leaders}.${tied ? ` The next position is tied between ${tied}, so no artificial third letter was assigned.` : ''}`,
    prompt: (thinking: string, career: string, shape: string) => `Give me an in-depth TYSU Compass analysis and compare it with the options in my current education route.

Self-report data:
Big Five — ${thinking}.
RIASEC — ${career}. ${shape}

Do not repeat each scale in sequence or present every direction as equally suitable. Explain combinations: where signals reinforce each other, where they create tension, and how that may appear in study and work. Do not equate enterprising interest with extraversion, or cooperation with automatic interest in helping professions. Do not call the whole profile balanced merely because a three-letter code is unavailable when leading scales are separated.

The review must cover: “Working portrait”, “How I act and decide”, “Environment where I work best”, “Priority directions from my route”, “What may drain or hinder me”, “Three learning trials”, and “Bottom line”. From the supplied TYSU route options, choose a primary, second, and reserve direction; for each state why it fits, what may conflict, and what to test. For every trial include the task, a concrete artefact, what to observe while working, and what result would strengthen or weaken the hypothesis. Do not invent abilities, diagnoses, timelines, university requirements, or admission probability. Keep one short caveat only at the end.`,
  },
} as const;

function bigFiveSummary(profile: BigFiveProfile | null, language: Language) {
  if (!profile) return copy[language].missingThinking;
  return BIG_FIVE_DIMENSIONS.map(dimension => (
    `${assessmentDimensionCopy[language].bigFive[dimension].label} ${profile.scores[dimension]}`
  )).join(', ');
}

function riasecSummary(profile: RiasecProfile | null, language: Language) {
  if (!profile) return copy[language].missingCareer;
  return profile.ranking.map(dimension => {
    const dimensionCopy = assessmentDimensionCopy[language].riasec[dimension];
    return `${dimensionCopy.code} · ${dimensionCopy.label} ${profile.scores[dimension]}`;
  }).join(', ');
}

function riasecShape(profile: RiasecProfile | null, language: Language) {
  if (!profile) return copy[language].missingCareer;
  const qualityPrefix = hasLowResponseQuality(profile) ? `${copy[language].lowQuality} ` : '';
  if (isRiasecProfileBalanced(profile)) return `${qualityPrefix}${copy[language].balanced}`;
  const leaders = profile.ranking.slice(0, 2)
    .map(dimension => assessmentDimensionCopy[language].riasec[dimension].code)
    .join('–');
  const third = profile.ranking[2];
  const thirdScore = profile.scores[third];
  const tied = profile.ranking
    .filter((dimension, index) => index >= 2 && profile.scores[dimension] === thirdScore)
    .map(dimension => assessmentDimensionCopy[language].riasec[dimension].code)
    .join('/');
  return `${qualityPrefix}${copy[language].differentiated(leaders, tied.includes('/') ? tied : '')}`;
}

export function getRiasecProfileLabel(profile: RiasecProfile, language: Language) {
  const labels = assessmentDimensionCopy[language].riasec;
  const leaders = profile.ranking.slice(0, 2);
  if (hasLowResponseQuality(profile)) {
    return isRiasecProfileBalanced(profile)
      ? copy[language].lowQualityLabel
      : `${leaders.map(dimension => labels[dimension].code).join('–')} · ${copy[language].lowQualityLabel}`;
  }
  if (isRiasecProfileBalanced(profile)) {
    return language === 'kk' ? 'Теңгерілген профиль' : language === 'en' ? 'Balanced profile' : 'Сбалансированный профиль';
  }
  if (profile.code) return `${profile.code} · ${leaders.map(dimension => labels[dimension].label).join(' + ')}`;
  return `${leaders.map(dimension => labels[dimension].code).join('–')} · ${leaders.map(dimension => labels[dimension].label).join(' + ')}`;
}

export function getBigFiveProfileLabel(profile: BigFiveProfile, language: Language) {
  if (hasLowResponseQuality(profile)) return copy[language].lowQualityLabel;
  if (isBigFiveProfileBalanced(profile)) return copy[language].balancedBigFiveLabel;
  return profile.ranking.slice(0, 2)
    .map(dimension => assessmentDimensionCopy[language].bigFive[dimension].label)
    .join(' + ');
}

export function buildCompassAnalysisPrompt(
  thinking: BigFiveProfile | null,
  career: RiasecProfile | null,
  language: Language,
) {
  return copy[language].prompt(
    bigFiveSummary(thinking, language),
    riasecSummary(career, language),
    riasecShape(career, language),
  ).slice(0, 2_000);
}

export function buildCompassAiSignals(
  thinking: BigFiveProfile | null,
  career: RiasecProfile | null,
  language: Language,
) {
  const personality = thinking
    ? `Big Five self-report scores by unambiguous full key: ${BIG_FIVE_DIMENSIONS.map(dimension => `${bigFiveKeys[dimension]}=${thinking.scores[dimension]}`).join(', ')}. Response quality: straightLine=${thinking.quality.straightLine}, neutralShare=${thinking.quality.neutralShare}. This is not a diagnosis or ability score.`
    : undefined;
  const careerSignal = career
    ? `RIASEC self-report interest scores: ${career.ranking.map((dimension: RiasecDimension) => `${dimension}=${career.scores[dimension]}`).join(', ')}. ${riasecShape(career, language)} This is an interest profile, not an ability score.`
    : undefined;
  return { personality, career: careerSignal };
}
