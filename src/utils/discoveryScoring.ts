import {
  BIG_FIVE_DIMENSIONS,
  BIG_FIVE_ITEMS,
  RIASEC_DIMENSIONS,
  RIASEC_ITEMS,
  type AssessmentItem,
  type BigFiveDimension,
  type RiasecDimension,
} from '../data/discoveryAssessments.ts';

export type AssessmentQuality = {
  answered: number;
  straightLine: boolean;
  responseSpread: number;
  neutralShare: number;
};

export type BigFiveProfile = {
  version: 4;
  instrument: 'tysu-big-five-40';
  itemSetVersion: '2026-09-expanded';
  completedAt: string;
  scores: Record<BigFiveDimension, number>;
  ranking: BigFiveDimension[];
  quality: AssessmentQuality;
};

export type RiasecProfile = {
  version: 4;
  instrument: 'tysu-riasec-42';
  itemSetVersion: '2026-09-expanded';
  completedAt: string;
  scores: Record<RiasecDimension, number>;
  ranking: RiasecDimension[];
  code: string;
  quality: AssessmentQuality;
};

function scoreItems<D extends string>(
  items: AssessmentItem<D>[],
  dimensions: D[],
  answers: number[],
) {
  if (answers.length !== items.length || answers.some(answer => !Number.isInteger(answer) || answer < 0 || answer > 4)) {
    throw new Error('Assessment answers must contain one 0–4 value for every item.');
  }

  const totals = Object.fromEntries(dimensions.map(dimension => [dimension, 0])) as Record<D, number>;
  const counts = Object.fromEntries(dimensions.map(dimension => [dimension, 0])) as Record<D, number>;
  items.forEach((item, index) => {
    totals[item.dimension] += item.reverse ? 4 - answers[index] : answers[index];
    counts[item.dimension] += 1;
  });

  const scores = Object.fromEntries(dimensions.map(dimension => [
    dimension,
    Math.round((totals[dimension] / (counts[dimension] * 4)) * 100),
  ])) as Record<D, number>;
  const ranking = [...dimensions].sort((a, b) => scores[b] - scores[a] || dimensions.indexOf(a) - dimensions.indexOf(b));
  const distinctAnswers = new Set(answers);

  return {
    scores,
    ranking,
    quality: {
      answered: answers.length,
      straightLine: distinctAnswers.size === 1,
      responseSpread: Math.max(...answers) - Math.min(...answers),
      neutralShare: Math.round((answers.filter(answer => answer === 2).length / answers.length) * 100),
    },
  };
}

export function scoreBigFive(answers: number[], completedAt = new Date().toISOString()): BigFiveProfile {
  return {
    version: 4,
    instrument: 'tysu-big-five-40',
    itemSetVersion: '2026-09-expanded',
    completedAt,
    ...scoreItems(BIG_FIVE_ITEMS, BIG_FIVE_DIMENSIONS, answers),
  };
}

export function scoreRiasec(answers: number[], completedAt = new Date().toISOString()): RiasecProfile {
  const scored = scoreItems(RIASEC_ITEMS, RIASEC_DIMENSIONS, answers);
  const topThree = scored.ranking.slice(0, 3);
  const topScores = topThree.map(dimension => scored.scores[dimension]);
  const hasUnambiguousCode = new Set(topScores).size === topScores.length
    && scored.scores[topThree[2]] > scored.scores[scored.ranking[3]];
  return {
    version: 4,
    instrument: 'tysu-riasec-42',
    itemSetVersion: '2026-09-expanded',
    completedAt,
    ...scored,
    code: hasUnambiguousCode
      ? topThree.map(dimension => ({ realistic: 'R', investigative: 'I', artistic: 'A', social: 'S', enterprising: 'E', conventional: 'C' })[dimension]).join('')
      : '',
  };
}
