import type { UniversityProgram } from '../types/index';

export type UniversityFocusEntry = Pick<UniversityProgram, 'id' | 'name' | 'nativeName'>;
export type UniversityFocusDetection =
  | { kind: 'none' }
  | { kind: 'ambiguous' }
  | { kind: 'matched'; id: string };

type AliasKind = 'name' | 'acronym';
type UniversityAlias = { kind: AliasKind; value: string };

const CONNECTOR_WORDS = new Set([
  'a', 'and', 'at', 'de', 'der', 'des', 'die', 'du', 'et', 'for', 'la', 'le', 'of', 'the',
  'атындағы', 'және', 'им', 'имени', 'мен',
]);
const INSTITUTION_WORDS = new Set([
  'academy', 'college', 'institute', 'school', 'university',
  'академия', 'институт', 'колледж', 'университет', 'университеті',
]);
const CYRILLIC_TO_LATIN: Readonly<Record<string, string>> = {
  а: 'a', ә: 'a', б: 'b', в: 'v', г: 'g', ғ: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh',
  з: 'z', и: 'i', й: 'i', к: 'k', қ: 'q', л: 'l', м: 'm', н: 'n', ң: 'n', о: 'o',
  ө: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ұ: 'u', ү: 'u', ф: 'f', х: 'h',
  һ: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'y', і: 'i', ь: '', э: 'e',
  ю: 'yu', я: 'ya',
};

function words(value: string) {
  return value.match(/[\p{L}\p{N}]+/gu) ?? [];
}

function normalize(value: string) {
  return words(value.normalize('NFKD').replace(/\p{M}/gu, ''))
    .join(' ')
    .toLowerCase();
}

function withoutParentheticals(value: string) {
  return value.replace(/\([^)]*\)/gu, ' ');
}

function latinize(value: string) {
  return Array.from(value, character => CYRILLIC_TO_LATIN[character] ?? character).join('');
}

function phraseOccurs(haystack: string, needle: string) {
  return needle.length > 0 && ` ${haystack} `.includes(` ${needle} `);
}

function isUppercaseToken(value: string) {
  const letters = value.replace(/[^\p{L}]/gu, '');
  return letters.length > 0
    && letters === letters.toUpperCase()
    && letters !== letters.toLowerCase();
}

function generatedAcronym(value: string) {
  const significantWords = words(withoutParentheticals(value)).filter(word => {
    const normalized = normalize(word);
    return normalized && !CONNECTOR_WORDS.has(normalized) && !/^\d+$/u.test(normalized);
  });
  if (significantWords.length < 2) return '';
  return significantWords.map(word => (
    isUppercaseToken(word) && Array.from(word).length <= 4
      ? word
      : Array.from(word)[0]
  )).join('');
}

function aliasesFor(university: UniversityFocusEntry) {
  const aliases = new Map<string, UniversityAlias>();
  const add = (value: string, kind: AliasKind, allowTwoCharacters = false) => {
    const normalized = normalize(value);
    const compactLength = Array.from(normalized.replace(/\s/gu, '')).length;
    if (!normalized || compactLength < (allowTwoCharacters ? 2 : 3)) return;
    const existing = aliases.get(normalized);
    if (!existing || (existing.kind === 'acronym' && kind === 'name')) {
      aliases.set(normalized, { kind, value: normalized });
    }
  };

  for (const source of [university.name, university.nativeName]) {
    const base = withoutParentheticals(source);
    add(source, 'name');
    add(base, 'name');

    for (const match of source.matchAll(/\(([^)]+)\)/gu)) {
      add(match[1], 'acronym', true);
    }

    add(generatedAcronym(base), 'acronym', true);

    const core = words(base)
      .map(normalize)
      .filter(word => word && !CONNECTOR_WORDS.has(word) && !INSTITUTION_WORDS.has(word));
    if (core.length >= 2 || (core.length === 1 && Array.from(core[0]).length >= 5)) {
      add(core.join(' '), 'name');
    }

    for (const token of words(source)) {
      if (Array.from(token).length >= 3 && isUppercaseToken(token)) add(token, 'acronym');
    }
  }

  return [...aliases.values()];
}

export function detectUniversityFocus(
  question: string,
  universities: readonly UniversityFocusEntry[],
  preferredIds: readonly string[] = [],
): UniversityFocusDetection {
  const normalizedQuestion = normalize(question);
  if (!normalizedQuestion) return { kind: 'none' };
  const latinizedQuestion = latinize(normalizedQuestion);
  const uppercaseShortTokens = new Set(
    words(question)
      .filter(token => Array.from(token).length === 2 && isUppercaseToken(token))
      .map(normalize),
  );
  const preferredOrder = new Map(preferredIds.map((id, index) => [id, index]));
  const matches = new Map<string, UniversityFocusEntry[]>();

  for (const university of universities) {
    const matched = aliasesFor(university).some(alias => {
      if (alias.kind === 'acronym' && Array.from(alias.value).length === 2) {
        return uppercaseShortTokens.has(alias.value);
      }
      if (phraseOccurs(normalizedQuestion, alias.value)) return true;
      return alias.kind === 'acronym'
        && phraseOccurs(latinizedQuestion, latinize(alias.value));
    });
    if (!matched) continue;

    const institutionKey = normalize(withoutParentheticals(university.name));
    const group = matches.get(institutionKey) ?? [];
    group.push(university);
    matches.set(institutionKey, group);
  }

  // One focus id cannot safely represent a question that names two different
  // institutions. Leave it unset and let the normal multi-university context
  // handle that request.
  if (matches.size === 0) return { kind: 'none' };
  if (matches.size > 1) return { kind: 'ambiguous' };

  const candidates = [...matches.values()][0];
  const match = [...candidates].sort((left, right) => {
    const leftOrder = preferredOrder.get(left.id);
    const rightOrder = preferredOrder.get(right.id);
    if (leftOrder === undefined && rightOrder === undefined) return 0;
    if (leftOrder === undefined) return 1;
    if (rightOrder === undefined) return -1;
    return leftOrder - rightOrder;
  })[0];
  return match ? { kind: 'matched', id: match.id } : { kind: 'none' };
}

/**
 * Resolves the focus for the next turn. Elliptical follow-ups keep the prior
 * catalogue id, while a question naming multiple institutions clears it.
 */
export function resolveUniversityFocusId(
  detection: UniversityFocusDetection,
  previousFocusId?: string,
) {
  if (detection.kind === 'matched') return detection.id;
  if (detection.kind === 'none') return previousFocusId;
  return undefined;
}

/**
 * Backwards-compatible one-turn lookup. The returned id always exists in the
 * supplied catalogue. It is merely a client hint: the server must still
 * rebuild all institution facts from its own copy of that catalogue.
 */
export function detectUniversityFocusId(
  question: string,
  universities: readonly UniversityFocusEntry[],
  preferredIds: readonly string[] = [],
) {
  const detection = detectUniversityFocus(question, universities, preferredIds);
  return detection.kind === 'matched' ? detection.id : undefined;
}
