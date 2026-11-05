import { createHash, createHmac } from 'node:crypto';
import type {
  AppLanguage,
  ChatMessage,
  ChachAction,
  OfficialSource,
  SafeContext,
} from './chachPayload.js';

type Environment = Readonly<Record<string, string | undefined>>;

type AtlasInstitution = {
  ror_id?: unknown;
  name?: unknown;
  city?: unknown;
  country?: unknown;
  country_name?: unknown;
  official_website?: unknown;
};

type AtlasSuggestionResponse = {
  results?: unknown;
};

type AtlasAnswerResponse = {
  answer?: unknown;
  found?: unknown;
  sources?: unknown;
};

type RecommendationCandidate = {
  id: string;
  name: string;
  aliases: string[];
  order: number;
};

type GroundedSource = OfficialSource & {
  atlasRag?: boolean;
};

const ATLAS_TOTAL_BUDGET_MS = 3_200;
const ATLAS_FETCH_BUDGET_MS = 1_700;
const MAX_ATLAS_RESPONSE_BYTES = 64 * 1024;
const MAX_INSTITUTIONS = 2;
const MAX_ATLAS_SOURCES = 4;
const MAX_TOTAL_SOURCES = 12;
const ROR_ID = /^[0-9a-z]{9}$/;

function internalAtlasAuthHeader(
  environment: Environment,
  userId: string,
) {
  const secret = environment.TYSU_ATLAS_INTERNAL_TOKEN?.trim()
    || environment.OPENAI_API_KEY?.trim()
    || '';
  if (!secret || !userId) return '';
  const timestamp = Math.floor(Date.now() / 1_000).toString();
  const bucket = createHash('sha256').update(userId).digest('hex').slice(0, 32);
  const payload = `v1:${timestamp}:${bucket}`;
  const signature = createHmac('sha256', secret).update(payload).digest('hex');
  return `${payload}:${signature}`;
}

const registryCopy: Record<AppLanguage, {
  title: string;
  location: string;
  website: string;
}> = {
  ru: {
    title: 'реестр ROR',
    location: 'Местоположение по данным ROR',
    website: 'Сайт, указанный в реестре ROR',
  },
  kk: {
    title: 'ROR тізілімі',
    location: 'ROR тізіліміндегі орналасқан жері',
    website: 'ROR тізілімінде көрсетілген сайт',
  },
  en: {
    title: 'ROR registry',
    location: 'Location recorded by ROR',
    website: 'Website listed by ROR',
  },
};

const diagnosticQuestions: Record<AppLanguage, string> = {
  ru: 'Какие проверенные сведения есть о расположении, кампусе, общежитиях и студенческой среде университета?',
  kk: 'Университеттің орналасуы, кампусы, жатақханасы және студенттік ортасы туралы қандай тексерілген деректер бар?',
  en: 'What verified information is available about the university location, campus, dormitories, and student environment?',
};

const documentQuestions: Record<AppLanguage, string> = {
  ru: 'Какие проверенные сведения об университете можно использовать только для проверки фактических утверждений в заявочных документах?',
  kk: 'Өтініш құжаттарындағы нақты тұжырымдарды тексеру үшін университет туралы қандай расталған деректерді қолдануға болады?',
  en: 'What verified information about the university can be used only to check factual claims in application documents?',
};

function cleanText(value: string, maxChars: number) {
  const withoutUnsafeControls = Array.from(value, character => {
    const code = character.charCodeAt(0);
    return code <= 8 || code === 11 || code === 12 || (code >= 14 && code <= 31) || code === 127
      ? ' '
      : character;
  }).join('');
  return withoutUnsafeControls
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxChars);
}

function safeHttpsUrl(value: unknown) {
  if (typeof value !== 'string') return '';
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) return '';
    return url.href;
  } catch {
    return '';
  }
}

