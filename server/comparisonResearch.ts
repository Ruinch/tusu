export const COMPARISON_RESEARCH_FORMAT = {
  type: 'json_schema',
  name: 'comparison_research',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['universities'],
    properties: {
      universities: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['id', 'tuition', 'funding', 'livingCost', 'requirements', 'deadline'],
          properties: {
            id: { type: 'string' },
            tuition: { $ref: '#/$defs/field' },
            funding: { $ref: '#/$defs/field' },
            livingCost: { $ref: '#/$defs/field' },
            requirements: { $ref: '#/$defs/field' },
            deadline: { $ref: '#/$defs/field' },
          },
        },
      },
    },
    $defs: {
      field: {
        type: 'object',
        additionalProperties: false,
        required: ['basis', 'value', 'sourceUrl', 'sourceYear'],
        properties: {
          basis: { type: 'string', enum: ['web_source', 'forecast', 'unknown'] },
          value: { type: 'string' },
          sourceUrl: {
            anyOf: [
              { type: 'string' },
              { type: 'null' },
            ],
          },
          sourceYear: {
            anyOf: [
              { type: 'integer' },
              { type: 'null' },
            ],
          },
        },
      },
    },
  },
} as const;

export type ComparisonResearchBasis = 'web_source' | 'forecast' | 'unknown';
export type ComparisonResearchFieldName =
  | 'tuition'
  | 'funding'
  | 'livingCost'
  | 'requirements'
  | 'deadline';

export type ComparisonResearchField = {
  basis: ComparisonResearchBasis;
  value: string;
  sourceUrl?: string;
  sourceTitle?: string;
  sourceYear?: number;
};

export type ComparisonResearchUniversity = {
  id: string;
  tuition: ComparisonResearchField;
  funding: ComparisonResearchField;
  livingCost: ComparisonResearchField;
  requirements: ComparisonResearchField;
  deadline: ComparisonResearchField;
};

export type WebResearchSource = {
  title: string;
  url: string;
};

const FIELD_NAMES: ComparisonResearchFieldName[] = [
  'tuition',
  'funding',
  'livingCost',
  'requirements',
  'deadline',
];

function cleanText(value: unknown, maxChars: number) {
  if (typeof value !== 'string') return '';
  return Array.from(value, character => {
    const code = character.charCodeAt(0);
    return code <= 8 || code === 11 || code === 12 || (code >= 14 && code <= 31) || code === 127
      ? ' '
      : character;
  }).join('')
    .replace(/\s+/gu, ' ')
    .trim()
    .slice(0, maxChars);
}

function safeHttpsUrl(value: unknown) {
  if (typeof value !== 'string') return '';
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) return '';
    url.hash = '';
    return url.href;
  } catch {
    return '';
  }
}

function canonicalUrl(value: unknown) {
  const safe = safeHttpsUrl(value);
  if (!safe) return '';
  const url = new URL(safe);
  for (const key of [...url.searchParams.keys()]) {
    if (/^(?:utm_|gclid|fbclid)/iu.test(key)) url.searchParams.delete(key);
  }
  const normalizedPath = url.pathname.length > 1 ? url.pathname.replace(/\/+$/u, '') : url.pathname;
  return `${url.origin}${normalizedPath}${url.search}`;
}

