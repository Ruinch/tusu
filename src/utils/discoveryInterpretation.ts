import { assessmentDimensionCopy, type BigFiveDimension, type RiasecDimension } from '../data/discoveryAssessments';
import type { BigFiveProfile, RiasecProfile } from './discoveryScoring';

type Language = 'ru' | 'kk' | 'en';
export type DiscoveryInsight = { title: string; text: string };

const bigFiveDetail: Record<Language, Record<BigFiveDimension, { pattern: string; watch: string; trial: string }>> = {
  ru: {
    openness: { pattern: 'тебе проще включаться, когда можно исследовать идеи, сравнивать подходы и искать нестандартное решение', watch: 'однообразная работа без пространства для выбора может быстрее утомлять', trial: 'возьми незнакомую тему и объясни её двумя разными способами' },
    conscientiousness: { pattern: 'тебе помогает понятный план, видимый прогресс и возможность довести задачу до завершения', watch: 'слишком жёсткий план может мешать перестроиться при новых данных', trial: 'спланируй недельный мини-проект и ежедневно отмечай фактический прогресс' },
    extraversion: { pattern: 'идеи легче проверять через обсуждение, инициативу и заметную роль в группе', watch: 'в тихой индивидуальной работе может понадобиться отдельный источник энергии и обратной связи', trial: 'проведи короткое объяснение темы для двух-трёх людей и оцени своё состояние после него' },
    agreeableness: { pattern: 'ты чаще учитываешь людей, обратную связь и качество сотрудничества', watch: 'стремление сохранить согласие иногда затрудняет жёсткий выбор или несогласие', trial: 'в командной задаче отдельно сформулируй поддержку и одно честное возражение' },
    emotionalStability: { pattern: 'при напряжении тебе обычно легче сохранять рабочий фокус и возвращаться к задаче', watch: 'устойчивость не отменяет необходимость замечать накопившуюся нагрузку', trial: 'после сложной учебной сессии отметь, что помогло восстановить внимание' },
  },
  kk: {
    openness: { pattern: 'идеяларды зерттеп, тәсілдерді салыстырып, ерекше шешім іздеуге мүмкіндік болса, іске қосылу оңайырақ', watch: 'таңдау кеңістігі жоқ бірсарынды жұмыс тезірек шаршатуы мүмкін', trial: 'бейтаныс тақырыпты алып, оны екі түрлі тәсілмен түсіндір' },
    conscientiousness: { pattern: 'түсінікті жоспар, көрінетін ілгерілеу және істі аяқтау мүмкіндігі көмектеседі', watch: 'тым қатаң жоспар жаңа дерек шыққанда қайта бейімделуге кедергі болуы мүмкін', trial: 'бір апталық шағын жобаны жоспарлап, күн сайын нақты ілгерілеуді белгіле' },
    extraversion: { pattern: 'идеяларды талқылау, бастама және топтағы көрінетін рөл арқылы тексеру жеңілірек', watch: 'тыныш жеке жұмыста бөлек қуат пен кері байланыс көзі қажет болуы мүмкін', trial: 'екі-үш адамға тақырыпты қысқаша түсіндіріп, кейінгі күйіңді бағала' },
    agreeableness: { pattern: 'адамдарды, кері байланысты және ынтымақтастық сапасын жиі ескересің', watch: 'келісімді сақтау ниеті кейде қатаң таңдау не қарсылық білдіруді қиындатуы мүмкін', trial: 'командалық жұмыста қолдауды және бір адал қарсылықты бөлек айт' },
    emotionalStability: { pattern: 'қысым кезінде жұмыс назарын сақтау және іске оралу әдетте жеңілірек', watch: 'тұрақтылық жиналған жүктемені байқау қажеттігін жоймайды', trial: 'қиын оқу сессиясынан кейін назарды қалпына келтірген нәрсені белгіле' },
  },
  en: {
    openness: { pattern: 'you engage more easily when you can explore ideas, compare approaches, and look for an original solution', watch: 'repetitive work with little room for choice may drain you faster', trial: 'take an unfamiliar topic and explain it in two different ways' },
    conscientiousness: { pattern: 'a clear plan, visible progress, and the chance to finish a task tend to help you', watch: 'an overly rigid plan can make it harder to adapt when new evidence appears', trial: 'plan a one-week mini-project and record actual progress each day' },
    extraversion: { pattern: 'you may test ideas more naturally through discussion, initiative, and a visible group role', watch: 'quiet solo work may need a deliberate source of energy and feedback', trial: 'give a short explanation to two or three people and note how you feel afterwards' },
    agreeableness: { pattern: 'you tend to consider people, feedback, and the quality of collaboration', watch: 'preserving agreement can sometimes make a firm choice or disagreement harder', trial: 'in a team task, state both your support and one honest objection' },
    emotionalStability: { pattern: 'it is generally easier to preserve working focus under strain and return to the task', watch: 'resilience does not remove the need to notice accumulating pressure', trial: 'after a demanding study session, note what helped your attention recover' },
  },
};

