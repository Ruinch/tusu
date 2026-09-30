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
type BigFiveKey = 'openness' | 'conscientiousness' | 'extraversion' | 'agreeableness' | 'emotionalStability';
type RiasecKey = 'realistic' | 'investigative' | 'artistic' | 'social' | 'enterprising' | 'conventional';

const BIG_FIVE_KEYS: BigFiveKey[] = ['openness', 'conscientiousness', 'extraversion', 'agreeableness', 'emotionalStability'];
const RIASEC_KEYS: RiasecKey[] = ['realistic', 'investigative', 'artistic', 'social', 'enterprising', 'conventional'];

const fallbackLabels: Record<AppLanguage, {
  bigFive: Record<BigFiveKey, string>;
  riasec: Record<RiasecKey, string>;
}> = {
  ru: {
    bigFive: { openness: 'открытость новому', conscientiousness: 'организованность', extraversion: 'социальная активность', agreeableness: 'сотрудничество', emotionalStability: 'эмоциональная устойчивость' },
    riasec: { realistic: 'практико-технические задачи', investigative: 'исследование и анализ', artistic: 'творческие задачи', social: 'обучение и помощь людям', enterprising: 'инициатива и управление', conventional: 'структура и точность' },
  },
  kk: {
    bigFive: { openness: 'жаңаға ашықтық', conscientiousness: 'ұйымшылдық', extraversion: 'әлеуметтік белсенділік', agreeableness: 'ынтымақтастық', emotionalStability: 'эмоциялық тұрақтылық' },
    riasec: { realistic: 'практикалық-техникалық міндеттер', investigative: 'зерттеу және талдау', artistic: 'шығармашылық міндеттер', social: 'оқыту және адамдарға көмектесу', enterprising: 'бастама және басқару', conventional: 'құрылым және дәлдік' },
  },
  en: {
    bigFive: { openness: 'openness to experience', conscientiousness: 'organisation', extraversion: 'social activity', agreeableness: 'cooperation', emotionalStability: 'emotional stability' },
    riasec: { realistic: 'practical and technical tasks', investigative: 'research and analysis', artistic: 'creative tasks', social: 'teaching and helping people', enterprising: 'initiative and leadership', conventional: 'structure and accuracy' },
  },
};

const fallbackEnvironments: Record<AppLanguage, Record<RiasecKey, string>> = {
  ru: {
    realistic: 'осязаемый результат, инструменты или понятная техническая система',
    investigative: 'данные, причины, гипотезы и возможность докопаться до объяснения',
    artistic: 'свобода подачи и несколько допустимых способов решить задачу',
    social: 'понятная польза для человека, объяснение и обратная связь',
    enterprising: 'ответственность за решение, переговоры и возможность запустить идею',
    conventional: 'ясные правила, порядок, точность и устойчивый процесс',
  },
  kk: {
    realistic: 'көрінетін нәтиже, құралдар немесе түсінікті техникалық жүйе',
    investigative: 'деректер, себептер, гипотезалар және түсініктемеге тереңдеу мүмкіндігі',
    artistic: 'ұсыну еркіндігі және міндетті шешудің бірнеше жарамды жолы',
    social: 'адамға түсінікті пайда, түсіндіру және кері байланыс',
    enterprising: 'шешімге жауапкершілік, келіссөз және идеяны іске қосу мүмкіндігі',
    conventional: 'айқын ережелер, тәртіп, дәлдік және тұрақты үдеріс',
  },
  en: {
    realistic: 'a tangible result, tools, or a clear technical system',
    investigative: 'data, causes, hypotheses, and room to pursue an explanation',
    artistic: 'freedom of expression and several valid ways to solve the task',
    social: 'clear benefit to another person, explanation, and feedback',
    enterprising: 'ownership of a decision, negotiation, and room to launch an idea',
    conventional: 'clear rules, order, accuracy, and a stable process',
  },
};

