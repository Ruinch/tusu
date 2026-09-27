import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';
import { BIG_FIVE_DIMENSIONS, BIG_FIVE_ITEMS, RIASEC_DIMENSIONS, RIASEC_ITEMS } from '../src/data/discoveryAssessments.ts';
import { scoreBigFive, scoreRiasec, type BigFiveProfile } from '../src/utils/discoveryScoring.ts';

register(`data:text/javascript,${encodeURIComponent(`
import { access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('.') && !specifier.match(/\\.[a-z]+$/i) && context.parentURL?.startsWith('file:')) {
    const candidate = new URL(specifier + '.ts', context.parentURL);
    try {
      await access(fileURLToPath(candidate));
      return { url: candidate.href, shortCircuit: true };
    } catch {}
  }
  return nextResolve(specifier, context);
}`)}`, import.meta.url);

const { readRiasecProfile } = await import('../src/utils/discoveryProfile.ts');
const { buildBigFiveInsights, buildCombinedInsights, buildRiasecInsights } = await import('../src/utils/discoveryInterpretation.ts');

test('assessment item sets are balanced, unique, and translated', () => {
  assert.equal(BIG_FIVE_ITEMS.length, 40);
  assert.equal(RIASEC_ITEMS.length, 42);
  assert.equal(new Set(BIG_FIVE_ITEMS.map(item => item.id)).size, 40);
  assert.equal(new Set(RIASEC_ITEMS.map(item => item.id)).size, 42);
  BIG_FIVE_DIMENSIONS.forEach(dimension => assert.equal(BIG_FIVE_ITEMS.filter(item => item.dimension === dimension).length, 8));
  RIASEC_DIMENSIONS.forEach(dimension => assert.equal(RIASEC_ITEMS.filter(item => item.dimension === dimension).length, 7));
  [...BIG_FIVE_ITEMS, ...RIASEC_ITEMS].forEach(item => {
    assert.ok(item.prompt.ru.trim());
    assert.ok(item.prompt.kk.trim());
    assert.ok(item.prompt.en.trim());
  });
  BIG_FIVE_DIMENSIONS.forEach(dimension => {
    const items = BIG_FIVE_ITEMS.filter(item => item.dimension === dimension);
    assert.ok(items.some(item => item.reverse));
    assert.ok(items.some(item => !item.reverse));
  });
});

test('Big Five scoring applies reverse keys and keeps stable ties', () => {
  const allAgree = scoreBigFive(Array(40).fill(4), '2026-09-27T00:00:00.000Z');
  BIG_FIVE_DIMENSIONS.forEach(dimension => assert.equal(allAgree.scores[dimension], 50));
  assert.deepEqual(allAgree.ranking, BIG_FIVE_DIMENSIONS);
  assert.equal(allAgree.quality.straightLine, true);
});

test('RIASEC scoring produces a stable three-letter code', () => {
  const valueByDimension = { realistic: 0, investigative: 4, artistic: 3, social: 2, enterprising: 1, conventional: 0 } as const;
  const answers = RIASEC_ITEMS.map(item => valueByDimension[item.dimension]);
  const profile = scoreRiasec(answers, '2026-09-27T00:00:00.000Z');
  assert.equal(profile.scores.investigative, 100);
  assert.equal(profile.scores.artistic, 75);
  assert.equal(profile.code, 'IAS');
});

test('RIASEC scoring does not invent a code from tied neutral answers', () => {
  const profile = scoreRiasec(Array(42).fill(2), '2026-09-27T00:00:00.000Z');
  assert.equal(profile.code, '');
});

test('neutral profiles do not invent leading or weakest traits', () => {
  const thinking = scoreBigFive(Array(40).fill(2), '2026-09-27T00:00:00.000Z');
  const career = scoreRiasec(Array(42).fill(2), '2026-09-27T00:00:00.000Z');
  const thinkingText = buildBigFiveInsights(thinking, 'ru').map(item => item.text).join(' ');
  const careerText = buildRiasecInsights(career, 'ru').map(item => item.text).join(' ');
  const combinedText = buildCombinedInsights(thinking, career, 'ru').map(item => item.text).join(' ');

  assert.doesNotMatch(thinkingText, /Сильнее всего/u);
  assert.match(thinkingText, /выделять лидирующую черту рано/u);
  assert.doesNotMatch(careerText, /Практико-технический|Организационный/u);
  assert.match(careerText, /называть один кластер ведущим пока нельзя/u);
  assert.doesNotMatch(combinedText, /Практико-технический|Открытость новому/u);
});

test('Big Five interpretation frames a low score as less frequent, not as a strength', () => {
  const neutral = scoreBigFive(Array(40).fill(2), '2026-09-27T00:00:00.000Z');
  const profile: BigFiveProfile = {
    ...neutral,
    scores: { openness: 72, conscientiousness: 68, agreeableness: 55, emotionalStability: 45, extraversion: 0 },
    ranking: ['openness', 'conscientiousness', 'agreeableness', 'emotionalStability', 'extraversion'],
    quality: { answered: 40, straightLine: false, responseSpread: 4, neutralShare: 10 },
  };
  const text = buildBigFiveInsights(profile, 'ru').map(item => item.text).join(' ');
  assert.match(text, /Социальная активность: 0\/100/u);
  assert.match(text, /Такой способ проявляется реже/u);
  assert.match(text, /нельзя уверенно считать/u);
});

test('saved balanced RIASEC results remain readable after the last question', () => {
  const values = new Map<string, string>();
  const previousStorage = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    },
  });
  try {
    const profile = scoreRiasec(Array(42).fill(2), '2026-09-27T00:00:00.000Z');
    localStorage.setItem('tysu_riasec_profile_v4', JSON.stringify(profile));
    assert.deepEqual(readRiasecProfile(), profile);
  } finally {
    if (previousStorage) Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: previousStorage });
    else delete (globalThis as { localStorage?: Storage }).localStorage;
  }
});

test('scoring rejects incomplete or out-of-range answers', () => {
  assert.throws(() => scoreBigFive([0, 1]));
  assert.throws(() => scoreRiasec(Array(42).fill(5)));
});