const riasecDetail: Record<Language, Record<RiasecDimension, { environment: string; trial: string }>> = {
  ru: {
    realistic: { environment: 'задачи с инструментом, оборудованием, процедурой и видимым результатом', trial: 'собрать, настроить или измерить что-то по инструкции' },
    investigative: { environment: 'задачи с данными, причинами, гипотезами и глубоким разбором', trial: 'разобрать научный или медицинский кейс и защитить вывод фактами' },
    artistic: { environment: 'задачи с авторской подачей, визуальным языком и несколькими допустимыми решениями', trial: 'создать короткий текст, визуал или медиапрототип по одной теме' },
    social: { environment: 'задачи, где важно объяснять, сопровождать, обучать или улучшать благополучие людей', trial: 'помочь человеку освоить навык и запросить у него обратную связь' },
    enterprising: { environment: 'задачи с инициативой, переговорами, ответственностью и запуском проекта', trial: 'предложить идею небольшой команде и договориться о следующем шаге' },
    conventional: { environment: 'задачи с точностью, правилами, учётом и устойчивым процессом', trial: 'собрать чек-лист или систему учёта и проверить её на реальной задаче' },
  },
  kk: {
    realistic: { environment: 'құрал, жабдық, рәсім және көрінетін нәтиже бар тапсырмалар', trial: 'нұсқаулықпен бір нәрсені жинау, баптау немесе өлшеу' },
    investigative: { environment: 'дерек, себеп, гипотеза және терең талдау бар тапсырмалар', trial: 'ғылыми не медициналық жағдайды талдап, қорытындыны дерекпен қорғау' },
    artistic: { environment: 'авторлық ұсыну, визуалды тіл және бірнеше дұрыс шешімі бар тапсырмалар', trial: 'бір тақырып бойынша қысқа мәтін, визуал немесе медиапрототип жасау' },
    social: { environment: 'түсіндіру, сүйемелдеу, оқыту немесе адамдардың әл-ауқатын жақсарту маңызды тапсырмалар', trial: 'адамға бір дағдыны үйренуге көмектесіп, кері байланыс сұрау' },
    enterprising: { environment: 'бастама, келіссөз, жауапкершілік және жоба іске қосу бар тапсырмалар', trial: 'шағын командаға идея ұсынып, келесі қадам туралы келісу' },
    conventional: { environment: 'дәлдік, ереже, есеп және тұрақты үдеріс қажет тапсырмалар', trial: 'чек-лист немесе есеп жүйесін құрып, оны нақты тапсырмада тексеру' },
  },
  en: {
    realistic: { environment: 'tasks involving tools, equipment, procedures, and a visible result', trial: 'assemble, configure, or measure something from a procedure' },
    investigative: { environment: 'tasks involving data, causes, hypotheses, and deep analysis', trial: 'analyse a scientific or medical case and defend the conclusion with evidence' },
    artistic: { environment: 'tasks involving original expression, visual language, and several valid solutions', trial: 'create a short text, visual, or media prototype around one topic' },
    social: { environment: 'tasks where explaining, supporting, teaching, or improving wellbeing matters', trial: 'help someone learn a skill and ask them for feedback' },
    enterprising: { environment: 'tasks involving initiative, negotiation, ownership, and launching a project', trial: 'pitch an idea to a small team and agree on a next step' },
    conventional: { environment: 'tasks involving accuracy, rules, records, and a stable process', trial: 'build a checklist or tracking system and test it on a real task' },
  },
};

