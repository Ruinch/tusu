const educationLevels = ['grade_9', 'grade_10', 'grade_11', 'graduate', 'gap_year', 'college_student', 'college_graduate'] as const;
const educationGoals = ['university', 'college', 'decide_after_grade_9'] as const;
const studyFields = ['cs_it', 'engineering', 'business_econ', 'medicine_bio', 'design_media', 'humanities_law', 'creative_arts', 'sports_tourism', 'military_security', 'agriculture_environment', 'aviation_transport'] as const;
const targetCountries = ['kz', 'eu_germany', 'eu_italy', 'eu_france', 'eu_netherlands', 'eu_uk', 'eu_finland', 'eu_sweden', 'eu_poland', 'eu_czech', 'eu_hungary', 'canada', 'australia', 'turkey', 'uae', 'china', 'japan', 'singapore', 'malaysia', 'hong_kong', 'usa', 'asia_korea'] as const;
const admissionScopes = ['kz', 'international', 'both'] as const;
const entCombinations = ['math_physics', 'math_informatics', 'math_geography', 'biology_chemistry', 'biology_geography', 'foreign_world_history', 'geography_foreign', 'world_history_law', 'world_history_geography', 'language_literature', 'chemistry_physics', 'creative_exams'] as const;
const budgets = ['grant_only', 'low_5k', 'mid_15k', 'high_30k_plus'] as const;
const olympiadLevels = ['none', 'school', 'city', 'republic', 'international'] as const;
const achievementLevels = ['none', 'school', 'city', 'regional', 'national', 'international'] as const;

const observedFields = [
  'name', 'age', 'level', 'educationGoal', 'targetYear', 'fields', 'gpa', 'gpaScale', 'targetCountries',
  'admissionScope', 'entCombination', 'budget', 'ielts', 'sat', 'ent', 'toefl',
  'duolingo', 'additionalExams', 'olympiadLevel', 'hasVolunteeringOrProjects',
  'sportsAchievementLevel', 'sportsAchievementDetails', 'musicAchievementLevel', 'musicAchievementDetails', 'notes',
] as const;

const nullable = (schema: Record<string, unknown>) => ({ anyOf: [schema, { type: 'null' }] });
const nullableEnum = (values: readonly string[]) => nullable({ type: 'string', enum: values });
const nullableNumber = () => nullable({ type: 'number' });

export const PROFILE_INTAKE_FORMAT = {
  type: 'json_schema',
  name: 'profile_intake',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['profile', 'observedFields', 'missingQuestions', 'summary'],
    properties: {
      profile: {
        type: 'object',
        additionalProperties: false,
        required: [...observedFields],
        properties: {
          name: nullable({ type: 'string' }),
          age: nullable({ type: 'integer' }),
          level: nullableEnum(educationLevels),
          educationGoal: nullableEnum(educationGoals),
          targetYear: nullable({ type: 'integer' }),
          fields: nullable({ type: 'array', items: { type: 'string', enum: studyFields } }),
          gpa: nullableNumber(),
          gpaScale: nullableEnum(['4.0', '5.0']),
          targetCountries: nullable({ type: 'array', items: { type: 'string', enum: targetCountries } }),
          admissionScope: nullableEnum(admissionScopes),
          entCombination: nullableEnum(entCombinations),
          budget: nullableEnum(budgets),
          ielts: nullableNumber(),
          sat: nullableNumber(),
          ent: nullableNumber(),
          toefl: nullableNumber(),
          duolingo: nullableNumber(),
          additionalExams: nullable({
            type: 'object',
            additionalProperties: false,
            required: ['nuet', 'ib', 'a_level_ucas', 'gre', 'gmat'],
            properties: {
              nuet: nullableNumber(),
              ib: nullableNumber(),
              a_level_ucas: nullableNumber(),
              gre: nullableNumber(),
              gmat: nullableNumber(),
            },
          }),
          olympiadLevel: nullableEnum(olympiadLevels),
          hasVolunteeringOrProjects: nullable({ type: 'boolean' }),
          sportsAchievementLevel: nullableEnum(achievementLevels),
          sportsAchievementDetails: nullable({ type: 'string', maxLength: 240 }),
          musicAchievementLevel: nullableEnum(achievementLevels),
          musicAchievementDetails: nullable({ type: 'string', maxLength: 240 }),
          notes: nullable({ type: 'string' }),
        },
      },
      observedFields: {
        type: 'array',
        items: { type: 'string', enum: observedFields },
      },
      missingQuestions: { type: 'array', items: { type: 'string' } },
      summary: { type: 'string' },
    },
  },
} as const;

type IntakeResult = {
  profile: Record<string, unknown>;
  missingQuestions: string[];
  summary: string;
};

function isEnumValue<T extends readonly string[]>(values: T, value: unknown): value is T[number] {
  return typeof value === 'string' && (values as readonly string[]).includes(value);
}

