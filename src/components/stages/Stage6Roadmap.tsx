import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  Clock3,
  Database,
  ExternalLink,
  Filter,
  Flag,
  Pencil,
  Plane,
  Plus,
  RefreshCw,
  ShieldCheck,
  MessageSquareText,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { type AppLanguage, useLanguage } from '../../context/LanguageContext';
import type { RoadmapTask, UserRoadmapTaskInput } from '../../types';
import type { AdmissionDataField } from '../../types/admissionSourceRegistry';
import { evaluateAdmissionDataTrust } from '../../utils/admissionDataRegistry';
import { getImmediateNextAction } from '../../utils/roadmapGenerator';
import { useAdmissionRegistry } from '../../context/AdmissionRegistryContext';
import { AdmissionDataReportForm } from '../admission/AdmissionDataReportForm';
import './Stage6Roadmap.css';

type StatusFilter = 'open' | 'all' | 'completed';
type CategoryFilter = 'all' | RoadmapTask['category'];
type DueTone = 'danger' | 'warning' | 'neutral' | 'done';

const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4'] as const;
const CATEGORIES: RoadmapTask['category'][] = ['exams', 'documents', 'finance', 'activities'];
const ADMISSION_FIELDS: AdmissionDataField[] = ['tuition', 'admission_requirements', 'language_requirements', 'deadlines', 'scholarships', 'living_costs'];
const DAY_MS = 86_400_000;
const STAGE6_COPY = {
  ru: {
    code: 'Персональный план', mode: 'Задачи и сроки', export: 'Экспорт в календарь',
    visaTitle: 'Виза - после получения оффера', visaText: 'Визовый шаг уже включён в план. Финальный список документов проверяйте на сайте посольства: правила, финансовые суммы и сроки могут измениться.', visaFlow: ['Оффер', 'Финансы', 'Страховка', 'Запись'],
    emptyTitle: 'Начните собирать свой маршрут', empty: 'Выберите программы в каталоге - план автоматически добавит проверку дедлайнов и требований. Или создайте первую личную задачу.', chooseProgrammes: 'Выбрать программы',
    verificationPending: 'Для выбранных программ пока нет проверенных дедлайнов целевого цикла. Задачи проверки официальных страниц уже добавлены в план.',
    sourcesTitle: 'Маршруты по выбранным программам', sourcesText: 'У каждой программы - свой источник, статус проверки и связанные задачи. Неподтверждённые данные не выдаются за актуальные.',
    cycle: (year: number) => `Цикл ${year}`, programmeTasks: (count: number) => `${count} ${count === 1 ? 'задача' : count > 1 && count < 5 ? 'задачи' : 'задач'} в плане`,
    trustStatus: { confirmed: 'Проверено', stale: 'Нужно обновить', unverified: 'Не подтверждено', pending_verification: 'Изменения проверяются', check_failed: 'Проверка не завершена' },
    trustMessage: { confirmed: 'Источник, цикл и ключевые поля подтверждены.', stale: 'Срок повторной проверки прошёл - сверьте данные до подачи.', unverified: 'Нет датированной проверки: используйте значения только как ориентир.', pending_verification: 'Обнаружено изменение; старые данные нельзя считать актуальными.', check_failed: 'Источник не удалось проверить - запросите подтверждение у приёмной комиссии.' },
    dataCoverage: (count: number) => `${count} из ${ADMISSION_FIELDS.length} полей подтверждено`, checked: 'Последняя проверка', neverChecked: 'Ещё не проверено', nextCheck: 'Следующая проверка', checkNow: 'Проверить сейчас',
    fields: { tuition: 'Стоимость', admission_requirements: 'Требования', language_requirements: 'Язык', deadlines: 'Дедлайн', scholarships: 'Стипендии', living_costs: 'Проживание' },
    openSource: 'Открыть источник', reportIssue: 'Сообщить о неточности', showProgrammeTasks: 'Показать задачи',
    reportSubject: (name: string) => `Неточность в данных о поступлении - ${name}`,
    reportBody: (name: string, programme: string, sourceUrl: string) => `Здравствуйте.\n\nЯ заметил(а) возможную неточность в данных TYSU.\nВуз: ${name}\nПрограмма: ${programme}\nИсточник: ${sourceUrl}\n\nЧто именно нужно проверить:\n`,
    overview: 'Состояние плана', progress: 'Общий прогресс', completed: (done: number, total: number) => `${done} из ${total} задач выполнено`, remaining: 'Осталось', attention: 'В ближайшие 14 дней', tasks: (count: number) => `${count} ${count === 1 ? 'задача' : count > 1 && count < 5 ? 'задачи' : 'задач'}`,
    nextLabel: 'Следующий приоритет', nextText: 'Эта задача выбрана по сроку и приоритету.', viewInPlan: 'Показать в плане', markDone: 'Отметить выполненной', allDone: 'Маршрут пройден', allDoneText: 'Все задачи закрыты. Можно проверить завершённые пункты или добавить следующий личный шаг.', showCompleted: 'Посмотреть выполненные',
    planTitle: 'План по кварталам', planText: 'Сроки, приоритеты и критерии готовности - в одной рабочей очереди.', showing: (visible: number, total: number) => `Показано ${visible} из ${total}`,
    status: 'Статус', statuses: { open: 'В работе', all: 'Все', completed: 'Выполнено' }, category: 'Категория',
    categories: { all: 'Все категории', exams: 'Экзамены', documents: 'Документы и эссе', finance: 'Финансы', activities: 'Активности' },
    priorities: { critical: 'Критический', important: 'Важный', recommended: 'Рекомендуемый' },
    quarterProgress: (done: number, total: number) => `${done}/${total} готово`, currentQuarter: 'Текущий фокус',
    checklist: 'Документы и условия', action: 'План действий', planningDate: 'Личная дата', sourceDeadline: 'Официальный дедлайн', source: 'Официальный источник', personal: 'Добавлено мной',
    overdue: (days: number) => `Просрочено на ${days} дн.`, dueToday: 'Срок сегодня', dueSoon: (days: number) => `Через ${days} дн.`, completedStatus: 'Готово',
    noFilteredTitle: 'Задач с такими фильтрами нет', noFilteredText: 'Измените статус или категорию, чтобы увидеть другие пункты плана.', resetFilters: 'Сбросить фильтры',
    coachTitle: 'Разобрать маршрут с Chach AI', coachText: 'Получите персональный разбор трёх главных незакрытых задач, рисков по срокам и плана на ближайшую неделю.', coachAction: 'Спросить AI-коуча', coachPrompt: 'Проанализируй мой текущий roadmap поступления. Назови 3 самые важные незакрытые задачи, объясни риски по срокам и предложи конкретный план на ближайшие 7 дней. Оформи план заголовками вида «День N» и не выходи за пределы этого периода. Опирайся только на данные моего профиля, roadmap и переданные источники для проверки; если фактов недостаточно, скажи об этом прямо.',
    addTask: 'Добавить задачу', editTask: 'Редактировать задачу', newTask: 'Новая личная задача', formHint: 'Личная задача сохранится в маршруте и займёт место в квартале по выбранной дате.', titleLabel: 'Что нужно сделать', titlePlaceholder: 'Например: посетить день открытых дверей', descriptionLabel: 'Заметка', optional: 'необязательно', descriptionPlaceholder: 'Контекст, ссылка или критерий готовности', dateLabel: 'Контрольная дата', priorityLabel: 'Приоритет', categoryLabel: 'Категория', save: 'Сохранить задачу', cancel: 'Отмена', edit: 'Изменить', remove: 'Удалить', confirmRemove: 'Удалить эту личную задачу?', invalidTask: 'Заполните название и выберите корректную дату.', limitTask: 'Достигнут лимит личных задач.',
    back: 'Назад к сравнению', forward: 'Перейти к главному действию', completionLabel: (title: string, completed: boolean) => completed ? `Вернуть «${title}» в работу` : `Отметить «${title}» выполненной`,
  },
  kk: {
    code: 'Жеке жоспар', mode: 'Міндеттер мен мерзімдер', export: 'Күнтізбеге экспорттау',
    visaTitle: 'Виза - оффер алғаннан кейін', visaText: 'Виза қадамы жоспарға енгізілді. Құжаттардың соңғы тізімін елшілік сайтынан тексеріңіз: ережелер, қаржы сомасы және мерзімдер өзгеруі мүмкін.', visaFlow: ['Оффер', 'Қаржы', 'Сақтандыру', 'Жазылу'],
    emptyTitle: 'Өз бағытыңызды құра бастаңыз', empty: 'Каталогтан бағдарламаларды таңдаңыз - жоспар мерзімдер мен талаптарды тексеру қадамдарын автоматты түрде қосады. Немесе алғашқы жеке міндетіңізді жасаңыз.', chooseProgrammes: 'Бағдарламаларды таңдау',
    verificationPending: 'Таңдалған бағдарламалардың мақсатты цикл мерзімдері әлі тексерілмеген. Ресми беттерді тексеру міндеттері жоспарға қосылды.',
    sourcesTitle: 'Таңдалған бағдарламалар бойынша бағыттар', sourcesText: 'Әр бағдарламаның өз дереккөзі, тексеру күйі және байланысты міндеттері бар. Расталмаған деректер өзекті деп көрсетілмейді.',
    cycle: (year: number) => `${year} циклі`, programmeTasks: (count: number) => `Жоспарда ${count} міндет`,
    trustStatus: { confirmed: 'Тексерілді', stale: 'Жаңарту керек', unverified: 'Расталмаған', pending_verification: 'Өзгерістер тексерілуде', check_failed: 'Тексеру аяқталмады' },
    trustMessage: { confirmed: 'Дереккөз, цикл және негізгі өрістер расталды.', stale: 'Қайта тексеру мерзімі өтті - өтінімге дейін деректерді салыстырыңыз.', unverified: 'Күні көрсетілген тексеру жоқ: мәндерді тек бағдар ретінде пайдаланыңыз.', pending_verification: 'Өзгеріс анықталды; ескі деректерді өзекті деп санауға болмайды.', check_failed: 'Дереккөз тексерілмеді - қабылдау комиссиясынан растау алыңыз.' },
    dataCoverage: (count: number) => `${ADMISSION_FIELDS.length} өрістің ${count} расталды`, checked: 'Соңғы тексеру', neverChecked: 'Әлі тексерілмеген', nextCheck: 'Келесі тексеру', checkNow: 'Қазір тексеру',
    fields: { tuition: 'Оқу ақысы', admission_requirements: 'Талаптар', language_requirements: 'Тіл', deadlines: 'Мерзім', scholarships: 'Шәкіртақы', living_costs: 'Тұру' },
    openSource: 'Дереккөзді ашу', reportIssue: 'Қате ақпаратты хабарлау', showProgrammeTasks: 'Міндеттерді көрсету',
    reportSubject: (name: string) => `Қабылдау деректеріндегі қате - ${name}`,
    reportBody: (name: string, programme: string, sourceUrl: string) => `Сәлеметсіз бе.\n\nTYSU деректерінде ықтимал қате байқадым.\nЖОО: ${name}\nБағдарлама: ${programme}\nДереккөз: ${sourceUrl}\n\nНені тексеру керек:\n`,
    overview: 'Жоспар күйі', progress: 'Жалпы прогресс', completed: (done: number, total: number) => `${total} міндеттің ${done} орындалды`, remaining: 'Қалды', attention: 'Келесі 14 күнде', tasks: (count: number) => `${count} міндет`,
    nextLabel: 'Келесі басымдық', nextText: 'Бұл міндет мерзімі мен басымдығына қарай таңдалды.', viewInPlan: 'Жоспарда көрсету', markDone: 'Орындалды деп белгілеу', allDone: 'Бағыт аяқталды', allDoneText: 'Барлық міндет жабылды. Орындалған тармақтарды тексеруге немесе келесі жеке қадамды қосуға болады.', showCompleted: 'Орындалғандарды көру',
    planTitle: 'Тоқсандық жоспар', planText: 'Мерзімдер, басымдықтар және дайындық өлшемдері бір жұмыс кезегінде.', showing: (visible: number, total: number) => `${total} міндеттің ${visible} көрсетілді`,
    status: 'Күй', statuses: { open: 'Жұмыста', all: 'Барлығы', completed: 'Орындалды' }, category: 'Санат',
    categories: { all: 'Барлық санат', exams: 'Емтихандар', documents: 'Құжаттар мен эссе', finance: 'Қаржы', activities: 'Белсенділіктер' },
    priorities: { critical: 'Шұғыл', important: 'Маңызды', recommended: 'Ұсынылған' },
    quarterProgress: (done: number, total: number) => `${done}/${total} дайын`, currentQuarter: 'Қазіргі фокус',
    checklist: 'Құжаттар мен талаптар', action: 'Әрекет жоспары', planningDate: 'Жеке күн', sourceDeadline: 'Ресми мерзім', source: 'Ресми дереккөз', personal: 'Мен қостым',
    overdue: (days: number) => `${days} күнге кешікті`, dueToday: 'Мерзімі бүгін', dueSoon: (days: number) => `${days} күннен кейін`, completedStatus: 'Дайын',
    noFilteredTitle: 'Бұл сүзгілерге сай міндет жоқ', noFilteredText: 'Жоспардың басқа тармақтарын көру үшін күйді немесе санатты өзгертіңіз.', resetFilters: 'Сүзгілерді тазарту',
    coachTitle: 'Бағытты Chach AI-мен талдау', coachText: 'Ең маңызды үш аяқталмаған міндет, мерзім тәуекелдері және алдағы апта жоспары бойынша жеке талдау алыңыз.', coachAction: 'AI-коучтан сұрау', coachPrompt: 'Менің қазіргі оқуға түсу жол картамды талда. Ең маңызды 3 аяқталмаған міндетті ата, мерзім тәуекелдерін түсіндір және алдағы 7 күнге нақты жоспар ұсын. Жоспарды «N-күн» пішіміндегі тақырыптармен бер және көрсетілген кезеңнен шықпа. Тек профилімдегі, жол картасындағы және берілген тексеру дереккөздеріндегі деректерге сүйен; фактілер жеткіліксіз болса, оны ашық айт.',
    addTask: 'Міндет қосу', editTask: 'Міндетті өңдеу', newTask: 'Жаңа жеке міндет', formHint: 'Жеке міндет бағытта сақталып, таңдалған күніне сәйкес тоқсанға орналасады.', titleLabel: 'Не істеу керек', titlePlaceholder: 'Мысалы: ашық есік күніне бару', descriptionLabel: 'Ескертпе', optional: 'міндетті емес', descriptionPlaceholder: 'Контекст, сілтеме немесе дайындық өлшемі', dateLabel: 'Бақылау күні', priorityLabel: 'Басымдық', categoryLabel: 'Санат', save: 'Міндетті сақтау', cancel: 'Бас тарту', edit: 'Өзгерту', remove: 'Жою', confirmRemove: 'Бұл жеке міндетті жою керек пе?', invalidTask: 'Атау мен дұрыс күнді көрсетіңіз.', limitTask: 'Жеке міндеттер шегіне жеттіңіз.',
    back: 'Салыстыруға оралу', forward: 'Негізгі әрекетке өту', completionLabel: (title: string, completed: boolean) => completed ? `«${title}» міндетін қайта жұмысқа алу` : `«${title}» міндетін орындалды деп белгілеу`,
  },
  en: {
    code: 'Personal plan', mode: 'Tasks and deadlines', export: 'Export to calendar',
    visaTitle: 'Visa - start after your offer', visaText: 'The visa step is already in your plan. Check the embassy website for the final document list: rules, financial amounts and timelines can change.', visaFlow: ['Offer', 'Funds', 'Insurance', 'Appointment'],
    emptyTitle: 'Start building your route', empty: 'Choose programmes from the catalogue and the plan will add deadline and requirement checks automatically. Or create your first personal task.', chooseProgrammes: 'Choose programmes',
    verificationPending: 'Target-cycle deadlines are not source-checked for the selected programmes yet. Tasks to verify the official pages are already in your plan.',
    sourcesTitle: 'Routes for your selected programmes', sourcesText: 'Each programme has its own source, verification status and linked tasks. Unverified data is never presented as current.',
    cycle: (year: number) => `${year} cycle`, programmeTasks: (count: number) => `${count} ${count === 1 ? 'task' : 'tasks'} in the plan`,
    trustStatus: { confirmed: 'Verified', stale: 'Update required', unverified: 'Unverified', pending_verification: 'Changes under review', check_failed: 'Check incomplete' },
    trustMessage: { confirmed: 'The source, cycle and key fields are verified.', stale: 'The recheck date has passed. Verify the data before applying.', unverified: 'There is no dated check; use these values only as planning context.', pending_verification: 'A change was detected, so the old data is not current.', check_failed: 'The source could not be checked. Ask the admissions office to confirm it.' },
    dataCoverage: (count: number) => `${count} of ${ADMISSION_FIELDS.length} fields verified`, checked: 'Last checked', neverChecked: 'Not checked yet', nextCheck: 'Next check', checkNow: 'Check now',
    fields: { tuition: 'Tuition', admission_requirements: 'Requirements', language_requirements: 'Language', deadlines: 'Deadline', scholarships: 'Scholarships', living_costs: 'Living costs' },
    openSource: 'Open official source', reportIssue: 'Report incorrect information', showProgrammeTasks: 'Show tasks',
    reportSubject: (name: string) => `Incorrect admission data - ${name}`,
    reportBody: (name: string, programme: string, sourceUrl: string) => `Hello.\n\nI noticed a possible error in TYSU admission data.\nUniversity: ${name}\nProgramme: ${programme}\nSource: ${sourceUrl}\n\nWhat should be checked:\n`,
    overview: 'Plan snapshot', progress: 'Overall progress', completed: (done: number, total: number) => `${done} of ${total} tasks completed`, remaining: 'Remaining', attention: 'Next 14 days', tasks: (count: number) => `${count} ${count === 1 ? 'task' : 'tasks'}`,
    nextLabel: 'Next priority', nextText: 'Selected from your route by deadline and priority.', viewInPlan: 'View in plan', markDone: 'Mark as done', allDone: 'Route complete', allDoneText: 'Every task is closed. Review completed items or add your next personal step.', showCompleted: 'View completed',
    planTitle: 'Quarterly plan', planText: 'Deadlines, priorities and definitions of done in one working queue.', showing: (visible: number, total: number) => `Showing ${visible} of ${total}`,
    status: 'Status', statuses: { open: 'To do', all: 'All', completed: 'Completed' }, category: 'Category',
    categories: { all: 'All categories', exams: 'Exams', documents: 'Documents & essays', finance: 'Finance', activities: 'Activities' },
    priorities: { critical: 'Critical', important: 'Important', recommended: 'Recommended' },
    quarterProgress: (done: number, total: number) => `${done}/${total} complete`, currentQuarter: 'Current focus',
    checklist: 'Documents and requirements', action: 'Action plan', planningDate: 'Personal date', sourceDeadline: 'Official deadline', source: 'Official source', personal: 'Added by me',
    overdue: (days: number) => `${days}d overdue`, dueToday: 'Due today', dueSoon: (days: number) => `In ${days}d`, completedStatus: 'Done',
    noFilteredTitle: 'No tasks match these filters', noFilteredText: 'Change the status or category to see other parts of your plan.', resetFilters: 'Reset filters',
    coachTitle: 'Review your route with Chach AI', coachText: 'Get a personal review of your three most important open tasks, deadline risks and a plan for the next week.', coachAction: 'Ask the AI coach', coachPrompt: 'Review my current admissions roadmap. Identify the 3 most important unfinished tasks, explain deadline risks, and give me a concrete plan for the next 7 days. Structure the plan with “Day N” headings and stay within that period. Use only my profile, roadmap and supplied verification sources; state clearly when evidence is missing.',
    addTask: 'Add task', editTask: 'Edit task', newTask: 'New personal task', formHint: 'A personal task stays in your route and is placed in a quarter based on its date.', titleLabel: 'What needs to be done', titlePlaceholder: 'For example: attend an open day', descriptionLabel: 'Note', optional: 'optional', descriptionPlaceholder: 'Context, link or definition of done', dateLabel: 'Planning date', priorityLabel: 'Priority', categoryLabel: 'Category', save: 'Save task', cancel: 'Cancel', edit: 'Edit', remove: 'Delete', confirmRemove: 'Delete this personal task?', invalidTask: 'Enter a title and choose a valid date.', limitTask: 'The personal-task limit has been reached.',
    back: 'Back to comparison', forward: 'Go to key action', completionLabel: (title: string, completed: boolean) => completed ? `Reopen “${title}”` : `Mark “${title}” as complete`,
  },
} as const satisfies Record<AppLanguage, Record<string, unknown>>;

