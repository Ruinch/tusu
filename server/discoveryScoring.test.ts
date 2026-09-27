import assert from 'node:assert/strict';
import test from 'node:test';
import { BIG_FIVE_DIMENSIONS, BIG_FIVE_ITEMS, RIASEC_DIMENSIONS, RIASEC_ITEMS } from '../src/data/discoveryAssessments.ts';
import { scoreBigFive, scoreRiasec } from '../src/utils/discoveryScoring.ts';

test('assessment item sets are balanced, unique, and translated', () => {
  assert.equal(BIG_FIVE_ITEMS.length, 30);
  assert.equal(RIASEC_ITEMS.length, 30);
  assert.equal(new Set(BIG_FIVE_ITEMS.map(item => item.id)).size, 30);
  assert.equal(new Set(RIASEC_ITEMS.map(item => item.id)).size, 30);
  BIG_FIVE_DIMENSIONS.forEach(dimension => assert.equal(BIG_FIVE_ITEMS.filter(item => item.dimension === dimension).length, 6));
  RIASEC_DIMENSIONS.forEach(dimension => assert.equal(RIASEC_ITEMS.filter(item => item.dimension === dimension).length, 5));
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
  const allAgree = scoreBigFive(Array(30).fill(4), '2026-09-27T00:00:00.000Z');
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
  const profile = scoreRiasec(Array(30).fill(2), '2026-09-27T00:00:00.000Z');
  assert.equal(profile.code, '');
});

test('scoring rejects incomplete or out-of-range answers', () => {
  assert.throws(() => scoreBigFive([0, 1]));
  assert.throws(() => scoreRiasec(Array(30).fill(5)));
});