const copy = {
  ru: {
    pattern: 'Ведущий стиль ответов', balance: 'Баланс профиля', quality: 'Качество ответов', less: 'Менее привычный режим', check: 'Как проверить вывод',
    planning: 'Организация работы', interaction: 'Общение и сотрудничество', pressure: 'Работа под нагрузкой',
    cluster: 'Ведущий кластер интересов', definition: 'Насколько профиль определён', third: 'Дополнительный интерес', lowerInterest: 'Что привлекает меньше', environment: 'Подходящая пробная среда', portrait: 'Цельный рабочий портрет', influenceStyle: 'Как проявляется инициатива', appliedCooperation: 'Практическая роль в команде', route: 'Связка поведения и интересов', rhythm: 'Подходящий формат обучения', tension: 'Что важно проверить',
    balanced: 'Разрыв между шкалами небольшой: профиль не сводится к одной яркой черте. Сравнивайте себя в разных реальных задачах.',
    lowConfidence: 'Однотипные или преимущественно нейтральные ответы снижают точность профиля. Различия между шкалами можно показывать только как предварительный сигнал, а не как устойчивый вывод.',
    lowConfidenceDefined: (leaders: string) => `Предварительно выделяется связка ${leaders}, но качество ответов пока недостаточно для уверенной интерпретации.`,
    qualityCheck: 'Повторите анкету позже в спокойном темпе и сравните результат с поведением в нескольких непохожих реальных задачах.',
    combinedLowConfidence: 'Одна или обе анкеты слабо различают привычные способы и интересы. Не ранжируйте маршрут по этому результату, пока не повторите анкету или не проверите вывод реальными задачами.',
    scoreHigh: (label: string, score: number, pattern: string, watch: string) => `${label}: ${score}/100. В этих ответах такой способ проявляется часто: ${pattern}. Возможная зона перегрузки: ${watch}.`,
    scoreMid: (label: string, score: number, trial: string) => `${label}: ${score}/100. Выраженного перекоса нет: поведение может заметно зависеть от ситуации. Для проверки: ${trial}.`,
    scoreLow: (label: string, score: number, pattern: string, trial: string) => `${label}: ${score}/100. Такой способ проявляется реже, поэтому нельзя уверенно считать, что ${pattern}. Проверьте противоположные условия на практике: ${trial}.`,
    balancedTrial: 'Повторите анкету позже в спокойном темпе и сравните себя в индивидуальной, командной и стрессовой задаче — сейчас выделять лидирующую черту рано.',
    interestBalanced: 'Ответы по направлениям близки, поэтому называть один кластер ведущим пока нельзя. Это сигнал сравнить разные типы деятельности на практике.',
    interestBalancedEnvironment: 'Возьмите три непохожие пробы: практическую задачу руками, аналитический разбор и задачу с людьми. После каждой отметьте интерес к процессу, усталость и желание продолжить.',
    interestBalancedBoundary: 'Сейчас нет надёжного основания объявлять одно направление самым интересным или самым слабым.',
    combinedBalanced: 'Один или оба профиля получились близкими по шкалам. Не связывайте маршрут с первым элементом рейтинга: сначала нужны контрастные учебные и профессиональные пробы.',
    combinedBalancedCheck: 'Сравните не менее трёх разных задач по одинаковым критериям: интерес во время работы, качество результата, энергия после завершения и желание повторить.',
    rhythmScoreText: (environment: string, scoreText: string) => `Ищите обучение, где есть ${environment}. Затем сопоставьте это с поведенческой шкалой: ${scoreText}`,
    lessText: (label: string, watch: string) => `${label} выражен слабее остальных ответов. Это не недостаток; просто ${watch}.`,
    pair: (first: string, second: string) => `Сильнее всего проявились «${first}» и «${second}».`,
    clusterText: (labels: string) => `Ответы сильнее тянутся к сочетанию: ${labels}. Смотрите на общий кластер, а не на одно название профессии.`,
    portraitText: (primary: string, secondary: string, behaviour: string, support: string) => `В ответах сочетаются интерес к задачам «${primary}» и «${secondary}» со способами действовать «${behaviour}» и «${support}». Это рабочая гипотеза о подходящей роли и среде, а не оценка способностей.`,
    quietInfluence: 'Интерес к инициативе, переговорам и ответственности не требует постоянной публичности. При менее выраженной социальной активности стоит проверить роли, где можно влиять через подготовку, предметную экспертизу, разговор один на один или небольшую команду, а не через непрерывный нетворкинг.',
    practicalTeamRole: 'Сочетание практико-технического интереса и выраженного сотрудничества похоже на запрос на осязаемый результат, который создаётся вместе с людьми. Проверьте координацию технической задачи, работу с обратной связью и объяснение решения пользователю или команде.',
    combined: (career: string, behaviour: string) => `Интерес к направлению «${career}» лучше проверять в условиях, где проявляется «${behaviour}».`,
    defined: (code: string) => `Кластер ${code} выделился достаточно отчётливо, но это рабочая гипотеза о предпочтениях, а не готовая профессия.`,
    partialDefined: (leaders: string) => `Ведущая связка ${leaders} заметно отделяется от нижней части профиля. Трёхбуквенный код не присвоен только из-за равенства соседних позиций; это не делает весь профиль «сбалансированным».`,
    ambiguousThirdText: (labels: string) => `Следующая позиция разделена между «${labels}». Ни одно направление не повышается искусственно только из-за порядка в списке.`,
    lowerInterestText: (label: string) => `«${label}» сейчас вызывает меньше интереса, чем другие типы задач. Это не запрет: результат может измениться после нового опыта.`,
    rhythmText: (environment: string, pattern: string) => `Полезнее искать обучение, где есть ${environment}, и одновременно наблюдать, насколько вам подходит ситуация, в которой ${pattern}.`,
    tensionText: (watch: string, lower: string) => `Проверьте на практике две границы: ${watch}; отдельно не исключайте «${lower}» только по анкете.`,
  },
  kk: {
    pattern: 'Жетекші жауап стилі', balance: 'Профиль теңгерімі', quality: 'Жауап сапасы', less: 'Сирек қолданылатын режим', check: 'Қорытындыны қалай тексеруге болады',
    planning: 'Жұмысты ұйымдастыру', interaction: 'Қарым-қатынас және ынтымақтастық', pressure: 'Жүктеме кезіндегі жұмыс',
    cluster: 'Жетекші қызығушылық кластері', definition: 'Профильдің айқындылығы', third: 'Қосымша қызығушылық', lowerInterest: 'Аз қызықтыратын тұс', environment: 'Сынауға қолайлы орта', portrait: 'Тұтас жұмыс портреті', influenceStyle: 'Бастаманың көріну тәсілі', appliedCooperation: 'Командадағы практикалық рөл', route: 'Мінез-құлық пен қызығушылық байланысы', rhythm: 'Қолайлы оқу форматы', tension: 'Нені тексеру маңызды',
    balanced: 'Шкалалар арасындағы айырма аз: профиль бір ғана айқын қасиетке тірелмейді. Өзіңізді әртүрлі нақты тапсырмада салыстырыңыз.',
    lowConfidence: 'Біртекті немесе негізінен бейтарап жауаптар профиль дәлдігін төмендетеді. Шкалалар айырмасын тұрақты қорытынды емес, тек алдын ала белгі ретінде қарастыруға болады.',
    lowConfidenceDefined: (leaders: string) => `${leaders} байланысы алдын ала көрінеді, бірақ сенімді түсіндіру үшін жауап сапасы әзірге жеткіліксіз.`,
    qualityCheck: 'Сауалнаманы кейін тыныш жағдайда қайталап, нәтижені бірнеше ұқсамайтын нақты тапсырмадағы әрекетіңізбен салыстырыңыз.',
    combinedLowConfidence: 'Бір немесе екі сауалнама әдеттегі әрекет пен қызығушылықтарды нашар ажыратады. Сауалнаманы қайталамай немесе қорытындыны нақты тапсырмамен тексермей, маршрутты осы нәтижемен реттемеңіз.',
    scoreHigh: (label: string, score: number, pattern: string, watch: string) => `${label}: ${score}/100. Бұл жауаптарда осы тәсіл жиі көрінеді: ${pattern}. Артық жүктеме аймағы: ${watch}.`,
    scoreMid: (label: string, score: number, trial: string) => `${label}: ${score}/100. Айқын ауытқу жоқ: мінез-құлық жағдайға қарай өзгеруі мүмкін. Тексеру үшін: ${trial}.`,
    scoreLow: (label: string, score: number, pattern: string, trial: string) => `${label}: ${score}/100. Бұл тәсіл сирек көрінеді, сондықтан ${pattern} деп сенімді айтуға болмайды. Қарама-қарсы жағдайды тәжірибеде тексеріңіз: ${trial}.`,
    balancedTrial: 'Сауалнаманы кейін тыныш жағдайда қайталап, жеке, командалық және қысымдағы тапсырмада өзіңізді салыстырыңыз — қазір жетекші қасиетті атау ерте.',
    interestBalanced: 'Бағыттардың жауаптары жақын, сондықтан бір кластерді жетекші деуге әлі болмайды. Әртүрлі әрекетті тәжірибеде салыстыру қажет.',
    interestBalancedEnvironment: 'Үш түрлі сынақ алыңыз: қолмен орындалатын практикалық жұмыс, аналитикалық талдау және адамдармен жұмыс. Әрқайсысынан кейін қызығушылықты, шаршауды және жалғастыру ниетін белгілеңіз.',
    interestBalancedBoundary: 'Қазір бір бағытты ең қызықты немесе ең әлсіз деп атауға сенімді негіз жоқ.',
    combinedBalanced: 'Бір немесе екі профильде де шкалалар жақын шықты. Маршрутты рейтингтің бірінші тармағына байламаңыз: алдымен қарама-қарсы оқу және кәсіби сынақтар қажет.',
    combinedBalancedCheck: 'Кемінде үш түрлі тапсырманы бірдей өлшеммен салыстырыңыз: жұмыс кезіндегі қызығушылық, нәтиже сапасы, соңындағы қуат және қайталау ниеті.',
    rhythmScoreText: (environment: string, scoreText: string) => `${environment} бар оқуды іздеңіз. Кейін оны мінез-құлық шкаласымен салыстырыңыз: ${scoreText}`,
    lessText: (label: string, watch: string) => `${label} басқа жауаптарға қарағанда төменірек. Бұл кемшілік емес; тек ${watch}.`,
    pair: (first: string, second: string) => `«${first}» және «${second}» ең айқын көрінді.`,
    clusterText: (labels: string) => `Жауаптар мына үйлесімге көбірек тартылады: ${labels}. Бір мамандық атауына емес, жалпы кластерге қараңыз.`,
    portraitText: (primary: string, secondary: string, behaviour: string, support: string) => `Жауаптарда «${primary}» және «${secondary}» тапсырмаларына қызығушылық «${behaviour}» және «${support}» әрекет тәсілдерімен ұштасады. Бұл қабілет бағасы емес, қолайлы рөл мен орта туралы жұмыс гипотезасы.`,
    quietInfluence: 'Бастамаға, келіссөзге және жауапкершілікке қызығу үнемі көпшілік алдында болуды талап етпейді. Әлеуметтік белсенділік төменірек болса, ықпалды дайындық, пәндік сараптама, жеке әңгіме немесе шағын команда арқылы көрсетуге болатын рөлдерді тексерген дұрыс.',
    practicalTeamRole: 'Практикалық-техникалық қызығушылық пен айқын ынтымақтастық нақты нәтижені адамдармен бірге жасауға деген сұранысқа ұқсайды. Техникалық тапсырманы үйлестіруді, кері байланыспен жұмыс істеуді және шешімді пайдаланушыға не командаға түсіндіруді тексеріңіз.',
    combined: (career: string, behaviour: string) => `«${career}» бағытына қызығушылықты «${behaviour}» көрінетін жағдайда тексерген дұрыс.`,
    defined: (code: string) => `${code} кластері жеткілікті айқын көрінді, бірақ бұл дайын мамандық емес, қызығушылық туралы жұмыс гипотезасы.`,
    partialDefined: (leaders: string) => `${leaders} жетекші байланысы профильдің төменгі бөлігінен айқын бөлінеді. Үш әріпті код көршілес орындардың теңдігіне байланысты ғана берілмеді; бұл бүкіл профиль теңгерілген дегенді білдірмейді.`,
    ambiguousThirdText: (labels: string) => `Келесі орын «${labels}» арасында бөлінді. Тізімдегі ретке бола ешбір бағыт жасанды түрде жоғары қойылмайды.`,
    lowerInterestText: (label: string) => `«${label}» қазір басқа тапсырмаларға қарағанда азырақ қызықтырады. Бұл тыйым емес: жаңа тәжірибеден кейін нәтиже өзгеруі мүмкін.`,
    rhythmText: (environment: string, pattern: string) => `${environment} бар оқу форматын іздеп, сонымен бірге ${pattern} жағдайының қаншалықты сәйкес екенін бақылаңыз.`,
    tensionText: (watch: string, lower: string) => `Екі шекті тәжірибеде тексеріңіз: ${watch}; «${lower}» бағытын тек сауалнамаға сүйеніп алып тастамаңыз.`,
  },
  en: {
    pattern: 'Leading response pattern', balance: 'Profile balance', quality: 'Response quality', less: 'Less habitual mode', check: 'How to test the finding',
    planning: 'How you organise work', interaction: 'Communication and cooperation', pressure: 'Working under pressure',
    cluster: 'Leading interest cluster', definition: 'How defined the profile is', third: 'Additional interest', lowerInterest: 'What currently attracts you less', environment: 'A useful trial environment', portrait: 'Whole working portrait', influenceStyle: 'How initiative may show up', appliedCooperation: 'Practical role in a team', route: 'Behaviour–interest connection', rhythm: 'A suitable learning format', tension: 'What needs checking',
    balanced: 'The scales are close together, so the profile does not reduce to one strong trait. Compare yourself across different real tasks.',
    lowConfidence: 'Uniform or mostly neutral responses reduce the profile precision. Any scale differences should be treated as a provisional signal rather than a stable conclusion.',
    lowConfidenceDefined: (leaders: string) => `The ${leaders} pair appears provisionally, but the response quality is not yet strong enough for a confident interpretation.`,
    qualityCheck: 'Repeat the questionnaire later at an unhurried pace and compare the result with your behaviour in several contrasting real tasks.',
    combinedLowConfidence: 'One or both questionnaires do not distinguish working patterns or interests reliably. Do not rank the route from this result until you retake the questionnaire or test the finding through real tasks.',
    scoreHigh: (label: string, score: number, pattern: string, watch: string) => `${label}: ${score}/100. This mode appears often in these answers: ${pattern}. A possible overuse risk is that ${watch}.`,
    scoreMid: (label: string, score: number, trial: string) => `${label}: ${score}/100. There is no strong tilt, so behaviour may vary substantially by situation. To check it: ${trial}.`,
    scoreLow: (label: string, score: number, pattern: string, trial: string) => `${label}: ${score}/100. This mode appears less often, so it would be unsafe to assume that ${pattern}. Test contrasting conditions in practice: ${trial}.`,
    balancedTrial: 'Repeat the questionnaire later at an unhurried pace and compare yourself in solo, team, and pressured tasks; it is too early to name a leading trait.',
    interestBalanced: 'The interest scores are close, so no single cluster can be called dominant yet. Compare contrasting kinds of activity in practice.',
    interestBalancedEnvironment: 'Try three unlike tasks: hands-on practical work, an analytical investigation, and a people-focused task. After each, record process interest, fatigue, and desire to continue.',
    interestBalancedBoundary: 'There is not enough separation to call one direction the strongest or weakest interest.',
    combinedBalanced: 'One or both profiles have closely grouped scores. Do not build a route around the first ranked item; run contrasting study and work trials first.',
    combinedBalancedCheck: 'Compare at least three different tasks using the same criteria: interest while working, result quality, energy afterwards, and desire to repeat the task.',
    rhythmScoreText: (environment: string, scoreText: string) => `Look for learning that includes ${environment}. Then compare it with the behavioural scale: ${scoreText}`,
    lessText: (label: string, watch: string) => `${label} is less prominent than the other responses. That is not a weakness; it simply means ${watch}.`,
    pair: (first: string, second: string) => `${first} and ${second} are the clearest response patterns.`,
    clusterText: (labels: string) => `Your answers lean most toward this combination: ${labels}. Use the cluster rather than one job title.`,
    portraitText: (primary: string, secondary: string, behaviour: string, support: string) => `Your answers combine interest in ${primary} and ${secondary} tasks with ${behaviour} and ${support} ways of working. This is a working hypothesis about role and environment, not an ability score.`,
    quietInfluence: 'Interest in initiative, negotiation, and responsibility does not require constant public visibility. With lower social activity, test roles where influence comes through preparation, subject knowledge, one-to-one conversations, or a small team rather than continuous networking.',
    practicalTeamRole: 'The combination of realistic interests and strong cooperation suggests testing tangible work produced with other people. Try coordinating a technical task, using feedback, and explaining a solution to a user or team.',
    combined: (career: string, behaviour: string) => `Test your interest in ${career} in a setting where ${behaviour} can be observed.`,
    defined: (code: string) => `The ${code} cluster emerged clearly enough to use as a working interest hypothesis, not as a ready-made occupation.`,
    partialDefined: (leaders: string) => `The leading ${leaders} pair is clearly separated from the lower part of the profile. A three-letter code was withheld only because adjacent positions are tied; that does not make the whole profile balanced.`,
    ambiguousThirdText: (labels: string) => `The next position is tied between ${labels}. Neither direction is promoted artificially just because of array order.`,
    lowerInterestText: (label: string) => `${label} currently attracts you less than the other task types. It is not a prohibition; new experience may change the pattern.`,
    rhythmText: (environment: string, pattern: string) => `Look for learning that includes ${environment}, while observing how well you fit situations where ${pattern}.`,
    tensionText: (watch: string, lower: string) => `Test two boundaries in practice: ${watch}; and do not exclude ${lower} from a questionnaire alone.`,
  },
} as const;