function boundedNumber(value: unknown, min: number, max: number) {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

function stringArray<const Values extends readonly string[]>(value: unknown, allowed: Values, maxItems: number): Values[number][] | undefined {
  if (!Array.isArray(value) || value.length > maxItems || !value.every(item => isEnumValue(allowed, item))) return undefined;
  return [...new Set(value as Values[number][])];
}

const NUMBER_TOKEN = /\d{1,3}(?:[\s\u00a0,]\d{3})+(?:\.\d+)?|\d+(?:[.,]\d+)?/gu;
const EXAM_LABELS = {
  ielts: /\bIELTS\b/iu,
  sat: /\bSAT\b/iu,
  ent: /\b(?:ENT|UNT)\b|ЕНТ|ҰБТ/iu,
  toefl: /\bTOEFL(?:\s+iBT)?\b/iu,
  duolingo: /\bDuolingo(?:\s+English\s+Test)?\b|\bDET\b/iu,
  nuet: /\bNUET\b/iu,
  ib: /\bIB(?:\s+Diploma)?\b/iu,
  a_level_ucas: /\b(?:A[- ]?Level|UCAS)\b/iu,
  gre: /\bGRE\b/iu,
  gmat: /\bGMAT\b/iu,
} as const;

function normalizedNumber(value: string | number) {
  const compact = String(value).replace(/[\s\u00a0]/gu, '');
  const normalized = /^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/u.test(compact)
    ? compact.replace(/,/gu, '')
    : compact.replace(',', '.');
  return String(Number(normalized));
}

function explicitNumberKeys(sourceText: string) {
  return new Set((sourceText.match(NUMBER_TOKEN) ?? []).map(normalizedNumber));
}

function regexMatches(text: string, pattern: RegExp) {
  const flags = `${pattern.flags.replace(/g/gu, '')}g`;
  return [...text.matchAll(new RegExp(pattern.source, flags))];
}

type EvidenceRange = { start: number; end: number };

const CLAUSE_CONNECTOR = /\bbut\b|\bhowever\b|\bwhereas\b|\band\s+(?=(?:(?:I|we)\s+)?(?:love|want|choose|prefer|plan|study|pursue)\b)|(?:^|\s)(?:а|но|однако)(?=\s)|(?:^|\s)(?:ал|бірақ)(?=\s)/giu;
const SELF_OWNER = /\b(?:I|me|my|mine|we|us|our|ours)\b|(?:^|[^\p{L}\p{N}_])(?:я|мы|мой|моя|моё|мои|моего|моей|меня|мне|у\s+меня|наш[\p{L}]*|хочу|хотел[аи]?|планирую|собираюсь|намерен[а]?|учусь|поступаю|рассматриваю|выбираю|предпочитаю|получил[а]?|сдал[а]?|набрал[а]?|стремлюсь|ожидаю)(?![\p{L}\p{N}_])|(?:^|[^\p{L}\p{N}_])(?:мен|біз|менің|біздің|маған|менде|оқимын|оқығым|қалаймын|жоспарлаймын|қарастырамын|таңдаймын|алдым|тапсырдым|жинадым|тырысамын|күтемін|түсемін)(?![\p{L}\p{N}_])/giu;
const OTHER_OWNER = /\b(?:my\s+)?(?:brother|sister|friend|son|daughter|cousin|mother|father|mom|dad|parent)s?\b|\b(?:he|she|they|his|her|their)\b|(?:^|[^\p{L}\p{N}_])(?:брат[\p{L}]*|сестр[\p{L}]*|сын(?:а|у|ом|е|ы|ов)?|доч[\p{L}]*|друг[\p{L}]*|подруг[\p{L}]*|мам[\p{L}]*|пап[\p{L}]*|отец|родител[\p{L}]*|он|она|они|его|её|их)(?![\p{L}\p{N}_])|(?:^|[^\p{L}\p{N}_])(?:ағам[\p{L}]*|әпкем[\p{L}]*|інім[\p{L}]*|сіңлім[\p{L}]*|досым[\p{L}]*|анам[\p{L}]*|әкем[\p{L}]*|ұлым[\p{L}]*|қызым[\p{L}]*|ол|оның)(?![\p{L}\p{N}_])/giu;

function clauseRange(sourceText: string, start: number, end: number): EvidenceRange {
  let left = 0;
  let right = sourceText.length;
  const isBoundary = (index: number) => /[!?;\r\n]/u.test(sourceText[index])
    || (sourceText[index] === '.' && !(/\d/u.test(sourceText[index - 1] ?? '') && /\d/u.test(sourceText[index + 1] ?? '')));
  for (let index = start - 1; index >= 0; index -= 1) {
    if (isBoundary(index)) { left = index + 1; break; }
  }
  for (let index = end; index < sourceText.length; index += 1) {
    if (isBoundary(index)) { right = index; break; }
  }
  for (const connector of regexMatches(sourceText.slice(left, right), CLAUSE_CONNECTOR)) {
    const connectorStart = left + (connector.index ?? 0);
    const connectorEnd = connectorStart + connector[0].length;
    if (connectorEnd <= start) left = connectorEnd;
    else if (connectorStart >= end) { right = connectorStart; break; }
  }
  return { start: left, end: right };
}

function matchesInRange(sourceText: string, pattern: RegExp, range: EvidenceRange) {
  return regexMatches(sourceText.slice(range.start, range.end), pattern).map(match => ({
    start: range.start + (match.index ?? 0),
    end: range.start + (match.index ?? 0) + match[0].length,
  }));
}

function hasApplicantOwnership(sourceText: string, start: number, end: number) {
  const range = clauseRange(sourceText, start, end);
  const self = matchesInRange(sourceText, SELF_OWNER, range);
  const other = matchesInRange(sourceText, OTHER_OWNER, range);
  const selfInside = self.some(match => match.start < end && match.end > start);
  const otherInside = other.some(match => match.start < end && match.end > start);
  if (otherInside && !selfInside) return false;
  const lastSelf = self.filter(match => match.end <= start).at(-1);
  const lastOther = other.filter(match => match.end <= start).at(-1);
  if (lastOther && (!lastSelf || lastOther.end >= lastSelf.end)) return false;
  if (lastSelf) return true;
  const firstSelf = self.find(match => match.start >= end);
  const firstOther = other.find(match => match.start >= end);
  if (firstOther && (!firstSelf || firstOther.start <= firstSelf.start)) return false;
  return other.length === 0;
}

function hasSelfMarker(sourceText: string, start: number, end: number) {
  const range = clauseRange(sourceText, start, end);
  return matchesInRange(sourceText, SELF_OWNER, range).length > 0;
}

function isNegatedEvidence(sourceText: string, start: number, end: number) {
  let wordEnd = end;
  while (wordEnd < sourceText.length && /[\p{L}\p{M}]/u.test(sourceText[wordEnd])) wordEnd += 1;
  const immediateAfter = sourceText.slice(wordEnd, wordEnd + 45);
  if (/^\s*[?!.,:—–-]*\s*(?:(?:absolutely|definitely)\s+)?not(?!\p{L})|^\s*[?!.,:—–-]*\s*(?:нет|не\s+мой|не\s+моя|жоқ|емес)(?!\p{L})/iu.test(immediateAfter)) return true;
  const range = clauseRange(sourceText, start, end);
  const fullClause = sourceText.slice(range.start, range.end)
    .replace(/\bnot\s+(?:only|just)\b/giu, '')
    .replace(/не\s+только/giu, '');
  if (/\bneither\b.{0,80}\bnor\b|(?:^|[^\p{L}])ни\s+.{0,80}(?:^|[^\p{L}])ни\s+|[\p{L}]+\s+да\s*,.{0,60}\s+та\s+емес/iu.test(fullClause)) return true;
  const localStart = start - range.start;
  const localEnd = end - range.start;
  const commaBefore = fullClause.lastIndexOf(',', localStart - 1);
  const commaAfter = fullClause.indexOf(',', localEnd);
  let local = fullClause.slice(commaBefore + 1, commaAfter < 0 ? fullClause.length : commaAfter);
  const targetEndInLocal = localEnd - (commaBefore + 1);
  const afterTarget = local.slice(Math.max(0, targetEndInLocal));
  const nextExam = Object.values(EXAM_LABELS)
    .flatMap(label => regexMatches(afterTarget, label).map(match => match.index ?? 0))
    .sort((a, b) => a - b)[0];
  if (nextExam !== undefined) local = local.slice(0, Math.max(0, targetEndInLocal) + nextExam);
  const immediatePrefix = sourceText.slice(Math.max(0, start - 45), start);
  if (/\b(?:anywhere|anything|everyone|all)\s+(?:but|except)\s*$/iu.test(immediatePrefix)) return true;
  return /\b(?:no|not|never|neither|nor|without|hate|avoid|exclude|excluding|skip|except|cannot|can['’]?t|couldn['’]?t|won['’]?t|wouldn['’]?t|don['’]?t|doesn['’]?t|didn['’]?t|isn['’]?t|aren['’]?t|wasn['’]?t|weren['’]?t)\b|\brather\s+than\b|\binstead\s+of\b|(?:^|[^\p{L}])(?:не|нет|без|ни|кроме|вместо|избега[\p{L}]*|исключа[\p{L}]*)(?!\p{L})|(?:қаламаймын|таңдамаймын|қарастырмаймын|қызықпаймын|қызықтырмайды|ұнатпаймын|бармаймын|алмаймын|тапсырмаймын|оқымаймын|түспеймін|жоспарламаймын|таңдамағанмын|қатысқан\s+жоқпын|емес|жоқ(?:пын)?|басқа|келмейді|жетпейді)/iu.test(local);
}

function hasFutureOrGoalEvidence(sourceText: string, start: number, end: number) {
  const range = clauseRange(sourceText, start, end);
  const clause = sourceText.slice(range.start, range.end);
  return /\b(?:need|want|aim|target|goal|hope|plan|intend|will|expect|prepare|preparing|aspire|desired|minimum|requirement|required)\b|\b(?:would\s+like|going\s+to|working\s+toward|trying\s+to|next\s+goal|future\s+score)\b|(?:хочу|планирую|надеюсь|цель|миним[\p{L}]*|нуж[\p{L}]*|треб[\p{L}]*|собираюсь|ожидаю|стремлюсь|готовлюсь|постараюсь|буду)|(?:керек|мақсат[\p{L}]*|жоспар[\p{L}]*|қалаймын|үміт[\p{L}]*|дайындал[\p{L}]*|күтемін|тырысамын|алғым|тапсырмақ|болашақ|келесі\s+жыл)/iu.test(clause);
}

function hasRequirementContext(sourceText: string, start: number, end: number) {
  const range = clauseRange(sourceText, start, end);
  const clause = sourceText.slice(range.start, range.end);
  return /\b(?:requirement|required|optional|university|college|admission|apply\s+without|can\s+apply|not\s+needed)\b|(?:требован[\p{L}]*|университет[\p{L}]*|можно\s+поступ|для\s+поступления|не\s+нуж[\p{L}]*)|(?:университет|түсуге\s+болады|талап|қажет\s+емес)/iu.test(clause);
}

function hasDirectLabeledNumber(
  sourceText: string,
  value: unknown,
  label: RegExp,
  maxGap = 28,
  direction: 'either' | 'after_label' = 'either',
  rejectFutureOrGoal = false,
) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return false;
  const labels = regexMatches(sourceText, label);
  for (const numberMatch of sourceText.matchAll(NUMBER_TOKEN)) {
    if (normalizedNumber(numberMatch[0]) !== normalizedNumber(value)) continue;
    const numberStart = numberMatch.index ?? 0;
    const numberEnd = numberStart + numberMatch[0].length;
    for (const labelMatch of labels) {
      const labelStart = labelMatch.index ?? 0;
      const labelEnd = labelStart + labelMatch[0].length;
      if (direction === 'after_label' && numberStart < labelEnd) continue;
      const between = numberStart >= labelEnd
        ? sourceText.slice(labelEnd, numberStart)
        : labelStart >= numberEnd
          ? sourceText.slice(numberEnd, labelStart)
          : '';
      if (between.length > maxGap || /[\r\n,;!?\d]/u.test(between)) continue;
      if (Object.values(EXAM_LABELS).some(other => other !== label && regexMatches(between, other).length > 0)) continue;
      const start = Math.min(numberStart, labelStart);
      const end = Math.max(numberEnd, labelEnd);
      if (!hasApplicantOwnership(sourceText, start, end) || isNegatedEvidence(sourceText, start, end)) continue;
      if (rejectFutureOrGoal && (hasFutureOrGoalEvidence(sourceText, start, end) || hasRequirementContext(sourceText, start, end))) continue;
      const range = clauseRange(sourceText, start, end);
      if (!hasSelfMarker(sourceText, start, end) && !isDirectShortAnswer(sourceText.slice(range.start, range.end))) continue;
      return true;
    }
  }
  return false;
}

function hasTargetYearEvidence(sourceText: string, value: unknown) {
  if (typeof value !== 'number' || !Number.isInteger(value)) return false;
  const targetCue = /target\s+year|entry\s+year|apply(?:ing)?|admission\s+(?:year|cycle|in|for)|start(?:ing)?\s+(?:university|college|studies)|год\s+поступ|поступ[\p{L}]*|начать\s+уч[\p{L}]*|түсу\s+жыл[\p{L}]*|қабылдау\s+(?:жылы|циклі)|оқуға\s+түс[\p{L}]*|оқу\s+баст[\p{L}]*/iu;
  const cues = regexMatches(sourceText, targetCue);
  for (const numberMatch of sourceText.matchAll(NUMBER_TOKEN)) {
    if (normalizedNumber(numberMatch[0]) !== normalizedNumber(value)) continue;
    const numberStart = numberMatch.index ?? 0;
    const numberEnd = numberStart + numberMatch[0].length;
    for (const cue of cues) {
      const cueStart = cue.index ?? 0;
      const cueEnd = cueStart + cue[0].length;
      const between = numberStart >= cueEnd
        ? sourceText.slice(cueEnd, numberStart)
        : cueStart >= numberEnd
          ? sourceText.slice(numberEnd, cueStart)
          : '';
      if (between.length > 55 || /[\r\n;!?\d]/u.test(between)) continue;
      const start = Math.min(numberStart, cueStart);
      const end = Math.max(numberEnd, cueEnd);
      const range = clauseRange(sourceText, start, end);
      const cueDistance = Math.min(Math.abs(cueStart - numberEnd), Math.abs(numberStart - cueEnd));
      const closerNumber = [...sourceText.matchAll(NUMBER_TOKEN)].some(other => {
        const otherStart = other.index ?? 0;
        const otherEnd = otherStart + other[0].length;
        if (otherStart === numberStart || otherStart < range.start || otherEnd > range.end) return false;
        return Math.min(Math.abs(cueStart - otherEnd), Math.abs(otherStart - cueEnd)) < cueDistance;
      });
      if (closerNumber) continue;
      if (!hasApplicantOwnership(sourceText, start, end) || isNegatedEvidence(sourceText, start, end)) continue;
      return true;
    }
  }
  return false;
}

function hasExplicitMissingExam(sourceText: string, label: RegExp) {
  return regexMatches(sourceText, label).some(match => {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    if (!hasApplicantOwnership(sourceText, start, end) || hasRequirementContext(sourceText, start, end)) return false;
    const range = clauseRange(sourceText, start, end);
    const before = sourceText.slice(range.start, start);
    const after = sourceText.slice(end, range.end);
    const missingBefore = /(?:\b(?:no|without|missing)\b\s*(?:(?:valid|current|result|score)\s+)?|\b(?:do\s+not|don['’]?t|does\s+not|doesn['’]?t)\s+have\s+(?:a\s+)?|(?:нет|без)\s*(?:(?:результата|сертификата)\s+)?|не\s+сдавал[а]?\s*|жоқ\s*)$/iu.test(before);
    const missingAfter = /^\s*(?:is\s+)?(?:not\s+(?:taken|available)(?:\s+yet)?|missing|pending|не\s+сдавал(?:а)?|пока\s+нет|нет\s+результата|әлі\s+(?:тапсырған\s+)?жоқ(?:пын)?|тапсырған\s+жоқ(?:пын)?)/iu.test(after);
    return (missingBefore || missingAfter)
      && (hasSelfMarker(sourceText, start, end) || isDirectShortAnswer(sourceText.slice(range.start, range.end)));
  });
}

function isDirectShortAnswer(sourceText: string) {
  const words = sourceText.match(/[\p{L}\p{N}]+/gu) ?? [];
  return words.length > 0 && words.length <= 10
    && !/\b(?:is|are|was|were|has|have|difficult|large|article|curriculum|subject|country|common|typical|example|matters|valuable)\b|(?:страна|статья|программа|сложн[\p{L}]*|пример|обычн[\p{L}]*|высок[\p{L}]*|низк[\p{L}]*|важн[\p{L}]*|мақала|бағдарлама|қиын|жоғары|төмен|маңызды|ел)/iu.test(sourceText);
}

function hasPreferenceIntent(sourceText: string, start: number, end: number) {
  const range = clauseRange(sourceText, start, end);
  const clause = sourceText.slice(range.start, range.end);
  return /\b(?:want|interested|choose|chose|selected|prefer|consider|study|studying|major|pursue|apply|target|option|love|like|plan|hope)\b|(?:хочу|интерес[\p{L}]*|выбира[\p{L}]*|выбрал[а]?|предпоч[\p{L}]*|рассматрива[\p{L}]*|учиться|изучать|поступ[\p{L}]*|нравит[\p{L}]*|люблю|планир[\p{L}]*|ориентир[\p{L}]*)|(?:қалай[\p{L}]*|қызығ[\p{L}]*|таңда[\p{L}]*|ұнат[\p{L}]*|қарастыр[\p{L}]*|оқығым|оқуға|оқуды|оқимын|түс[\p{L}]*|жоспар[\p{L}]*)/iu.test(clause);
}

function hasPreferenceEvidence(sourceText: string, pattern: RegExp) {
  return regexMatches(sourceText, pattern).some(match => {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    if (!hasApplicantOwnership(sourceText, start, end) || isNegatedEvidence(sourceText, start, end)) return false;
    const range = clauseRange(sourceText, start, end);
    const clause = sourceText.slice(range.start, range.end);
    return (hasSelfMarker(sourceText, start, end) && hasPreferenceIntent(sourceText, start, end))
      || /^\s*(?:choose|prefer|consider|study|выбираю|предпочитаю|рассматриваю|таңдаймын|қарастырамын)\b/iu.test(clause)
      || isDirectShortAnswer(clause);
  });
}

function hasPositiveOwnedEvidence(sourceText: string, pattern: RegExp, rejectFutureOrGoal = false) {
  return regexMatches(sourceText, pattern).some(match => {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    const range = clauseRange(sourceText, start, end);
    return hasApplicantOwnership(sourceText, start, end)
      && !isNegatedEvidence(sourceText, start, end)
      && (!rejectFutureOrGoal || !hasFutureOrGoalEvidence(sourceText, start, end))
      && (hasSelfMarker(sourceText, start, end) || isDirectShortAnswer(sourceText.slice(range.start, range.end)));
  });
}

function hasOwnedDirectEvidence(sourceText: string, pattern: RegExp) {
  return regexMatches(sourceText, pattern).some(match => {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    return hasApplicantOwnership(sourceText, start, end)
      && !isNegatedEvidence(sourceText, start, end)
      && !hasRequirementContext(sourceText, start, end)
      && (hasSelfMarker(sourceText, start, end)
        || isDirectShortAnswer(sourceText.slice(clauseRange(sourceText, start, end).start, clauseRange(sourceText, start, end).end))
        || /\b(?:budget|бюджет|қаражат)\b/iu.test(sourceText.slice(start, end)));
  });
}

function hasLinkedOwnedEvidence(sourceText: string, valuePattern: RegExp, labelPattern: RegExp) {
  const labels = regexMatches(sourceText, labelPattern);
  return regexMatches(sourceText, valuePattern).some(match => {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    const range = clauseRange(sourceText, start, end);
    const linkedLabel = labels.find(label => {
      const labelStart = label.index ?? 0;
      return labelStart >= range.start && labelStart + label[0].length <= range.end;
    });
    if (!linkedLabel) return false;
    const linkedStart = Math.min(start, linkedLabel.index ?? 0);
    const linkedEnd = Math.max(end, (linkedLabel.index ?? 0) + linkedLabel[0].length);
    return hasApplicantOwnership(sourceText, linkedStart, linkedEnd)
      && !isNegatedEvidence(sourceText, linkedStart, linkedEnd)
      && (hasSelfMarker(sourceText, linkedStart, linkedEnd)
        || isDirectShortAnswer(sourceText.slice(range.start, range.end)));
  });
}

function hasCurrentApplicantLevel(sourceText: string, pattern: RegExp) {
  return regexMatches(sourceText, pattern).some(match => {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    if (!hasApplicantOwnership(sourceText, start, end) || !hasSelfMarker(sourceText, start, end) || isNegatedEvidence(sourceText, start, end)) return false;
    const range = clauseRange(sourceText, start, end);
    const clause = sourceText.slice(range.start, range.end);
    const nearbyBefore = sourceText.slice(Math.max(range.start, start - 36), start);
    const nearbyAfter = sourceText.slice(end, Math.min(range.end, end + 28));
    if (/(?:after|leave\s+after|finish|stay\s+until|go\s+after|после|с|уйти\s+после|остаться\s+на|перейти\s+в)\s*$/iu.test(nearbyBefore)
      || /^\s*(?:сыныптан\s+кейін|сыныпты\s+аяқтағаннан\s+кейін)/iu.test(nearbyAfter)) return false;
    if (/\b(?:tutor|teach)\b.{0,32}\b(?:student|pupil)s?\b|репетитор|препода[\p{L}]*|оқушы[\p{L}]*.{0,20}(?:үйрет|оқыт)/iu.test(clause)) return false;
    if (/\b(?:currently|right\s+now|now)\b|сейчас|в\s+настоящ[\p{L}]*\s+время|қазір/iu.test(clause)) return true;
    return !/\b(?:last\s+year|previously|used\s+to|was|were|next\s+year|soon|will\s+be|going\s+to\s+be)\b|прошл[\p{L}]*\s+год|раньше|учил(?:ся|ась)|был[а]?|следующ[\p{L}]*\s+год|скоро|буду|өткен\s+жыл|бұрын|оқыдым|болдым|келесі\s+жыл|жақында|боламын/iu.test(clause);
  });
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
}

const NAME_STOPWORDS = new Set([
  'хочу', 'учусь', 'планирую', 'собираюсь', 'думаю', 'мне', 'не', 'пока',
  'want', 'study', 'plan', 'planning', 'considering', 'unsure', 'not',
  'қалаймын', 'оқимын', 'жоспарлаймын', 'ойлаймын', 'маған', 'емес',
]);

function hasApplicantNameEvidence(sourceText: string, name: string) {
  if (!/^[\p{L}\p{M}][\p{L}\p{M}'’ -]{1,59}$/u.test(name)) return false;
  const nameWords = name.toLocaleLowerCase().match(/[\p{L}\p{M}]+/gu) ?? [];
  if (nameWords.length === 0 || nameWords.length > 3 || nameWords.some(word => NAME_STOPWORDS.has(word))) return false;
  const escapedName = escapeRegExp(name);
  const pattern = new RegExp(
    `(?:\\bmy\\s+name\\s+is\\s+|\\bi\\s+am\\s+|\\bi['’]m\\s+|меня\\s+зовут\\s+|мо[её]\\s+имя\\s+|(?:^|[^\\p{L}])я\\s+|менің\\s+атым\\s+|(?:^|[^\\p{L}])мен\\s+)${escapedName}(?:мын|мін|бын|бін|пын|пін)?(?![\\p{L}\\p{M}])`,
    'iu',
  );
  return regexMatches(sourceText, pattern).some(match => {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    const immediateAfter = sourceText.slice(end, end + 18);
    return hasApplicantOwnership(sourceText, start, end)
      && !/^\s*(?:is\s+not|not|не|емес)(?!\p{L})/iu.test(immediateAfter);
  });
}

function hasApplicantAgeEvidence(sourceText: string, age: unknown) {
  if (!Number.isInteger(age) || !boundedNumber(age, 10, 100)) return false;
  const value = String(age);
  const pattern = new RegExp(
    `(?:\\bi\\s+am\\s+${value}\\s*(?:years?\\s+old)?\\b|(?:^|[^\\p{L}])мне\\s+${value}\\s*(?:лет|года|год)?(?!\\d)|(?:^|[^\\p{L}])я\\s+${value}[- ]?летн[яяий]+|(?:^|[^\\p{L}])мен\\s+${value}\\s*жастамын)`,
    'iu',
  );
  return regexMatches(sourceText, pattern).some(match => {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    const immediateAfter = sourceText.slice(end, end + 18);
    return hasApplicantOwnership(sourceText, start, end)
      && !/^\s*(?:is\s+not|not|не|емес)(?!\p{L})/iu.test(immediateAfter);
  });
}

function hasGrade9DecisionEvidence(sourceText: string) {
  const routeDecision = /(?:(?:после|с|окончить|закончить|уйти\s+после?)\s*9(?:-?(?:го|й))?(?:\s+класс[а-я]*)?|(?:after|leave\s+after|finish)\s+grade\s*9|9(?:-?сыныптан|\s+сыныптан\s+кейін)).{0,140}(?:10\s*[-–/]\s*11|10(?:-?й)?\s+класс|grade\s*10|колледж|college|ТиПО|ТжКБ)|(?:колледж|college|ТиПО|ТжКБ).{0,140}(?:(?:после|с)\s*9|10\s*[-–/]\s*11|grade\s*9|grade\s*10)/iu;
  return regexMatches(sourceText, routeDecision).some(match => {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    const range = clauseRange(sourceText, start, end);
    const clause = sourceText.slice(range.start, range.end);
    return hasApplicantOwnership(sourceText, start, end)
      && /(?:или|либо|сравн|не\s+зна|не\s+увер|сомнева|or|versus|vs\.?|unsure|not\s+sure|compare|әлде|немесе|салыстыр|сенімді\s+емес)/iu.test(clause);
  });
}

function hasMedicalRouteInterest(sourceText: string) {
  const pattern = /(?:на\s+медика|мед(?:ицинск[а-я]*)?\s*колледж|медколледж|мед(?:ицинск[а-я]*)?\s*(?:универ|вуз)|стать\s+врачом|дәрігер\s+бол|medical\s+(?:college|school)|become\s+a\s+doctor)/iu;
  return regexMatches(sourceText, pattern).some(match => {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    const range = clauseRange(sourceText, start, end);
    const clause = sourceText.slice(range.start, range.end);
    if (/(?:не\s+хочу|не\s+интерес|не\s+нрав|не\s+пойду|don['’]?t\s+want|not\s+interested|қызықпаймын|қаламаймын)/iu.test(clause)) return false;
    return hasApplicantOwnership(sourceText, start, end)
      && (hasPreferenceIntent(sourceText, start, end) || hasGrade9DecisionEvidence(sourceText));
  });
}

const LEVEL_EVIDENCE: Record<(typeof educationLevels)[number], RegExp> = {
  grade_9: /\b(?:grade|class)\s*9\b|\b9(?:th)?\s+grade\b|(?:^|[^\d])9(?:-?[мй])?\s*[-–]?\s*(?:класс(?:е|а)?|сынып(?:та)?)(?![\p{L}\p{N}])/iu,
  grade_10: /\b(?:grade|class)\s*10\b|\b10(?:th)?\s+grade\b|(?:^|[^\d])10(?:-?[мй])?\s*[-–]?\s*(?:класс(?:е|а)?|сынып(?:та)?)(?![\p{L}\p{N}])/iu,
  grade_11: /\b(?:grade|class)\s*11\b|\b11(?:th)?\s+grade\b|(?:^|[^\d])11(?:-?[мй])?\s*[-–]?\s*(?:класс(?:е|а)?|сынып(?:та)?)(?![\p{L}\p{N}])/iu,
  graduate: /\b(?:school\s+graduate|graduated\s+(?:from\s+)?school)\b|выпускник|выпускница|окончил(?:а)?\s+школ|мектеп\s+түлег/iu,
  gap_year: /\bgap\s*year\b|повторн\w*\s+поступ|үзіліс\s+жыл|қайта\s+түсу/iu,
  college_student: /\b(?:college|TVET)\s+student\b|учусь\s+(?:в\s+)?(?:колледж|ТиПО)|колледжде\s+оқимын|ТжКБ.{0,12}оқимын/iu,
  college_graduate: /\b(?:college|TVET)\s+graduate\b|выпускник(?:ца)?\s+(?:колледж|ТиПО)|окончил(?:а)?\s+колледж|колледж\s+түлег|ТжКБ\s+түлег/iu,
};

const FIELD_EVIDENCE: Record<(typeof studyFields)[number], RegExp> = {
  cs_it: /computer\s+science|programming|software|cyber|data\s+science|информат|программ|айти|кибер|деректер|бағдарлам/iu,
  engineering: /engineer|robot|mechatron|инженер|робот|технолог|мехатрон/iu,
  business_econ: /business|econom|finance|management|marketing|бизнес|эконом|финанс|менедж|маркет|қаржы|басқар/iu,
  medicine_bio: /medicine|medical|biology|biotech|pharmacy|медицин|медик|медколледж|(?:^|[^\p{L}])мед\s+колледж|биолог|биотех|фарма|врач|дәрігер/iu,
  design_media: /design|architect|digital\s+media|дизайн|архитект|цифрлық\s+медиа|сәулет/iu,
  humanities_law: /\blaw\b|psycholog|international\s+relations|\bhistory\b|linguist|philolog|translation|құқық|психолог|тарих|право|международн|лингвист|филолог|перевод|аударма/iu,
  creative_arts: /music|film|theatre|painting|animation|\barts?\b|музык|кино|театр|живопис|анимац|өнер/iu,
  sports_tourism: /sport|fitness|tourism|hospitality|спорт|фитнес|туризм|қонақжай/iu,
  military_security: /military|defen[cs]e|national\s+security|военн|оборон|безопасност|әскери|қорғаныс|қауіпсіздік/iu,
  agriculture_environment: /agricultur|veterinar|ecolog|food\s+technology|агро|ветеринар|эколог|ауыл\s+шаруаш|азық/iu,
  aviation_transport: /aviation|pilot|maritime|transport|авиац|пилот|морск|көлік|ұшқыш|теңіз/iu,
};

const COUNTRY_EVIDENCE: Partial<Record<(typeof targetCountries)[number], RegExp>> = {
  kz: /\bKazakhstan\b|Қазақстан|Казахстан|\bKZ\b/iu,
  usa: /\b(?:USA|United\s+States)\b|АҚШ|США/iu,
  canada: /\bCanada\b|Канад[\p{L}]*/iu,
  australia: /\bAustralia\b|Австрали[\p{L}]*/iu,
  turkey: /\b(?:Turkey|Türkiye)\b|Түркия[\p{L}]*|Турц[\p{L}]*/iu,
  uae: /\b(?:UAE|United\s+Arab\s+Emirates)\b|БАӘ|ОАЭ/iu,
  china: /\bChina\b|Қытай[\p{L}]*|Кита[\p{L}]*/iu,
  japan: /\bJapan\b|Жапония[\p{L}]*|Япони[\p{L}]*/iu,
  singapore: /\bSingapore\b|Сингапур/iu,
  malaysia: /\bMalaysia\b|Малайзия/iu,
  hong_kong: /\bHong\s+Kong\b|Гонконг/iu,
  asia_korea: /\b(?:South\s+)?Korea\b|Коре[\p{L}]*/iu,
  eu_germany: /\bGermany\b|Германи[\p{L}]*/iu,
  eu_italy: /\bItaly\b|Итали[\p{L}]*/iu,
  eu_france: /\bFrance\b|Франци[\p{L}]*/iu,
  eu_netherlands: /\bNetherlands\b|Нидерланд[\p{L}]*/iu,
  eu_uk: /\b(?:UK|United\s+Kingdom|Britain)\b|Ұлыбритания[\p{L}]*|Великобритани[\p{L}]*/iu,
  eu_finland: /\bFinland\b|Финлянди[\p{L}]*/iu,
  eu_sweden: /\bSweden\b|Швеци[\p{L}]*/iu,
  eu_poland: /\bPoland\b|Польш[\p{L}]*/iu,
  eu_czech: /\bCzech(?:ia|\s+Republic)?\b|Чехи[\p{L}]*/iu,
  eu_hungary: /\bHungary\b|Мажарстан[\p{L}]*|Венгри[\p{L}]*/iu,
};

const BUDGET_EVIDENCE: Record<(typeof budgets)[number], RegExp> = {
  grant_only: /full\s+(?:grant|scholarship|funding)|(?:grant|scholarship)\s+only|100\s*%\s+(?:grant|funding)|только\s+(?:полный\s+)?грант|полное\s+финансирование|100\s*%\s+грант|тек\s+толық\s+грант|толық\s+қаржыландыру/iu,
  low_5k: /(?:budget|бюджет|қаражат).{0,30}(?:5[\s,]?000|5k)|(?:5[\s,]?000|5k).{0,30}(?:budget|бюджет|қаражат)/iu,
  mid_15k: /(?:budget|бюджет|қаражат).{0,30}(?:15[\s,]?000|15k)|(?:15[\s,]?000|15k).{0,30}(?:budget|бюджет|қаражат)/iu,
  high_30k_plus: /(?:budget|бюджет|қаражат).{0,30}(?:30[\s,]?000|30k)|(?:30[\s,]?000|30k).{0,30}(?:budget|бюджет|қаражат)/iu,
};

type IntakeLanguage = 'ru' | 'kk' | 'en';

export function validateProfileIntake(rawText: string, applicantText?: string, language: IntakeLanguage = 'en'): IntakeResult | null {
  let value: unknown;
  try { value = JSON.parse(rawText); } catch { return null; }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const result = value as Record<string, unknown>;
  const rawProfile = result.profile;
  if (!rawProfile || typeof rawProfile !== 'object' || Array.isArray(rawProfile)) return null;
  if (!Array.isArray(result.observedFields) || !result.observedFields.every(item => isEnumValue(observedFields, item))) return null;
  const observed = new Set(result.observedFields as string[]);
  const source = rawProfile as Record<string, unknown>;
  const profile: Record<string, unknown> = {};
  const sourceText = applicantText ?? '';
  const normalizedSource = sourceText.toLocaleLowerCase();
  const statedNumbers = applicantText === undefined ? null : explicitNumberKeys(applicantText);
  const wasStated = (number: unknown) => (
    typeof number === 'number'
    && (statedNumbers === null || statedNumbers.has(String(Number(number))))
  );
  const put = (key: string, valid: boolean) => {
    if (observed.has(key) && valid) profile[key] = source[key];
  };

  const statedName = typeof source.name === 'string' ? source.name.trim() : '';
  put('name', statedName.length > 0 && statedName.length <= 100 && (
    applicantText === undefined
    || hasApplicantNameEvidence(sourceText, statedName)
  ));
  put('age', Number.isInteger(source.age) && boundedNumber(source.age, 10, 100)
    && wasStated(source.age)
    && (applicantText === undefined || hasApplicantAgeEvidence(sourceText, source.age)));
  const grade9Decision = applicantText === undefined ? false : hasGrade9DecisionEvidence(sourceText);
  put('level', isEnumValue(educationLevels, source.level) && (
    applicantText === undefined
    || hasCurrentApplicantLevel(sourceText, LEVEL_EVIDENCE[source.level])
    || (source.level === 'grade_9' && grade9Decision)
  ));
  const universityGoalEvidence = hasPreferenceEvidence(sourceText, /\b(?:university|degree)\b|университет|(?:^|[^\p{L}])вуз(?:а|е|ы|ом)?(?!\p{L})|универ|университетке|жоғары\s+білім/iu);
  const collegeGoalEvidence = hasPreferenceEvidence(sourceText, /\b(?:college|TVET)\b|колледж|ТиПО|ТжКБ/iu);
  const goalIsSupported = source.educationGoal === 'decide_after_grade_9'
    ? grade9Decision
    : source.educationGoal === 'college'
      ? collegeGoalEvidence && !grade9Decision
      : source.educationGoal === 'university'
        ? universityGoalEvidence && !grade9Decision
        : false;
  put('educationGoal', isEnumValue(educationGoals, source.educationGoal)
    && (applicantText === undefined || goalIsSupported));
  put('targetYear', Number.isInteger(source.targetYear) && boundedNumber(source.targetYear, 2020, 2045)
    && wasStated(source.targetYear)
    && (applicantText === undefined || hasTargetYearEvidence(sourceText, source.targetYear)));
  const fields = stringArray(source.fields, studyFields, 6);
  const evidencedFields = fields?.filter(field => (
    applicantText === undefined
    || hasPreferenceEvidence(sourceText, FIELD_EVIDENCE[field])
    || (field === 'medicine_bio' && hasMedicalRouteInterest(sourceText))
    || (field === 'cs_it' && hasPreferenceEvidence(
      sourceText,
      /(?:study|major\s+in|degree\s+in|interested\s+in|pursue)\s+(?:AI|artificial\s+intelligence)|(?:AI|artificial\s+intelligence)\s+(?:degree|programme|program|field|major)|(?:изучать|учиться\s+на|направление)\s+(?:ИИ|искусственн\w*\s+интеллект)|(?:AI|жасанды\s+интеллект)\s+(?:бағдарламасы|бағыты|мамандығы)/iu,
    ))
    || (field === 'cs_it' && hasPreferenceEvidence(sourceText, /\bIT\b/u))
  ));
  if (observed.has('fields') && evidencedFields?.length) profile.fields = evidencedFields;
  put('gpa', boundedNumber(source.gpa, 0, 5) && wasStated(source.gpa)
    && (applicantText === undefined || hasDirectLabeledNumber(sourceText, source.gpa, /\bGPA\b|grade\s+point|average\s+grade|средн(?:ий|его)\s+балл|орташа\s+балл/iu, 28, 'either', true)));
  put('gpaScale', isEnumValue(['4.0', '5.0'] as const, source.gpaScale) && wasStated(Number(source.gpaScale))
    && (applicantText === undefined || hasDirectLabeledNumber(sourceText, Number(source.gpaScale), /\/|out\s+of|scale|из|шкал|ішінен/iu, 28, 'after_label', true)));
  if (typeof profile.gpa === 'number' && typeof profile.gpaScale === 'string'
    && profile.gpa > Number(profile.gpaScale)) {
    delete profile.gpa;
    delete profile.gpaScale;
  }
  const countries = stringArray(source.targetCountries, targetCountries, 10);
  const evidencedCountries = countries?.filter(country => (
    applicantText === undefined
    || (COUNTRY_EVIDENCE[country] ? hasPreferenceEvidence(sourceText, COUNTRY_EVIDENCE[country]) : false)
    || (country === 'usa' && hasPreferenceEvidence(sourceText, /\bUS\b/u))
  ));
  if (observed.has('targetCountries') && evidencedCountries?.length) profile.targetCountries = evidencedCountries;
  const hasKzCountry = evidencedCountries?.includes('kz') ?? false;
  const hasForeignCountry = evidencedCountries?.some(country => country !== 'kz') ?? false;
  const scopeEvidence = source.admissionScope === 'both'
    ? (hasKzCountry && hasForeignCountry) || hasPreferenceEvidence(sourceText, /(?:both\s+(?:Kazakhstan|domestic).{0,24}(?:abroad|international)|(?:Kazakhstan|domestic).{0,24}(?:and|plus).{0,12}(?:abroad|international)|Қазақстан.{0,30}шетел|Казахстан.{0,30}зарубеж)/iu)
    : source.admissionScope === 'kz'
      ? hasKzCountry || hasPreferenceEvidence(sourceText, /only\s+Kazakhstan|только\s+Казахстан|тек\s+Қазақстан/iu)
      : hasForeignCountry || hasPreferenceEvidence(sourceText, /\babroad\b|study\s+internationally|зарубеж[\p{L}]*|шетел[\p{L}]*/iu);
  put('admissionScope', isEnumValue(admissionScopes, source.admissionScope) && (applicantText === undefined || scopeEvidence));
  const entEvidence: Partial<Record<(typeof entCombinations)[number], RegExp>> = {
    math_physics: /математик.{0,12}физик|math(?:ematics)?.{0,12}physics|математика.{0,12}физика/iu,
    math_informatics: /математик.{0,12}информат|math(?:ematics)?.{0,12}(?:informatics|computer)|математика.{0,12}информатика/iu,
    math_geography: /математик.{0,12}географ|math(?:ematics)?.{0,12}geography/iu,
    biology_chemistry: /биолог.{0,12}хими|biology.{0,12}chemistry/iu,
    biology_geography: /биолог.{0,12}географ|biology.{0,12}geography/iu,
    foreign_world_history: /иностранн.{0,18}всемирн.{0,12}истори|foreign\s+language.{0,18}world\s+history|шет\s+тіл.{0,18}дүниежүзі\s+тарих/iu,
    geography_foreign: /географ.{0,12}иностранн|geography.{0,12}foreign\s+language|география.{0,12}шет\s+тіл/iu,
    world_history_law: /всемирн.{0,12}истори.{0,18}прав|world\s+history.{0,18}law|дүниежүзі\s+тарих.{0,18}құқық/iu,
    world_history_geography: /всемирн.{0,12}истори.{0,18}географ|world\s+history.{0,18}geography|дүниежүзі\s+тарих.{0,18}география/iu,
    language_literature: /язык.{0,12}литератур|language.{0,12}literature|тіл.{0,12}әдебиет/iu,
    chemistry_physics: /хими.{0,12}физик|chemistry.{0,12}physics/iu,
    creative_exams: /creative\s+exam|творческ.{0,12}экзам|шығармашылық.{0,12}емтихан/iu,
  };
  const selectedEntEvidence = isEnumValue(entCombinations, source.entCombination)
    ? entEvidence[source.entCombination]
    : undefined;
  put('entCombination', Boolean(selectedEntEvidence)
    && (applicantText === undefined || hasLinkedOwnedEvidence(sourceText, selectedEntEvidence as RegExp, EXAM_LABELS.ent)));
  put('budget', isEnumValue(budgets, source.budget)
    && (applicantText === undefined || hasOwnedDirectEvidence(sourceText, BUDGET_EVIDENCE[source.budget])));
  for (const [key, min, max] of [
    ['ielts', 0, 9], ['sat', 400, 1600], ['ent', 0, 140], ['toefl', 0, 120], ['duolingo', 10, 160],
  ] as const) {
    if (!observed.has(key)) continue;
    const label = EXAM_LABELS[key];
    if (source[key] === null) {
      if (applicantText === undefined || hasExplicitMissingExam(sourceText, label)) profile[key] = null;
    } else if (boundedNumber(source[key], min, max) && wasStated(source[key])
      && (applicantText === undefined || hasDirectLabeledNumber(sourceText, source[key], label, 28, 'either', true))) {
      profile[key] = source[key];
    }
  }
  if (observed.has('additionalExams') && source.additionalExams && typeof source.additionalExams === 'object' && !Array.isArray(source.additionalExams)) {
    const rawExams = source.additionalExams as Record<string, unknown>;
    const examLimits = {
      nuet: [0, 250],
      ib: [0, 45],
      a_level_ucas: [0, 168],
      gre: [260, 340],
      gmat: [205, 805],
    } as const;
    const exams: Record<string, number> = {};
    for (const [exam, [min, max]] of Object.entries(examLimits)) {
      const score = rawExams[exam];
      if (typeof score === 'number' && boundedNumber(score, min, max) && wasStated(score)
        && (applicantText === undefined || hasDirectLabeledNumber(sourceText, score, EXAM_LABELS[exam as keyof typeof EXAM_LABELS], 28, 'either', true))) exams[exam] = score;
    }
    if (Object.keys(exams).length) profile.additionalExams = exams;
  }
  const olympiadEvidence: Record<(typeof olympiadLevels)[number], RegExp> = {
    none: /no\s+(?:olympiad|competition)\s+(?:award|prize)|нет\s+(?:наград|олимпиад)|олимпиада.{0,20}жоқ|марапат\s+жоқ/iu,
    school: /(?:school|школьн[\p{L}]*|мектеп).{0,16}(?:olympiad|competition|олимпиад)/iu,
    city: /(?:\b(?:city|district)[- ]level\b.{0,8}|\b(?:city|district)\s+|(?:городск[\p{L}]*|районн[\p{L}]*|қалалық|аудандық)\s+)(?:olympiad|competition|олимпиад)/iu,
    republic: /(?:\b(?:national|republic(?:an)?)(?:[- ]level)?\s+|(?:республикан[\p{L}]*|республикалық)\s+)(?:olympiad|competition|олимпиад)/iu,
    international: /(?:\binternational(?:[- ]level)?\s+|(?:международн[\p{L}]*|халықаралық)\s+)(?:olympiad|competition|олимпиад)/iu,
  };
  const olympiadAchievement = /\b(?:joined|participated|competed|won|placed|received|earned)\b|\b(?:participant|contestant|winner|medalist)\b|(?:участвовал[а]?|победил[а]?|выиграл[а]?|занял[а]?|призёр|медалист)|(?:қатыстым|қатысқан|жеңімпаз|жүлде|орын\s+алдым)/iu;
  const hasOlympiadLevel = (level: (typeof olympiadLevels)[number]) => regexMatches(sourceText, olympiadEvidence[level]).some(match => {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    if (!hasApplicantOwnership(sourceText, start, end)) return false;
    const range = clauseRange(sourceText, start, end);
    const clause = sourceText.slice(range.start, range.end);
    const isApplicantStatement = hasSelfMarker(sourceText, start, end) || isDirectShortAnswer(clause);
    if (level === 'none') return !hasRequirementContext(sourceText, start, end) && isApplicantStatement;
    if (isNegatedEvidence(sourceText, start, end) || hasFutureOrGoalEvidence(sourceText, start, end)) return false;
    return isApplicantStatement && olympiadAchievement.test(clause);
  });
  const detectedOlympiadLevel = applicantText === undefined ? source.olympiadLevel : olympiadLevels
    .find(level => hasOlympiadLevel(level));
  put('olympiadLevel', isEnumValue(olympiadLevels, source.olympiadLevel)
    && (applicantText === undefined || detectedOlympiadLevel === source.olympiadLevel));

  const achievementLevelEvidence: Record<(typeof achievementLevels)[number], RegExp> = {
    none: /(?:no|without)\s+(?:sports?|athletic|music|musical)\s+(?:award|achievement|prize)|нет\s+(?:спортивн|музыкальн).{0,18}(?:наград|достижен)|(?:спорттық|музыкалық).{0,18}(?:жетістік|марапат)\s+жоқ/iu,
    school: /\b(?:school|interschool)(?:[- ]level)?\b|школьн[\p{L}]*\s+уров|мектеп(?:тік)?\s+деңгей/iu,
    city: /\b(?:city|district)(?:[- ]level)?\b|городск[\p{L}]*|районн[\p{L}]*|қалалық|аудандық/iu,
    regional: /\bregional(?:[- ]level)?\b|областн[\p{L}]*|региональн[\p{L}]*|облыстық|өңірлік/iu,
    national: /\b(?:national|republican)(?:[- ]level)?\b|республиканск[\p{L}]*|национальн[\p{L}]*|республикалық|ұлттық/iu,
    international: /\binternational(?:[- ]level)?\b|международн[\p{L}]*|халықаралық/iu,
  };
  const sportsContext = /\b(?:sport|athletic|football|soccer|basketball|volleyball|tennis|swimming|boxing|wrestling|gymnastics|chess)\b|спорт[\p{L}]*|футбол[\p{L}]*|баскетбол[\p{L}]*|волейбол[\p{L}]*|теннис[\p{L}]*|плавани[\p{L}]*|бокс[\p{L}]*|борьб[\p{L}]*|гимнастик[\p{L}]*|шахмат[\p{L}]*|жүзу|күрес/iu;
  const musicContext = /\b(?:music|musical|piano|pianist|violin|guitar|vocal|choir|orchestra|composer)\b|музык[\p{L}]*|пианин[\p{L}]*|фортепиан[\p{L}]*|скрипк[\p{L}]*|гитар[\p{L}]*|вокал[\p{L}]*|хор[\p{L}]*|оркестр[\p{L}]*|ән|домбыра|күй/iu;
  const achievementResult = /\b(?:won|winner|placed|place|medal|medalist|laureate|champion|award|prize|received|earned)\b|(?:победил[\p{L}]*|выиграл[\p{L}]*|занял[\p{L}]*|место|призёр|медалист|лауреат|чемпион|наград[\p{L}]*)|(?:жеңімпаз|жүлдегер|орын\s+алдым|медаль|лауреат|чемпион)/iu;
  const explicitNoAchievement = (kind: RegExp) => regexMatches(sourceText, achievementLevelEvidence.none).some(match => {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    const range = clauseRange(sourceText, start, end);
    const clause = sourceText.slice(range.start, range.end);
    return kind.test(clause)
      && hasApplicantOwnership(sourceText, start, end)
      && !hasFutureOrGoalEvidence(sourceText, start, end)
      && (hasSelfMarker(sourceText, start, end) || isDirectShortAnswer(clause));
  });
  const detectedAchievementLevel = (kind: RegExp) => {
    if (explicitNoAchievement(kind)) return 'none';
    const priority = ['international', 'national', 'regional', 'city', 'school'] as const;
    return priority.find(level => regexMatches(sourceText, achievementLevelEvidence[level]).some(match => {
      const start = match.index ?? 0;
      const end = start + match[0].length;
      const range = clauseRange(sourceText, start, end);
      const clause = sourceText.slice(range.start, range.end);
      return kind.test(clause)
        && achievementResult.test(clause)
        && hasApplicantOwnership(sourceText, start, end)
        && !isNegatedEvidence(sourceText, start, end)
        && !hasFutureOrGoalEvidence(sourceText, start, end)
        && (hasSelfMarker(sourceText, start, end) || isDirectShortAnswer(clause));
    }));
  };
  const detectedSportsAchievement = applicantText === undefined ? source.sportsAchievementLevel : detectedAchievementLevel(sportsContext);
  const detectedMusicAchievement = applicantText === undefined ? source.musicAchievementLevel : detectedAchievementLevel(musicContext);
  const acceptsSportsAchievement = isEnumValue(achievementLevels, source.sportsAchievementLevel)
    && detectedSportsAchievement === source.sportsAchievementLevel;
  const acceptsMusicAchievement = isEnumValue(achievementLevels, source.musicAchievementLevel)
    && detectedMusicAchievement === source.musicAchievementLevel;
  put('sportsAchievementLevel', acceptsSportsAchievement);
  put('musicAchievementLevel', acceptsMusicAchievement);
  const sportsAchievementDetails = typeof source.sportsAchievementDetails === 'string' ? source.sportsAchievementDetails.trim() : '';
  const musicAchievementDetails = typeof source.musicAchievementDetails === 'string' ? source.musicAchievementDetails.trim() : '';
  put('sportsAchievementDetails', acceptsSportsAchievement && source.sportsAchievementLevel !== 'none'
    && sportsAchievementDetails.length > 0 && sportsAchievementDetails.length <= 240
    && (applicantText === undefined || normalizedSource.includes(sportsAchievementDetails.toLocaleLowerCase())));
  put('musicAchievementDetails', acceptsMusicAchievement && source.musicAchievementLevel !== 'none'
    && musicAchievementDetails.length > 0 && musicAchievementDetails.length <= 240
    && (applicantText === undefined || normalizedSource.includes(musicAchievementDetails.toLocaleLowerCase())));

  const completedActivity = /(?:\bI\b|\bwe\b).{0,12}(?:have\s+)?(?:volunteer(?:ed)?|built|created|completed|joined|participated).{0,24}(?:project|hackathon|volunteer)?|(?:project|hackathon|volunteer).{0,18}(?:experience|participant|member|completed)|(?:я|мы).{0,12}(?:волонт[\p{L}]*|создал[\p{L}]*|завершил[\p{L}]*|участвовал[\p{L}]*).{0,24}(?:проект|хакатон|волонт)?|(?:проект|хакатон|волонт).{0,18}(?:опыт|участник|заверш[\p{L}]*)|(?:мен|біз).{0,12}(?:ерікт[\p{L}]*|жасадым|аяқтадым|қатыстым).{0,24}(?:жоба|хакатон|ерікт)?|(?:жоба|хакатон|ерікт).{0,18}(?:тәжірибе|қатысушы|аяқтал)/iu;
  const noActivity = /(?:no|without)\s+(?:projects?|hackathons?|volunteer)|(?:do\s+not|don['’]?t|does\s+not|doesn['’]?t)\s+(?:(?:have|do|join)\s+|participate\s+in\s+)(?:any\s+)?(?:projects?|hackathons?|volunteer)|haven['’]?t\s+(?:done|joined)\s+(?:any\s+)?(?:projects?|hackathons?|volunteer)|нет\s+(?:проект|волонт|хакатон)|не\s+(?:участвовал(?:а)?|занимался|занималась).{0,18}(?:проект|волонт|хакатон)|жоба.{0,15}жоқ|ерікт.{0,15}жоқ/iu;
  const hasNoActivity = regexMatches(sourceText, noActivity).some(match => {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    const range = clauseRange(sourceText, start, end);
    return hasApplicantOwnership(sourceText, start, end)
      && !hasFutureOrGoalEvidence(sourceText, start, end)
      && (hasSelfMarker(sourceText, start, end) || isDirectShortAnswer(sourceText.slice(range.start, range.end)));
  });
  put('hasVolunteeringOrProjects', typeof source.hasVolunteeringOrProjects === 'boolean' && (
    applicantText === undefined
    || (source.hasVolunteeringOrProjects
      ? hasPositiveOwnedEvidence(sourceText, completedActivity, true) && !hasNoActivity
      : hasNoActivity)
  ));
  const statedNotes = typeof source.notes === 'string' ? source.notes.trim() : '';
  put('notes', statedNotes.length > 0 && statedNotes.length <= 500
    && (applicantText === undefined || normalizedSource.includes(statedNotes.toLocaleLowerCase())));

  const missingQuestionCopy: Record<IntakeLanguage, Record<string, string>> = {
    ru: {
      level: 'В каком вы сейчас классе или уже окончили школу?', goal: 'Вы строите маршрут в университет, колледж или пока сравниваете колледж с 10–11 классом?', fields: 'Какие направления обучения вам интересны?',
      targetYear: 'На какой год поступления вы ориентируетесь?', countries: 'В каких странах вы хотите учиться?',
      grades: 'Какой у вас средний балл и по какой шкале?', budget: 'Какой годовой бюджет на обучение вы рассматриваете?',
      exams: 'Есть ли у вас уже результаты IELTS, TOEFL, SAT, ЕНТ или других экзаменов?',
      scope: 'Вы рассматриваете Казахстан, зарубежные программы или оба варианта?',
      region: 'В каком городе или регионе вы готовы рассматривать колледж?',
      specialty: 'Что в медицине вам ближе: уход за пациентами, диагностика, фармация, лабораторная работа или другое направление?',
    },
    kk: {
      level: 'Қазір нешінші сыныпта оқисыз немесе мектепті бітірдіңіз бе?', goal: 'Университет, колледж бағытын құрасыз ба, әлде колледжді 10–11 сыныппен салыстырып жүрсіз бе?', fields: 'Қандай оқу бағыттары сізді қызықтырады?',
      targetYear: 'Қай жылы оқуға түсуді жоспарлап отырсыз?', countries: 'Қай елдерде оқығыңыз келеді?',
      grades: 'Орташа балыңыз қандай және ол қай шкала бойынша?', budget: 'Оқуға жылына қандай бюджет қарастырасыз?',
      exams: 'IELTS, TOEFL, SAT, ҰБТ немесе басқа емтихан нәтижелері бар ма?',
      scope: 'Қазақстанды, шетелдік бағдарламаларды немесе екеуін де қарастырасыз ба?',
      region: 'Колледжді қай қалада немесе өңірде қарастыруға дайынсыз?',
      specialty: 'Медицинада сізге не жақын: пациент күтімі, диагностика, фармация, зертхана немесе басқа бағыт па?',
    },
    en: {
      level: 'What grade are you currently in, or have you already graduated from school?', goal: 'Are you building a university route, a college route, or comparing college with Grades 10–11?', fields: 'Which study fields interest you?',
      targetYear: 'Which admission year are you targeting?', countries: 'Which countries would you like to study in?',
      grades: 'What is your average grade and which scale does it use?', budget: 'What annual tuition budget are you considering?',
      exams: 'Do you already have IELTS, TOEFL, SAT, ENT or other exam results?',
      scope: 'Are you considering Kazakhstan, international programmes, or both?',
      region: 'Which city or region would you consider for college?',
      specialty: 'Which side of medicine interests you most: patient care, diagnostics, pharmacy, laboratory work, or something else?',
    },
  };
  const questions = missingQuestionCopy[language];
  const missingQuestions: string[] = [];
  const ask = (condition: boolean, key: keyof typeof questions) => {
    if (condition && missingQuestions.length < 8) missingQuestions.push(questions[key]);
  };
  ask(!('level' in profile), 'level');
  ask(!('educationGoal' in profile), 'goal');
  ask(!('fields' in profile), 'fields');
  ask(!('targetYear' in profile), 'targetYear');
  ask(!('gpa' in profile) || !('gpaScale' in profile), 'grades');
  ask(!('budget' in profile), 'budget');
  const isGrade9Decision = profile.educationGoal === 'decide_after_grade_9';
  const isCollegeGoal = profile.educationGoal === 'college';
  if (isGrade9Decision || isCollegeGoal) {
    ask(true, 'region');
    ask(Array.isArray(profile.fields) && profile.fields.includes('medicine_bio'), 'specialty');
  } else {
    ask(!('targetCountries' in profile), 'countries');
    ask(!['ielts', 'toefl', 'sat', 'ent', 'duolingo', 'additionalExams'].some(key => key in profile), 'exams');
    ask(!('admissionScope' in profile), 'scope');
  }
  if (typeof result.summary !== 'string' || !result.summary.trim() || result.summary.length > 1_000) return null;
  const fieldNames: Record<IntakeLanguage, Partial<Record<(typeof studyFields)[number], string>>> = {
    ru: { medicine_bio: 'медицина и биология' },
    kk: { medicine_bio: 'медицина және биология' },
    en: { medicine_bio: 'medicine and biology' },
  };
  const routeNames: Record<IntakeLanguage, Record<(typeof educationGoals)[number], string>> = {
    ru: { university: 'маршрут в университет', college: 'маршрут в колледж', decide_after_grade_9: 'выбор между колледжем и 10–11 классом' },
    kk: { university: 'университет бағыты', college: 'колледж бағыты', decide_after_grade_9: 'колледж бен 10–11 сынып арасындағы таңдау' },
    en: { university: 'a university route', college: 'a college route', decide_after_grade_9: 'a choice between college and Grades 10–11' },
  };
  const facts: string[] = [];
  if (typeof profile.name === 'string') facts.push(profile.name);
  if (typeof profile.age === 'number') facts.push(language === 'en' ? `age ${profile.age}` : language === 'kk' ? `${profile.age} жаста` : `${profile.age} лет`);
  if (isEnumValue(educationGoals, profile.educationGoal)) facts.push(routeNames[language][profile.educationGoal]);
  if (Array.isArray(profile.fields)) {
    facts.push(...profile.fields.map(field => fieldNames[language][field as (typeof studyFields)[number]]).filter((item): item is string => Boolean(item)));
  }
  const recognized = facts.length > 0 ? facts.join(', ') : (language === 'en' ? 'no form-ready facts yet' : language === 'kk' ? 'сауалнамаға дайын дерек әзірге жоқ' : 'пока нет данных для автозаполнения');
  const decisionNote = isGrade9Decision
    ? (language === 'en'
      ? ' The uncertainty was kept as a route comparison; AI did not choose college or university for you.'
      : language === 'kk'
        ? ' Күмән маршруттарды салыстыру ретінде сақталды; AI сіздің орныңызға колледжді не университетті таңдаған жоқ.'
        : ' Неопределённость сохранена как сравнение маршрутов: AI не выбрал колледж или университет за вас.')
    : '';
  const summary = language === 'ru'
    ? `Распознано: ${recognized}. Проверьте предложенные изменения ниже.${decisionNote}`
    : language === 'kk'
      ? `Танылды: ${recognized}. Төмендегі ұсынылған өзгерістерді тексеріңіз.${decisionNote}`
      : `Recognized: ${recognized}. Review the suggested changes below.${decisionNote}`;
  return { profile, missingQuestions, summary };
}