function atlasBaseUrl(environment: Environment, requestOrigin: string) {
  // Production always follows the origin that received the Chach request.
  // A generated Vercel deployment URL can be protected even when the public
  // custom domain is open, so it is only a fallback. The optional override is
  // deliberately ignored on Vercel and exists solely for local development.
  const isVercel = environment.VERCEL === '1' || Boolean(environment.VERCEL_ENV);
  const vercelHost = environment.VERCEL_URL?.trim();
  const deployedOrigin = vercelHost && /^[a-z\d.-]+(?::\d+)?$/i.test(vercelHost)
    ? `https://${vercelHost}`
    : '';
  const localOverride = isVercel ? '' : environment.TYSU_ATLAS_LOCAL_URL?.trim();
  const raw = isVercel
    ? requestOrigin || deployedOrigin
    : localOverride || requestOrigin || deployedOrigin;
  if (!raw) return '';
  try {
    const url = new URL(raw);
    const localHttp = url.protocol === 'http:'
      && (url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.hostname === '[::1]');
    if ((url.protocol !== 'https:' && !localHttp) || url.username || url.password) return '';
    return url.href.replace(/\/$/, '');
  } catch {
    return '';
  }
}

function normalizeName(value: string) {
  const transliteration: Record<string, string> = {
    а: 'a', ә: 'a', б: 'b', в: 'v', г: 'g', ғ: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh',
    з: 'z', и: 'i', й: 'i', к: 'k', қ: 'q', л: 'l', м: 'm', н: 'n', ң: 'n', о: 'o', ө: 'o',
    п: 'p', р: 'r', с: 's', т: 't', у: 'u', ұ: 'u', ү: 'u', ф: 'f', х: 'h', һ: 'h', ц: 'ts',
    ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', і: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya',
  };
  return Array.from(value.normalize('NFKD').toLocaleLowerCase('en'), character => (
    transliteration[character] ?? character
  )).join('')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function isConfidentMatch(query: string, resultName: string) {
  const left = normalizeName(query);
  const right = normalizeName(resultName);
  if (!left || !right) return false;
  if (left === right) return true;
  if (Math.min(left.length, right.length) >= 8 && (left.includes(right) || right.includes(left))) return true;
  const leftTokens = new Set(left.split(' ').filter(token => token.length > 2));
  const rightTokens = new Set(right.split(' ').filter(token => token.length > 2));
  if (!leftTokens.size || !rightTokens.size) return false;
  const common = [...leftTokens].filter(token => rightTokens.has(token)).length;
  return common >= 2 && common / Math.min(leftTokens.size, rightTokens.size) >= 0.75;
}

function acronym(value: string) {
  const ignored = new Set(['and', 'of', 'the', 'for', 'at', 'in']);
  return (value.match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter(word => !ignored.has(word.toLocaleLowerCase('en')))
    .map(word => (/^[A-Z\d]{2,4}$/.test(word) ? word : word[0] ?? ''))
    .join('');
}

function distinctiveNameParts(value: string) {
  const generic = new Set([
    'university', 'universitet', 'college', 'academy', 'institute', 'institut',
    'national', 'state', 'technical', 'technology', 'school', 'of', 'the',
  ]);
  return normalizeName(value).split(' ')
    .filter(token => token.length >= 5 && !generic.has(token));
}

function recommendationCandidates(context: SafeContext) {
  if (!Array.isArray(context.recommendations)) return [];
  const candidates: RecommendationCandidate[] = [];
  for (const [order, item] of context.recommendations.entries()) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const raw = item as Record<string, unknown>;
    const nested = raw.university && typeof raw.university === 'object' && !Array.isArray(raw.university)
      ? (raw.university as Record<string, unknown>).name
      : undefined;
    const value = typeof raw.university === 'string'
      ? raw.university
      : typeof nested === 'string'
        ? nested
        : typeof raw.name === 'string'
          ? raw.name
          : '';
    const name = cleanText(value, 120);
    if (name.length < 2 || candidates.some(candidate => candidate.name === name)) continue;
    const rawId = typeof raw.id === 'string' ? cleanText(raw.id, 80) : '';
    const idPrefix = rawId.split(/[-_]/, 1)[0] ?? '';
    candidates.push({
      id: rawId,
      name,
      aliases: [name, acronym(name), idPrefix, ...distinctiveNameParts(name)]
        .map(alias => normalizeName(alias))
        .filter((alias, index, aliases) => alias.length >= 2 && aliases.indexOf(alias) === index),
      order,
    });
  }
  return candidates;
}

function isExplicitlyMentioned(candidate: RecommendationCandidate, message: string) {
  const normalizedMessage = ` ${normalizeName(message)} `;
  if (normalizedMessage.trim().length < 2) return false;
  return candidate.aliases.some(alias => (
    alias.length >= 2 && normalizedMessage.includes(` ${alias} `)
  ));
}

function prioritizedInstitutionNames(context: SafeContext, messages: ChatMessage[] | null) {
  const latestMessage = messages?.at(-1)?.text ?? '';
  const candidates = recommendationCandidates(context);
  const explicitlyMentioned = candidates.filter(candidate => (
    isExplicitlyMentioned(candidate, latestMessage)
  ));
  if (explicitlyMentioned.length > 0) {
    return explicitlyMentioned
      .sort((left, right) => left.order - right.order)
      .slice(0, MAX_INSTITUTIONS)
      .map(candidate => candidate.name);
  }

  const focused = context.focusUniversityId
    ? candidates.filter(candidate => candidate.id === context.focusUniversityId)
    : [];
  if (focused.length > 0) {
    return focused
      .sort((left, right) => left.order - right.order)
      .slice(0, MAX_INSTITUTIONS)
      .map(candidate => candidate.name);
  }

  return candidates
    .sort((left, right) => left.order - right.order)
    .slice(0, MAX_INSTITUTIONS)
    .map(candidate => candidate.name);
}

function redactQuestion(value: string) {
  return cleanText(value, 280)
    .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, '[redacted]')
    .replace(/(?:\+?\d[\d ()-]{7,}\d)/g, '[redacted]');
}