export function hasLowResponseQuality(profile: BigFiveProfile | RiasecProfile) {
  return profile.quality.straightLine || profile.quality.neutralShare >= 70;
}

function bigFiveScoreText(profile: BigFiveProfile, dimension: BigFiveDimension, language: Language) {
  const score = profile.scores[dimension];
  const label = assessmentDimensionCopy[language].bigFive[dimension].label;
  const detail = bigFiveDetail[language][dimension];
  if (score >= 65) return copy[language].scoreHigh(label, score, detail.pattern, detail.watch);
  if (score <= 35) return copy[language].scoreLow(label, score, detail.pattern, detail.trial);
  return copy[language].scoreMid(label, score, detail.trial);
}

export function isBigFiveProfileBalanced(profile: BigFiveProfile) {
  const first = profile.ranking[0];
  const last = profile.ranking.at(-1) ?? first;
  return profile.scores[first] - profile.scores[last] <= 12;
}

export function isRiasecProfileBalanced(profile: RiasecProfile) {
  const first = profile.ranking[0];
  const last = profile.ranking.at(-1) ?? first;
  return profile.scores[first] - profile.scores[last] <= 12;
}

export function buildBigFiveInsights(profile: BigFiveProfile, language: Language): DiscoveryInsight[] {
  const labels = assessmentDimensionCopy[language].bigFive;
  const first = profile.ranking[0];
  const second = profile.ranking[1];
  const last = profile.ranking.at(-1) ?? first;
  const balanced = isBigFiveProfileBalanced(profile);
  if (hasLowResponseQuality(profile)) {
    return [
      { title: copy[language].quality, text: copy[language].lowConfidence },
      { title: copy[language].check, text: copy[language].qualityCheck },
    ];
  }
  return [
    balanced
      ? { title: copy[language].balance, text: copy[language].balanced }
      : { title: copy[language].pattern, text: `${copy[language].pair(labels[first].label, labels[second].label)} ${bigFiveScoreText(profile, first, language)} ${bigFiveScoreText(profile, second, language)}` },
    { title: copy[language].planning, text: bigFiveScoreText(profile, 'conscientiousness', language) },
    { title: copy[language].interaction, text: `${bigFiveScoreText(profile, 'extraversion', language)} ${bigFiveScoreText(profile, 'agreeableness', language)}` },
    { title: copy[language].pressure, text: bigFiveScoreText(profile, 'emotionalStability', language) },
    ...(!balanced ? [{ title: copy[language].less, text: bigFiveScoreText(profile, last, language) }] : []),
    { title: copy[language].check, text: balanced ? copy[language].balancedTrial : `${bigFiveDetail[language][first].trial}; ${bigFiveDetail[language][second].trial}.` },
  ];
}