/** Reads only URLs returned by the provider's web-search tool or citation metadata. */
export function extractWebResearchSources(data: unknown): WebResearchSource[] {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return [];
  const output = (data as { output?: unknown }).output;
  if (!Array.isArray(output)) return [];
  const candidates: Array<{ title?: unknown; url?: unknown }> = [];
  for (const item of output) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const action = (item as { action?: unknown }).action;
    if (action && typeof action === 'object' && !Array.isArray(action)) {
      const sources = (action as { sources?: unknown }).sources;
      if (Array.isArray(sources)) {
        for (const source of sources) {
          if (source && typeof source === 'object' && !Array.isArray(source)) {
            candidates.push(source as { title?: unknown; url?: unknown });
          }
        }
      }
    }
    const content = (item as { content?: unknown }).content;
    if (!Array.isArray(content)) continue;
    for (const part of content) {
      if (!part || typeof part !== 'object' || Array.isArray(part)) continue;
      const annotations = (part as { annotations?: unknown }).annotations;
      if (!Array.isArray(annotations)) continue;
      for (const annotation of annotations) {
        if (annotation && typeof annotation === 'object' && !Array.isArray(annotation)) {
          candidates.push(annotation as { title?: unknown; url?: unknown });
        }
      }
    }
  }

  const results: WebResearchSource[] = [];
  const seen = new Set<string>();
  for (const candidate of candidates) {
    const url = safeHttpsUrl(candidate.url);
    const canonical = canonicalUrl(url);
    if (!url || !canonical || seen.has(canonical)) continue;
    const title = cleanText(candidate.title, 160) || new URL(url).hostname;
    results.push({ title, url });
    seen.add(canonical);
    if (results.length >= 32) break;
  }
  return results;
}

function parsedYear(value: unknown, targetYear: number) {
  const currentYear = new Date().getUTCFullYear();
  return Number.isInteger(value)
    && Number(value) >= 2000
    && Number(value) <= Math.min(2045, Math.max(currentYear + 1, targetYear))
    ? Number(value)
    : undefined;
}

function parseField(
  value: unknown,
  providerSources: Map<string, WebResearchSource>,
  targetYear: number,
): ComparisonResearchField | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  if (raw.basis !== 'web_source' && raw.basis !== 'forecast' && raw.basis !== 'unknown') return null;
  const text = cleanText(raw.value, 240);
  if (!text || /https?:\/\//iu.test(text)) return null;
  const sourceYear = parsedYear(raw.sourceYear, targetYear);

  if (raw.basis === 'web_source') {
    const matched = providerSources.get(canonicalUrl(raw.sourceUrl));
    if (matched) {
      return {
        basis: 'web_source',
        value: text,
        sourceUrl: matched.url,
        sourceTitle: matched.title,
        ...(sourceYear ? { sourceYear } : {}),
      };
    }
    // A URL written only by the model is not evidence. Keep the useful value,
    // but visibly downgrade it to a forecast and remove the untrusted link.
    return { basis: 'forecast', value: text };
  }

  return {
    basis: raw.basis,
    value: text,
  };
}

export function validateComparisonResearch(
  rawText: string,
  allowedIds: readonly string[],
  targetYear: number,
  sources: readonly WebResearchSource[],
): ComparisonResearchUniversity[] | null {
  let parsed: unknown;
  try { parsed = JSON.parse(rawText); } catch { return null; }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const universities = (parsed as { universities?: unknown }).universities;
  if (!Array.isArray(universities) || universities.length > 8) return null;

  const allowed = new Set(allowedIds.slice(0, 8));
  const providerSources = new Map(sources.map(source => [canonicalUrl(source.url), source]));
  const seen = new Set<string>();
  const result: ComparisonResearchUniversity[] = [];
  for (const item of universities) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
    const raw = item as Record<string, unknown>;
    if (typeof raw.id !== 'string' || !allowed.has(raw.id) || seen.has(raw.id)) return null;
    const fields = Object.fromEntries(FIELD_NAMES.map(name => [
      name,
      parseField(raw[name], providerSources, targetYear),
    ])) as Record<ComparisonResearchFieldName, ComparisonResearchField | null>;
    if (FIELD_NAMES.some(name => !fields[name])) return null;
    result.push({
      id: raw.id,
      tuition: fields.tuition as ComparisonResearchField,
      funding: fields.funding as ComparisonResearchField,
      livingCost: fields.livingCost as ComparisonResearchField,
      requirements: fields.requirements as ComparisonResearchField,
      deadline: fields.deadline as ComparisonResearchField,
    });
    seen.add(raw.id);
  }
  return result;
}