function groundingQuestion(
  action: ChachAction,
  messages: ChatMessage[] | null,
  language: AppLanguage,
) {
  if (action === 'contextual_chat' || action === 'comparison_verdict') {
    const question = redactQuestion(messages?.at(-1)?.text || '');
    return question.length >= 3 ? question : diagnosticQuestions[language];
  }
  if (action === 'document_review') return documentQuestions[language];
  return diagnosticQuestions[language];
}

async function fetchJson(
  url: string,
  deadline: number,
  sameOriginCookie = '',
  internalAuth = '',
  question?: string,
): Promise<unknown> {
  const remaining = deadline - Date.now();
  if (remaining < 100) return null;
  const timeout = Math.min(ATLAS_FETCH_BUDGET_MS, remaining);
  try {
    const response = await fetch(url, {
      ...(question === undefined ? {} : { method: 'POST', body: JSON.stringify({ question }) }),
      headers: {
        Accept: 'application/json',
        ...(question === undefined ? {} : { 'Content-Type': 'application/json', Origin: new URL(url).origin }),
        ...(sameOriginCookie ? { Cookie: sameOriginCookie } : {}),
        ...(internalAuth ? { 'X-TYSU-Atlas-Internal': internalAuth } : {}),
      },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(timeout),
    });
    if (!response.ok) return null;
    const declaredLength = Number(response.headers.get('content-length') || 0);
    if (declaredLength > MAX_ATLAS_RESPONSE_BYTES) return null;
    const text = await response.text();
    if (new TextEncoder().encode(text).byteLength > MAX_ATLAS_RESPONSE_BYTES) return null;
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function firstConfidentInstitution(raw: unknown, query: string): AtlasInstitution | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const results = (raw as AtlasSuggestionResponse).results;
  if (!Array.isArray(results)) return null;
  for (const item of results.slice(0, 5)) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const candidate = item as AtlasInstitution;
    if (typeof candidate.name !== 'string' || typeof candidate.ror_id !== 'string') continue;
    if (!ROR_ID.test(candidate.ror_id) || !isConfidentMatch(query, candidate.name)) continue;
    return candidate;
  }
  return null;
}

function sourceFromRegistry(institution: AtlasInstitution, language: AppLanguage): GroundedSource | null {
  if (typeof institution.ror_id !== 'string' || !ROR_ID.test(institution.ror_id)) return null;
  const name = typeof institution.name === 'string' ? cleanText(institution.name, 140) : '';
  if (!name) return null;
  const copy = registryCopy[language];
  const place = [institution.city, institution.country_name, institution.country]
    .filter((part): part is string => typeof part === 'string' && Boolean(part.trim()))
    .map(part => cleanText(part, 80));
  const details = [
    place.length ? `${copy.location}: ${place.join(', ')}` : '',
  ]
    .filter(Boolean)
    .join('. ');
  return {
    title: `TYSU Atlas · ${name} · ${copy.title}`,
    url: `https://ror.org/${institution.ror_id}`,
    excerpt: cleanText(`${name}${details ? ` — ${details}` : ''}`, 700),
    authority: 'registry',
    kind: 'institution_registry',
    subjectId: institution.ror_id,
    subjectName: name,
  };
}