const fallbackTrials: Record<AppLanguage, Record<RiasecKey, Omit<CompassTrial, 'title'>>> = {
  ru: {
    realistic: { task: 'Соберите, настройте или смоделируйте небольшую техническую систему с понятным входом и результатом.', artifact: 'Рабочая схема, модель или прототип с кратким описанием.', observe: 'Отмечайте интерес к сборке, настройке и поиску неисправностей.', evidence: 'Желание улучшать систему поддержит гипотезу; интерес только к финальной картинке без процесса её ослабит.' },
    investigative: { task: 'Разберите учебный кейс, сформулируйте гипотезы и проверьте их по данным.', artifact: 'Короткий аналитический вывод с таблицей аргументов или источников.', observe: 'Следите, хочется ли уточнять причины и перепроверять объяснение.', evidence: 'Устойчивое любопытство к разбору поддержит гипотезу; быстрое утомление от поиска доказательств её ослабит.' },
    artistic: { task: 'Создайте собственную подачу одной темы в тексте, дизайне или небольшом медиапрототипе.', artifact: 'Законченный макет, текст или визуальная концепция.', observe: 'Сравните интерес к придумыванию, редактированию и защите выбранной идеи.', evidence: 'Желание делать новые версии поддержит гипотезу; дискомфорт от открытой задачи её ослабит.' },
    social: { task: 'Помогите другому человеку освоить небольшой навык и запросите обратную связь.', artifact: 'Инструкция или мини-занятие плюс отзыв участника.', observe: 'Отмечайте интерес к объяснению, адаптации и прогрессу человека.', evidence: 'Энергия от понятной пользы поддержит гипотезу; устойчивое истощение от сопровождения её ослабит.' },
    enterprising: { task: 'Предложите идею небольшой группе и договоритесь о конкретном следующем шаге.', artifact: 'Краткое предложение, список решений и распределение ответственности.', observe: 'Сравните интерес к инициативе, переговорам и ответственности за итог.', evidence: 'Желание двигать идею дальше поддержит гипотезу; интерес только к статусу без работы над решением её ослабит.' },
    conventional: { task: 'Организуйте реальную учебную задачу с правилами, проверкой и учётом результата.', artifact: 'Чек-лист, таблица контроля или аккуратно описанный процесс.', observe: 'Отмечайте, помогает ли точность сохранять внимание или быстро становится монотонной.', evidence: 'Удовлетворение от порядка и надёжности поддержит гипотезу; раздражение от повторяемости её ослабит.' },
  },
  kk: {
    realistic: { task: 'Кірісі мен нәтижесі түсінікті шағын техникалық жүйені жинаңыз, баптаңыз немесе модельдеңіз.', artifact: 'Қысқа сипаттамасы бар жұмыс сызбасы, модель немесе прототип.', observe: 'Жинау, баптау және ақау іздеуге қызығушылықты белгілеңіз.', evidence: 'Жүйені жақсартуға ынта гипотезаны күшейтеді; тек соңғы көрініске қызығу оны әлсіретеді.' },
    investigative: { task: 'Оқу жағдайын талдап, гипотезалар құрып, оларды дерекпен тексеріңіз.', artifact: 'Дәлелдер немесе дереккөздер кестесі бар қысқа талдамалық қорытынды.', observe: 'Себептерді нақтылап, түсіндірмені қайта тексергіңіз келе ме — соны бақылаңыз.', evidence: 'Талдауға тұрақты қызығу гипотезаны күшейтеді; дәлел іздеуден тез шаршау оны әлсіретеді.' },
    artistic: { task: 'Бір тақырыпты мәтін, дизайн немесе шағын медиапрототип түрінде өз тәсіліңізбен ұсыныңыз.', artifact: 'Аяқталған макет, мәтін немесе визуалды тұжырымдама.', observe: 'Идея ойлап табу, өңдеу және таңдауды қорғауға қызығушылықты салыстырыңыз.', evidence: 'Жаңа нұсқа жасағыңыз келуі гипотезаны күшейтеді; ашық тапсырмадан қиналу оны әлсіретеді.' },
    social: { task: 'Басқа адамға шағын дағдыны меңгеруге көмектесіп, кері байланыс сұраңыз.', artifact: 'Нұсқаулық немесе шағын сабақ және қатысушы пікірі.', observe: 'Түсіндіру, бейімдеу және адамның ілгерілеуіне қызығушылықты белгілеңіз.', evidence: 'Нақты пайдадан қуат алу гипотезаны күшейтеді; сүйемелдеуден тұрақты шаршау оны әлсіретеді.' },
    enterprising: { task: 'Шағын топқа идея ұсынып, нақты келесі қадам туралы келісіңіз.', artifact: 'Қысқа ұсыныс, шешімдер тізімі және жауапкершілікті бөлу.', observe: 'Бастамаға, келіссөзге және нәтижеге жауапкершілікке қызығушылықты салыстырыңыз.', evidence: 'Идеяны ілгерілету ниеті гипотезаны күшейтеді; тек мәртебеге қызығу оны әлсіретеді.' },
    conventional: { task: 'Нақты оқу міндетін ережелермен, тексерумен және нәтиже есебімен ұйымдастырыңыз.', artifact: 'Чек-лист, бақылау кестесі немесе анық сипатталған үдеріс.', observe: 'Дәлдік назарды ұстай ма, әлде тез бірсарынды бола ма — соны бақылаңыз.', evidence: 'Тәртіп пен сенімділіктен қанағат алу гипотезаны күшейтеді; қайталанудан тітіркену оны әлсіретеді.' },
  },
  en: {
    realistic: { task: 'Build, configure, or simulate a small technical system with a clear input and result.', artifact: 'A working diagram, model, or prototype with a short explanation.', observe: 'Notice your interest in assembly, adjustment, and troubleshooting.', evidence: 'Wanting to improve the system supports the hypothesis; caring only about the final appearance weakens it.' },
    investigative: { task: 'Analyse a study case, form hypotheses, and test them against evidence.', artifact: 'A short analytical conclusion with a table of evidence or sources.', observe: 'Notice whether you want to clarify causes and challenge the explanation.', evidence: 'Sustained curiosity during analysis supports the hypothesis; rapid fatigue from evidence-seeking weakens it.' },
    artistic: { task: 'Give one topic an original treatment through writing, design, or a small media prototype.', artifact: 'A finished mock-up, text, or visual concept.', observe: 'Compare your interest in ideation, revision, and defending the chosen concept.', evidence: 'Wanting to make further versions supports the hypothesis; discomfort with an open brief weakens it.' },
    social: { task: 'Help another person learn one small skill and ask for feedback.', artifact: 'An instruction or mini-lesson plus the learner’s feedback.', observe: 'Notice your interest in explaining, adapting, and seeing the person progress.', evidence: 'Energy from creating clear benefit supports the hypothesis; sustained exhaustion from support work weakens it.' },
    enterprising: { task: 'Pitch an idea to a small group and agree on a concrete next step.', artifact: 'A short proposal, decision list, and allocation of responsibility.', observe: 'Compare your interest in initiative, negotiation, and ownership of the outcome.', evidence: 'Wanting to move the idea forward supports the hypothesis; interest only in status weakens it.' },
    conventional: { task: 'Organise a real study task with rules, checks, and result tracking.', artifact: 'A checklist, tracking table, or clearly documented process.', observe: 'Notice whether precision sustains attention or quickly becomes monotonous.', evidence: 'Satisfaction from order and reliability supports the hypothesis; irritation with repetition weakens it.' },
  },
};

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

