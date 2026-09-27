import type { AppLanguage } from '../i18n/messages';

export type BigFiveDimension = 'openness' | 'conscientiousness' | 'extraversion' | 'agreeableness' | 'emotionalStability';
export type RiasecDimension = 'realistic' | 'investigative' | 'artistic' | 'social' | 'enterprising' | 'conventional';

export const BIG_FIVE_DIMENSIONS: BigFiveDimension[] = ['openness', 'conscientiousness', 'extraversion', 'agreeableness', 'emotionalStability'];
export const RIASEC_DIMENSIONS: RiasecDimension[] = ['realistic', 'investigative', 'artistic', 'social', 'enterprising', 'conventional'];

type LocalizedText = Record<AppLanguage, string>;
export type AssessmentItem<D extends string> = { id: string; dimension: D; reverse?: boolean; prompt: LocalizedText };

const text = (ru: string, kk: string, en: string): LocalizedText => ({ ru, kk, en });

const interleaveByDimension = <D extends string>(
  pool: AssessmentItem<D>[],
  dimensions: D[],
  itemOrder: number[],
) => itemOrder.flatMap(itemIndex => dimensions.map(dimension => {
  const item = pool.filter(candidate => candidate.dimension === dimension)[itemIndex];
  if (!item) throw new Error(`Missing assessment item for ${dimension} at ${itemIndex}`);
  return item;
}));

