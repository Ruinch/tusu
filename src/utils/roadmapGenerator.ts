import type { AppLanguage } from '../i18n/messages.js';
import { getEntCombination } from '../data/entCombinations.js';
import { entCombinationCopy, formatDate } from '../i18n/localizedData.js';
import type { RoadmapTask, ScoredRecommendation, UserProfile } from '../types/index.js';
import { getAdmissionChecklist } from './admissionChecklist.js';
import { getDeadlineForTargetYear } from './admissionCycle.js';
import { isSourceCheckedForTargetCycle } from './catalogEvidence.js';
import { getBestLanguageTest } from './recommendationEngine.js';

type RoadmapDraft = Omit<RoadmapTask, 'isCompleted' | 'dateKind'> & Partial<Pick<RoadmapTask, 'dateKind'>>;
const createTask = (data: RoadmapDraft): RoadmapTask => ({ dateKind: 'planning_target', ...data, isCompleted: false });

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
    verifyCycleDescription: (url: string) => `В каталоге нет проверенного дедлайна и числовых требований для целевого цикла. Откройте страницу программы: ${url}`,
    verifyCycleGuide: 'Зафиксируйте актуальные требования, стоимость, финансирование и дедлайн только после проверки страницы программы.',
    officialSource: (summary: string, url: string) => `${summary}. Официальный источник: ${url}`,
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
    verifyCycleDescription: (url: string) => `Каталогта мақсатты цикл үшін тексерілген мерзім мен сандық талаптар жоқ. Бағдарлама бетін ашыңыз: ${url}`,
    verifyCycleGuide: 'Өзекті талаптарды, құнды, қаржыландыруды және мерзімді бағдарлама бетін тексергеннен кейін ғана белгілеңіз.',
    officialSource: (summary: string, url: string) => `${summary}. Ресми дереккөз: ${url}`,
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
    verifyCycleDescription: (url: string) => `The catalogue has no source-checked deadline or numeric requirements for the target cycle. Open the programme page: ${url}`,
    verifyCycleGuide: 'Record current requirements, costs, funding and the deadline only after checking the programme page.',
    officialSource: (summary: string, url: string) => `${summary}. Official source: ${url}`,
    collect: (documents: string[], note: string) => `Prepare: ${documents.join(' • ')}. ${note}`,
    visaTitle: 'Arrange the visa and accommodation after receiving an offer',
    visaDescription: 'After the Letter of Acceptance, prepare financial evidence, insurance and the consular appointment.',
    visaGuide: 'Check the document list only on the destination country’s official consular website.',
  },
};