const fallbackCopy = {
  ru: {
    portrait: (interests: string, behaviours: string, bridge: string) => `В вашем профиле соединяются интерес к направлениям «${interests}» и привычные способы действовать «${behaviours}». Это не набор отдельных ярлыков, а гипотеза о роли: вам важны и содержание задачи, и понятный способ довести её до результата.${bridge}`,
    quietInfluence: ' Интерес к инициативе при более низкой социальной активности может проявляться через подготовку, предметную экспертизу, переговоры один на один и ответственность за решение — постоянная публичность для этого не обязательна.',
    practicalTeam: ' Практический интерес вместе с выраженным сотрудничеством стоит проверять в задачах, где осязаемый результат создаётся с учётом людей и обратной связи.',
    decisions: (plan: string, novelty: string, interaction: string) => `При принятии решений вам полезны ${plan}. Новое легче проверять через ${novelty}, а взаимодействие — через ${interaction}. Сравнивайте не только качество результата, но и устойчивость внимания во время работы.`,
    environment: (first: string, second: string) => `Наиболее информативна среда, где есть ${first}, а также ${second}. Лучше небольшая реальная задача с ясным результатом и обратной связью, чем абстрактный рассказ о профессии.`,
    drains: (behaviour: string, interest: string) => `Быстрее утомлять может режим, который постоянно требует «${behaviour}», а задачи типа «${interest}» сейчас вызывают меньше интереса. Это не запрет: эти границы нужно проверить в короткой реальной работе.`,
    directionFit: (interests: string) => `Вариант уже входит в ваш маршрут и его стоит проверить на задачах, связанных с направлениями «${interests}».`,
    directionTension: (behaviour: string) => `Формат может не совпасть с профилем, если обучение постоянно требует режима «${behaviour}» без возможности подготовиться или распределить нагрузку.`,
    directionTest: (task: string, artifact: string) => `${task} Сохраните результат: ${artifact.toLocaleLowerCase()}`,
    bottomLine: (interests: string) => `Сначала проверяйте связку «${interests}» через реальные задания, затем сравнивайте интерес к процессу, энергию после работы и желание повторить. Порядок вариантов маршрута меняйте по результатам этих проб, а не по одному названию профессии.`,
    caveat: 'Это интерпретация самоотчёта для профориентации по модели Голланда RIASEC и Big Five, а не диагноз, оценка способностей или гарантия выбора профессии.',
    planHigh: 'ясный план, критерии готовности и видимый прогресс', planLow: 'короткие этапы и внешняя фиксация следующего шага', planMid: 'достаточно ясная цель с возможностью корректировать план',
    noveltyHigh: 'сравнение нескольких подходов и самостоятельный поиск', noveltyLow: 'конкретный пример, знакомую опору и постепенное усложнение', noveltyMid: 'один новый элемент внутри понятной задачи',
    interactionHigh: 'обсуждение и быструю обратную связь', interactionLow: 'предварительную подготовку и разговор в небольшой группе', interactionMid: 'чередование самостоятельной работы и обсуждения',
    trialTitle: (label: string) => `Проба: ${label}`,
  },
  kk: {
    portrait: (interests: string, behaviours: string, bridge: string) => `Профиліңізде «${interests}» бағыттарына қызығушылық пен «${behaviours}» әрекет тәсілдері бірігеді. Бұл жеке белгілер тізімі емес, рөл туралы гипотеза: міндеттің мазмұны да, оны түсінікті нәтижеге жеткізу тәсілі де маңызды.${bridge}`,
    quietInfluence: ' Әлеуметтік белсенділік төменірек болғанда бастама дайындық, пәндік сараптама, жеке келіссөз және шешімге жауапкершілік арқылы көрінуі мүмкін — үнемі көпшілік алдында болу міндетті емес.',
    practicalTeam: ' Практикалық қызығушылық пен айқын ынтымақтастықты нақты нәтиже адамдар мен кері байланысты ескеріп жасалатын міндеттерде тексерген дұрыс.',
    decisions: (plan: string, novelty: string, interaction: string) => `Шешім қабылдағанда ${plan} пайдалы. Жаңаны ${novelty}, ал өзара әрекетті ${interaction} арқылы тексеру оңайырақ. Нәтиже сапасымен қатар жұмыс кезіндегі назар тұрақтылығын да салыстырыңыз.`,
    environment: (first: string, second: string) => `${first}, сонымен бірге ${second} бар орта ең ақпаратты болады. Мамандық туралы абстрактілі әңгімеден гөрі нәтижесі мен кері байланысы анық шағын нақты міндет пайдалырақ.`,
    drains: (behaviour: string, interest: string) => `Үнемі «${behaviour}» режимін талап ететін орта тезірек шаршатуы мүмкін, ал «${interest}» түріндегі міндеттер қазір азырақ қызықтырады. Бұл тыйым емес: шекараны қысқа нақты жұмыста тексеріңіз.`,
    directionFit: (interests: string) => `Бұл нұсқа маршрутыңызда бар және оны «${interests}» бағыттарына жақын міндеттермен тексерген дұрыс.`,
    directionTension: (behaviour: string) => `Егер оқу үнемі дайындалуға немесе жүктемені бөлуге мүмкіндік бермей, «${behaviour}» режимін талап етсе, формат профильге сәйкес келмеуі мүмкін.`,
    directionTest: (task: string, artifact: string) => `${task} Нәтижені сақтаңыз: ${artifact.toLocaleLowerCase()}`,
    bottomLine: (interests: string) => `Алдымен «${interests}» байланысын нақты тапсырмалармен тексеріп, кейін үдеріске қызығуды, жұмыстан кейінгі қуатты және қайталау ниетін салыстырыңыз. Маршруттағы нұсқалар ретін мамандық атауына емес, осы сынақтарға сүйеніп өзгертіңіз.`,
    caveat: 'Бұл Холландтың RIASEC моделі мен Big Five бойынша кәсіби бағдарға арналған өзіндік есепті түсіндіру; диагноз, қабілет бағасы немесе мамандық таңдауға кепілдік емес.',
    planHigh: 'айқын жоспар, дайындық өлшемдері және көрінетін ілгерілеу', planLow: 'қысқа кезеңдер және келесі қадамды сырттай белгілеу', planMid: 'жоспарды түзетуге болатын жеткілікті айқын мақсат',
    noveltyHigh: 'бірнеше тәсілді салыстыру және дербес іздеу', noveltyLow: 'нақты мысал, таныс тірек және біртіндеп күрделендіру', noveltyMid: 'түсінікті міндет ішіндегі бір жаңа элемент',
    interactionHigh: 'талқылау және жылдам кері байланыс', interactionLow: 'алдын ала дайындық және шағын топтағы әңгіме', interactionMid: 'дербес жұмыс пен талқылауды кезектестіру',
    trialTitle: (label: string) => `Сынақ: ${label}`,
  },
  en: {
    portrait: (interests: string, behaviours: string, bridge: string) => `Your profile combines interest in “${interests}” with the working patterns “${behaviours}”. This is not a list of labels but a role hypothesis: both the substance of the task and a clear way to carry it through matter.${bridge}`,
    quietInfluence: ' With lower social activity, initiative may show through preparation, subject expertise, one-to-one negotiation, and ownership of a decision; constant public visibility is not required.',
    practicalTeam: ' Practical interest combined with strong cooperation is worth testing in tasks where a tangible result is produced with people and feedback in mind.',
    decisions: (plan: string, novelty: string, interaction: string) => `When making decisions, ${plan} may help. Test novelty through ${novelty}, and interaction through ${interaction}. Compare not only result quality but also how steadily your attention holds during the work.`,
    environment: (first: string, second: string) => `The most informative environment includes ${first}, together with ${second}. A small real task with a clear outcome and feedback is more useful than an abstract description of a career.`,
    drains: (behaviour: string, interest: string) => `A setting that constantly demands “${behaviour}” may be more draining, while “${interest}” tasks currently attract you less. This is not a prohibition: test both boundaries through short real work.`,
    directionFit: (interests: string) => `This option is already part of your route and is worth testing through tasks connected with “${interests}”.`,
    directionTension: (behaviour: string) => `The format may be a weaker fit if study constantly demands “${behaviour}” without room to prepare or manage the load.`,
    directionTest: (task: string, artifact: string) => `${task} Keep the result: ${artifact.toLocaleLowerCase()}`,
    bottomLine: (interests: string) => `Test the “${interests}” combination through real tasks first, then compare process interest, energy after the work, and desire to repeat it. Change the order of route options from this evidence rather than from a job title alone.`,
    caveat: 'This is a self-report interpretation for career exploration using the Holland RIASEC model and Big Five, not a diagnosis, ability assessment, or career guarantee.',
    planHigh: 'a clear plan, definition of done, and visible progress', planLow: 'short stages and an external record of the next step', planMid: 'a sufficiently clear goal with room to revise the plan',
    noveltyHigh: 'comparing several approaches and exploring independently', noveltyLow: 'a concrete example, a familiar anchor, and gradual complexity', noveltyMid: 'one new element inside a clear task',
    interactionHigh: 'discussion and quick feedback', interactionLow: 'advance preparation and a small-group conversation', interactionMid: 'alternating independent work with discussion',
    trialTitle: (label: string) => `Trial: ${label}`,
  },
} as const;