function sourcesFromAnswer(raw: unknown, institution: AtlasInstitution): GroundedSource[] {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return [];
  const answerData = raw as AtlasAnswerResponse;
  if (answerData.found !== true || typeof answerData.answer !== 'string' || !Array.isArray(answerData.sources)) return [];
  const answer = cleanText(answerData.answer, 900);
  const name = typeof institution.name === 'string' ? cleanText(institution.name, 140) : 'University';
  if (!answer) return [];
  const sources: GroundedSource[] = [];
  for (const item of answerData.sources.slice(0, 4)) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const source = item as Record<string, unknown>;
    const url = safeHttpsUrl(source.url);
    if (!url || sources.some(existing => existing.url === url)) continue;
    const kind = typeof source.kind === 'string' ? cleanText(source.kind, 100) || 'source' : 'source';
    const authority = typeof source.authority === 'string'
      ? cleanText(source.authority, 60) || 'general'
      : 'general';
    const evidenceKind = typeof source.evidence_kind === 'string'
      ? cleanText(source.evidence_kind, 80)
      : kind;
    const sourceExcerpt = typeof source.excerpt === 'string'
      ? cleanText(source.excerpt, 900)
      : answer;
    if (!sourceExcerpt) continue;
    sources.push({
      title: `TYSU Atlas · ${name} · ${kind}`,
      url,
      excerpt: sourceExcerpt,
      authority,
      kind: evidenceKind,
      subjectId: typeof institution.ror_id === 'string' ? institution.ror_id : undefined,
      subjectName: name,
      atlasRag: true,
    });
  }
  return sources;
}

async function groundInstitution(
  baseUrl: string,
  institutionName: string,
  question: string,
  language: AppLanguage,
  deadline: number,
  sameOriginCookie: string,
  internalAuth: string,
) {
  const suggestion = await fetchJson(
    `${baseUrl}/api/search/suggest?q=${encodeURIComponent(institutionName)}`,
    deadline,
    sameOriginCookie,
    internalAuth,
  );
  const institution = firstConfidentInstitution(suggestion, institutionName);
  if (!institution || typeof institution.ror_id !== 'string') return [];

  const sources: GroundedSource[] = [];
  const registry = sourceFromRegistry(institution, language);
  if (registry) sources.push(registry);

  const answer = await fetchJson(
    `${baseUrl}/api/profiles/${encodeURIComponent(institution.ror_id)}/evidence?lang=${language}`,
    deadline,
    sameOriginCookie,
    internalAuth,
    question,
  );
  sources.push(...sourcesFromAnswer(answer, institution));
  return sources;
}

function mergeExcerpts(preferred: string, secondary: string) {
  if (!secondary || preferred.includes(secondary)) return preferred.slice(0, 1_200);
  if (!preferred || secondary.includes(preferred)) return secondary.slice(0, 1_200);
  return `${preferred}\n${secondary}`.slice(0, 1_200);
}

