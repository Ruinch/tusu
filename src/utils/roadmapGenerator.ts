import type { AppLanguage } from '../i18n/messages.js';
import { getEntCombination } from '../data/entCombinations.js';
import { entCombinationCopy, formatDate } from '../i18n/localizedData.js';
import type { RoadmapTask, ScoredRecommendation, UserProfile } from '../types/index.js';
import type { AdmissionSourceRegistryRecord, AdmissionTrustStatus } from '../types/admissionSourceRegistry.js';
import { ADMISSION_SOURCE_REGISTRY, getAdmissionSourceRecord } from '../data/admissionSourceRegistry.js';
import { getAdmissionChecklist } from './admissionChecklist.js';
import { getDeadlineForTargetYear } from './admissionCycle.js';
import { evaluateAdmissionDataTrust } from './admissionDataRegistry.js';
import { getBestLanguageTest } from './recommendationEngine.js';
import { COLLEGE_PATHWAYS } from '../data/collegePathways.js';
import { readAdmissionNumber, readAdmissionString } from '../lib/admissionRegistry.js';

type RoadmapDraft = Omit<RoadmapTask, 'isCompleted' | 'dateKind'> & Partial<Pick<RoadmapTask, 'dateKind'>>;
const createTask = (data: RoadmapDraft): RoadmapTask => ({ dateKind: 'planning_target', ...data, isCompleted: false });
const localized = <Value,>(language: AppLanguage, values: Record<AppLanguage, Value>) => values[language];

function futurePlanningDate(idealDate: string, fallbackDays: number) {
  const now = new Date();
  const minimum = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + fallbackDays));
  return idealDate >= minimum.toISOString().slice(0, 10) ? idealDate : minimum.toISOString().slice(0, 10);
}