function readPersonalizationText(context: SafeContext, key: 'personality' | 'career') {
  const profile = isRecord(context.profile) ? context.profile : null;
  const personalization = profile && isRecord(profile.personalization) ? profile.personalization : null;
  return personalization && typeof personalization[key] === 'string' ? personalization[key] : '';
}

function parseScores<K extends string>(text: string, keys: K[]) {
  const scores = {} as Record<K, number>;
  for (const key of keys) {
    const match = text.match(new RegExp(`(?:^|[,;\\s])${key}\\s*=\\s*(\\d{1,3})(?=$|[,;.\\s])`, 'iu'));
    const value = match ? Number(match[1]) : Number.NaN;
    if (Number.isFinite(value) && value >= 0 && value <= 100) scores[key] = value;
  }
  return scores;
}

function rankedKeys<K extends string>(keys: K[], scores: Partial<Record<K, number>>) {
  return [...keys].sort((a, b) => (scores[b] ?? 50) - (scores[a] ?? 50) || keys.indexOf(a) - keys.indexOf(b));
}

function chooseLevel(score: number | undefined, low: string, mid: string, high: string) {
  if (score !== undefined && score <= 35) return low;
  if (score !== undefined && score >= 65) return high;
  return mid;
}

export function buildCompassFallback(context: SafeContext, language: AppLanguage) {
  const labels = fallbackLabels[language];
  const c = fallbackCopy[language];
  const bigFiveScores = parseScores(readPersonalizationText(context, 'personality'), BIG_FIVE_KEYS);
  const riasecScores = parseScores(readPersonalizationText(context, 'career'), RIASEC_KEYS);
  const behaviourRanking = rankedKeys(BIG_FIVE_KEYS, bigFiveScores);
  const interestRanking = rankedKeys(RIASEC_KEYS, riasecScores);
  const leadingBehaviours = behaviourRanking.slice(0, 2);
  const leadingInterests = interestRanking.slice(0, 2);
  const lowestBehaviour = behaviourRanking.at(-1) ?? 'extraversion';
  const lowestInterest = interestRanking.at(-1) ?? 'conventional';
  const behaviourText = leadingBehaviours.map(key => labels.bigFive[key]).join(' + ');
  const interestText = leadingInterests.map(key => labels.riasec[key]).join(' + ');
  let bridge = '';
  if (leadingInterests.includes('enterprising') && (bigFiveScores.extraversion ?? 50) <= 35) bridge += c.quietInfluence;
  if (leadingInterests.includes('realistic') && (bigFiveScores.agreeableness ?? 50) >= 65) bridge += c.practicalTeam;
  const plan = chooseLevel(bigFiveScores.conscientiousness, c.planLow, c.planMid, c.planHigh);
  const novelty = chooseLevel(bigFiveScores.openness, c.noveltyLow, c.noveltyMid, c.noveltyHigh);
  const interaction = chooseLevel(bigFiveScores.extraversion, c.interactionLow, c.interactionMid, c.interactionHigh);
  const trialKeys = interestRanking.slice(0, 3);
  const trials = trialKeys.map(key => ({
    title: c.trialTitle(labels.riasec[key]),
    ...fallbackTrials[language][key],
  }));
  const routeDirections = recommendationLabels(context).slice(0, 3).map((recommendation, index) => {
    const trial = fallbackTrials[language][trialKeys[index] ?? leadingInterests[0]];
    return {
      recommendationId: recommendation.id,
      fit: c.directionFit(interestText),
      tension: c.directionTension(labels.bigFive[lowestBehaviour]),
      test: c.directionTest(trial.task, trial.artifact),
    };
  });

  return formatCompassAnalysis({
    portrait: c.portrait(interestText, behaviourText, bridge),
    decisions: c.decisions(plan, novelty, interaction),
    environment: c.environment(fallbackEnvironments[language][leadingInterests[0]], fallbackEnvironments[language][leadingInterests[1]]),
    directions: routeDirections,
    drains: c.drains(labels.bigFive[lowestBehaviour], labels.riasec[lowestInterest]),
    trials,
    bottomLine: c.bottomLine(interestText),
    caveat: c.caveat,
  }, language, context);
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