function mergeSources(atlasSources: GroundedSource[], existingSources: OfficialSource[] | undefined) {
  const merged: GroundedSource[] = [];
  for (const source of [...atlasSources.slice(0, MAX_ATLAS_SOURCES), ...(existingSources ?? [])]) {
    const incoming = source as GroundedSource;
    const url = safeHttpsUrl(incoming.url);
    if (!url) continue;
    const title = cleanText(incoming.title, 160);
    if (!title) continue;
    const excerpt = typeof incoming.excerpt === 'string' ? cleanText(incoming.excerpt, 1_200) : '';
    const authority = typeof incoming.authority === 'string' ? cleanText(incoming.authority, 60) : '';
    const kind = typeof incoming.kind === 'string' ? cleanText(incoming.kind, 80) : '';
    const subjectId = typeof incoming.subjectId === 'string' ? cleanText(incoming.subjectId, 80) : '';
    const subjectName = typeof incoming.subjectName === 'string' ? cleanText(incoming.subjectName, 160) : '';
    const duplicateIndex = merged.findIndex(item => item.url === url);
    if (duplicateIndex >= 0) {
      const previous = merged[duplicateIndex];
      const preferIncoming = Boolean(incoming.atlasRag && !previous.atlasRag);
      const preferred = preferIncoming ? incoming : previous;
      const secondary = preferIncoming ? previous : incoming;
      const preferredExcerpt = preferIncoming ? excerpt : previous.excerpt ?? '';
      const secondaryExcerpt = preferIncoming ? previous.excerpt ?? '' : excerpt;
      const combinedExcerpt = mergeExcerpts(preferredExcerpt, secondaryExcerpt);
      merged[duplicateIndex] = {
        title: cleanText(preferred.title, 160),
        url,
        ...(combinedExcerpt ? { excerpt: combinedExcerpt } : {}),
        ...(preferred.authority || secondary.authority
          ? { authority: preferred.authority || secondary.authority }
          : {}),
        ...(preferred.kind || secondary.kind ? { kind: preferred.kind || secondary.kind } : {}),
        ...(preferred.subjectId || secondary.subjectId
          ? { subjectId: preferred.subjectId || secondary.subjectId }
          : {}),
        ...(preferred.subjectName || secondary.subjectName
          ? { subjectName: preferred.subjectName || secondary.subjectName }
          : {}),
        ...(preferred.atlasRag || secondary.atlasRag ? { atlasRag: true } : {}),
      };
      continue;
    }
    merged.push({
      title,
      url,
      ...(excerpt ? { excerpt } : {}),
      ...(authority ? { authority } : {}),
      ...(kind ? { kind } : {}),
      ...(subjectId ? { subjectId } : {}),
      ...(subjectName ? { subjectName } : {}),
      ...(incoming.atlasRag ? { atlasRag: true } : {}),
    });
    if (merged.length >= MAX_TOTAL_SOURCES) break;
  }
  return merged.map(source => ({
    title: source.title,
    url: source.url,
    ...(source.excerpt ? { excerpt: source.excerpt } : {}),
    ...(source.authority ? { authority: source.authority } : {}),
    ...(source.kind ? { kind: source.kind } : {}),
    ...(source.subjectId ? { subjectId: source.subjectId } : {}),
    ...(source.subjectName ? { subjectName: source.subjectName } : {}),
  }));
}

/**
 * Adds source-grounded, bounded TYSU Atlas evidence without making Atlas a
 * single point of failure. Applicant documents/profile fields are never sent
 * to Atlas; only institution names and a short question are used.
 */
export async function withAtlasGrounding(
  context: SafeContext,
  action: ChachAction,
  messages: ChatMessage[] | null,
  language: AppLanguage,
  environment: Environment,
  requestOrigin: string,
  requestCookie = '',
  requestUserId = '',
): Promise<SafeContext> {
  // Compass already receives the server-rebuilt route and self-report data.
  // Institution web evidence would add latency and distract from this focused
  // interpretation without improving its grounding.
  if (action === 'profile_intake' || action === 'compass_analysis') return context;
  const names = prioritizedInstitutionNames(context, messages);
  const baseUrl = atlasBaseUrl(environment, requestOrigin);
  if (!baseUrl || !names.length) return context;

  let sameOriginCookie = '';
  try {
    const sameOrigin = new URL(baseUrl).origin === new URL(requestOrigin).origin;
    if (sameOrigin && !/[\r\n]/.test(requestCookie)) {
      sameOriginCookie = requestCookie.slice(0, 8_192);
    }
  } catch {
    // Both origins were already validated above; fail closed if they cannot
    // be compared for any reason.
  }

  const deadline = Date.now() + ATLAS_TOTAL_BUDGET_MS;
  const question = groundingQuestion(action, messages, language);
  const internalAuth = internalAtlasAuthHeader(environment, requestUserId);
  const results = await Promise.all(names.map(name => (
    groundInstitution(
      baseUrl,
      name,
      question,
      language,
      deadline,
      sameOriginCookie,
      internalAuth,
    ).catch(() => [])
  )));
  const perInstitutionLimit = Math.max(1, Math.floor(MAX_ATLAS_SOURCES / names.length));
  const atlasSources = results.flatMap(sources => sources.slice(0, perInstitutionLimit))
    .slice(0, MAX_ATLAS_SOURCES);
  if (!atlasSources.length) return context;
  return { ...context, officialSources: mergeSources(atlasSources, context.officialSources) };
}