const roadmapCopy = {
  ru: {
    quarters: (prepYear: number, targetYear: number) => ({ Q1: `Q1 (сентябрь — ноябрь ${prepYear}): подготовка`, Q2: 'Q2 (декабрь — февраль): документы и заявки', Q3: `Q3 (март — май ${targetYear}): экзамены и финансирование`, Q4: `Q4 (июнь — август ${targetYear}): зачисление` }),
    entTitle: (subjects: string) => `Закрепить трек ЕНТ: ${subjects}`,
    entDescription: (groups: string) => `Этот сертификат открывает группы программ: ${groups}. Не смешивайте его с несовпадающими группами при подаче.`,
    entGuide: 'Сверяйте актуальный список групп образовательных программ и профильных предметов на сайте НЦТ.',
    languageTitle: (score: number) => `Сдать IELTS / TOEFL: ориентир IELTS ${score}+`,
    certificateFor: (names: string) => `Сертификат нужен для: ${names}.`,
    languageGuide: 'До регистрации проверьте, какие сертификаты принимает каждая программа.',
    satTitle: (score: number) => `Подготовиться к SAT Digital: ориентир ${score}+`,
    satDescription: (names: string) => `SAT относится к целям: ${names}. Для программ РК без SAT эта задача не создаётся.`,
    satGuide: 'Используйте официальные тесты Bluebook и требования конкретной программы.',
    portfolioTitle: 'Собрать творческое портфолио', cvTitle: 'Упаковать достижения в академическое CV',
    portfolioDescription: 'Отберите работы, покажите процесс и свою роль; формат портфолио сверяйте у конкретного вуза.',
    cvDescription: 'Соберите проекты, олимпиады, волонтёрство и достижения для международных заявок.',
    evidenceGuide: 'Каждая работа должна подтверждать конкретный навык или результат.',
    achievementDossierTitle: 'Собрать подтверждения спортивных и музыкальных достижений',
    achievementDossierDescription: 'Сохраните диплом или протокол соревнования, программу или запись выступления, свою роль, уровень и год. Это подтверждение опыта, а не обещание льготы при поступлении.',
    achievementDossierGuide: 'Отдельно проверьте правила каждой выбранной программы: учитывается ли достижение, какой формат подтверждения нужен и до какой даты его принимают.',
    translationsTitle: 'Подготовить транскрипт и переводы документов',
    translationsDescription: 'Запросите школьный транскрипт и подготовьте только требуемые программой переводы и заверения.',
    translationsGuide: 'Сначала откройте требования каждой программы: язык и заверение документов различаются.',
    essaysTitle: 'Подготовить эссе и рекомендации, если их запрашивает вуз',
    internationalTargets: (names: string) => `Международные цели: ${names}.`,
    essaysGuide: 'Не все программы требуют эссе или рекомендации — сверяйтесь с официальным списком.',
    entExamTitle: (score: number) => `Подготовиться к ЕНТ: ориентир от ${score}`,
    entExamDescription: (names: string) => `ЕНТ относится к целям: ${names}. Проходной на грант меняется ежегодно.`,
    entExamGuide: 'Выберите профильные предметы под группу программ и следите за сроками НЦТ.',
    dsuTitle: 'Подготовить пакет на DSU / региональную стипендию Италии',
    dsuDescription: 'Соберите документы о доходах семьи, проверьте перевод и легализацию для выбранного региона.',
    dsuGuide: 'Требования различаются по регионам и меняются по циклам.',
    kzGrantTitle: 'Подать документы на конкурс государственных грантов РК',
    kzGrantDescription: 'Подайте заявление через eGov или приёмную комиссию, выбирая только группы программ, совместимые с комбинацией ЕНТ.',
    kzGrantGuide: 'Распределите выбор между амбициозным, целевыми и резервным вариантами в одном треке ЕНТ. Следите за ежегодным приказом о сроках.',
    checklistTitle: (name: string) => `Чек-лист подачи: ${name}`,
    verifyCycleTitle: (name: string, year: number) => `Проверить цикл ${year}: ${name}`,
    verifyCycleDescription: (year: number, status: AdmissionTrustStatus) => status === 'stale'
      ? `Проверка данных устарела: перед подачей заново сверьте официальный источник с циклом ${year}.`
      : status === 'pending_verification'
        ? `Источник изменился, но обновление ещё проходит проверку. Не используйте старые цифры для подачи в цикл ${year}.`
        : status === 'check_failed'
          ? `Последняя проверка источника не завершилась. Получите подтверждение приёмной комиссии для цикла ${year}.`
          : `Для цикла ${year} ещё нет датированной проверки. Считайте данные ориентиром, пока не сверите официальный источник.`,
    verifyCycleGuide: 'Сверьте и запишите 6 пунктов: точное название программы, стоимость, требования к поступлению, язык и сертификаты, дедлайн, гранты и стипендии. Зафиксируйте дату проверки. Если данные расходятся с TYSU, используйте «Сообщить о неточности» в карточке программы.',
    officialSource: (summary: string, sourceTitle: string) => `${summary}. Проверено по источнику: ${sourceTitle}.`,
    collect: (documents: string[], note: string) => `Собрать: ${documents.join(' • ')}. ${note}`,
    visaTitle: 'Оформить визу и бронь общежития после оффера',
    visaDescription: 'После Letter of Acceptance подготовьте финансы, страховку и запись в консульство.',
    visaGuide: 'Проверяйте список документов только на сайте консульства страны назначения.',
  },
  kk: {
    quarters: (prepYear: number, targetYear: number) => ({ Q1: `Q1 (${prepYear} қыркүйек — қараша): дайындық`, Q2: 'Q2 (желтоқсан — ақпан): құжаттар мен өтінімдер', Q3: `Q3 (${targetYear} наурыз — мамыр): емтихандар мен қаржыландыру`, Q4: `Q4 (${targetYear} маусым — тамыз): оқуға қабылдану` }),
    entTitle: (subjects: string) => `ҰБТ бағытын бекіту: ${subjects}`,
    entDescription: (groups: string) => `Бұл сертификат келесі бағдарлама топтарын ашады: ${groups}. Өтінімде сәйкес келмейтін топтарды араластырмаңыз.`,
    entGuide: 'Бағдарлама топтары мен бейіндік пәндердің өзекті тізімін Ұлттық тестілеу орталығының сайтынан тексеріңіз.',
    languageTitle: (score: number) => `IELTS / TOEFL тапсыру: IELTS бағдары ${score}+`,
    certificateFor: (names: string) => `Сертификат қажет бағдарламалар: ${names}.`,
    languageGuide: 'Тіркелмей тұрып әр бағдарламаның қандай сертификаттарды қабылдайтынын тексеріңіз.',
    satTitle: (score: number) => `SAT Digital-ға дайындалу: бағдар ${score}+`,
    satDescription: (names: string) => `SAT қажет мақсаттар: ${names}. SAT талап етпейтін ҚР бағдарламалары үшін міндет құрылмайды.`,
    satGuide: 'Ресми Bluebook тесттерін және нақты бағдарлама талабын пайдаланыңыз.',
    portfolioTitle: 'Шығармашылық портфолио жинау', cvTitle: 'Жетістіктерді академиялық CV-ге жинақтау',
    portfolioDescription: 'Жұмыстарды іріктеп, үдеріс пен өз рөліңізді көрсетіңіз; форматты университеттен тексеріңіз.',
    cvDescription: 'Халықаралық өтінімдер үшін жобалар, олимпиадалар, волонтёрлік және жетістіктерді жинаңыз.',
    evidenceGuide: 'Әр жұмыс нақты дағдыны немесе нәтижені дәлелдеуі керек.',
    achievementDossierTitle: 'Спорт және музыка жетістіктерін растайтын құжаттарды жинау',
    achievementDossierDescription: 'Дипломды немесе жарыс хаттамасын, концерт бағдарламасын не орындау жазбасын, өз рөліңізді, деңгейі мен жылын сақтаңыз. Бұл тәжірибені растайды, бірақ қабылдау жеңілдігіне кепілдік бермейді.',
    achievementDossierGuide: 'Әр таңдалған бағдарламаның ережесін бөлек тексеріңіз: жетістік ескеріле ме, қандай растау форматы керек және оны қай күнге дейін қабылдайды.',
    translationsTitle: 'Транскрипт пен құжат аудармаларын дайындау',
    translationsDescription: 'Мектеп транскриптін сұратып, бағдарлама талап ететін аударма мен растауды ғана дайындаңыз.',
    translationsGuide: 'Алдымен әр бағдарламаның талабын ашыңыз: құжат тілі мен растау тәртібі әртүрлі.',
    essaysTitle: 'Университет сұраса, эссе мен ұсынымдарды дайындау',
    internationalTargets: (names: string) => `Халықаралық мақсаттар: ${names}.`,
    essaysGuide: 'Барлық бағдарлама эссе немесе ұсыным сұрамайды — ресми тізімді тексеріңіз.',
    entExamTitle: (score: number) => `ҰБТ-ға дайындалу: бағдар ${score}+`,
    entExamDescription: (names: string) => `ҰБТ қажет мақсаттар: ${names}. Гранттың өту балы жыл сайын өзгереді.`,
    entExamGuide: 'Бағдарлама тобына сай бейіндік пәндерді таңдап, ҰТО мерзімдерін бақылаңыз.',
    dsuTitle: 'DSU / Италияның өңірлік шәкіртақысына құжат дайындау',
    dsuDescription: 'Отбасы табысы туралы құжаттарды жинап, таңдалған өңір үшін аударма мен заңдастыруды тексеріңіз.',
    dsuGuide: 'Талаптар өңірге қарай өзгереді және әр циклде жаңаруы мүмкін.',
    kzGrantTitle: 'ҚР мемлекеттік гранттар конкурсына құжат тапсыру',
    kzGrantDescription: 'eGov немесе қабылдау комиссиясы арқылы өтінім беріп, ҰБТ комбинациясына сай бағдарлама топтарын ғана таңдаңыз.',
    kzGrantGuide: 'Бір ҰБТ бағыты ішінде амбициялық, мақсатты және резервтік нұсқаларды бөліңіз. Жыл сайынғы мерзімдер туралы бұйрықты бақылаңыз.',
    checklistTitle: (name: string) => `Өтінім чек-листі: ${name}`,
    verifyCycleTitle: (name: string, year: number) => `${year} циклін тексеру: ${name}`,
    verifyCycleDescription: (year: number, status: AdmissionTrustStatus) => status === 'stale'
      ? `Деректерді тексеру ескірген: өтінімге дейін ресми дереккөзді ${year} циклімен қайта салыстырыңыз.`
      : status === 'pending_verification'
        ? `Дереккөз өзгерді, жаңарту әлі тексерілуде. ${year} цикліне ескі сандармен өтінім бермеңіз.`
        : status === 'check_failed'
          ? `Дереккөзді соңғы тексеру аяқталмады. ${year} циклі үшін қабылдау комиссиясынан растау алыңыз.`
          : `${year} циклі бойынша күні көрсетілген тексеру жоқ. Ресми дереккөзді салыстырғанға дейін деректерді бағдар ретінде қабылдаңыз.`,
    verifyCycleGuide: '6 тармақты тексеріп жазыңыз: бағдарламаның нақты атауы, оқу ақысы, қабылдау талаптары, тіл және сертификаттар, мерзім, гранттар мен шәкіртақылар. Тексеру күнін белгілеңіз. TYSU деректерімен айырмашылық болса, бағдарлама карточкасындағы «Қате ақпаратты хабарлау» әрекетін пайдаланыңыз.',
    officialSource: (summary: string, sourceTitle: string) => `${summary}. Тексерілген дереккөз: ${sourceTitle}.`,
    collect: (documents: string[], note: string) => `Жинау керек: ${documents.join(' • ')}. ${note}`,
    visaTitle: 'Офферден кейін виза мен жатақхана орнын рәсімдеу',
    visaDescription: 'Letter of Acceptance алғаннан кейін қаржы, сақтандыру және консулдыққа жазылуды дайындаңыз.',
    visaGuide: 'Құжаттар тізімін тек баратын елдің консулдық сайтынан тексеріңіз.',
  },
  en: {
    quarters: (prepYear: number, targetYear: number) => ({ Q1: `Q1 (September — November ${prepYear}): preparation`, Q2: 'Q2 (December — February): documents and applications', Q3: `Q3 (March — May ${targetYear}): exams and funding`, Q4: `Q4 (June — August ${targetYear}): enrolment` }),
    entTitle: (subjects: string) => `Confirm your UNT route: ${subjects}`,
    entDescription: (groups: string) => `This certificate opens these programme groups: ${groups}. Do not mix it with incompatible groups in your application.`,
    entGuide: 'Check the current programme-group and profile-subject list on the National Testing Centre website.',
    languageTitle: (score: number) => `Take IELTS / TOEFL: target IELTS ${score}+`,
    certificateFor: (names: string) => `The certificate is required for: ${names}.`,
    languageGuide: 'Before registering, check which certificates each programme accepts.',
    satTitle: (score: number) => `Prepare for SAT Digital: target ${score}+`,
    satDescription: (names: string) => `SAT applies to: ${names}. No SAT task is created for Kazakhstan programmes that do not require it.`,
    satGuide: 'Use official Bluebook practice tests and the requirements of each programme.',
    portfolioTitle: 'Build a creative portfolio', cvTitle: 'Turn achievements into an academic CV',
    portfolioDescription: 'Select your work, explain the process and your role, and check each university’s portfolio format.',
    cvDescription: 'Collect projects, olympiads, volunteering and achievements for international applications.',
    evidenceGuide: 'Every item should demonstrate a specific skill or result.',
    achievementDossierTitle: 'Collect evidence of sports and music achievements',
    achievementDossierDescription: 'Keep the diploma or competition protocol, performance programme or recording, your role, level and year. This documents experience; it does not promise an admission advantage.',
    achievementDossierGuide: 'Check each selected programme separately: whether it considers the achievement, which evidence format it accepts and when that evidence is due.',
    translationsTitle: 'Prepare the transcript and document translations',
    translationsDescription: 'Request your school transcript and prepare only the translations and certifications required by each programme.',
    translationsGuide: 'Open each programme’s requirements first: document language and certification rules vary.',
    essaysTitle: 'Prepare essays and references if the university asks for them',
    internationalTargets: (names: string) => `International targets: ${names}.`,
    essaysGuide: 'Not every programme requires essays or references; use the official checklist.',
    entExamTitle: (score: number) => `Prepare for the UNT: target ${score}+`,
    entExamDescription: (names: string) => `The UNT applies to: ${names}. State-grant cut-offs change every year.`,
    entExamGuide: 'Choose profile subjects that match your programme group and monitor National Testing Centre dates.',
    dsuTitle: 'Prepare the DSU / Italian regional scholarship package',
    dsuDescription: 'Collect family-income documents and check translation and legalisation rules for the selected region.',
    dsuGuide: 'Requirements vary by region and may change between cycles.',
    kzGrantTitle: 'Apply for Kazakhstan’s state-grant competition',
    kzGrantDescription: 'Apply through eGov or an admissions office and select only programme groups compatible with your UNT combination.',
    kzGrantGuide: 'Balance a reach, target options and a safety within one UNT route. Monitor the annual order that confirms the dates.',
    checklistTitle: (name: string) => `Application checklist: ${name}`,
    verifyCycleTitle: (name: string, year: number) => `Verify the ${year} cycle: ${name}`,
    verifyCycleDescription: (year: number, status: AdmissionTrustStatus) => status === 'stale'
      ? `The data check is out of date. Recheck the official source against the ${year} cycle before applying.`
      : status === 'pending_verification'
        ? `The source changed and the update is still under review. Do not apply to the ${year} cycle using the old figures.`
        : status === 'check_failed'
          ? `The latest source check did not complete. Ask the admissions office to confirm the ${year} cycle.`
          : `There is no dated verification for the ${year} cycle yet. Treat the data as planning context until you check the official source.`,
    verifyCycleGuide: 'Check and record 6 items: exact programme title, tuition, admission requirements, language and certificates, deadline, grants and scholarships. Record the check date. If the source differs from TYSU, use “Report incorrect information” on the programme card.',
    officialSource: (summary: string, sourceTitle: string) => `${summary}. Checked against: ${sourceTitle}.`,
    collect: (documents: string[], note: string) => `Prepare: ${documents.join(' • ')}. ${note}`,
    visaTitle: 'Arrange the visa and accommodation after receiving an offer',
    visaDescription: 'After the Letter of Acceptance, prepare financial evidence, insurance and the consular appointment.',
    visaGuide: 'Check the document list only on the destination country’s official consular website.',
  },
};