export function buildRiasecInsights(profile: RiasecProfile, language: Language): DiscoveryInsight[] {
  const labels = assessmentDimensionCopy[language].riasec;
  const leaders = profile.ranking.slice(0, 2);
  const primary = leaders[0];
  const secondary = leaders[1];
  const third = profile.ranking[2];
  const last = profile.ranking.at(-1) ?? third;
  const balanced = isRiasecProfileBalanced(profile);
  const thirdScore = profile.scores[third];
  const nextGroup = profile.ranking.filter((item, index) => index >= 2 && profile.scores[item] === thirdScore);
  if (hasLowResponseQuality(profile)) {
    return [
      { title: copy[language].quality, text: copy[language].lowConfidence },
      ...(!balanced ? [
        { title: copy[language].cluster, text: copy[language].clusterText(leaders.map(item => labels[item].label).join(' + ')) },
        { title: copy[language].definition, text: copy[language].lowConfidenceDefined(leaders.map(item => labels[item].code).join('–')) },
      ] : []),
      { title: copy[language].check, text: copy[language].qualityCheck },
    ];
  }
  if (balanced) {
    return [
      { title: copy[language].definition, text: copy[language].interestBalanced },
      { title: copy[language].environment, text: copy[language].interestBalancedEnvironment },
      { title: copy[language].lowerInterest, text: copy[language].interestBalancedBoundary },
      { title: copy[language].check, text: copy[language].combinedBalancedCheck },
    ];
  }
  return [
    { title: copy[language].cluster, text: copy[language].clusterText(leaders.map(item => labels[item].label).join(' + ')) },
    { title: copy[language].definition, text: profile.code
      ? copy[language].defined(profile.code)
      : copy[language].partialDefined(leaders.slice(0, 2).map(item => labels[item].code).join('–')) },
    { title: copy[language].environment, text: `${riasecDetail[language][primary].environment}; ${riasecDetail[language][secondary].environment}.` },
    { title: copy[language].third, text: nextGroup.length > 1
      ? copy[language].ambiguousThirdText(nextGroup.map(item => labels[item].label).join(' / '))
      : `${labels[third].label}: ${labels[third].description}` },
    { title: copy[language].lowerInterest, text: copy[language].lowerInterestText(labels[last].label) },
    { title: copy[language].check, text: `${riasecDetail[language][primary].trial}; ${riasecDetail[language][secondary].trial}.` },
  ];
}