export const Stage6Roadmap: React.FC = () => {
  const { language, t } = useLanguage();
  const { getRecord } = useAdmissionRegistry();
  const copy = STAGE6_COPY[language];
  const {
    roadmapTasks,
    profile,
    recommendations,
    comparedUniIds,
    toggleTaskCompletion,
    setCurrentStage,
    setIsCalendarModalOpen,
    progressPercentage,
    addUserRoadmapTask,
    updateUserRoadmapTask,
    deleteUserRoadmapTask,
  } = useApp();

  const [activeCategoryFilter, setActiveCategoryFilter] = useState<CategoryFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('open');
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const [defaultDate] = useState(() => new Date(Date.now() + 14 * DAY_MS).toISOString().slice(0, 10));
  const blankTask = (): UserRoadmapTaskInput => ({ title: '', description: '', dueDate: defaultDate, category: 'documents', priority: 'important' });
  const [isTaskFormOpen, setIsTaskFormOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [taskDraft, setTaskDraft] = useState<UserRoadmapTaskInput>(blankTask);
  const [taskError, setTaskError] = useState('');
  const taskFormRef = useRef<HTMLElement>(null);

  const attentionDate = defaultDate;
  const completedCount = roadmapTasks.filter(task => task.isCompleted).length;
  const openCount = roadmapTasks.length - completedCount;
  const attentionCount = roadmapTasks.filter(task => !task.isCompleted && task.dueDate <= attentionDate).length;
  const nextAction = getImmediateNextAction(roadmapTasks);
  const needsVisa = profile.targetCountries.some(country => country !== 'kz');
  const applicationChecklists = roadmapTasks.filter(task => task.id.startsWith('apply-'));
  const verificationTasks = roadmapTasks.filter(task => task.id.startsWith('verify-cycle-'));
  const dateFormatter = useMemo(() => new Intl.DateTimeFormat(
    language === 'ru' ? 'ru-RU' : language === 'kk' ? 'kk-KZ' : 'en-GB',
    { day: 'numeric', month: 'short', year: 'numeric' },
  ), [language]);

  const programmeBriefs = useMemo(() => {
    const selectedIds = new Set(comparedUniIds);
    const referenceDate = new Date(`${today}T12:00:00Z`);
    return recommendations
      .filter(item => selectedIds.has(item.university.id))
      .map(item => {
        const record = getRecord(item.university.id, profile.targetYear);
        if (!record) return null;
        const trust = evaluateAdmissionDataTrust(record, profile.targetYear, referenceDate);
        const verifiedFieldCount = ADMISSION_FIELDS.filter(field => (
          record.fields[field].verification === 'verified'
          && Boolean(record.fields[field].lastCheckedAt ?? record.lastCheckedAt)
          && record.targetCycle === profile.targetYear
        )).length;
        return {
          university: item.university,
          record,
          trust,
          verifiedFieldCount,
          tasks: roadmapTasks.filter(task => task.relatedUniversityId === item.university.id),
        };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [comparedUniIds, getRecord, profile.targetYear, recommendations, roadmapTasks, today]);

  const statusCounts = useMemo(() => ({
    open: roadmapTasks.filter(task => !task.isCompleted).length,
    all: roadmapTasks.length,
    completed: roadmapTasks.filter(task => task.isCompleted).length,
  }), [roadmapTasks]);

  const tasksForStatus = useMemo(() => roadmapTasks.filter(task => (
    statusFilter === 'all'
      || (statusFilter === 'open' && !task.isCompleted)
      || (statusFilter === 'completed' && task.isCompleted)
  )), [roadmapTasks, statusFilter]);

  const categoryCounts = useMemo(() => CATEGORIES.reduce<Record<RoadmapTask['category'], number>>((counts, category) => {
    counts[category] = tasksForStatus.filter(task => task.category === category).length;
    return counts;
  }, { exams: 0, documents: 0, finance: 0, activities: 0 }), [tasksForStatus]);

  const filteredTasks = useMemo(() => tasksForStatus.filter(task => (
    activeCategoryFilter === 'all' || task.category === activeCategoryFilter
  )), [activeCategoryFilter, tasksForStatus]);

  useEffect(() => {
    if (!isTaskFormOpen) return;
    const frame = window.requestAnimationFrame(() => {
      taskFormRef.current?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isTaskFormOpen, editingTaskId]);

  const handleToggle = (taskId: string) => {
    toggleTaskCompletion(taskId);
  };

  const openAiCoach = () => {
    window.dispatchEvent(new CustomEvent('open-chach', { detail: { prompt: copy.coachPrompt } }));
  };

  const openNewTask = () => {
    setEditingTaskId(null);
    setTaskDraft(blankTask());
    setTaskError('');
    setIsTaskFormOpen(true);
  };

  const openTaskEditor = (taskId: string) => {
    const task = profile.customRoadmapTasks?.find(item => item.id === taskId);
    if (!task) return;
    setEditingTaskId(taskId);
    setTaskDraft({ title: task.title, description: task.description, dueDate: task.dueDate, category: task.category, priority: task.priority });
    setTaskError('');
    setIsTaskFormOpen(true);
  };

  const closeTaskForm = () => {
    setIsTaskFormOpen(false);
    setEditingTaskId(null);
    setTaskError('');
  };

  const saveTask = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!taskDraft.title.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(taskDraft.dueDate)) {
      setTaskError(copy.invalidTask);
      return;
    }
    const saved = editingTaskId
      ? updateUserRoadmapTask(editingTaskId, taskDraft)
      : addUserRoadmapTask(taskDraft);
    if (!saved) {
      setTaskError(editingTaskId ? copy.invalidTask : copy.limitTask);
      return;
    }
    setActiveCategoryFilter('all');
    setStatusFilter('open');
    closeTaskForm();
  };

  const removeTask = (taskId: string) => {
    if (!window.confirm(copy.confirmRemove)) return;
    deleteUserRoadmapTask(taskId);
    if (editingTaskId === taskId) closeTaskForm();
  };

  const resetFilters = () => {
    setStatusFilter('all');
    setActiveCategoryFilter('all');
  };

  const formatEvidenceDate = (value: string | null) => {
    if (!value) return null;
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : dateFormatter.format(parsed);
  };

  const revealProgrammeTasks = (programmeId: string) => {
    const firstTask = roadmapTasks.find(task => task.relatedUniversityId === programmeId);
    if (!firstTask) return;
    setStatusFilter('all');
    setActiveCategoryFilter('all');
    window.setTimeout(() => {
      document.getElementById(`roadmap-task-${firstTask.id}`)?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'center',
      });
    }, 0);
  };

  const revealTask = (taskId: string) => {
    setStatusFilter('open');
    setActiveCategoryFilter('all');
    window.setTimeout(() => {
      document.getElementById(`roadmap-task-${taskId}`)?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'center',
      });
    }, 0);
  };

  const getDueMeta = (task: RoadmapTask): { label: string; tone: DueTone } => {
    if (task.isCompleted) return { label: copy.completedStatus, tone: 'done' };
    const dayDelta = Math.round((Date.parse(`${task.dueDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / DAY_MS);
    if (dayDelta < 0) return { label: copy.overdue(Math.abs(dayDelta)), tone: 'danger' };
    if (dayDelta === 0) return { label: copy.dueToday, tone: 'danger' };
    if (dayDelta <= 14) return { label: copy.dueSoon(dayDelta), tone: 'warning' };
    return { label: task.dueLabel, tone: 'neutral' };
  };

  const renderTask = (task: RoadmapTask) => {
    const isApplicationChecklist = task.id.startsWith('apply-');
    const isPersonal = task.origin === 'user' && task.isEditable;
    const dueMeta = getDueMeta(task);

    return (
      <article
        id={`roadmap-task-${task.id}`}
        key={task.id}
        className={`roadmap-task${task.isCompleted ? ' roadmap-task--completed' : ''}${isPersonal ? ' roadmap-task--personal' : ''}${nextAction?.id === task.id ? ' roadmap-task--next' : ''}`}
      >
        <button
          type="button"
          aria-pressed={task.isCompleted}
          aria-label={copy.completionLabel(task.title, task.isCompleted)}
          onClick={() => handleToggle(task.id)}
          className="roadmap-task__check"
        >
          {task.isCompleted && <Check aria-hidden="true" />}
        </button>

        <div className="roadmap-task__body">
          <div className="roadmap-task__topline">
            <div className="roadmap-task__tags">
              <span className={`roadmap-priority roadmap-priority--${task.priority}`}>{copy.priorities[task.priority]}</span>
              <span className="roadmap-category">{copy.categories[task.category]}</span>
              {isPersonal && <span className="roadmap-personal"><MessageSquareText aria-hidden="true" />{copy.personal}</span>}
            </div>
            <span className={`roadmap-due roadmap-due--${dueMeta.tone}`}>
              <CalendarDays aria-hidden="true" />
              {dueMeta.label}
            </span>
          </div>

          <h4 className="roadmap-task__title">{task.title}</h4>
          {task.description && <p className="roadmap-task__description">{task.description}</p>}

          <div className="roadmap-task__date-row">
            {task.dateKind === 'source_deadline' ? <ShieldCheck aria-hidden="true" /> : <Flag aria-hidden="true" />}
            <span>{task.dateKind === 'source_deadline' ? copy.sourceDeadline : copy.planningDate}</span>
            <strong>{task.dueLabel}</strong>
          </div>

          {task.actionGuide && (
            <details className="roadmap-guide">
              <summary>
                <span>{isApplicationChecklist ? copy.checklist : copy.action}</span>
                <ChevronDown aria-hidden="true" />
              </summary>
              <p>{task.actionGuide}</p>
            </details>
          )}

          {(task.sourceUrl || isPersonal) && (
            <div className="roadmap-task__footer">
              {task.sourceUrl ? (
                <a href={task.sourceUrl} target="_blank" rel="noreferrer" className="roadmap-source-link">
                  <ShieldCheck aria-hidden="true" />
                  {copy.source}
                  <ExternalLink aria-hidden="true" />
                </a>
              ) : <span />}
              {isPersonal && (
                <div className="roadmap-task__edit-actions">
                  <button type="button" onClick={() => openTaskEditor(task.id)}><Pencil aria-hidden="true" />{copy.edit}</button>
                  <button type="button" className="roadmap-delete" onClick={() => removeTask(task.id)}><Trash2 aria-hidden="true" />{copy.remove}</button>
                </div>
              )}
            </div>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="workflow-page workflow-page--roadmap mobile-stage-shell roadmap-page">
      <header className="roadmap-header">
        <div className="roadmap-header__copy">
          <div className="roadmap-kicker"><span>{copy.code}</span><i aria-hidden="true" /><span>{copy.mode}</span></div>
          <h1>{t('personalRoadmap')}</h1>
          <p>{t('roadmapDescription')}</p>
        </div>
        <div className="roadmap-header__actions">
          <button type="button" onClick={openNewTask} className="roadmap-button roadmap-button--primary"><Plus aria-hidden="true" />{copy.addTask}</button>
          <button type="button" onClick={() => setIsCalendarModalOpen(true)} disabled={roadmapTasks.length === 0} className="roadmap-button roadmap-button--secondary"><Calendar aria-hidden="true" />{copy.export}</button>
        </div>
      </header>

      {isTaskFormOpen && (
        <section ref={taskFormRef} className="roadmap-task-form" aria-labelledby="roadmap-task-form-title">
          <div className="roadmap-task-form__header">
            <div>
              <span>{editingTaskId ? copy.editTask : copy.addTask}</span>
              <h2 id="roadmap-task-form-title">{editingTaskId ? copy.editTask : copy.newTask}</h2>
              <p>{copy.formHint}</p>
            </div>
            <button type="button" onClick={closeTaskForm} aria-label={copy.cancel} className="roadmap-icon-button"><X aria-hidden="true" /></button>
          </div>

          <form onSubmit={saveTask}>
            <div className="roadmap-form-grid">
              <label className="roadmap-field roadmap-field--wide">
                <span>{copy.titleLabel}</span>
                <input name="roadmap-task-title" autoComplete="off" required maxLength={120} value={taskDraft.title} onChange={event => setTaskDraft(draft => ({ ...draft, title: event.target.value }))} placeholder={copy.titlePlaceholder} />
              </label>
              <label className="roadmap-field roadmap-field--wide">
                <span>{copy.descriptionLabel} <em>{copy.optional}</em></span>
                <textarea name="roadmap-task-description" autoComplete="off" maxLength={600} rows={3} value={taskDraft.description} onChange={event => setTaskDraft(draft => ({ ...draft, description: event.target.value }))} placeholder={copy.descriptionPlaceholder} />
              </label>
              <label className="roadmap-field">
                <span>{copy.dateLabel}</span>
                <input name="roadmap-task-date" autoComplete="off" required type="date" min="2020-01-01" max="2045-12-31" value={taskDraft.dueDate} onChange={event => setTaskDraft(draft => ({ ...draft, dueDate: event.target.value }))} />
              </label>
              <label className="roadmap-field">
                <span>{copy.categoryLabel}</span>
                <select name="roadmap-task-category" autoComplete="off" value={taskDraft.category} onChange={event => setTaskDraft(draft => ({ ...draft, category: event.target.value as RoadmapTask['category'] }))}>
                  {CATEGORIES.map(category => <option key={category} value={category}>{copy.categories[category]}</option>)}
                </select>
              </label>
              <label className="roadmap-field">
                <span>{copy.priorityLabel}</span>
                <select name="roadmap-task-priority" autoComplete="off" value={taskDraft.priority} onChange={event => setTaskDraft(draft => ({ ...draft, priority: event.target.value as RoadmapTask['priority'] }))}>
                  <option value="critical">{copy.priorities.critical}</option>
                  <option value="important">{copy.priorities.important}</option>
                  <option value="recommended">{copy.priorities.recommended}</option>
                </select>
              </label>
            </div>
            {taskError && <p className="roadmap-form-error" role="alert"><CircleAlert aria-hidden="true" />{taskError}</p>}
            <div className="roadmap-form-actions">
              <button type="button" onClick={closeTaskForm} className="roadmap-button roadmap-button--secondary">{copy.cancel}</button>
              <button type="submit" className="roadmap-button roadmap-button--primary"><Check aria-hidden="true" />{copy.save}</button>
            </div>
          </form>
        </section>
      )}

      {roadmapTasks.length === 0 ? (
        <section className="roadmap-empty roadmap-empty--primary">
          <div className="roadmap-empty__icon"><Target aria-hidden="true" /></div>
          <h2>{copy.emptyTitle}</h2>
          <p>{copy.empty}</p>
          <div className="roadmap-empty__actions">
            <button type="button" onClick={() => setCurrentStage(4)} className="roadmap-button roadmap-button--primary">{copy.chooseProgrammes}<ArrowRight aria-hidden="true" /></button>
            <button type="button" onClick={openNewTask} className="roadmap-button roadmap-button--secondary"><Plus aria-hidden="true" />{copy.addTask}</button>
          </div>
        </section>
      ) : (
        <>
          {programmeBriefs.length > 0 && (
            <details className="workflow-disclosure">
              <summary>
                <span>{language === 'kk' ? 'Бағдарламалар мен дереккөздер' : language === 'en' ? 'Programmes and sources' : 'Программы и источники'} · {programmeBriefs.length}</span>
                <ChevronDown aria-hidden="true" />
              </summary>
            <section className="roadmap-programmes" aria-labelledby="roadmap-programmes-title">
              <header className="roadmap-programmes__header">
                <div>
                  <span className="roadmap-section-kicker"><Database aria-hidden="true" />{copy.source}</span>
                  <h2 id="roadmap-programmes-title">{copy.sourcesTitle}</h2>
                  <p>{copy.sourcesText}</p>
                </div>
              </header>

              <div className="roadmap-programmes__grid">
                {programmeBriefs.map(({ university, record, trust, verifiedFieldCount, tasks }) => {
                  const lastChecked = formatEvidenceDate(trust.lastCheckedAt);
                  const nextCheck = formatEvidenceDate(trust.nextCheckAt);
                  return (
                    <article key={university.id} className={`roadmap-programme roadmap-programme--${trust.status}`}>
                      <div className="roadmap-programme__topline">
                        <span className={`roadmap-trust roadmap-trust--${trust.status}`}>
                          {trust.status === 'confirmed' ? <ShieldCheck aria-hidden="true" /> : trust.status === 'stale' ? <RefreshCw aria-hidden="true" /> : <CircleAlert aria-hidden="true" />}
                          {copy.trustStatus[trust.status]}
                        </span>
                        <span className="roadmap-programme__cycle">{copy.cycle(profile.targetYear)}</span>
                      </div>

                      <div className="roadmap-programme__identity">
                        <Building2 aria-hidden="true" />
                        <div>
                          <h3>{university.name}</h3>
                          <p>{university.programName}</p>
                        </div>
                      </div>

                      <p className="roadmap-programme__trust-message">{copy.trustMessage[trust.status]}</p>

                      <ul className="roadmap-programme__fields" aria-label={copy.dataCoverage(verifiedFieldCount)}>
                        {ADMISSION_FIELDS.map(field => {
                          const isVerified = record.fields[field].verification === 'verified'
                            && Boolean(record.fields[field].lastCheckedAt ?? record.lastCheckedAt)
                            && record.targetCycle === profile.targetYear;
                          return (
                            <li key={field} data-verified={isVerified}>
                              {isVerified ? <Check aria-hidden="true" /> : <CircleAlert aria-hidden="true" />}
                              <span>{copy.fields[field]}</span>
                            </li>
                          );
                        })}
                      </ul>

                      <div className="roadmap-programme__coverage">
                        <span style={{ width: `${(verifiedFieldCount / ADMISSION_FIELDS.length) * 100}%` }} />
                      </div>
                      <p className="roadmap-programme__coverage-label">{copy.dataCoverage(verifiedFieldCount)}</p>

                      <dl className="roadmap-programme__meta">
                        <div>
                          <dt><Clock3 aria-hidden="true" />{copy.checked}</dt>
                          <dd>{lastChecked ?? copy.neverChecked}</dd>
                        </div>
                        <div>
                          <dt><RefreshCw aria-hidden="true" />{copy.nextCheck}</dt>
                          <dd>{nextCheck ?? copy.checkNow}</dd>
                        </div>
                      </dl>

                      <div className="roadmap-programme__actions">
                        <a href={record.source.url} target="_blank" rel="noreferrer" className="roadmap-programme__primary-link">
                          {copy.openSource}<ExternalLink aria-hidden="true" />
                        </a>
                        <AdmissionDataReportForm
                          key={record.id}
                          language={language}
                          record={record}
                          institutionName={university.name}
                          programmeName={record.programmeName || university.programName}
                          triggerLabel={copy.reportIssue}
                          triggerClassName="roadmap-programme__report-link"
                        />
                        {tasks.length > 0 && (
                          <button type="button" onClick={() => revealProgrammeTasks(university.id)}>
                            {copy.showProgrammeTasks}<span>{copy.programmeTasks(tasks.length)}</span>
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
            </details>
          )}

          {applicationChecklists.length === 0 && verificationTasks.length > 0 && (
            <div className="roadmap-notice"><ShieldCheck aria-hidden="true" /><p>{copy.verificationPending}</p></div>
          )}

          <section className="roadmap-dashboard" aria-label={copy.overview}>
            <div className={`roadmap-next-card${nextAction ? '' : ' roadmap-next-card--done'}`}>
              {nextAction ? (
                <>
                  <div className="roadmap-next-card__eyebrow"><Target aria-hidden="true" /><span>{copy.nextLabel}</span></div>
                  <div className="roadmap-next-card__meta">
                    <span className={`roadmap-priority roadmap-priority--${nextAction.priority}`}>{copy.priorities[nextAction.priority]}</span>
                    <span className={`roadmap-due roadmap-due--${getDueMeta(nextAction).tone}`}><CalendarDays aria-hidden="true" />{getDueMeta(nextAction).label}</span>
                  </div>
                  <h2>{nextAction.title}</h2>
                  <p>{nextAction.description || copy.nextText}</p>
                  <div className="roadmap-next-card__actions">
                    <button type="button" onClick={() => revealTask(nextAction.id)} className="roadmap-button roadmap-button--primary">{copy.viewInPlan}<ArrowRight aria-hidden="true" /></button>
                    <button type="button" onClick={() => handleToggle(nextAction.id)} className="roadmap-button roadmap-button--ghost"><Check aria-hidden="true" />{copy.markDone}</button>
                  </div>
                </>
              ) : (
                <>
                  <div className="roadmap-complete-mark"><CheckCircle2 aria-hidden="true" /></div>
                  <div>
                    <span className="roadmap-next-card__eyebrow">{copy.progress}</span>
                    <h2>{copy.allDone}</h2>
                    <p>{copy.allDoneText}</p>
                  </div>
                  <button type="button" onClick={() => setStatusFilter('completed')} className="roadmap-button roadmap-button--primary">{copy.showCompleted}<ArrowRight aria-hidden="true" /></button>
                </>
              )}
            </div>

            <aside className="roadmap-progress-card">
              <div className="roadmap-progress-card__head">
                <div><span>{copy.overview}</span><strong>{progressPercentage}%</strong></div>
                <CheckCircle2 aria-hidden="true" />
              </div>
              <div className="roadmap-progress-track" aria-label={`${copy.progress}: ${progressPercentage}%`}><span style={{ width: `${progressPercentage}%` }} /></div>
              <p>{copy.completed(completedCount, roadmapTasks.length)}</p>
              <div className="roadmap-metrics">
                <div><span>{copy.remaining}</span><strong>{openCount}</strong><small>{copy.tasks(openCount)}</small></div>
                <div><span>{copy.attention}</span><strong>{attentionCount}</strong><small>{copy.tasks(attentionCount)}</small></div>
              </div>
            </aside>
          </section>

          <section className="roadmap-plan" aria-labelledby="roadmap-plan-title">
            <div className="roadmap-plan__header">
              <div><span className="roadmap-section-kicker"><CalendarDays aria-hidden="true" />{copy.mode}</span><h2 id="roadmap-plan-title">{copy.planTitle}</h2><p>{copy.planText}</p></div>
              <span className="roadmap-showing">{copy.showing(filteredTasks.length, roadmapTasks.length)}</span>
            </div>

            <div className="roadmap-filters">
              <div className="roadmap-filter-group">
                <div className="roadmap-filter-label"><Filter aria-hidden="true" />{copy.status}</div>
                <div className="roadmap-filter-scroll" role="group" aria-label={copy.status}>
                  {(['open', 'all', 'completed'] as const).map(status => (
                    <button key={status} type="button" aria-pressed={statusFilter === status} onClick={() => setStatusFilter(status)}>
                      <span>{copy.statuses[status]}</span><b>{statusCounts[status]}</b>
                    </button>
                  ))}
                </div>
              </div>
              <div className="roadmap-filter-group roadmap-filter-group--categories">
                <div className="roadmap-filter-label">{copy.category}</div>
                <div className="roadmap-filter-scroll" role="group" aria-label={copy.category}>
                  {(['all', ...CATEGORIES] as const).map(category => {
                    const count = category === 'all' ? tasksForStatus.length : categoryCounts[category];
                    return (
                      <button key={category} type="button" aria-pressed={activeCategoryFilter === category} onClick={() => setActiveCategoryFilter(category)}>
                        <span>{copy.categories[category]}</span><b>{count}</b>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {filteredTasks.length > 0 ? (
              <div className="roadmap-timeline">
                {QUARTERS.map(quarter => {
                  const quarterTasks = filteredTasks.filter(task => task.quarter === quarter);
                  if (quarterTasks.length === 0) return null;
                  const allQuarterTasks = roadmapTasks.filter(task => task.quarter === quarter);
                  const quarterDone = allQuarterTasks.filter(task => task.isCompleted).length;
                  const quarterPercent = allQuarterTasks.length ? Math.round((quarterDone / allQuarterTasks.length) * 100) : 0;
                  const isCurrent = nextAction?.quarter === quarter;
                  return (
                    <section key={quarter} className={`roadmap-quarter${isCurrent ? ' roadmap-quarter--current' : ''}`}>
                      <div className="roadmap-quarter__rail" aria-hidden="true"><span>{quarter}</span><i /></div>
                      <div className="roadmap-quarter__content">
                        <header className="roadmap-quarter__header">
                          <div>
                            <div className="roadmap-quarter__title-row"><h3>{quarterTasks[0]?.quarterTitle}</h3>{isCurrent && <span>{copy.currentQuarter}</span>}</div>
                            <p>{copy.quarterProgress(quarterDone, allQuarterTasks.length)}</p>
                          </div>
                          <div className="roadmap-quarter__progress" aria-hidden="true"><span style={{ width: `${quarterPercent}%` }} /></div>
                        </header>
                        <div className="roadmap-quarter__tasks">{quarterTasks.map(renderTask)}</div>
                      </div>
                    </section>
                  );
                })}
              </div>
            ) : (
              <div className="roadmap-empty roadmap-empty--filtered">
                <div className="roadmap-empty__icon"><Filter aria-hidden="true" /></div>
                <h3>{copy.noFilteredTitle}</h3>
                <p>{copy.noFilteredText}</p>
                <button type="button" onClick={resetFilters} className="roadmap-button roadmap-button--secondary">{copy.resetFilters}</button>
              </div>
            )}
          </section>

          <div className={`roadmap-support-grid${needsVisa ? '' : ' roadmap-support-grid--single'}`}>
            <section className="roadmap-support-card roadmap-support-card--coach">
              <div className="roadmap-support-card__icon"><MessageSquareText aria-hidden="true" /></div>
              <div className="roadmap-support-card__body"><span>Chach</span><h2>{copy.coachTitle}</h2><p>{copy.coachText}</p></div>
              <button type="button" onClick={openAiCoach} className="roadmap-button roadmap-button--support">{copy.coachAction}<ArrowRight aria-hidden="true" /></button>
            </section>

            {needsVisa && (
              <section className="roadmap-support-card roadmap-support-card--visa">
                <div className="roadmap-support-card__icon"><Plane aria-hidden="true" /></div>
                <div className="roadmap-support-card__body"><span><ShieldCheck aria-hidden="true" />{copy.checklist}</span><h2>{copy.visaTitle}</h2><p>{copy.visaText}</p></div>
                <div className="roadmap-visa-flow">
                  {copy.visaFlow.map((step, index) => <React.Fragment key={step}><span>{step}</span>{index < copy.visaFlow.length - 1 && <ChevronRight aria-hidden="true" />}</React.Fragment>)}
                </div>
              </section>
            )}
          </div>
        </>
      )}

      <nav className="mobile-stage-nav roadmap-navigation" aria-label="Stage navigation">
        <button type="button" onClick={() => setCurrentStage(5)} className="roadmap-button roadmap-button--secondary"><ArrowLeft aria-hidden="true" /><span>{copy.back}</span></button>
        <button type="button" onClick={() => setCurrentStage(7)} className="roadmap-button roadmap-button--primary"><span>{copy.forward}</span><ArrowRight aria-hidden="true" /></button>
      </nav>
    </div>
  );
};