const routeRoadmapCopy = {
  ru: {
    decisionAudit: 'Сравнить два маршрута после 9 класса', decisionAuditText: 'Зафиксируйте интересующие профессии, желаемый темп обучения, готовность к практике и необходимость высшего образования для цели.',
    trial: 'Провести две профпробы', trialText: 'Попробуйте одно практическое задание по выбранной специальности и одно академическое задание уровня 10–11 класса. Сравните не результат, а интерес к процессу.',
    compare: 'Собрать факты о школе и колледжах', compareText: 'Сравните профильные предметы 10–11 класса с 2–4 колледжными специальностями: программа, практика, дорога, общежитие, госзаказ и продолжение в вузе.',
    decide: 'Принять решение и обновить маршрут', decideText: 'Обсудите выводы с семьёй и педагогом. Выберите 10–11 класс или колледж и обновите цель в анкете — Roadmap перестроится.',
    directions: 'Выбрать 2–4 колледжные специальности', directionsText: (names: string) => names ? `Сейчас в сравнении: ${names}. Проверьте, нравится ли ежедневная работа, а не только название.` : 'Начните с интересов и сравните содержание работы по нескольким специальностям.',
    map: 'Найти реальные колледжи на официальной карте ТиПО', mapText: 'Отберите до четырёх колледжей и проверьте язык, базу приёма после 9/11 класса, общежитие и наличие мест по госзаказу.',
    certificate: 'Подготовить аттестат и проверить конкурс', certificateText: 'Для большинства программ конкурс строится по среднему баллу аттестата по обязательным и профильным предметам; точную формулу проверьте у колледжа.',
    assessment: 'Проверить дополнительное испытание', assessmentText: 'Для выбранного направления может требоваться собеседование, творческое или специальное испытание. Запишите формат и дату из правил конкретного колледжа.',
    submit: 'Собрать shortlist 4 × 4 и подать заявления', submitText: 'Можно выбрать до четырёх специальностей и четырёх колледжей. Перед отправкой проверьте актуальный цикл на eGov и у приёмной комиссии.',
    enrol: 'Сверить результаты, договор и общежитие', enrolText: 'После результата проверьте приказ о зачислении, условия оплаты или госзаказа, медицинские документы и место в общежитии.',
    related: 'Подтвердить родственную специальность для сокращённого срока', relatedText: 'Сопоставьте диплом ТиПО с группой образовательных программ и получите письменное подтверждение выбранного вуза о сокращённом маршруте.',
    shortenedEnt: 'Выбрать предметы ЕНТ для сокращённого срока', shortenedEntText: 'Для конкурса на государственный грант используется отдельный формат: общепрофессиональная и специальная дисциплины, максимум 70 баллов.',
    shortenedPrep: 'Подготовиться к ЕНТ ТиПО', shortenedPrepText: 'Базовый порог — 25 баллов, для педагогических направлений — 35, не менее 5 по каждой дисциплине. Вуз вправе установить более высокий порог.',
    paidRules: 'Получить правила платного сокращённого маршрута у вуза', paidRulesText: 'На родственную программу платный приём может проходить через приёмную комиссию вуза без автоматического требования ЕНТ. Зафиксируйте внутреннее испытание и пакет документов.',
    application: 'Подать документы на выбранный маршрут в вуз', applicationText: 'Проверьте родственную программу, срок обучения, стоимость, внутренние требования и даты только на официальной странице вуза.',
  },
  kk: {
    decisionAudit: '9-сыныптан кейінгі екі бағытты салыстыру', decisionAuditText: 'Қызықтыратын мамандықтарды, оқу қарқынын, практикаға дайындығыңызды және мақсатқа жоғары білім қажет пе екенін белгілеңіз.',
    trial: 'Екі кәсіби сынақ өткізу', trialText: 'Таңдалған мамандық бойынша бір практикалық тапсырманы және 10–11 сынып деңгейіндегі бір академиялық тапсырманы орындаңыз. Нәтижені емес, үдеріске қызығушылықты салыстырыңыз.',
    compare: 'Мектеп пен колледждер туралы дерек жинау', compareText: '10–11 сыныптың бейіндік пәндерін 2–4 колледж мамандығымен салыстырыңыз: бағдарлама, практика, жол, жатақхана, мемлекеттік тапсырыс және ЖОО-да жалғастыру.',
    decide: 'Шешім қабылдап, маршрутты жаңарту', decideText: 'Қорытындыны отбасыңызбен және педагогпен талқылаңыз. 10–11 сыныпты немесе колледжді таңдап, сауалнамадағы мақсатты жаңартыңыз.',
    directions: '2–4 колледж мамандығын таңдау', directionsText: (names: string) => names ? `Қазір салыстыруда: ${names}. Атауы ғана емес, күнделікті жұмысы ұнай ма — тексеріңіз.` : 'Қызығушылықтан бастап, бірнеше мамандықтағы жұмыс мазмұнын салыстырыңыз.',
    map: 'ТжКБ ресми картасынан нақты колледждерді табу', mapText: 'Төрт колледжге дейін таңдап, оқу тілін, 9/11-сыныптан қабылдауды, жатақхананы және мемлекеттік тапсырысты тексеріңіз.',
    certificate: 'Аттестатты дайындап, конкурсты тексеру', certificateText: 'Көп бағдарламада конкурс міндетті және бейіндік пәндер бойынша аттестаттың орташа балына негізделеді; нақты формуланы колледжден тексеріңіз.',
    assessment: 'Қосымша сынақты тексеру', assessmentText: 'Таңдалған бағыт үшін әңгімелесу, шығармашылық немесе арнайы сынақ қажет болуы мүмкін. Формат пен күнді колледж ережесінен жазыңыз.',
    submit: '4 × 4 shortlist жасап, өтініш беру', submitText: 'Төрт мамандық пен төрт колледжге дейін таңдауға болады. Жібермес бұрын eGov пен қабылдау комиссиясынан циклді тексеріңіз.',
    enrol: 'Нәтиже, шарт және жатақхананы тексеру', enrolText: 'Нәтижеден кейін қабылдау бұйрығын, төлем немесе мемлекеттік тапсырыс шарттарын, медициналық құжаттар мен жатақхананы тексеріңіз.',
    related: 'Қысқартылған оқу үшін туыстас мамандықты растау', relatedText: 'ТжКБ дипломын білім беру бағдарламалары тобымен салыстырып, ЖОО-дан қысқартылған маршрут туралы жазбаша растау алыңыз.',
    shortenedEnt: 'Қысқартылған оқу үшін ҰБТ пәндерін таңдау', shortenedEntText: 'Мемлекеттік грант конкурсына бөлек формат қолданылады: жалпы кәсіптік және арнайы пән, ең көбі 70 балл.',
    shortenedPrep: 'ТжКБ ҰБТ-сына дайындалу', shortenedPrepText: 'Базалық шек — 25 балл, педагогикалық бағыттарға — 35, әр пәннен кемінде 5. ЖОО жоғары шек белгілей алады.',
    paidRules: 'ЖОО-дан ақылы қысқартылған маршрут ережесін алу', paidRulesText: 'Туыстас бағдарламаға ақылы қабылдау ЖОО комиссиясы арқылы өтіп, ҰБТ автоматты түрде талап етілмеуі мүмкін. Ішкі сынақ пен құжаттарды белгілеңіз.',
    application: 'Таңдалған ЖОО маршрутына құжат тапсыру', applicationText: 'Туыстас бағдарламаны, оқу мерзімін, құнын, ішкі талаптар мен күндерді тек ЖОО-ның ресми бетінен тексеріңіз.',
  },
  en: {
    decisionAudit: 'Compare both routes after Grade 9', decisionAuditText: 'Record target careers, preferred learning pace, readiness for practical study and whether the goal requires higher education.',
    trial: 'Run two learning trials', trialText: 'Try one practical task from a selected specialty and one academic task at Grade 10–11 level. Compare your interest in the process, not just the result.',
    compare: 'Collect facts about school and colleges', compareText: 'Compare Grade 10–11 profile subjects with two to four college specialties: curriculum, practice, travel, dormitory, state order and university progression.',
    decide: 'Make a decision and update the route', decideText: 'Discuss the evidence with family and a teacher. Choose Grades 10–11 or college and update the profile goal so the roadmap rebuilds.',
    directions: 'Choose two to four college specialties', directionsText: (names: string) => names ? `Currently compared: ${names}. Check whether the daily work fits, not only the title.` : 'Start from your interests and compare the actual work in several specialties.',
    map: 'Find real colleges on the official TVET map', mapText: 'Shortlist up to four colleges and verify language, Grade 9/11 entry, dormitory and state-order places.',
    certificate: 'Prepare the certificate and verify the competition', certificateText: 'Most programmes rank applicants by the average certificate grade in mandatory and profile subjects; verify the exact formula with the college.',
    assessment: 'Check any additional assessment', assessmentText: 'A selected direction may require an interview, creative test or special assessment. Record the format and date from the college rules.',
    submit: 'Build a 4 × 4 shortlist and apply', submitText: 'You may choose up to four specialties and four colleges. Verify the current cycle on eGov and with the admissions office before submitting.',
    enrol: 'Check results, contract and accommodation', enrolText: 'After the result, verify the enrolment order, payment or state-order terms, medical documents and dormitory place.',
    related: 'Confirm the related specialty for shortened study', relatedText: 'Map the TVET diploma to the programme group and obtain written confirmation from the university that a shortened route is available.',
    shortenedEnt: 'Choose the shortened-route UNT subjects', shortenedEntText: 'The state-grant competition uses a separate format: one general-professional and one special subject, with a maximum of 70 points.',
    shortenedPrep: 'Prepare for the TVET UNT', shortenedPrepText: 'The baseline threshold is 25, or 35 for teacher-training routes, with at least 5 in each discipline. A university may set a higher threshold.',
    paidRules: 'Obtain the paid shortened-route rules from the university', paidRulesText: 'Paid admission to a related programme may run through the university admissions office without an automatic UNT requirement. Record internal tests and documents.',
    application: 'Apply through the selected university route', applicationText: 'Verify programme relatedness, study length, fees, internal rules and dates only on the university’s official page.',
  },
} as const;

