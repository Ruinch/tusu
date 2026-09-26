import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';

const sourceResolver = `
import { access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('.') && specifier.endsWith('.js') && context.parentURL?.startsWith('file:')) {
    const candidate = new URL(specifier.slice(0, -3) + '.ts', context.parentURL);
    try {
      await access(fileURLToPath(candidate));
      return { url: candidate.href, shortCircuit: true };
    } catch {}
  }
  return nextResolve(specifier, context);
}`;
register(`data:text/javascript,${encodeURIComponent(sourceResolver)}`, import.meta.url);

const {
  COMPARISON_RESEARCH_CACHE_TTL_MS,
  buildComparisonResearchCacheKey,
  readComparisonResearchCache,
  validateComparisonResearchCacheData,
  writeComparisonResearchCache,
} = await import('../src/utils/comparisonResearchCache.ts');
type CachedComparisonResearchUniversity = import('../src/utils/comparisonResearchCache.ts').CachedComparisonResearchUniversity;

class MemoryStorage {
  readonly values = new Map<string, string>();
  readonly removed: string[] = [];

  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
  removeItem(key: string) { this.removed.push(key); this.values.delete(key); }
  clear() { this.values.clear(); }
  key(index: number) { return [...this.values.keys()][index] ?? null; }
  get length() { return this.values.size; }
}

function withStorage<T>(storage: unknown, callback: () => T) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: storage,
  });
  try {
    return callback();
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete (globalThis as { localStorage?: unknown }).localStorage;
  }
}

const unknownField = { basis: 'unknown' as const, value: 'Check the current programme page.' };
const validData: CachedComparisonResearchUniversity[] = [{
  id: 'example-med',
  tuition: {
    basis: 'web_source',
    value: '2,400 USD per year for the latest published cycle',
    sourceUrl: 'https://example.edu/admissions/tuition',
    sourceTitle: 'Official tuition page',
    sourceYear: 2026,
  },
  funding: { basis: 'forecast', value: 'Competitive funding may be available.' },
  livingCost: unknownField,
  requirements: { basis: 'forecast', value: 'Use 75–85 UNT only as a planning range.' },
  deadline: { basis: 'unknown', value: 'The target-cycle deadline is not published.' },
}];

test('builds a canonical public key from language, year and safe programme ids', () => {
  assert.equal(
    buildComparisonResearchCacheKey('ru', 2029, ['zeta-program', 'alpha-program']),
    'ru:2029:alpha-program,zeta-program',
  );
  assert.equal(buildComparisonResearchCacheKey('de' as 'en', 2029, ['example-med']), null);
  assert.equal(buildComparisonResearchCacheKey('en', 2029, ['unsafe profile@example.com']), null);
  assert.equal(buildComparisonResearchCacheKey('kk', 2029, Array.from({ length: 9 }, (_, i) => `p-${i}`)), null);
});

test('strictly validates all five fields and returns a detached safe value', () => {
  const validated = validateComparisonResearchCacheData(validData);

  assert.deepEqual(validated, validData);
  assert.notEqual(validated, validData);
  assert.notEqual(validated?.[0], validData[0]);
  assert.equal(validateComparisonResearchCacheData([{ ...validData[0], deadline: undefined }]), null);
  assert.equal(validateComparisonResearchCacheData([{ ...validData[0], extra: true }]), null);
  assert.equal(validateComparisonResearchCacheData([]), null);
});

test('rejects unsafe ids, duplicates, bases and non-plain or oversized values', () => {
  assert.equal(validateComparisonResearchCacheData([{ ...validData[0], id: '../profile' }]), null);
  assert.equal(validateComparisonResearchCacheData([validData[0], validData[0]]), null);
  assert.equal(validateComparisonResearchCacheData([{
    ...validData[0],
    funding: { basis: 'memory', value: 'Invented' },
  }]), null);
  assert.equal(validateComparisonResearchCacheData([{
    ...validData[0],
    funding: { basis: 'forecast', value: 'x'.repeat(241) },
  }]), null);
  assert.equal(validateComparisonResearchCacheData([{
    ...validData[0],
    funding: { basis: 'forecast', value: '<b>full scholarship</b>' },
  }]), null);
});

