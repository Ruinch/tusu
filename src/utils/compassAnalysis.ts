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
    prompt: 'Разбери мой сохранённый профиль TYSU Compass: Big Five и модель Голланда RIASEC. Сопоставь сочетания шкал с моим текущим маршрутом, выдели основной, второй и запасной вариант, объясни подходящую рабочую среду и возможные зоны перегрузки. Предложи три конкретные учебные пробы с результатом для проверки. Не трактуй ответы как диагноз, способности или вероятность поступления.',
  },
  kk: {
    missingThinking: 'Big Five сауалнамасы өтпеген',
    missingCareer: 'RIASEC сауалнамасы өтпеген',
    lowQuality: 'Жауап сапасы төмен: қорытындыны алдын ала деп санап, сауалнаманы қайталау немесе нақты тапсырмалармен тексеру қажет.',
    lowQualityLabel: 'Нәтижені тексеру қажет',
    balancedBigFiveLabel: 'Шкалалар жақын',
    balanced: 'Шкалалар айырмасы аз, сондықтан жетекші жұпты бөлуге әлі ерте.',
    differentiated: (leaders: string, tied: string) => `Профиль ажыратылады: жетекші жұп — ${leaders}.${tied ? ` Келесі орын ${tied} арасында тең бөлінген, сондықтан жасанды үшінші әріп берілмеді.` : ''}`,
    prompt: 'Сақталған TYSU Compass профилімді талда: Big Five және Холландтың RIASEC моделі. Шкалалар үйлесімін қазіргі оқу маршрутыммен салыстырып, негізгі, екінші және қосалқы нұсқаны, қолайлы жұмыс ортасын және ықтимал шаршау аймақтарын көрсет. Нәтижесі тексерілетін үш нақты оқу сынағын ұсын. Жауаптарды диагноз, қабілет немесе оқуға түсу ықтималдығы ретінде түсіндірме.',
  },
  en: {
    missingThinking: 'Big Five questionnaire not completed',
    missingCareer: 'RIASEC questionnaire not completed',
    lowQuality: 'Response quality is reduced: treat the findings as provisional and verify them through a retake or real tasks.',
    lowQualityLabel: 'Result needs verification',
    balancedBigFiveLabel: 'Closely grouped scales',
    balanced: 'The score spread is small, so it is too early to name a leading pair.',
    differentiated: (leaders: string, tied: string) => `The profile is differentiated: the leading pair is ${leaders}.${tied ? ` The next position is tied between ${tied}, so no artificial third letter was assigned.` : ''}`,
    prompt: 'Review my saved TYSU Compass profile using Big Five and the Holland RIASEC model. Connect the scale combinations with my current education route, identify a primary, second, and reserve option, and explain a suitable work environment and likely drain points. Give three concrete learning trials with evidence to check. Do not treat the answers as a diagnosis, ability score, or admission probability.',
  },
} as const;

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
  _thinking: BigFiveProfile | null,
  _career: RiasecProfile | null,
  language: Language,
) {
  return copy[language].prompt;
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