const COLLEGE_RULES_SOURCE = 'https://adilet.zan.kz/rus/docs/V1800017705';
const COLLEGE_MAP_SOURCE = 'https://map.talap.edu.kz/map/';
const SHORTENED_UNT_SOURCE = 'https://testcenter.kz/?page_id=16204&lang=ru';
const UNIVERSITY_RULES_SOURCE = 'https://adilet.zan.kz/rus/docs/V1800017650';

function generateAlternativeRoadmap(
  profile: UserProfile,
  language: AppLanguage,
  selectedCollegeIds: string[],
  recommendations: ScoredRecommendation[],
  selectedUniversityIds: string[],
): RoadmapTask[] | null {
  const goal = profile.educationGoal ?? 'university';
  const isTipoApplicant = profile.level === 'college_student' || profile.level === 'college_graduate';
  const route = profile.universityRouteVariant ?? 'full';
  if (goal === 'university' && (!isTipoApplicant || route === 'full')) return null;

  const copy = routeRoadmapCopy[language];
  const targetYear = profile.targetYear;
  const prepYear = targetYear - 1;
  const quarters = roadmapCopy[language].quarters(prepYear, targetYear);
  const due = (idealDate: string, fallbackDays: number) => futurePlanningDate(idealDate, fallbackDays);
  const task = (
    id: string,
    quarter: RoadmapTask['quarter'],
    title: string,
    description: string,
    category: RoadmapTask['category'],
    idealDate: string,
    fallbackDays: number,
    priority: RoadmapTask['priority'],
    sourceUrl?: string,
  ) => {
    const dueDate = due(idealDate, fallbackDays);
    return createTask({ id, quarter, quarterTitle: quarters[quarter], title, description, category, dueDate, dueLabel: formatDate(dueDate, language), priority, sourceUrl });
  };

  if (goal === 'decide_after_grade_9') return [
    task('grade9-route-audit', 'Q1', copy.decisionAudit, copy.decisionAuditText, 'activities', `${prepYear}-09-20`, 7, 'critical'),
    task('grade9-learning-trials', 'Q1', copy.trial, copy.trialText, 'activities', `${prepYear}-10-15`, 14, 'important'),
    task('grade9-compare-options', 'Q2', copy.compare, copy.compareText, 'documents', `${prepYear}-12-10`, 21, 'critical', COLLEGE_MAP_SOURCE),
    task('grade9-route-decision', 'Q3', copy.decide, copy.decideText, 'documents', `${targetYear}-03-15`, 35, 'critical'),
  ];

  if (goal === 'college') {
    const selected = COLLEGE_PATHWAYS.filter(pathway => selectedCollegeIds.includes(pathway.id));
    const selectedNames = selected.map(pathway => pathway.title[language]).join(', ');
    const needsAssessment = selected.some(pathway => pathway.admissionRule !== 'certificate_gpa');
    const tasks = [
      task('college-directions', 'Q1', copy.directions, copy.directionsText(selectedNames), 'activities', `${prepYear}-09-25`, 7, 'critical'),
      task('college-map', 'Q1', copy.map, copy.mapText, 'documents', `${prepYear}-10-20`, 14, 'important', COLLEGE_MAP_SOURCE),
      task('college-certificate', 'Q2', copy.certificate, copy.certificateText, 'documents', `${prepYear}-12-15`, 28, 'critical', COLLEGE_RULES_SOURCE),
    ];
    if (needsAssessment) tasks.push(task('college-assessment', 'Q3', copy.assessment, copy.assessmentText, 'exams', `${targetYear}-04-15`, 42, 'critical', COLLEGE_RULES_SOURCE));
    tasks.push(task('college-submit', 'Q3', copy.submit, copy.submitText, 'documents', `${targetYear}-06-10`, 56, 'critical', COLLEGE_RULES_SOURCE));
    tasks.push(task('college-enrol', 'Q4', copy.enrol, copy.enrolText, 'documents', `${targetYear}-08-15`, 70, 'important', COLLEGE_RULES_SOURCE));
    return tasks;
  }

  const selectedUniversitySet = new Set(selectedUniversityIds);
  const selectedRoutes = recommendations.filter(item => selectedUniversitySet.has(item.university.id));
  const verifyTitle = (name: string) => localized(language, {
    ru: `Подтвердить маршрут после колледжа в ${name}`,
    kk: `${name} университетінде колледжден кейінгі бағытты растау`,
    en: `Confirm the after-college route at ${name}`,
  });
  const tasks = selectedRoutes.length > 0
    ? selectedRoutes.map((item, index) => task(
      `tipo-related-${item.university.id}`,
      'Q1',
      verifyTitle(item.university.name),
      item.tvetPathway
        ? `${item.tvetPathway.summary} ${item.tvetPathway.selectionSteps.join(' ')}`
        : copy.relatedText,
      'documents',
      `${prepYear}-09-${String(Math.min(28, 20 + index * 2)).padStart(2, '0')}`,
      7 + index * 3,
      'critical',
      item.tvetPathway?.sourceUrl ?? item.university.officialSourceUrl,
    ))
    : [task('tipo-related-programme', 'Q1', copy.related, copy.relatedText, 'documents', `${prepYear}-09-25`, 7, 'critical', UNIVERSITY_RULES_SOURCE)];
  if (route === 'shortened_grant') {
    tasks.push(task('tipo-ent-subjects', 'Q1', copy.shortenedEnt, copy.shortenedEntText, 'exams', `${prepYear}-10-20`, 14, 'critical', SHORTENED_UNT_SOURCE));
    tasks.push(task('tipo-ent-prep', 'Q2', copy.shortenedPrep, copy.shortenedPrepText, 'exams', `${targetYear}-02-15`, 28, 'critical', SHORTENED_UNT_SOURCE));
  } else {
    tasks.push(task('tipo-paid-rules', 'Q2', copy.paidRules, copy.paidRulesText, 'documents', `${prepYear}-12-15`, 21, 'critical', UNIVERSITY_RULES_SOURCE));
  }
  const selectedNames = selectedRoutes.map(item => item.university.name).join(', ');
  tasks.push(task(
    'tipo-university-application',
    'Q3',
    copy.application,
    selectedNames ? `${copy.applicationText} ${localized(language, { ru: `Выбранные вузы: ${selectedNames}.`, kk: `Таңдалған ЖОО: ${selectedNames}.`, en: `Selected universities: ${selectedNames}.` })}` : copy.applicationText,
    'documents',
    `${targetYear}-06-10`,
    49,
    'critical',
    selectedRoutes[0]?.tvetPathway?.sourceUrl ?? UNIVERSITY_RULES_SOURCE,
  ));
  return tasks;
}

