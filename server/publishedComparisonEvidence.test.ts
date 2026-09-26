import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getPublishedComparisonEvidence,
  type PublishedComparisonField,
  type PublishedComparisonFieldName,
  type PublishedComparisonLanguage,
} from '../src/data/publishedComparisonEvidence.ts';

const IDS = ['karaganda-medical', 'west-kazakhstan-medical', 'skma-medicine'] as const;
const LANGUAGES: PublishedComparisonLanguage[] = ['ru', 'kk', 'en'];
const FIELDS: PublishedComparisonFieldName[] = [
  'tuition',
  'funding',
  'livingCost',
  'requirements',
  'deadline',
];

const expectedSources = {
  'karaganda-medical': {
    tuition: 'https://qmu.edu.kz/upload/medialibrary/muk-official/ofitsialnye-dokumenty/platnye-uslugi/2026-2027/%D0%BF%D1%80%D0%B5%D0%B9%D1%81%D0%BA%D1%83%D1%80%D0%B0%D0%BD%D1%82%202026-2027%20%D1%83%D1%87.%20%D0%B3%D0%BE%D0%B4%20%D0%92%D0%9E%20%D0%B8%20%D0%9F%D0%92%D0%9E%20RU.pdf',
    funding: 'https://qmu.edu.kz/ru/postupayushchim/vysshee-obrazovanie/',
    livingCost: 'https://qmu.edu.kz/upload/medialibrary/muk-official/ofitsialnye-dokumenty/platnye-uslugi/2026-2027/obshchezhitie/%D0%9F%D1%80%D0%B5%D0%B9%D1%81%D0%BA%D1%83%D1%80%D0%B0%D0%BD%D1%82%20%D1%86%D0%B5%D0%BD%20%D0%BD%D0%B0%202026-2027%20%D1%83%D1%87%D0%B5%D0%B1%D0%BD%D1%8B%D0%B9%20%D0%B3%D0%BE%D0%B4.pdf',
    requirements: 'https://qmu.edu.kz/ru/postupayushchim/vysshee-obrazovanie/',
    deadline: 'https://qmu.edu.kz/ru/postupayushchim/vysshee-obrazovanie/',
  },
  'west-kazakhstan-medical': {
    tuition: 'https://ospanov.university/priem/pdf/price/price2026-2027_ru.pdf',
    funding: 'https://ospanov.university/priem/bakalavr-ru.html',
    livingCost: 'https://ospanov.university/priem/pdf/price/price_dormitory-26-ru.pdf',
    requirements: 'https://ospanov.university/priem/bakalavr-ru.html',
    deadline: 'https://ospanov.university/priem/bakalavr-ru.html',
  },
  'skma-medicine': {
    tuition: 'https://skma.edu.kz/files/abiturientu/%D0%A2%D0%B0%D1%80%D0%B8%D1%84%20%D0%BD%D0%B0%202025-2026%20%D1%83%D1%87_%D0%B3%D0%BE%D0%B4%20%D0%AE%D0%9A%D0%9C%D0%90.pdf',
    funding: 'https://new.skma.edu.kz/ru/pages/dlya-postupayuschih-bakalavriat',
    livingCost: 'https://skma.edu.kz/files/abiturientu/%D0%A2%D0%B0%D1%80%D0%B8%D1%84%20%D0%BD%D0%B0%202025-2026%20%D1%83%D1%87_%D0%B3%D0%BE%D0%B4%20%D0%AE%D0%9A%D0%9C%D0%90.pdf',
    requirements: 'https://new.skma.edu.kz/ru/pages/dlya-postupayuschih-bakalavriat',
    deadline: 'https://new.skma.edu.kz/ru/pages/dlya-postupayuschih-bakalavriat',
  },
} as const;

test('returns all five published-reference fields in Russian, Kazakh, and English', () => {
  for (const id of IDS) {
    for (const language of LANGUAGES) {
      const evidence = getPublishedComparisonEvidence(id, language);
      assert.ok(evidence, `${id}/${language} must have a published snapshot`);
      assert.equal(evidence.id, id);
      for (const fieldName of FIELDS) {
        const fieldEvidence: PublishedComparisonField = evidence[fieldName];
        assert.equal(fieldEvidence.status, 'web_source');
        assert.equal(fieldEvidence.basis, 'published_reference');
        assert.ok(fieldEvidence.value.length > 10, `${id}/${language}/${fieldName} needs a useful value`);
        assert.ok(Number.isInteger(fieldEvidence.sourceYear));
        assert.match(fieldEvidence.cycleLabel, /\d{4}/u);
        assert.ok(fieldEvidence.sourceTitle.length > 5);
        assert.equal(new URL(fieldEvidence.sourceUrl).protocol, 'https:');
      }
    }
  }
});

test('binds every field to the audited official source URL', () => {
  for (const id of IDS) {
    const evidence = getPublishedComparisonEvidence(id, 'ru');
    assert.ok(evidence);
    for (const fieldName of FIELDS) {
      assert.equal(evidence[fieldName].sourceUrl, expectedSources[id][fieldName]);
    }
  }
});

test('keeps historical publication cycles explicit instead of marking them target-verified', () => {
  const qmu = getPublishedComparisonEvidence('karaganda-medical', 'en');
  const ospanov = getPublishedComparisonEvidence('west-kazakhstan-medical', 'en');
  const skma = getPublishedComparisonEvidence('skma-medicine', 'en');
  assert.ok(qmu && ospanov && skma);

  assert.equal(qmu.tuition.sourceYear, 2026);
  assert.match(qmu.tuition.cycleLabel, /2026–2027/u);
  assert.equal(ospanov.requirements.sourceYear, 2025);
  assert.match(ospanov.requirements.cycleLabel, /2025–2026/u);
  assert.equal(skma.tuition.sourceYear, 2025);
  assert.match(skma.tuition.cycleLabel, /2025–2026/u);
  assert.equal(skma.deadline.sourceYear, 2026);
  assert.doesNotMatch(JSON.stringify([qmu, ospanov, skma]), /target[_ -]?verified/iu);
});

test('preserves localized Unicode values and does not relabel competitive grants as guaranteed scholarships', () => {
  const russian = getPublishedComparisonEvidence('karaganda-medical', 'ru');
  const kazakh = getPublishedComparisonEvidence('west-kazakhstan-medical', 'kk');
  const english = getPublishedComparisonEvidence('skma-medicine', 'en');
  assert.ok(russian && kazakh && english);

  assert.match(russian.tuition.value, /₸/u);
  assert.match(russian.requirements.value, /ЕНТ/u);
  assert.match(kazakh.requirements.value, /ҰБТ/u);
  assert.match(kazakh.livingCost.value, /жатақхан/u);
  assert.match(english.funding.value, /competitive route/u);
  assert.match(russian.funding.value, /не гарантирован/u);
  assert.match(kazakh.funding.value, /кепілдік берілмейді/u);
  assert.match(english.funding.value, /not guaranteed/u);
  for (const evidence of [russian, kazakh, english]) {
    assert.doesNotMatch(
      evidence.funding.value,
      /guaranteed (?:grant|scholarship)|гарантированн(?:ый|ая) (?:грант|стипендия)|кепілдендірілген (?:грант|стипендия)/iu,
    );
  }
});

test('returns null for a university outside the audited snapshot', () => {
  assert.equal(getPublishedComparisonEvidence('unknown-university', 'ru'), null);
});