test('accepts only complete HTTPS citation metadata without credentials', () => {
  assert.equal(validateComparisonResearchCacheData([{
    ...validData[0],
    tuition: { ...validData[0].tuition, sourceUrl: 'http://example.edu/tuition' },
  }]), null);
  assert.equal(validateComparisonResearchCacheData([{
    ...validData[0],
    tuition: { ...validData[0].tuition, sourceUrl: 'https://user:secret@example.edu/tuition' },
  }]), null);
  assert.equal(validateComparisonResearchCacheData([{
    ...validData[0],
    tuition: { ...validData[0].tuition, sourceTitle: 'x'.repeat(161) },
  }]), null);
  assert.equal(validateComparisonResearchCacheData([{
    ...validData[0],
    tuition: { ...validData[0].tuition, sourceYear: 1999 },
  }]), null);
  assert.equal(validateComparisonResearchCacheData([{
    ...validData[0],
    funding: { basis: 'forecast', value: 'Possible route', sourceUrl: 'https://example.edu/' },
  }]), null);
});

test('round-trips a valid entry with namespace, version and seven-day TTL', () => {
  const storage = new MemoryStorage();
  const now = Date.UTC(2026, 8, 26);
  const key = buildComparisonResearchCacheKey('en', 2029, ['example-med']);
  assert.ok(key);

  withStorage(storage, () => {
    assert.equal(writeComparisonResearchCache(key, validData, now), true);
    assert.equal(storage.length, 1);
    const storedKey = storage.key(0);
    assert.match(storedKey ?? '', /^tysu:comparison-research:v1:/u);
    const envelope = JSON.parse(storage.getItem(storedKey ?? '') ?? '{}') as Record<string, unknown>;
    assert.equal(envelope.version, 1);
    assert.equal(envelope.expiresAt, now + COMPARISON_RESEARCH_CACHE_TTL_MS);
    assert.deepEqual(readComparisonResearchCache(key, now + 1), validData);
  });
});

test('removes expired and corrupt records without throwing', () => {
  const storage = new MemoryStorage();
  const now = Date.UTC(2026, 8, 26);
  const key = buildComparisonResearchCacheKey('en', 2029, ['example-med']);
  assert.ok(key);

  withStorage(storage, () => {
    assert.equal(writeComparisonResearchCache(key, validData, now), true);
    assert.equal(readComparisonResearchCache(key, now + COMPARISON_RESEARCH_CACHE_TTL_MS), null);
    assert.equal(storage.length, 0);
    assert.equal(storage.removed.length, 1);

    assert.equal(writeComparisonResearchCache(key, validData, now), true);
    const storedKey = storage.key(0);
    storage.setItem(storedKey ?? '', '{broken json');
    assert.equal(readComparisonResearchCache(key, now + 1), null);
    assert.equal(storage.length, 0);
    assert.equal(storage.removed.length, 2);
  });
});

test('treats missing or blocked localStorage as a cache miss', () => {
  const key = buildComparisonResearchCacheKey('en', 2029, ['example-med']);
  assert.ok(key);

  assert.doesNotThrow(() => readComparisonResearchCache(key, 1));
  assert.equal(readComparisonResearchCache(key, 1), null);
  assert.equal(writeComparisonResearchCache(key, validData, 1), false);

  const blocked = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('blocked'); },
    removeItem() { throw new Error('blocked'); },
  };
  withStorage(blocked, () => {
    assert.equal(readComparisonResearchCache(key, 1), null);
    assert.equal(writeComparisonResearchCache(key, validData, 1), false);
  });
});

test('does not mix cache data across a different public id set', () => {
  const storage = new MemoryStorage();
  const now = Date.UTC(2026, 8, 26);
  const wrongKey = buildComparisonResearchCacheKey('en', 2029, ['another-program']);
  assert.ok(wrongKey);

  withStorage(storage, () => {
    assert.equal(writeComparisonResearchCache(wrongKey, validData, now), false);
    assert.equal(storage.length, 0);
  });
});