/** Builds a plan from the student's explicitly selected programmes. */
export function generatePersonalRoadmap(
  profile: UserProfile,
  recommendations: ScoredRecommendation[],
  selectedUniversityIds: string[] = [],
  language: AppLanguage = 'ru',
  selectedCollegeIds: string[] = [],
  admissionRegistry: readonly AdmissionSourceRegistryRecord[] = ADMISSION_SOURCE_REGISTRY,
): RoadmapTask[] {
  const alternativeRoadmap = generateAlternativeRoadmap(profile, language, selectedCollegeIds, recommendations, selectedUniversityIds);
  if (alternativeRoadmap) return alternativeRoadmap;
  const targetYear = profile.targetYear;
  const prepYear = targetYear - 1;
  const languageTest = getBestLanguageTest(profile);
  const selectedIds = new Set(selectedUniversityIds);
  const targets = recommendations.filter(({ university }) => selectedIds.has(university.id)).map(item => item.university);
  const evidenceByProgramme = new Map(targets.map(university => {
    const record = getAdmissionSourceRecord(university.id, targetYear, admissionRegistry);
    return [university.id, record ? { record, trust: evaluateAdmissionDataTrust(record, targetYear) } : null] as const;
  }));
  const verifiedTargets = targets.flatMap(university => {
    const evidence = evidenceByProgramme.get(university.id);
    if (!evidence?.trust.canPresentAsConfirmed) return [];
    return [{
      university,
      record: evidence.record,
      minIelts: readAdmissionNumber(evidence.record, 'language_requirements', 'minIelts') ?? 0,
      minSat: readAdmissionNumber(evidence.record, 'admission_requirements', 'minSat') ?? 0,
      minEnt: readAdmissionNumber(evidence.record, 'admission_requirements', 'minEnt') ?? 0,
    }];
  });
  const targetNames = (filter: (university: (typeof targets)[number]) => boolean) => targets.filter(filter).map(university => university.name).join(', ');
  const hasKz = profile.targetCountries.includes('kz');
  const hasInternational = profile.targetCountries.some(country => country !== 'kz');
  const minLanguage = Math.max(0, ...verifiedTargets.map(target => target.minIelts));
  const minSat = Math.max(0, ...verifiedTargets.filter(target => target.university.country !== 'kz').map(target => target.minSat));
  const minEnt = Math.max(0, ...verifiedTargets.filter(target => target.university.country === 'kz').map(target => target.minEnt));
  const languageTargetNames = verifiedTargets.filter(target => target.minIelts > 0).map(target => target.university.name).join(', ');
  const satTargetNames = verifiedTargets.filter(target => target.university.country !== 'kz' && target.minSat > 0).map(target => target.university.name).join(', ');
  const entTargetNames = verifiedTargets.filter(target => target.university.country === 'kz' && target.minEnt > 0).map(target => target.university.name).join(', ');
  const copy = roadmapCopy[language];
  const quarters = copy.quarters(prepYear, targetYear);
  const tasks: RoadmapTask[] = [];
  const entCombination = getEntCombination(profile.entCombination);
  const due = (date: string) => formatDate(date, language);
  const planningDue = (idealDate: string, fallbackDays: number) => futurePlanningDate(idealDate, fallbackDays);

  if (hasKz && entCombination) {
    const entCopy = entCombinationCopy[language][entCombination.id];
    const dueDate = planningDue(`${prepYear}-09-20`, 7);
    tasks.push(createTask({ id: 'ent-combination', quarter: 'Q1', quarterTitle: quarters.Q1, title: copy.entTitle(entCopy.subjects), description: copy.entDescription(entCopy.groups), category: 'exams', dueDate, dueLabel: due(dueDate), priority: 'critical', actionGuide: entCopy.specialNote ?? copy.entGuide }));
  }

  if (minLanguage > 0 && (!languageTest || languageTest.ieltsEquivalent < minLanguage)) {
    const dueDate = planningDue(`${prepYear}-10-25`, 14);
    tasks.push(createTask({ id: 'language-test', quarter: 'Q1', quarterTitle: quarters.Q1, title: copy.languageTitle(minLanguage), description: copy.certificateFor(languageTargetNames), category: 'exams', dueDate, dueLabel: due(dueDate), priority: 'critical', actionGuide: copy.languageGuide }));
  }

  if (minSat > 0 && (!profile.sat || profile.sat < minSat)) {
    const dueDate = planningDue(`${prepYear}-11-05`, 21);
    tasks.push(createTask({ id: 'sat', quarter: 'Q1', quarterTitle: quarters.Q1, title: copy.satTitle(minSat), description: copy.satDescription(satTargetNames), category: 'exams', dueDate, dueLabel: due(dueDate), priority: 'important', actionGuide: copy.satGuide }));
  }

  const needsPortfolio = profile.fields.some(field => ['creative_arts', 'design_media'].includes(field));
  const hasAchievementEvidence = [profile.sportsAchievementLevel, profile.musicAchievementLevel]
    .some(level => Boolean(level && level !== 'none'));
  if (hasInternational || needsPortfolio || hasAchievementEvidence) {
    const dueDate = planningDue(`${prepYear}-11-20`, 28);
    const title = needsPortfolio
      ? copy.portfolioTitle
      : hasAchievementEvidence
        ? copy.achievementDossierTitle
        : copy.cvTitle;
    const description = [
      needsPortfolio ? copy.portfolioDescription : hasInternational ? copy.cvDescription : '',
      hasAchievementEvidence ? copy.achievementDossierDescription : '',
    ].filter(Boolean).join(' ');
    tasks.push(createTask({
      id: 'portfolio',
      quarter: 'Q1',
      quarterTitle: quarters.Q1,
      title,
      description,
      category: 'activities',
      dueDate,
      dueLabel: due(dueDate),
      priority: 'important',
      actionGuide: hasAchievementEvidence ? copy.achievementDossierGuide : copy.evidenceGuide,
    }));
  }

  if (hasInternational) {
    const translationsDue = planningDue(`${prepYear}-12-15`, 35);
    const essaysDue = planningDue(`${targetYear}-01-20`, 42);
    tasks.push(createTask({ id: 'translations', quarter: 'Q2', quarterTitle: quarters.Q2, title: copy.translationsTitle, description: copy.translationsDescription, category: 'documents', dueDate: translationsDue, dueLabel: due(translationsDue), priority: 'critical', actionGuide: copy.translationsGuide }));
    tasks.push(createTask({ id: 'essays', quarter: 'Q2', quarterTitle: quarters.Q2, title: copy.essaysTitle, description: copy.internationalTargets(targetNames(university => university.country !== 'kz')), category: 'documents', dueDate: essaysDue, dueLabel: due(essaysDue), priority: 'important', actionGuide: copy.essaysGuide }));
  }

  if (hasKz && minEnt > 0 && (!profile.ent || profile.ent < minEnt)) {
    const dueDate = planningDue(`${targetYear}-05-25`, 49);
    tasks.push(createTask({ id: 'ent', quarter: 'Q3', quarterTitle: quarters.Q3, title: copy.entExamTitle(minEnt), description: copy.entExamDescription(entTargetNames), category: 'exams', dueDate, dueLabel: due(dueDate), priority: 'critical', actionGuide: copy.entExamGuide }));
  }

  if (targets.some(university => university.country === 'eu_italy')) {
    const dueDate = planningDue(`${targetYear}-05-15`, 56);
    tasks.push(createTask({ id: 'italy-dsu', quarter: 'Q3', quarterTitle: quarters.Q3, title: copy.dsuTitle, description: copy.dsuDescription, category: 'finance', dueDate, dueLabel: due(dueDate), priority: 'important', actionGuide: copy.dsuGuide }));
  }

  if (hasKz && targets.some(university => !university.admissionRoute || university.admissionRoute === 'kz_grant')) {
    const dueDate = planningDue(`${targetYear}-07-18`, 63);
    tasks.push(createTask({ id: 'kz-grant', quarter: 'Q4', quarterTitle: quarters.Q4, title: copy.kzGrantTitle, description: copy.kzGrantDescription, category: 'finance', dueDate, dueLabel: due(dueDate), priority: 'critical', actionGuide: copy.kzGrantGuide }));
  }

  targets.forEach(university => {
    const evidence = evidenceByProgramme.get(university.id);
    const sourceDeadline = evidence
      ? readAdmissionString(evidence.record, 'deadlines', 'applicationDeadline')
      : null;
    const hasUsableSourceDeadline = Boolean(
      sourceDeadline
      && /^\d{4}-\d{2}-\d{2}$/u.test(sourceDeadline)
      && !Number.isNaN(new Date(`${sourceDeadline}T00:00:00Z`).getTime()),
    );
    if (!evidence?.trust.canPresentAsConfirmed || !hasUsableSourceDeadline) {
      const suggestedCheckDate = evidence?.trust.nextCheckAt?.slice(0, 10) ?? `${prepYear}-09-15`;
      const verificationDate = planningDue(suggestedCheckDate, 10);
      tasks.push(createTask({
        id: `verify-cycle-${university.id}`,
        quarter: 'Q1',
        quarterTitle: quarters.Q1,
        title: copy.verifyCycleTitle(university.name, targetYear),
        description: copy.verifyCycleDescription(
          targetYear,
          evidence?.trust.canPresentAsConfirmed && !hasUsableSourceDeadline
            ? 'unverified'
            : evidence?.trust.status ?? 'unverified',
        ),
        category: 'documents',
        dueDate: verificationDate,
        dueLabel: due(verificationDate),
        priority: 'critical',
        relatedUniversityId: university.id,
        actionGuide: copy.verifyCycleGuide,
        sourceUrl: evidence?.record.source.url ?? university.officialSourceUrl,
        verifiedAt: evidence?.trust.lastCheckedAt ?? undefined,
      }));
      return;
    }
    const deadline = getDeadlineForTargetYear(
      sourceDeadline as string,
      readAdmissionString(evidence.record, 'deadlines', 'label') ?? sourceDeadline as string,
      targetYear,
    );
    const checklist = getAdmissionChecklist(university, language);
    const quarter = deadline.date.slice(5, 7) <= '02' ? 'Q2' : deadline.date.slice(5, 7) <= '05' ? 'Q3' : 'Q4';
    tasks.push(createTask({
      id: `apply-${university.id}`,
      quarter,
      quarterTitle: quarters[quarter],
      title: copy.checklistTitle(university.name),
      description: copy.officialSource(checklist.summary, evidence.record.source.title),
      category: 'documents',
      dueDate: deadline.date,
      dueLabel: due(deadline.date),
      dateKind: 'source_deadline',
      priority: 'critical',
      relatedUniversityId: university.id,
      actionGuide: copy.collect(checklist.documents, checklist.note),
      sourceUrl: evidence.record.source.url,
      verifiedAt: evidence.trust.lastCheckedAt ?? undefined,
    }));
  });

  if (hasInternational) {
    const dueDate = planningDue(`${targetYear}-08-10`, 70);
    tasks.push(createTask({ id: 'visa-housing', quarter: 'Q4', quarterTitle: quarters.Q4, title: copy.visaTitle, description: copy.visaDescription, category: 'documents', dueDate, dueLabel: due(dueDate), priority: 'critical', actionGuide: copy.visaGuide }));
  }

  return tasks;
}

export function getImmediateNextAction(tasks: RoadmapTask[]): RoadmapTask | null {
  const today = new Date().toISOString().slice(0, 10);
  const uncompleted = tasks.filter(item => !item.isCompleted);
  if (uncompleted.length === 0) return null;
  const priorityWeight = { critical: 0, important: 1, recommended: 2 };
  return [...uncompleted].sort((a, b) => {
    const aOverdue = a.dueDate < today;
    const bOverdue = b.dueDate < today;
    if (aOverdue !== bOverdue) return aOverdue ? -1 : 1;
    if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
    return priorityWeight[a.priority] - priorityWeight[b.priority];
  })[0];
}