export function buildCombinedInsights(thinking: BigFiveProfile, career: RiasecProfile, language: Language): DiscoveryInsight[] {
  if (hasLowResponseQuality(thinking) || hasLowResponseQuality(career)) {
    return [
      { title: copy[language].quality, text: copy[language].combinedLowConfidence },
      { title: copy[language].check, text: copy[language].qualityCheck },
    ];
  }
  if (isBigFiveProfileBalanced(thinking) || isRiasecProfileBalanced(career)) {
    return [
      { title: copy[language].route, text: copy[language].combinedBalanced },
      { title: copy[language].tension, text: copy[language].interestBalancedBoundary },
      { title: copy[language].check, text: copy[language].combinedBalancedCheck },
    ];
  }
  const behaviour = thinking.ranking[0];
  const interest = career.ranking[0];
  const lowerBehaviour = thinking.ranking.at(-1) ?? behaviour;
  const lowerInterest = career.ranking.at(-1) ?? interest;
  const behaviourLabel = assessmentDimensionCopy[language].bigFive[behaviour].label;
  const supportBehaviour = thinking.ranking[1] ?? behaviour;
  const supportBehaviourLabel = assessmentDimensionCopy[language].bigFive[supportBehaviour].label;
  const interestLabel = assessmentDimensionCopy[language].riasec[interest].label;
  const secondaryInterest = career.ranking[1] ?? interest;
  const secondaryInterestLabel = assessmentDimensionCopy[language].riasec[secondaryInterest].label;
  const focusedBridges: DiscoveryInsight[] = [];
  if (career.ranking.slice(0, 2).includes('enterprising') && thinking.scores.extraversion <= 35) {
    focusedBridges.push({ title: copy[language].influenceStyle, text: copy[language].quietInfluence });
  }
  if (career.ranking.slice(0, 2).includes('realistic') && thinking.scores.agreeableness >= 65) {
    focusedBridges.push({ title: copy[language].appliedCooperation, text: copy[language].practicalTeamRole });
  }
  return [
    { title: copy[language].portrait, text: copy[language].portraitText(interestLabel, secondaryInterestLabel, behaviourLabel, supportBehaviourLabel) },
    ...focusedBridges,
    { title: copy[language].route, text: copy[language].combined(interestLabel, behaviourLabel) },
    { title: copy[language].rhythm, text: copy[language].rhythmScoreText(riasecDetail[language][interest].environment, bigFiveScoreText(thinking, behaviour, language)) },
    { title: copy[language].interaction, text: `${bigFiveScoreText(thinking, 'extraversion', language)} ${bigFiveScoreText(thinking, 'agreeableness', language)}` },
    { title: copy[language].tension, text: copy[language].tensionText(bigFiveDetail[language][lowerBehaviour].watch, assessmentDimensionCopy[language].riasec[lowerInterest].label) },
    { title: copy[language].check, text: `${riasecDetail[language][interest].trial}. ${bigFiveDetail[language][behaviour].trial}.` },
  ];
}