// TYSU short form: a balanced, non-clinical selection inspired by public-domain IPIP Big Five markers.
const BIG_FIVE_ITEM_POOL: AssessmentItem<BigFiveDimension>[] = [
  { id: 'o1', dimension: 'openness', prompt: text('Мне интересно разбираться в незнакомых идеях, даже если они не дают быстрой практической пользы.', 'Тез практикалық пайда бермесе де, бейтаныс идеяларды зерттеу маған қызық.', 'I enjoy exploring unfamiliar ideas even when they have no immediate practical use.') },
  { id: 'o2', dimension: 'openness', prompt: text('Я легко представляю несколько разных способов решить одну задачу.', 'Бір мәселені шешудің бірнеше түрлі жолын оңай елестетемін.', 'I can readily imagine several different ways to solve the same problem.') },
  { id: 'o3', dimension: 'openness', prompt: text('Искусство, дизайн, музыка или литература часто заставляют меня задуматься.', 'Өнер, дизайн, музыка немесе әдебиет мені жиі ойландырады.', 'Art, design, music, or literature often gives me something to think about.') },
  { id: 'o4', dimension: 'openness', reverse: true, prompt: text('Я стараюсь избегать разговоров об абстрактных идеях.', 'Абстрактілі идеялар туралы әңгімелерден аулақ болуға тырысамын.', 'I tend to avoid conversations about abstract ideas.') },
  { id: 'o5', dimension: 'openness', reverse: true, prompt: text('Мне спокойнее всегда действовать привычным способом, даже когда есть новые варианты.', 'Жаңа нұсқалар болса да, үнемі үйреншікті тәсілмен әрекет еткенде өзімді тыныш сезінемін.', 'I prefer to keep using familiar methods even when new options are available.') },
  { id: 'o6', dimension: 'openness', reverse: true, prompt: text('Мне редко хочется узнавать, почему люди смотрят на мир иначе.', 'Адамдардың әлемге неге басқаша қарайтынын білуге сирек қызығамын.', 'I am rarely curious about why other people see the world differently.') },

  { id: 'c1', dimension: 'conscientiousness', prompt: text('Перед большой задачей я разбиваю работу на понятные шаги.', 'Үлкен тапсырма алдында жұмысты түсінікті қадамдарға бөлемін.', 'Before a large task, I break the work into clear steps.') },
  { id: 'c2', dimension: 'conscientiousness', prompt: text('Обычно я выполняю обещанное к согласованному сроку.', 'Әдетте уәде еткенімді келісілген мерзімге дейін орындаймын.', 'I usually deliver what I promised by the agreed deadline.') },
  { id: 'c3', dimension: 'conscientiousness', prompt: text('Перед сдачей работы я проверяю детали и возможные ошибки.', 'Жұмысты тапсырар алдында бөлшектер мен ықтимал қателерді тексеремін.', 'Before submitting work, I check details and possible mistakes.') },
  { id: 'c4', dimension: 'conscientiousness', reverse: true, prompt: text('Я часто откладываю важные дела до последнего момента.', 'Маңызды істерді соңғы сәтке дейін жиі кейінге қалдырамын.', 'I often postpone important work until the last moment.') },
  { id: 'c5', dimension: 'conscientiousness', reverse: true, prompt: text('Мне случается бросать начатое, когда исчезает первый интерес.', 'Алғашқы қызығушылық басылғанда, бастаған ісімді тастап кететін кездерім болады.', 'I sometimes abandon work once the initial interest fades.') },
  { id: 'c6', dimension: 'conscientiousness', reverse: true, prompt: text('Из-за беспорядка я регулярно теряю время или забываю важные вещи.', 'Ретсіздіктен үнемі уақыт жоғалтып немесе маңызды нәрселерді ұмытып қаламын.', 'Disorganization regularly costs me time or makes me forget important things.') },

  { id: 'e1', dimension: 'extraversion', prompt: text('В новой группе я могу первым начать разговор.', 'Жаңа топта әңгімені бірінші болып бастай аламын.', 'In a new group, I can be the first person to start a conversation.') },
  { id: 'e2', dimension: 'extraversion', prompt: text('Обсуждение с людьми обычно добавляет мне энергии.', 'Адамдармен пікірлесу әдетте маған қуат береді.', 'Discussing things with other people usually gives me energy.') },
  { id: 'e3', dimension: 'extraversion', prompt: text('Мне комфортно представлять идею перед аудиторией.', 'Идеяны аудитория алдында таныстыру маған ыңғайлы.', 'I feel comfortable presenting an idea to an audience.') },
  { id: 'e4', dimension: 'extraversion', reverse: true, prompt: text('Я стараюсь не привлекать к себе внимание даже тогда, когда мне есть что сказать.', 'Айтарым болса да, өзіме назар аудартпауға тырысамын.', 'I avoid drawing attention to myself even when I have something to say.') },
  { id: 'e5', dimension: 'extraversion', reverse: true, prompt: text('После общения мне обычно нужно надолго остаться одному, чтобы восстановиться.', 'Қарым-қатынастан кейін қалпыма келу үшін әдетте ұзақ уақыт жалғыз қалуым керек.', 'After social interaction, I usually need a long time alone to recover.') },
  { id: 'e6', dimension: 'extraversion', reverse: true, prompt: text('Мне трудно включиться в работу с незнакомой командой.', 'Бейтаныс командамен жұмысқа араласу маған қиын.', 'I find it difficult to join in with an unfamiliar team.') },

  { id: 'a1', dimension: 'agreeableness', prompt: text('Перед спором я стараюсь понять, почему другой человек думает именно так.', 'Дау алдында басқа адамның неге дәл солай ойлайтынын түсінуге тырысамын.', 'Before arguing, I try to understand why the other person thinks that way.') },
  { id: 'a2', dimension: 'agreeableness', prompt: text('В команде я готов искать решение, которое учитывает интересы нескольких людей.', 'Командада бірнеше адамның мүддесін ескеретін шешім іздеуге дайынмын.', 'In a team, I am willing to seek a solution that considers several people’s needs.') },
  { id: 'a3', dimension: 'agreeableness', prompt: text('Я замечаю, когда человеку нужна поддержка, и стараюсь помочь.', 'Адамға қолдау қажет болғанын байқап, көмектесуге тырысамын.', 'I notice when someone needs support and try to help.') },
  { id: 'a4', dimension: 'agreeableness', reverse: true, prompt: text('В разногласии для меня важнее победить, чем сохранить рабочие отношения.', 'Келіспеушілікте жұмыс қатынасын сақтаудан гөрі жеңу маңыздырақ.', 'In a disagreement, winning matters more to me than preserving the working relationship.') },
  { id: 'a5', dimension: 'agreeableness', reverse: true, prompt: text('Я часто предполагаю, что у людей есть скрытые плохие намерения.', 'Адамдардың жасырын жаман ниеті бар деп жиі ойлаймын.', 'I often assume that people have hidden bad intentions.') },
  { id: 'a6', dimension: 'agreeableness', reverse: true, prompt: text('Если кто-то ошибся, я могу говорить с ним слишком резко.', 'Біреу қателессе, онымен тым қатқыл сөйлеп кетуім мүмкін.', 'When someone makes a mistake, I can speak to them too harshly.') },

  { id: 's1', dimension: 'emotionalStability', prompt: text('Под давлением я обычно сохраняю способность спокойно думать.', 'Қысым кезінде әдетте сабырмен ойлау қабілетімді сақтаймын.', 'Under pressure, I can usually continue thinking calmly.') },
  { id: 's2', dimension: 'emotionalStability', prompt: text('После неудачи я сравнительно быстро возвращаюсь к делу.', 'Сәтсіздіктен кейін іске салыстырмалы түрде тез ораламын.', 'After a setback, I return to the task relatively quickly.') },
  { id: 's3', dimension: 'emotionalStability', prompt: text('Неопределённость неприятна, но обычно не мешает мне сделать следующий шаг.', 'Белгісіздік жағымсыз болса да, келесі қадамды жасауға әдетте кедергі болмайды.', 'Uncertainty is uncomfortable, but it usually does not stop me from taking the next step.') },
  { id: 's4', dimension: 'emotionalStability', reverse: true, prompt: text('После небольшой ошибки я долго прокручиваю её в голове.', 'Кішкентай қателіктен кейін оны ойымда ұзақ қайталай беремін.', 'After a small mistake, I keep replaying it in my mind for a long time.') },
  { id: 's5', dimension: 'emotionalStability', reverse: true, prompt: text('Небольшая проблема может заметно испортить мне весь день.', 'Кішкентай мәселе бүкіл күнімнің көңіл күйін айтарлықтай бұзуы мүмкін.', 'A small problem can noticeably disrupt my entire day.') },
  { id: 's6', dimension: 'emotionalStability', reverse: true, prompt: text('Когда план внезапно меняется, мне трудно собраться и действовать.', 'Жоспар кенет өзгергенде, өзімді жинап әрекет ету маған қиын.', 'When a plan changes suddenly, I find it hard to regroup and act.') },
];

