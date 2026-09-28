import type { AppLanguage, SafeContext } from './chachPayload.js';

export const COMPASS_ANALYSIS_FORMAT = {
  type: 'json_schema',
  name: 'compass_analysis',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    required: [
      'portrait',
      'decisions',
      'environment',
      'directions',
      'drains',
      'trials',
      'bottomLine',
      'caveat',
    ],
    properties: {
      portrait: { type: 'string' },
      decisions: { type: 'string' },
      environment: { type: 'string' },
      directions: {
        type: 'array',
        maxItems: 3,
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['recommendationId', 'fit', 'tension', 'test'],
          properties: {
            recommendationId: { type: 'string' },
            fit: { type: 'string' },
            tension: { type: 'string' },
            test: { type: 'string' },
          },
        },
      },
      drains: { type: 'string' },
      trials: {
        type: 'array',
        minItems: 3,
        maxItems: 3,
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['title', 'task', 'artifact', 'observe', 'evidence'],
          properties: {
            title: { type: 'string' },
            task: { type: 'string' },
            artifact: { type: 'string' },
            observe: { type: 'string' },
            evidence: { type: 'string' },
          },
        },
      },
      bottomLine: { type: 'string' },
      caveat: { type: 'string' },
    },
  },
} as const;

type CompassDirection = {
  recommendationId: string;
  fit: string;
  tension: string;
  test: string;
};

type CompassTrial = {
  title: string;
  task: string;
  artifact: string;
  observe: string;
  evidence: string;
};

export type CompassAnalysis = {
  portrait: string;
  decisions: string;
  environment: string;
  directions: CompassDirection[];
  drains: string;
  trials: CompassTrial[];
  bottomLine: string;
  caveat: string;
};

type RecommendationLabel = { id: string; label: string };

const isRecord = (value: unknown): value is Record<string, unknown> => (
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)
);

function cleanText(value: unknown, maxChars: number, minChars = 12) {
  if (typeof value !== 'string') return '';
  const text = Array.from(value, character => {
    const code = character.charCodeAt(0);
    return code <= 8 || code === 11 || code === 12 || (code >= 14 && code <= 31) || code === 127
      ? ' '
      : character;
  }).join('').replace(/\s+/gu, ' ').trim().slice(0, maxChars);
  return text.length >= minChars ? text : '';
}

function recommendationLabels(context: SafeContext): RecommendationLabel[] {
  if (!Array.isArray(context.recommendations)) return [];
  return context.recommendations.flatMap(item => {
    if (!isRecord(item) || typeof item.id !== 'string') return [];
    const id = item.id.trim();
    if (!/^[a-z0-9-]{1,100}$/iu.test(id)) return [];
    const primary = cleanText(item.specialty, 180, 1)
      || cleanText(item.programme, 180, 1)
      || cleanText(item.university, 180, 1)
      || id;
    const secondary = cleanText(item.university, 140, 1)
      || cleanText(item.qualification, 140, 1);
    return [{ id, label: secondary && secondary !== primary ? `${primary} — ${secondary}` : primary }];
  }).slice(0, 8);
}

function readDirection(value: unknown, allowedIds: Set<string>): CompassDirection | null {
  if (!isRecord(value) || typeof value.recommendationId !== 'string') return null;
  const recommendationId = value.recommendationId.trim();
  if (!allowedIds.has(recommendationId)) return null;
  const fit = cleanText(value.fit, 700);
  const tension = cleanText(value.tension, 600);
  const test = cleanText(value.test, 600);
  return fit && tension && test ? { recommendationId, fit, tension, test } : null;
}

function readTrial(value: unknown): CompassTrial | null {
  if (!isRecord(value)) return null;
  const title = cleanText(value.title, 120, 3);
  const task = cleanText(value.task, 500);
  const artifact = cleanText(value.artifact, 350);
  const observe = cleanText(value.observe, 500);
  const evidence = cleanText(value.evidence, 600);
  return title && task && artifact && observe && evidence
    ? { title, task, artifact, observe, evidence }
    : null;
}