/** Builds a plan from the student's explicitly selected programmes. */
export function generatePersonalRoadmap(
  profile: UserProfile,
  recommendations: ScoredRecommendation[],
  selectedUniversityIds: string[] = [],
  language: AppLanguage = 'ru',
): RoadmapTask[] {
  const targetYear = profile.targetYear;
  const prepYear = targetYear - 1;
  const languageTest = getBestLanguageTest(profile);
  const selectedIds = new Set(selectedUniversityIds);
  const targets = recommendations.filter(({ university }) => selectedIds.has(university.id)).map(item => item.university);
  const verifiedTargets = targets.filter(university => isSourceCheckedForTargetCycle(university, targetYear));
  const targetNames = (filter: (university: (typeof targets)[number]) => boolean) => targets.filter(filter).map(university => university.name).join(', ');
  const verifiedTargetNames = (filter: (university: (typeof verifiedTargets)[number]) => boolean) => verifiedTargets.filter(filter).map(university => university.name).join(', ');
  const hasKz = profile.targetCountries.includes('kz');
  const hasInternational = profile.targetCountries.some(country => country !== 'kz');
  const minLanguage = Math.max(0, ...verifiedTargets.map(university => university.minIelts));
  const minSat = Math.max(0, ...verifiedTargets.filter(university => university.country !== 'kz').map(university => university.minSat ?? 0));
  const minEnt = Math.max(0, ...verifiedTargets.filter(university => university.country === 'kz').map(university => university.minEnt ?? 0));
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
    tasks.push(createTask({ id: 'language-test', quarter: 'Q1', quarterTitle: quarters.Q1, title: copy.languageTitle(minLanguage), description: copy.certificateFor(verifiedTargetNames(university => university.minIelts > 0)), category: 'exams', dueDate, dueLabel: due(dueDate), priority: 'critical', actionGuide: copy.languageGuide }));
  }

  if (minSat > 0 && (!profile.sat || profile.sat < minSat)) {
    const dueDate = planningDue(`${prepYear}-11-05`, 21);
    tasks.push(createTask({ id: 'sat', quarter: 'Q1', quarterTitle: quarters.Q1, title: copy.satTitle(minSat), description: copy.satDescription(verifiedTargetNames(university => (university.minSat ?? 0) > 0)), category: 'exams', dueDate, dueLabel: due(dueDate), priority: 'important', actionGuide: copy.satGuide }));
  }

  const needsPortfolio = profile.fields.some(field => ['creative_arts', 'design_media'].includes(field));
  if (hasInternational || needsPortfolio) {
    const dueDate = planningDue(`${prepYear}-11-20`, 28);
    tasks.push(createTask({ id: 'portfolio', quarter: 'Q1', quarterTitle: quarters.Q1, title: needsPortfolio ? copy.portfolioTitle : copy.cvTitle, description: needsPortfolio ? copy.portfolioDescription : copy.cvDescription, category: 'activities', dueDate, dueLabel: due(dueDate), priority: 'important', actionGuide: copy.evidenceGuide }));
  }

  if (hasInternational) {
    const translationsDue = planningDue(`${prepYear}-12-15`, 35);
    const essaysDue = planningDue(`${targetYear}-01-20`, 42);
    tasks.push(createTask({ id: 'translations', quarter: 'Q2', quarterTitle: quarters.Q2, title: copy.translationsTitle, description: copy.translationsDescription, category: 'documents', dueDate: translationsDue, dueLabel: due(translationsDue), priority: 'critical', actionGuide: copy.translationsGuide }));
    tasks.push(createTask({ id: 'essays', quarter: 'Q2', quarterTitle: quarters.Q2, title: copy.essaysTitle, description: copy.internationalTargets(targetNames(university => university.country !== 'kz')), category: 'documents', dueDate: essaysDue, dueLabel: due(essaysDue), priority: 'important', actionGuide: copy.essaysGuide }));
  }

  if (hasKz && minEnt > 0 && (!profile.ent || profile.ent < minEnt)) {
    const dueDate = planningDue(`${targetYear}-05-25`, 49);
    tasks.push(createTask({ id: 'ent', quarter: 'Q3', quarterTitle: quarters.Q3, title: copy.entExamTitle(minEnt), description: copy.entExamDescription(verifiedTargetNames(university => university.country === 'kz' && (university.minEnt ?? 0) > 0)), category: 'exams', dueDate, dueLabel: due(dueDate), priority: 'critical', actionGuide: copy.entExamGuide }));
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
    if (!isSourceCheckedForTargetCycle(university, targetYear)) {
      const verificationDate = planningDue(`${prepYear}-09-15`, 10);
      tasks.push(createTask({
        id: `verify-cycle-${university.id}`,
        quarter: 'Q1',
        quarterTitle: quarters.Q1,
        title: copy.verifyCycleTitle(university.name, targetYear),
        description: copy.verifyCycleDescription(university.officialSourceUrl),
        category: 'documents',
        dueDate: verificationDate,
        dueLabel: due(verificationDate),
        priority: 'critical',
        relatedUniversityId: university.id,
        actionGuide: copy.verifyCycleGuide,
      }));
      return;
    }
    const deadline = getDeadlineForTargetYear(university.applicationDeadline, university.deadlineLabel, targetYear);
    const checklist = getAdmissionChecklist(university, language);
    const quarter = deadline.date.slice(5, 7) <= '02' ? 'Q2' : deadline.date.slice(5, 7) <= '05' ? 'Q3' : 'Q4';
    tasks.push(createTask({ id: `apply-${university.id}`, quarter, quarterTitle: quarters[quarter], title: copy.checklistTitle(university.name), description: copy.officialSource(checklist.summary, university.officialSourceUrl), category: 'documents', dueDate: deadline.date, dueLabel: due(deadline.date), dateKind: 'source_deadline', priority: 'critical', relatedUniversityId: university.id, actionGuide: copy.collect(checklist.documents, checklist.note) }));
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