// Fixed interleaving hides the measured scale and alternates direct/reverse wording without randomising scoring.
export const BIG_FIVE_ITEMS = interleaveByDimension(BIG_FIVE_ITEM_POOL, BIG_FIVE_DIMENSIONS, [0, 3, 1, 4, 2, 5]);

// Original activity prompts aligned with Holland's RIASEC model; this is not the official O*NET instrument.
const RIASEC_ITEM_POOL: AssessmentItem<RiasecDimension>[] = [
  { id: 'r1', dimension: 'realistic', prompt: text('Собирать, ремонтировать или настраивать техническое устройство.', 'Техникалық құрылғыны жинау, жөндеу немесе баптау.', 'Assemble, repair, or configure a technical device.') },
  { id: 'r2', dimension: 'realistic', prompt: text('Работать инструментами и делать физический прототип.', 'Құралдармен жұмыс істеп, физикалық прототип жасау.', 'Use tools to build a physical prototype.') },
  { id: 'r3', dimension: 'realistic', prompt: text('Проводить измерения на местности или в мастерской с помощью приборов.', 'Далада немесе шеберханада аспаптармен өлшеу жүргізу.', 'Take measurements in the field or a workshop using instruments.') },
  { id: 'r4', dimension: 'realistic', prompt: text('Управлять оборудованием и следить за его безопасной работой.', 'Жабдықты басқарып, оның қауіпсіз жұмысын бақылау.', 'Operate equipment and monitor its safe performance.') },
  { id: 'r5', dimension: 'realistic', prompt: text('Находить практическую неисправность и устранять её руками.', 'Практикалық ақауды тауып, оны қолмен түзету.', 'Find a practical fault and fix it hands-on.') },

  { id: 'i1', dimension: 'investigative', prompt: text('Анализировать данные эксперимента и искать закономерности.', 'Эксперимент деректерін талдап, заңдылықтарды іздеу.', 'Analyze experimental data and look for patterns.') },
  { id: 'i2', dimension: 'investigative', prompt: text('Исследовать причины сложной проблемы до принятия решения.', 'Шешім қабылдамас бұрын күрделі мәселенің себептерін зерттеу.', 'Investigate the causes of a complex problem before deciding.') },
  { id: 'i3', dimension: 'investigative', prompt: text('Формулировать гипотезу и проверять её фактами.', 'Гипотеза құрып, оны деректермен тексеру.', 'Form a hypothesis and test it with evidence.') },
  { id: 'i4', dimension: 'investigative', prompt: text('Создавать модель, алгоритм или программу для решения задачи.', 'Мәселені шешу үшін модель, алгоритм немесе бағдарлама жасау.', 'Create a model, algorithm, or program to solve a problem.') },
  { id: 'i5', dimension: 'investigative', prompt: text('Сравнивать несколько источников и находить наиболее обоснованный вывод.', 'Бірнеше дереккөзді салыстырып, ең негізді қорытындыны табу.', 'Compare several sources and identify the best-supported conclusion.') },

  { id: 'a1', dimension: 'artistic', prompt: text('Разрабатывать визуальный стиль, иллюстрацию или дизайн.', 'Визуалды стиль, иллюстрация немесе дизайн әзірлеу.', 'Develop a visual style, illustration, or design.') },
  { id: 'a2', dimension: 'artistic', prompt: text('Писать рассказ, сценарий, статью или другой авторский текст.', 'Әңгіме, сценарий, мақала немесе басқа авторлық мәтін жазу.', 'Write a story, script, article, or another original text.') },
  { id: 'a3', dimension: 'artistic', prompt: text('Создавать видео, музыку, фотографию или цифровой контент.', 'Видео, музыка, фотосурет немесе цифрлық контент жасау.', 'Create video, music, photography, or digital content.') },
  { id: 'a4', dimension: 'artistic', prompt: text('Придумывать необычную концепцию без готового шаблона.', 'Дайын үлгісіз ерекше тұжырымдама ойлап табу.', 'Invent an original concept without a ready-made template.') },
  { id: 'a5', dimension: 'artistic', prompt: text('Готовить творческое выступление, выставку или медиапроект.', 'Шығармашылық қойылым, көрме немесе медиа жоба дайындау.', 'Prepare a creative performance, exhibition, or media project.') },

  { id: 's1', dimension: 'social', prompt: text('Объяснять сложную тему ученику или небольшой группе.', 'Күрделі тақырыпты оқушыға немесе шағын топқа түсіндіру.', 'Explain a difficult topic to a student or small group.') },
  { id: 's2', dimension: 'social', prompt: text('Поддерживать человека, который столкнулся с трудной ситуацией.', 'Қиын жағдайға тап болған адамға қолдау көрсету.', 'Support someone who is facing a difficult situation.') },
  { id: 's3', dimension: 'social', prompt: text('Проводить учебное занятие, наставничество или волонтёрскую консультацию.', 'Оқу сабағын, тәлімгерлікті немесе еріктілік кеңесті өткізу.', 'Teach a short lesson, mentor someone, or provide volunteer guidance.') },
  { id: 's4', dimension: 'social', prompt: text('Помогать команде спокойно разрешить конфликт.', 'Командаға жанжалды сабырмен шешуге көмектесу.', 'Help a team resolve a conflict constructively.') },
  { id: 's5', dimension: 'social', prompt: text('Участвовать в работе, которая улучшает здоровье, обучение или благополучие людей.', 'Адамдардың денсаулығын, білімін немесе әл-ауқатын жақсартатын жұмысқа қатысу.', 'Take part in work that improves people’s health, learning, or wellbeing.') },

  { id: 'e1', dimension: 'enterprising', prompt: text('Убеждать аудиторию поддержать идею или проект.', 'Аудиторияны идеяны немесе жобаны қолдауға сендіру.', 'Persuade an audience to support an idea or project.') },
  { id: 'e2', dimension: 'enterprising', prompt: text('Руководить командой и распределять ответственность.', 'Команданы басқарып, жауапкершілікті бөлу.', 'Lead a team and assign responsibilities.') },
  { id: 'e3', dimension: 'enterprising', prompt: text('Вести переговоры об условиях сотрудничества.', 'Ынтымақтастық шарттары туралы келіссөз жүргізу.', 'Negotiate the terms of a partnership.') },
  { id: 'e4', dimension: 'enterprising', prompt: text('Запускать новый проект, клуб, событие или небольшое дело.', 'Жаңа жоба, клуб, іс-шара немесе шағын кәсіп бастау.', 'Launch a new project, club, event, or small venture.') },
  { id: 'e5', dimension: 'enterprising', prompt: text('Продвигать собственную инициативу и отвечать за результат проекта.', 'Өз бастамамды ілгерілетіп, жобаның нәтижесіне жауап беру.', 'Champion my own initiative and take responsibility for the project outcome.') },

  { id: 'c1', dimension: 'conventional', prompt: text('Систематизировать документы, записи или цифровые файлы.', 'Құжаттарды, жазбаларды немесе цифрлық файлдарды жүйелеу.', 'Organize documents, records, or digital files.') },
  { id: 'c2', dimension: 'conventional', prompt: text('Вести таблицу бюджета, расходов или показателей.', 'Бюджет, шығындар немесе көрсеткіштер кестесін жүргізу.', 'Maintain a spreadsheet of budgets, expenses, or performance measures.') },
  { id: 'c3', dimension: 'conventional', prompt: text('Составлять расписание, чек-лист и контролировать выполнение.', 'Кесте мен чек-лист құрып, орындалуын бақылау.', 'Create a schedule and checklist, then track completion.') },
  { id: 'c4', dimension: 'conventional', prompt: text('Проверять, соблюдены ли правила, требования и форматы.', 'Ережелердің, талаптардың және форматтардың сақталуын тексеру.', 'Check whether rules, requirements, and formats have been followed.') },
  { id: 'c5', dimension: 'conventional', prompt: text('Классифицировать большой объём данных по понятной системе.', 'Көп көлемді деректі түсінікті жүйе бойынша жіктеу.', 'Classify a large amount of data using a clear system.') },
];