export function validateCompassAnalysis(rawText: string, context: SafeContext): CompassAnalysis | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return null;
  }
  if (!isRecord(parsed)) return null;

  const labels = recommendationLabels(context);
  const allowedIds = new Set(labels.map(item => item.id));
  if (!Array.isArray(parsed.directions) || !Array.isArray(parsed.trials)) return null;
  const directions = parsed.directions.map(item => readDirection(item, allowedIds));
  const expectedDirectionCount = Math.min(3, allowedIds.size);
  if (directions.some(item => item === null)
    || directions.length !== expectedDirectionCount
    || new Set(directions.map(item => item?.recommendationId)).size !== directions.length) return null;

  const trials = parsed.trials.map(readTrial);
  if (trials.length !== 3
    || trials.some(item => item === null)
    || new Set(trials.map(item => item?.title.toLocaleLowerCase())).size !== 3) return null;

  const portrait = cleanText(parsed.portrait, 1_000, 30);
  const decisions = cleanText(parsed.decisions, 900, 30);
  const environment = cleanText(parsed.environment, 800, 30);
  const drains = cleanText(parsed.drains, 800, 30);
  const bottomLine = cleanText(parsed.bottomLine, 700, 24);
  const caveat = cleanText(parsed.caveat, 280, 12);
  if (!portrait || !decisions || !environment || !drains || !bottomLine || !caveat) return null;

  return {
    portrait,
    decisions,
    environment,
    directions: directions as CompassDirection[],
    drains,
    trials: trials as CompassTrial[],
    bottomLine,
    caveat,
  };
}

const copy = {
  ru: {
    portrait: 'Портрет в работе', decisions: 'Как я действую и принимаю решения', environment: 'Среда, где я раскрываюсь',
    directions: 'Приоритетные направления из моего маршрута', drains: 'Что может утомлять или мешать', trials: 'Учебные пробы', bottomLine: 'Итог',
    priority: ['Основной вариант', 'Второй вариант', 'Запасной вариант'],
    fit: 'Почему подходит', tension: 'Что может не совпасть', test: 'Что проверить',
    task: 'Задача', artifact: 'Результат работы', observe: 'Что наблюдать', evidence: 'Что подтвердит или ослабит вывод',
    noDirections: 'В текущем маршруте пока нет вариантов, которые можно честно расставить по приоритету.',
  },
  kk: {
    portrait: 'Жұмыстағы портрет', decisions: 'Қалай әрекет етемін және шешім қабылдаймын', environment: 'Маған қолайлы орта',
    directions: 'Маршрутымдағы басым бағыттар', drains: 'Не шаршатуы немесе кедергі келтіруі мүмкін', trials: 'Оқу сынақтары', bottomLine: 'Қорытынды',
    priority: ['Негізгі нұсқа', 'Екінші нұсқа', 'Қосалқы нұсқа'],
    fit: 'Неге сәйкес келеді', tension: 'Не сәйкес келмеуі мүмкін', test: 'Нені тексеру керек',
    task: 'Тапсырма', artifact: 'Жұмыс нәтижесі', observe: 'Нені бақылау керек', evidence: 'Қандай нәтиже қорытындыны күшейтеді не әлсіретеді',
    noDirections: 'Қазіргі маршрутта басымдық бойынша адал реттеуге болатын нұсқалар әлі жоқ.',
  },
  en: {
    portrait: 'Working portrait', decisions: 'How I act and make decisions', environment: 'Environment where I work best',
    directions: 'Priority directions from my route', drains: 'What may drain or hinder me', trials: 'Learning trials', bottomLine: 'Bottom line',
    priority: ['Primary option', 'Second option', 'Reserve option'],
    fit: 'Why it fits', tension: 'What may conflict', test: 'What to test',
    task: 'Task', artifact: 'Work product', observe: 'What to observe', evidence: 'What would strengthen or weaken the finding',
    noDirections: 'The current route does not yet contain options that can be ranked honestly.',
  },
} as const;

export function formatCompassAnalysis(report: CompassAnalysis, language: AppLanguage, context: SafeContext) {
  const labels = new Map(recommendationLabels(context).map(item => [item.id, item.label]));
  const c = copy[language];
  const directionText = report.directions.length
    ? report.directions.map((direction, index) => [
      `${c.priority[index]} — ${labels.get(direction.recommendationId) ?? direction.recommendationId}`,
      `${c.fit}: ${direction.fit}`,
      `${c.tension}: ${direction.tension}`,
      `${c.test}: ${direction.test}`,
    ].join('\n')).join('\n\n')
    : c.noDirections;
  const trialText = report.trials.map(trial => [
    trial.title,
    `${c.task}: ${trial.task}`,
    `${c.artifact}: ${trial.artifact}`,
    `${c.observe}: ${trial.observe}`,
    `${c.evidence}: ${trial.evidence}`,
  ].join('\n')).join('\n\n');

  return [
    `${c.portrait}\n${report.portrait}`,
    `${c.decisions}\n${report.decisions}`,
    `${c.environment}\n${report.environment}`,
    `${c.directions}\n${directionText}`,
    `${c.drains}\n${report.drains}`,
    `${c.trials}\n${trialText}`,
    `${c.bottomLine}\n${report.bottomLine}\n\n${report.caveat}`,
  ].join('\n\n');
}