export const RIASEC_ITEMS = interleaveByDimension(RIASEC_ITEM_POOL, RIASEC_DIMENSIONS, [0, 1, 2, 3, 4]);

export const assessmentDimensionCopy: Record<AppLanguage, {
  bigFive: Record<BigFiveDimension, { label: string; description: string }>;
  riasec: Record<RiasecDimension, { code: string; label: string; description: string }>;
}> = {
  ru: {
    bigFive: {
      openness: { label: 'Открытость новому', description: 'Интерес к идеям, воображению и новым способам посмотреть на задачу.' },
      conscientiousness: { label: 'Организованность', description: 'Планирование, последовательность и внимание к выполнению обязательств.' },
      extraversion: { label: 'Социальная активность', description: 'Комфорт с инициативой, общением и заметной ролью в группе.' },
      agreeableness: { label: 'Сотрудничество', description: 'Готовность учитывать других, поддерживать и искать совместное решение.' },
      emotionalStability: { label: 'Эмоциональная устойчивость', description: 'Способность сохранять ясность и восстанавливаться после напряжения.' },
    },
    riasec: {
      realistic: { code: 'R', label: 'Практико-технический', description: 'Техника, инструменты, конструкции и осязаемый результат.' },
      investigative: { code: 'I', label: 'Исследовательский', description: 'Анализ, наука, данные и поиск объяснений.' },
      artistic: { code: 'A', label: 'Творческий', description: 'Самовыражение, дизайн, тексты и оригинальные концепции.' },
      social: { code: 'S', label: 'Социально-помогающий', description: 'Обучение, поддержка, здоровье и развитие людей.' },
      enterprising: { code: 'E', label: 'Инициативно-лидерский', description: 'Переговоры, влияние, запуск проектов и ответственность.' },
      conventional: { code: 'C', label: 'Организационный', description: 'Структура, точность, документы и понятные процессы.' },
    },
  },
  kk: {
    bigFive: {
      openness: { label: 'Жаңалыққа ашықтық', description: 'Идеяларға, қиялға және мәселені жаңаша қарауға қызығушылық.' },
      conscientiousness: { label: 'Ұйымшылдық', description: 'Жоспарлау, жүйелілік және міндеттерді орындауға жауапкершілік.' },
      extraversion: { label: 'Әлеуметтік белсенділік', description: 'Бастама көтеру, қарым-қатынас және топта көрінетін рөлге жайлылық.' },
      agreeableness: { label: 'Ынтымақтастық', description: 'Басқаларды ескеру, қолдау және ортақ шешім іздеу дайындығы.' },
      emotionalStability: { label: 'Эмоциялық тұрақтылық', description: 'Қысым кезінде айқын ойлап, күйзелістен кейін қалпына келу қабілеті.' },
    },
    riasec: {
      realistic: { code: 'R', label: 'Практикалық-техникалық', description: 'Техника, құралдар, құрылымдар және нақты нәтиже.' },
      investigative: { code: 'I', label: 'Зерттеушілік', description: 'Талдау, ғылым, деректер және түсініктеме іздеу.' },
      artistic: { code: 'A', label: 'Шығармашылық', description: 'Өзін білдіру, дизайн, мәтіндер және бірегей тұжырымдамалар.' },
      social: { code: 'S', label: 'Әлеуметтік-көмектесуші', description: 'Оқыту, қолдау, денсаулық және адамдарды дамыту.' },
      enterprising: { code: 'E', label: 'Кәсіпкерлік-басқарушылық', description: 'Келіссөз, ықпал, жоба бастау және жауапкершілік.' },
      conventional: { code: 'C', label: 'Ұйымдастырушылық', description: 'Құрылым, дәлдік, құжаттар және түсінікті үдерістер.' },
    },
  },
  en: {
    bigFive: {
      openness: { label: 'Openness to experience', description: 'Interest in ideas, imagination, and new ways of seeing a problem.' },
      conscientiousness: { label: 'Conscientiousness', description: 'Planning, consistency, and attention to following through.' },
      extraversion: { label: 'Extraversion', description: 'Comfort with initiative, social interaction, and a visible group role.' },
      agreeableness: { label: 'Cooperation', description: 'Willingness to consider others, support them, and seek shared solutions.' },
      emotionalStability: { label: 'Emotional stability', description: 'Ability to think clearly under pressure and recover after strain.' },
    },
    riasec: {
      realistic: { code: 'R', label: 'Realistic', description: 'Technology, tools, structures, and tangible results.' },
      investigative: { code: 'I', label: 'Investigative', description: 'Analysis, science, data, and searching for explanations.' },
      artistic: { code: 'A', label: 'Artistic', description: 'Expression, design, writing, and original concepts.' },
      social: { code: 'S', label: 'Social', description: 'Teaching, support, health, and helping people grow.' },
      enterprising: { code: 'E', label: 'Enterprising', description: 'Negotiation, influence, launching projects, and responsibility.' },
      conventional: { code: 'C', label: 'Conventional', description: 'Structure, accuracy, records, and clear processes.' },
    },
  },
};
