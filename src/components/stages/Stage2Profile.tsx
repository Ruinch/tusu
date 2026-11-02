import React from 'react';
import { useApp } from '../../context/AppContext';
import { getEarliestTargetYear } from '../../utils/admissionCycle';
import { AdmissionScope, StudyField, TargetCountry, BudgetTier, EducationGoal, EducationLevel, UniversityRouteVariant, UserProfile } from '../../types';
import { ENT_COMBINATIONS, getEntCombination } from '../../data/entCombinations';
import { type AppLanguage, useLanguage } from '../../context/LanguageContext';
import { countryLabels, entCombinationCopy, studyFieldLabels, targetCountryOptions } from '../../i18n/localizedData';
import { AiQuickIntake } from '../profile/AiQuickIntake';
import {
  User,
  GraduationCap,
  BookOpen,
  DollarSign,
  ArrowRight,
  ArrowLeft,
  Check,
  ChevronDown,
  Music2,
  Trophy,
} from 'lucide-react';

const STUDY_FIELD_IDS: StudyField[] = [
  'cs_it', 'engineering', 'business_econ', 'medicine_bio', 'design_media', 'humanities_law',
  'creative_arts', 'sports_tourism', 'military_security', 'agriculture_environment', 'aviation_transport',
];

const STAGE2_COPY = {
  ru: {
    code: 'Анкета профиля', mode: 'Персональные данные', namePlaceholder: 'Имя', age: 'Возраст', agePlaceholder: 'Напр. 17',
    entLabel: 'ЕНТ (РК)', entAnnual: 'Баллы и конкурс на грант меняются ежегодно.', entSelectFirst: 'Сначала выберите комбинацию профильных предметов выше.',
    averageScore: 'Средний балл (GPA)', scale5: 'Шкала 5.0', scale4: 'Шкала 4.0', no: 'Нет', notTakenYet: 'Пока не сдавал',
    ieltsLevels: ['5.5 (B2 начальный)', '6.0 (B2 уверенный)', '6.5 (стандарт Европы)', '7.0 (C1 сильный)', '7.5 (отличный балл)', '8.0+ (near native)'],
    toeflPlaceholder: '0–120, напр. 90', duolingoPlaceholder: '10–160, шаг 5', satPlaceholder: '800–1600, шаг 10', entPlaceholder: '0–140, напр. 115',
    additionalTitle: 'Дополнительные экзамены', additionalText: 'Сохраняем их в профиле и учитываем там, где это уместно. Они не заменяют IELTS, SAT или ЕНТ автоматически.',
    extraHints: ['Для маршрута Nazarbayev University', 'Итоговый балл IB', 'UCAS Tariff points', 'Обычно нужен для магистратуры', 'Обычно нужен для бизнес-магистратуры'],
    olympiad: 'Олимпиадный уровень', olympiadLevels: ['Нет наград', 'Школьный уровень', 'Городской / районный призёр', 'Республиканская олимпиада', 'Международная олимпиада'],
    activity: 'Есть пет-проекты, хакатоны или волонтёрство', activityHint: 'Добавляет контекст заявке, если программа действительно оценивает внеучебную активность',
    achievementsTitle: 'Спорт и музыка', achievementsText: 'Добавьте только подтверждаемые достижения. TYSU учтёт их как материал для портфолио и соответствия направлению, но не как гарантированную льготу при поступлении.',
    sportAchievement: 'Спортивное достижение', musicAchievement: 'Музыкальное достижение', achievementLevels: ['Нет достижений', 'Школьный уровень', 'Городской / районный', 'Областной / региональный', 'Республиканский', 'Международный'],
    achievementDetails: 'Что именно удалось', sportPlaceholder: 'Например: 2 место на чемпионате области по плаванию', musicPlaceholder: 'Например: лауреат республиканского конкурса пианистов',
    achievementProof: 'Название события, результат и год помогут позже собрать подтверждения. Правила учёта проверяются отдельно у каждого вуза.',
    kzBudgets: [
      ['grant_only', 'Только государственный грант', 'Конкурс грантов РК и целевые гранты'], ['low_5k', 'Контракт до 2,5 млн ₸ / год', 'Региональные и частные вузы Казахстана'], ['mid_15k', 'Контракт 2,5–7,5 млн ₸ / год', 'Частные и международные программы в РК'], ['high_30k_plus', 'Бюджет не ограничен', 'Любой вариант в Казахстане'],
    ],
    globalBudgets: [
      ['grant_only', '100% грант / $0', 'Только программы со стипендией или бюджетом'], ['low_5k', 'До $5,000 / год', 'Доступный контракт: РК, Италия, Германия'], ['mid_15k', 'До $15,000 / год', 'Средний бюджет в Европе и Азии'], ['high_30k_plus', '$30,000+ / год', 'США и ведущие международные программы'],
    ],
    incompleteKz: 'Укажите имя, направление и комбинацию ЕНТ, чтобы получить персональный расчёт.', incompleteGlobal: 'Укажите имя, направление и страну, чтобы получить персональный расчёт.', continue: 'Проверить готовность',
    routeTitle: 'Какой маршрут строим?', universityGoal: 'Поступление в университет', universityGoalText: 'После 11 класса или по полному маршруту', collegeGoal: 'Поступление в колледж', collegeGoalText: 'После 9 или 11 класса: специальность, колледжи и подача', decideGoal: 'Сравнить 10–11 класс и колледж', decideGoalText: 'Без готового вердикта: профпробы, факты и решение',
    collegeStudent: 'Учусь в колледже / ТиПО', collegeGraduate: 'Выпускник колледжа / ТиПО', routeVariant: 'Маршрут в вуз после ТиПО', fullRoute: 'Полный срок обучения', fullRouteText: 'Обычное ЕНТ из 5 предметов и общий конкурс', shortGrant: 'Сокращённый срок + грант', shortGrantText: 'Родственная программа и отдельное ЕНТ из 2 дисциплин, максимум 70', shortPaid: 'Сокращённый срок + платно', shortPaidText: 'Правила и внутренний отбор конкретного вуза; ЕНТ не предполагается автоматически',
    collegeNotice: 'Для колледжа TYSU сопоставит специальности, покажет формат отбора и поможет собрать shortlist до 4 специальностей × 4 колледжей. Точные места госзаказа и сроки проверяются в текущем цикле.', decisionNotice: 'Система не решает за ученика. Она сравнит учебный формат, профессию, скорость выхода к квалификации, бюджет, переезд и дальнейший путь в вуз.',
    shortenedEntLabel: 'ЕНТ для сокращённого срока', shortenedEntHint: 'Максимум 70. Базовый порог для гранта - 25, для педагогических направлений - 35; вуз может установить выше.', fundingTitle: 'Формат финансирования колледжа', fundingOptions: [['state_order', 'Госзаказ', 'Проверять наличие мест по выбранной специальности'], ['paid', 'Платно', 'Сравнить стоимость и договор'], ['either', 'Рассмотрю оба', 'Сначала качество маршрута, затем финансирование']], incompleteAlternative: 'Укажите имя и хотя бы одно направление.',
  },
  kk: {
    code: 'Талапкер сауалнамасы', mode: 'Жеке деректер', namePlaceholder: 'Атыңыз', age: 'Жасы', agePlaceholder: 'Мысалы, 17',
    entLabel: 'ҰБТ (ҚР)', entAnnual: 'Ұпайлар мен грант конкурсы жыл сайын өзгереді.', entSelectFirst: 'Алдымен жоғарыдан бейіндік пәндер комбинациясын таңдаңыз.',
    averageScore: 'Орташа балл (GPA)', scale5: '5.0 шкаласы', scale4: '4.0 шкаласы', no: 'Жоқ', notTakenYet: 'Әлі тапсырмадым',
    ieltsLevels: ['5.5 (бастапқы B2)', '6.0 (сенімді B2)', '6.5 (Еуропа стандарты)', '7.0 (жоғары C1)', '7.5 (өте жақсы балл)', '8.0+ (near native)'],
    toeflPlaceholder: '0–120, мысалы 90', duolingoPlaceholder: '10–160, қадам 5', satPlaceholder: '800–1600, қадам 10', entPlaceholder: '0–140, мысалы 115',
    additionalTitle: 'Қосымша емтихандар', additionalText: 'Нәтижелер профильде сақталады және орынды жерде ескеріледі. Олар IELTS, SAT немесе ҰБТ-ны автоматты түрде алмастырмайды.',
    extraHints: ['Nazarbayev University бағыты үшін', 'IB қорытынды балы', 'UCAS Tariff ұпайлары', 'Әдетте магистратураға қажет', 'Әдетте бизнес-магистратураға қажет'],
    olympiad: 'Олимпиада деңгейі', olympiadLevels: ['Марапат жоқ', 'Мектеп деңгейі', 'Қалалық / аудандық жүлдегер', 'Республикалық олимпиада', 'Халықаралық олимпиада'],
    activity: 'Жеке жобалар, хакатондар немесе волонтёрлік тәжірибе бар', activityHint: 'Бағдарлама сабақтан тыс белсенділікті бағаласа, өтінімге қосымша контекст береді',
    achievementsTitle: 'Спорт және музыка', achievementsText: 'Тек растай алатын жетістіктерді қосыңыз. TYSU оларды портфолио мен бағытқа сәйкестік материалы ретінде ескереді, бірақ түсуге кепілдік беретін артықшылық деп санамайды.',
    sportAchievement: 'Спорттық жетістік', musicAchievement: 'Музыкалық жетістік', achievementLevels: ['Жетістік жоқ', 'Мектеп деңгейі', 'Қалалық / аудандық', 'Облыстық / өңірлік', 'Республикалық', 'Халықаралық'],
    achievementDetails: 'Нақты нәтиже', sportPlaceholder: 'Мысалы: жүзуден облыс чемпионатында 2-орын', musicPlaceholder: 'Мысалы: пианистердің республикалық байқауының лауреаты',
    achievementProof: 'Іс-шара атауы, нәтиже және жыл кейін дәлелдерді жинауға көмектеседі. Әр ЖОО-ның есепке алу ережесі бөлек тексеріледі.',
    kzBudgets: [
      ['grant_only', 'Тек мемлекеттік грант', 'ҚР гранттары мен нысаналы гранттар конкурсы'], ['low_5k', 'Жылына 2,5 млн ₸ дейін', 'Қазақстандағы өңірлік және жекеменшік ЖОО'], ['mid_15k', 'Жылына 2,5–7,5 млн ₸', 'ҚР-дағы жекеменшік және халықаралық бағдарламалар'], ['high_30k_plus', 'Бюджет шектелмеген', 'Қазақстандағы кез келген нұсқа'],
    ],
    globalBudgets: [
      ['grant_only', '100% грант / $0', 'Тек толық шәкіртақысы немесе бюджеті бар бағдарламалар'], ['low_5k', 'Жылына $5,000 дейін', 'Қолжетімді оқу: Қазақстан, Италия, Германия'], ['mid_15k', 'Жылына $15,000 дейін', 'Еуропа мен Азиядағы орташа бюджет'], ['high_30k_plus', 'Жылына $30,000+', 'АҚШ және жетекші халықаралық бағдарламалар'],
    ],
    incompleteKz: 'Жеке есепті алу үшін атыңызды, бағытыңызды және ҰБТ пәндер комбинациясын көрсетіңіз.', incompleteGlobal: 'Жеке есепті алу үшін атыңызды, бағытыңызды және елді көрсетіңіз.', continue: 'Дайындықты тексеру',
    routeTitle: 'Қай бағытты құрамыз?', universityGoal: 'Университетке түсу', universityGoalText: '11-сыныптан кейін немесе толық оқу бағыты', collegeGoal: 'Колледжге түсу', collegeGoalText: '9 немесе 11-сыныптан кейін: мамандық, колледждер және өтініш', decideGoal: '10–11 сынып пен колледжді салыстыру', decideGoalText: 'Дайын үкімсіз: кәсіби сынақ, дерек және шешім',
    collegeStudent: 'Колледжде / ТжКБ-да оқимын', collegeGraduate: 'Колледж / ТжКБ түлегімін', routeVariant: 'ТжКБ-дан кейін ЖОО бағыты', fullRoute: 'Толық оқу мерзімі', fullRouteText: '5 пәндік кәдімгі ҰБТ және жалпы конкурс', shortGrant: 'Қысқартылған оқу + грант', shortGrantText: 'Туыстас бағдарлама және 2 пәндік бөлек ҰБТ, ең көбі 70', shortPaid: 'Қысқартылған оқу + ақылы', shortPaidText: 'Нақты ЖОО ережесі мен ішкі іріктеу; ҰБТ автоматты түрде талап етілмейді',
    collegeNotice: 'Колледж үшін TYSU мамандықтарды салыстырады, іріктеу форматын көрсетеді және 4 мамандық × 4 колледжге дейін shortlist жасауға көмектеседі. Мемлекеттік тапсырыс пен мерзімдер ағымдағы циклде тексеріледі.', decisionNotice: 'Жүйе оқушының орнына шешім қабылдамайды. Ол оқу форматын, мамандықты, біліктілікке жету жылдамдығын, бюджетті, көшуді және ЖОО-дағы жалғасын салыстырады.',
    shortenedEntLabel: 'Қысқартылған оқу үшін ҰБТ', shortenedEntHint: 'Ең көбі 70. Грантқа базалық шек - 25, педагогикаға - 35; ЖОО жоғары шек белгілей алады.', fundingTitle: 'Колледжді қаржыландыру форматы', fundingOptions: [['state_order', 'Мемлекеттік тапсырыс', 'Таңдалған мамандықтағы орындарды тексеру'], ['paid', 'Ақылы', 'Құны мен шартын салыстыру'], ['either', 'Екеуін де қараймын', 'Алдымен бағыт сапасы, кейін қаржы']], incompleteAlternative: 'Атыңызды және кемінде бір бағытты көрсетіңіз.',
  },
  en: {
    code: 'Applicant profile', mode: 'Personal details', namePlaceholder: 'Name', age: 'Age', agePlaceholder: 'E.g. 17',
    entLabel: 'UNT (KZ)', entAnnual: 'Scores and the state-grant competition change every year.', entSelectFirst: 'Choose your UNT subject combination above first.',
    averageScore: 'Grade point average (GPA)', scale5: '5.0 scale', scale4: '4.0 scale', no: 'No score', notTakenYet: 'Not taken yet',
    ieltsLevels: ['5.5 (early B2)', '6.0 (solid B2)', '6.5 (common European threshold)', '7.0 (strong C1)', '7.5 (excellent score)', '8.0+ (near native)'],
    toeflPlaceholder: '0–120, e.g. 90', duolingoPlaceholder: '10–160, step 5', satPlaceholder: '800–1600, step 10', entPlaceholder: '0–140, e.g. 115',
    additionalTitle: 'Additional exams', additionalText: 'These scores stay in your profile and are used where relevant. They do not automatically replace IELTS, SAT or the UNT.',
    extraHints: ['For the Nazarbayev University route', 'Final IB score', 'UCAS Tariff points', 'Usually required for graduate study', 'Usually required for a business master’s'],
    olympiad: 'Olympiad level', olympiadLevels: ['No awards', 'School level', 'City / district prize winner', 'National olympiad', 'International olympiad'],
    activity: 'I have personal projects, hackathons or volunteering', activityHint: 'Adds application context where a programme actually reviews extracurricular activity',
    achievementsTitle: 'Sport and music', achievementsText: 'Add only achievements you can document. TYSU uses them as portfolio and field-fit context, never as an assumed admission advantage.',
    sportAchievement: 'Sports achievement', musicAchievement: 'Music achievement', achievementLevels: ['No achievement', 'School level', 'City / district', 'Regional', 'National', 'International'],
    achievementDetails: 'Specific result', sportPlaceholder: 'For example: 2nd place at a regional swimming championship', musicPlaceholder: 'For example: laureate of a national piano competition',
    achievementProof: 'The event, result and year will help you collect evidence later. Every university decides separately whether it considers the achievement.',
    kzBudgets: [
      ['grant_only', 'State grant only', 'Kazakhstan state and targeted grant competitions'], ['low_5k', 'Up to ₸2.5M per year', 'Regional and private universities in Kazakhstan'], ['mid_15k', '₸2.5M–7.5M per year', 'Private and international programmes in Kazakhstan'], ['high_30k_plus', 'No fixed limit', 'Any option in Kazakhstan'],
    ],
    globalBudgets: [
      ['grant_only', '100% grant / $0', 'Only fully funded or tuition-free programmes'], ['low_5k', 'Up to $5,000 per year', 'Affordable tuition in Kazakhstan, Italy and Germany'], ['mid_15k', 'Up to $15,000 per year', 'Mid-range budget in Europe and Asia'], ['high_30k_plus', '$30,000+ per year', 'United States and leading international programmes'],
    ],
    incompleteKz: 'Enter your name, study field and UNT subject combination to get a personalised assessment.', incompleteGlobal: 'Enter your name, study field and country to get a personalised assessment.', continue: 'Check readiness',
    routeTitle: 'Which route should we build?', universityGoal: 'University admission', universityGoalText: 'After Grade 11 or through the full-length route', collegeGoal: 'College admission', collegeGoalText: 'After Grade 9 or 11: specialty, colleges and application', decideGoal: 'Compare Grades 10–11 with college', decideGoalText: 'No automatic verdict: trials, facts and a decision',
    collegeStudent: 'Current college / TVET student', collegeGraduate: 'College / TVET graduate', routeVariant: 'University route after TVET', fullRoute: 'Full-length degree', fullRouteText: 'Standard five-subject UNT and the general competition', shortGrant: 'Shortened route + state grant', shortGrantText: 'Related programme and separate two-discipline UNT, maximum 70', shortPaid: 'Shortened route + paid study', shortPaidText: 'University-specific rules and internal selection; the UNT is not assumed automatically',
    collegeNotice: 'For college admission, TYSU matches specialties, explains the selection format and helps build a shortlist of up to 4 specialties × 4 colleges. Current state-order places and dates must be checked for the active cycle.', decisionNotice: 'The system does not decide for the student. It compares learning format, career goal, time to qualification, budget, relocation and the later university route.',
    shortenedEntLabel: 'UNT for shortened study', shortenedEntHint: 'Maximum 70. The baseline state-grant threshold is 25, or 35 for teacher training; a university may set a higher threshold.', fundingTitle: 'College funding preference', fundingOptions: [['state_order', 'State order', 'Check funded places for the selected specialty'], ['paid', 'Paid study', 'Compare fees and contract terms'], ['either', 'Consider both', 'Choose the route first, then funding']], incompleteAlternative: 'Enter your name and select at least one study direction.',
  },
} satisfies Record<AppLanguage, Record<string, unknown>>;

const TVET_PROFILE_COPY = {
  ru: {
    title: 'Диплом колледжа / ТиПО', field: 'Направление вашей специальности', specialty: 'Точное название специальности или квалификации',
    placeholder: 'Например: 06130100 - Программное обеспечение',
    hint: 'TYSU сделает предварительное сопоставление по крупной группе. Окончательную родственность, срок и перезачёт дисциплин подтверждает только выбранный вуз.',
    required: 'Выберите направление диплома - без него нельзя честно подобрать сокращённые маршруты.',
    kzIelts: 'Для Казахстана IELTS не является универсальным требованием, но может быть требованием англоязычной программы или давать конкретную льготу. Например, в AITU IELTS 5.5+ освобождает от английского модуля AET; он не заменяет ЕНТ и не гарантирует грант.',
  },
  kk: {
    title: 'Колледж / ТжКБ дипломы', field: 'Мамандығыңыздың бағыты', specialty: 'Мамандықтың немесе біліктіліктің нақты атауы',
    placeholder: 'Мысалы: 06130100 - Бағдарламалық қамтамасыз ету',
    hint: 'TYSU кең топ бойынша алдын ала сәйкестендіреді. Нақты туыстықты, оқу мерзімін және пәндерді қайта есептеуді тек таңдалған ЖОО растайды.',
    required: 'Диплом бағытын таңдаңыз - онсыз қысқартылған маршруттарды дұрыс ұсыну мүмкін емес.',
    kzIelts: 'Қазақстанда IELTS жалпыға ортақ талап емес, бірақ ағылшын бағдарламасының талабы немесе нақты жеңілдік болуы мүмкін. Мысалы, AITU-да IELTS 5.5+ AET ағылшын модулінен босатады; ол ҰБТ-ны алмастырмайды және грантқа кепілдік бермейді.',
  },
  en: {
    title: 'College / TVET diploma', field: 'Your diploma field', specialty: 'Exact specialty or qualification title',
    placeholder: 'For example: 06130100 - Software',
    hint: 'TYSU performs only a broad-field pre-check. The chosen university alone confirms exact relatedness, duration and credit recognition.',
    required: 'Select the diploma field; otherwise shortened-route matching cannot be reliable.',
    kzIelts: 'IELTS is not a universal Kazakhstan requirement, but an English-taught programme may require it or grant a specific exemption. At AITU, IELTS 5.5+ exempts the AET English module; it does not replace UNT or guarantee a grant.',
  },
} as const;

export const Stage2Profile: React.FC = () => {
  const { profile, updateProfile, setCurrentStage } = useApp();
  const { language, t } = useLanguage();
  const copy = STAGE2_COPY[language];
  const tvetCopy = TVET_PROFILE_COPY[language];
  const targetYears = Array.from({ length: 3 }, (_, index) => getEarliestTargetYear() + index);
  const educationGoal = profile.educationGoal ?? 'university';
  const isTipoApplicant = profile.level === 'college_student' || profile.level === 'college_graduate';
  const universityRouteVariant = profile.universityRouteVariant ?? 'full';
  const isUniversityRoute = educationGoal === 'university';
  const isStandardUniversityRoute = educationGoal === 'university' && (!isTipoApplicant || universityRouteVariant === 'full');
  const isShortenedUniversityRoute = isUniversityRoute && isTipoApplicant && universityRouteVariant !== 'full';
  const isCollegeRoute = educationGoal === 'college';
  const isDecisionRoute = educationGoal === 'decide_after_grade_9';
  const admissionScope = profile.admissionScope ?? (profile.targetCountries.includes('kz') && profile.targetCountries.some(country => country !== 'kz') ? 'both' : profile.targetCountries.includes('kz') ? 'kz' : 'international');
  const isKzOnly = isUniversityRoute && admissionScope === 'kz';
  const isInternationalOnly = isStandardUniversityRoute && admissionScope === 'international';
  const selectedEntCombination = getEntCombination(profile.entCombination);
  const basicProfileComplete = profile.name.trim().length > 0 && profile.fields.length > 0;
  const isProfileComplete = basicProfileComplete && (
    !isUniversityRoute
    || (isShortenedUniversityRoute
      ? Boolean(profile.tvetField)
      : (profile.targetCountries.length > 0 && (!profile.targetCountries.includes('kz') || Boolean(profile.entCombination))))
  );
  // Старые сохранения иногда содержали строку вместо числа. Нормализуем значение
  // перед выводом, чтобы 6.0 / 7.0 / 8.0 всегда были видны в интерфейсе.
  const parsedIelts = typeof profile.ielts === 'number' ? profile.ielts : Number(profile.ielts);
  const hasIelts = Number.isFinite(parsedIelts) && parsedIelts > 0;

  const clampScore = (rawValue: string, min: number, max: number, step = 1) => {
    if (!rawValue) return null;
    const value = Number(rawValue);
    if (!Number.isFinite(value)) return null;
    const stepped = step > 1 ? Math.round(value / step) * step : value;
    return Math.min(max, Math.max(min, stepped));
  };

  const canKeepScore = (rawValue: string, max: number) => !rawValue || (Number.isFinite(Number(rawValue)) && Number(rawValue) <= max);

  const handleFieldToggle = (field: StudyField) => {
    if (isStandardUniversityRoute && isKzOnly && selectedEntCombination && !selectedEntCombination.fields.includes(field)) return;
    const current = profile.fields;
    if (current.includes(field)) {
      updateProfile({ fields: current.filter((f) => f !== field) });
    } else {
      updateProfile({ fields: [...current, field] });
    }
  };

  const handleCountryToggle = (country: TargetCountry) => {
    const current = profile.targetCountries;
    if (current.includes(country)) {
      updateProfile({ targetCountries: current.filter((c) => c !== country) });
    } else {
      updateProfile({ targetCountries: [...current, country] });
    }
  };

  const chooseAdmissionScope = (scope: AdmissionScope) => {
    const countries = scope === 'kz' ? ['kz'] as TargetCountry[] : scope === 'international' ? profile.targetCountries.filter(country => country !== 'kz') : profile.targetCountries;
    updateProfile({ admissionScope: scope, targetCountries: countries, entCombination: scope === 'international' ? undefined : profile.entCombination });
  };

  const chooseEntCombination = (id: NonNullable<UserProfile['entCombination']>) => {
    const combination = getEntCombination(id);
    if (!combination) return;
    const compatibleExisting = profile.fields.filter(field => combination.fields.includes(field));
    const countries = profile.targetCountries.includes('kz') ? profile.targetCountries : ['kz', ...profile.targetCountries] as TargetCountry[];
    updateProfile({ admissionScope: admissionScope === 'both' ? 'both' : 'kz', targetCountries: countries, entCombination: id, fields: compatibleExisting.length > 0 ? compatibleExisting : combination.fields });
  };

  const chooseEducationGoal = (goal: EducationGoal) => {
    if (goal === 'college') {
      updateProfile({ educationGoal: goal, targetCountries: ['kz'], admissionScope: 'kz', entCombination: undefined, universityRouteVariant: 'full' });
      return;
    }
    if (goal === 'decide_after_grade_9') {
      updateProfile({ educationGoal: goal, level: 'grade_9', targetCountries: ['kz'], admissionScope: 'kz', entCombination: undefined, universityRouteVariant: 'full' });
      return;
    }
    updateProfile({ educationGoal: goal, collegeFundingIntent: 'either' });
  };

  const handleLevelChange = (level: EducationLevel) => {
    const enteringTipo = level === 'college_student' || level === 'college_graduate';
    const leavingGrade9Decision = level !== 'grade_9' && educationGoal === 'decide_after_grade_9';
    updateProfile({
      level,
      ...(enteringTipo ? {
        educationGoal: 'university' as const,
        universityRouteVariant: profile.universityRouteVariant === 'full' ? 'shortened_grant' as const : (profile.universityRouteVariant ?? 'shortened_grant' as const),
        targetCountries: ['kz'] as TargetCountry[],
        admissionScope: 'kz' as const,
        entCombination: undefined,
      } : {}),
      ...(leavingGrade9Decision ? { educationGoal: 'university' as const } : {}),
    });
  };

  const visibleStudyFields = isStandardUniversityRoute && isKzOnly && selectedEntCombination
    ? STUDY_FIELD_IDS.filter(field => selectedEntCombination.fields.includes(field))
    : STUDY_FIELD_IDS;
  const sectionNumbers = isStandardUniversityRoute
    ? { scope: '03', fields: '04', academic: '05', financial: '06' }
    : { scope: '', fields: '03', academic: '04', financial: '05' };
  const profileSections = [
    { id: 'profile-status', number: '01', label: t('currentStatus') },
    { id: 'profile-route', number: '02', label: copy.routeTitle },
    ...(isStandardUniversityRoute ? [{ id: 'profile-scope', number: sectionNumbers.scope, label: t('whereApply') }] : []),
    { id: 'profile-fields', number: sectionNumbers.fields, label: t('subjects') },
    { id: 'profile-academic', number: sectionNumbers.academic, label: t('academic') },
    ...((isStandardUniversityRoute || isCollegeRoute) ? [{ id: 'profile-financial', number: sectionNumbers.financial, label: t('financial') }] : []),
  ];

  const scrollToProfileSection = (sectionId: string) => {
    document.getElementById(sectionId)?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  return (
    <div className="workflow-page workflow-page--profile profile-page mobile-stage-shell py-8 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-8 ">
      {/* Step Header */}
      <header className="workflow-header space-y-1.5">
        <div className="workflow-kicker flex items-center gap-2 tabular-nums text-sm text-zinc-400">
          <span>{copy.code}</span>
          <span>•</span>
          <span>{copy.mode}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-white ">
          {t('profileTitle')}
        </h1>
        <p className="text-sm text-zinc-400">
          {t('profileDescription')}
        </p>
      </header>

      <nav className="profile-mobile-index" aria-label={t('profileTitle')}>
        {profileSections.map(section => (
          <button key={section.id} type="button" onClick={() => scrollToProfileSection(section.id)}>
            <span>{section.number}</span>
            <span>{section.label}</span>
          </button>
        ))}
      </nav>

      <div className="profile-form-shell bg-zinc-900/40 border border-zinc-800/90 rounded-2xl p-4 sm:p-8 space-y-8 ">
        <details className="workflow-disclosure workflow-disclosure--intake">
          <summary>
            <span>{language === 'kk' ? 'Сауалнаманы өз сөзіңізбен толтыру' : language === 'en' ? 'Fill in your profile in your own words' : 'Заполнить анкету своими словами'}</span>
            <ChevronDown aria-hidden="true" />
          </summary>
          <AiQuickIntake language={language} profile={profile} updateProfile={updateProfile} />
        </details>

        {/* Section 1: Базовые данные */}
        <div id="profile-status" className="workflow-section profile-mobile-section space-y-4">
          <div className="workflow-section__title flex items-center gap-2 text-sm tabular-nums font-semibold   text-zinc-300 border-b border-zinc-800 pb-2">
            <User className="w-3.5 h-3.5 text-zinc-400" />
            <span>01. {t('currentStatus')}</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="applicant-name" className="block text-sm font-medium text-zinc-300 mb-1.5">
                {t('applicantName')}
              </label>
              <input
                type="text"
                id="applicant-name"
                name="applicantName"
                autoComplete="name"
                value={profile.name}
                onChange={(e) => updateProfile({ name: e.target.value })}
                placeholder={copy.namePlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-white text-sm focus:border-zinc-500 focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label htmlFor="applicant-age" className="block text-sm font-medium text-zinc-300 mb-1.5">
                {copy.age}
              </label>
              <input
                type="number"
                id="applicant-age"
                name="applicantAge"
                min={10}
                max={100}
                inputMode="numeric"
                value={profile.age ?? ''}
                onChange={(e) => updateProfile({ age: e.target.value ? Number(e.target.value) : undefined })}
                placeholder={copy.agePlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-white text-sm focus:border-zinc-500 focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label htmlFor="education-level" className="block text-sm font-medium text-zinc-300 mb-1.5">
                {t('currentGrade')}
              </label>
              <select
                id="education-level"
                name="educationLevel"
                value={profile.level}
                onChange={(e) => handleLevelChange(e.target.value as EducationLevel)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-white text-sm focus:border-zinc-500 focus:outline-none transition-colors"
              >
                <option value="grade_9">{t('grade9')}</option>
                <option value="grade_10">{t('grade10')}</option>
                <option value="grade_11">{t('grade11')}</option>
                <option value="graduate">{t('graduate')}</option>
                <option value="gap_year">{t('gapYear')}</option>
                <option value="college_student">{copy.collegeStudent}</option>
                <option value="college_graduate">{copy.collegeGraduate}</option>
              </select>
            </div>

            <div>
              <label htmlFor="target-year" className="block text-sm font-medium text-zinc-300 mb-1.5">
                {t('startYear')}
              </label>
              <select
                id="target-year"
                name="targetYear"
                value={profile.targetYear}
                onChange={(e) => updateProfile({ targetYear: parseInt(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-white text-sm focus:border-zinc-500 focus:outline-none transition-colors"
              >
                {targetYears.map((year) => (
                  <option key={year} value={year}>{t('autumn')} {year}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* The destination type is deliberately separate from level so future routes can plug into the same flow. */}
        <div id="profile-route" className="workflow-section profile-mobile-section space-y-4">
          <div className="workflow-section__title flex items-center gap-2 text-sm tabular-nums font-semibold   text-zinc-300 border-b border-zinc-800 pb-2">
            <GraduationCap className="w-3.5 h-3.5 text-zinc-400" />
            <span>02. {copy.routeTitle}</span>
          </div>
          {!isTipoApplicant ? (
            <div className={`grid gap-3 ${profile.level === 'grade_9' ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
              {([
                { id: 'university' as EducationGoal, title: copy.universityGoal, text: copy.universityGoalText },
                { id: 'college' as EducationGoal, title: copy.collegeGoal, text: copy.collegeGoalText },
                ...(profile.level === 'grade_9' ? [{ id: 'decide_after_grade_9' as EducationGoal, title: copy.decideGoal, text: copy.decideGoalText }] : []),
              ]).map(item => (
                <button key={item.id} type="button" aria-pressed={educationGoal === item.id} onClick={() => chooseEducationGoal(item.id)} className={`choice-card rounded-xl border p-4 text-left transition-all ${educationGoal === item.id ? 'choice-card--selected text-white' : 'border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700'}`}>
                  <div className="flex items-center justify-between gap-3 text-sm font-semibold"><span>{item.title}</span>{educationGoal === item.id && <span className="choice-selection-mark"><Check className="h-3.5 w-3.5" /></span>}</div>
                  <div className="mt-1 text-xs leading-relaxed">{item.text}</div>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm leading-relaxed text-zinc-400">{copy.routeVariant}</p>
              <div className="grid gap-3 md:grid-cols-3">
                {([
                  { id: 'full' as UniversityRouteVariant, title: copy.fullRoute, text: copy.fullRouteText },
                  { id: 'shortened_grant' as UniversityRouteVariant, title: copy.shortGrant, text: copy.shortGrantText },
                  { id: 'shortened_paid' as UniversityRouteVariant, title: copy.shortPaid, text: copy.shortPaidText },
                ]).map(item => (
                  <button key={item.id} type="button" aria-pressed={universityRouteVariant === item.id} onClick={() => updateProfile({ educationGoal: 'university', universityRouteVariant: item.id, targetCountries: item.id === 'full' ? profile.targetCountries : ['kz'], admissionScope: item.id === 'full' ? profile.admissionScope : 'kz', entCombination: item.id === 'full' ? profile.entCombination : undefined })} className={`choice-card rounded-xl border p-4 text-left transition-all ${universityRouteVariant === item.id ? 'choice-card--selected text-white' : 'border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700'}`}>
                    <div className="flex items-center justify-between gap-3 text-sm font-semibold"><span>{item.title}</span>{universityRouteVariant === item.id && <span className="choice-selection-mark"><Check className="h-3.5 w-3.5" /></span>}</div>
                    <div className="mt-1 text-xs leading-relaxed">{item.text}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
          {(isCollegeRoute || isDecisionRoute) && <div className="rounded-xl border border-sky-900/60 bg-sky-950/15 p-4 text-sm leading-relaxed text-zinc-300">{isCollegeRoute ? copy.collegeNotice : copy.decisionNotice}</div>}
        </div>

        {isShortenedUniversityRoute && <div className="workflow-section space-y-4 rounded-2xl border border-sky-900/70 bg-sky-950/15 p-4 sm:p-5">
          <div>
            <h3 className="text-sm font-semibold text-sky-100">{tvetCopy.title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-zinc-400">{tvetCopy.hint}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1.5">
              <span className="text-sm font-medium text-zinc-300">{tvetCopy.field}</span>
              <select value={profile.tvetField ?? ''} onChange={(event) => updateProfile({ tvetField: event.target.value ? event.target.value as StudyField : undefined })} className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-600">
                <option value="">-</option>
                {STUDY_FIELD_IDS.map(field => <option key={field} value={field}>{studyFieldLabels[language][field]}</option>)}
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="text-sm font-medium text-zinc-300">{tvetCopy.specialty}</span>
              <input type="text" maxLength={160} value={profile.tvetSpecialty ?? ''} onChange={(event) => updateProfile({ tvetSpecialty: event.target.value })} placeholder={tvetCopy.placeholder} className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-sky-600" />
            </label>
          </div>
          {!profile.tvetField && <p className="text-sm text-amber-300">{tvetCopy.required}</p>}
        </div>}

        {/* Section 2: Сценарий поступления */}
        {isStandardUniversityRoute && <div id="profile-scope" className="workflow-section profile-mobile-section space-y-4">
          <div className="workflow-section__title flex items-center gap-2 text-sm tabular-nums font-semibold   text-zinc-300 border-b border-zinc-800 pb-2">
            <GraduationCap className="w-3.5 h-3.5 text-zinc-400" />
            <span>{sectionNumbers.scope}. {t('whereApply')}</span>
          </div>
          <p className="text-sm leading-relaxed text-zinc-400">{t('scopeDescription')}</p>
          <div className="grid gap-3 md:grid-cols-3">
            {[
              { id: 'kz' as AdmissionScope, title: t('kazakhstan'), text: t('scopeKz') },
              { id: 'international' as AdmissionScope, title: t('abroad'), text: t('scopeAbroad') },
              { id: 'both' as AdmissionScope, title: t('both'), text: t('scopeBoth') },
            ].map(item => <button key={item.id} type="button" aria-pressed={admissionScope === item.id} onClick={() => chooseAdmissionScope(item.id)} className={`choice-card p-4 rounded-xl border text-left transition-all ${admissionScope === item.id ? 'choice-card--selected text-white' : 'bg-zinc-950/70 border-zinc-800 text-zinc-400 hover:border-zinc-700'}`}><div className="flex items-center justify-between gap-3 text-sm font-semibold"><span>{item.title}</span>{admissionScope === item.id && <span className="choice-selection-mark"><Check className="h-3.5 w-3.5" /></span>}</div><div className="mt-1 text-xs leading-relaxed">{item.text}</div></button>)}
          </div>
          {!isInternationalOnly && <div className="rounded-xl border border-sky-900/60 bg-sky-950/15 p-4"><div className="text-sm font-semibold text-sky-200">{t('entTitle')}</div><p className="mt-1 text-sm text-zinc-400">{t('entDescription')}</p><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{ENT_COMBINATIONS.map(combo => { const localized = entCombinationCopy[language][combo.id]; return <button key={combo.id} type="button" aria-pressed={profile.entCombination === combo.id} onClick={() => chooseEntCombination(combo.id)} className={`rounded-lg border p-3 text-left ${profile.entCombination === combo.id ? 'border-sky-400 bg-sky-950/60 text-white' : 'border-zinc-800 bg-zinc-950/70 text-zinc-300 hover:border-zinc-600'}`}><div className="text-sm font-semibold">{localized.subjects}</div><div className="mt-1 text-xs text-sky-300">{localized.title}</div><div className="mt-1 text-xs leading-relaxed text-zinc-400">{localized.groups}</div>{localized.specialNote && <div className="mt-1 text-xs text-amber-300">{localized.specialNote}</div>}</button>; })}</div></div>}
        </div>}

        {/* Section 3: Направления */}
        <div id="profile-fields" className="workflow-section profile-mobile-section space-y-4">
          <div className="workflow-section__title-row flex items-center justify-between border-b border-zinc-800 pb-2">
            <div className="workflow-section__title flex items-center gap-2 text-sm tabular-nums font-semibold   text-zinc-300">
              <BookOpen className="w-3.5 h-3.5 text-zinc-400" />
              <span>{sectionNumbers.fields}. {t('subjects')}</span>
            </div>
            <span className="text-xs tabular-nums text-zinc-400">{t('multiSelect')}</span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 min-[380px]:grid-cols-2 lg:grid-cols-3">
            {visibleStudyFields.map((field) => {
              const isSelected = profile.fields.includes(field);
              return (
                <button
                  key={field}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleFieldToggle(field)}
                  className={`choice-card p-3 rounded-xl text-left border transition-all flex items-center justify-between cursor-pointer ${
                    isSelected
                      ? 'choice-card--selected text-white '
                      : 'bg-zinc-950/70 border-zinc-800/80 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                  }`}
                >
                  <span className="text-sm font-medium">{studyFieldLabels[language][field]}</span>
                  {isSelected && <span className="choice-selection-mark shrink-0 ml-2"><Check className="w-3.5 h-3.5" /></span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Section 4: Экзамены и академические баллы */}
        <div id="profile-academic" className="workflow-section profile-mobile-section space-y-4">
          <div className="workflow-section__title flex items-center gap-2 text-sm tabular-nums font-semibold   text-zinc-300 border-b border-zinc-800 pb-2">
            <GraduationCap className="w-3.5 h-3.5 text-zinc-400" />
            <span>{sectionNumbers.academic}. {t('academic')}</span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* GPA */}
            <div className="profile-score-field p-4 rounded-xl bg-zinc-950 border border-zinc-800/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-zinc-400 font-medium">{copy.averageScore}</span>
                <span className="text-sm tabular-nums font-semibold text-zinc-100">{profile.gpa.toFixed(2)}</span>
              </div>
              <input
                type="range"
                aria-label={copy.averageScore}
                min={profile.gpaScale === '4.0' ? '2.0' : '3.0'}
                max={profile.gpaScale}
                step="0.05"
                value={profile.gpa}
                onChange={(e) => updateProfile({ gpa: parseFloat(e.target.value) })}
                className="w-full accent-zinc-200 cursor-pointer"
              />
              <div className="flex justify-between text-xs tabular-nums text-zinc-400">
                <span>{profile.gpaScale === '4.0' ? '2.0' : '3.0'}</span>
                <span>{profile.gpaScale === '4.0' ? '3.0' : '4.0'}</span>
                <span>{profile.gpaScale}</span>
              </div>
              <select
                aria-label={`${copy.averageScore}: ${profile.gpaScale}`}
                value={profile.gpaScale}
                onChange={(e) => {
                  const gpaScale = e.target.value as UserProfile['gpaScale'];
                  const gpa = gpaScale === '4.0' ? Math.min(4, (profile.gpa / 5) * 4) : Math.min(5, (profile.gpa / 4) * 5);
                  updateProfile({ gpaScale, gpa: Number(gpa.toFixed(2)) });
                }}
                className="w-full px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-white text-xs"
              >
                <option value="5.0">{copy.scale5}</option>
                <option value="4.0">{copy.scale4}</option>
              </select>
            </div>

            {isUniversityRoute && <>
            {/* IELTS */}
            <div className="profile-score-field p-4 rounded-xl bg-zinc-950 border border-zinc-800/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-zinc-400 font-medium">IELTS</span>
                <span className="text-sm tabular-nums font-semibold text-zinc-100">
                  {hasIelts ? parsedIelts.toFixed(1) : t('notTaken')}
                </span>
              </div>
              <select
                aria-label="IELTS"
                value={hasIelts ? parsedIelts.toFixed(1) : ''}
                onChange={(e) =>
                  updateProfile({ ielts: e.target.value ? Number(e.target.value) : null })
                }
                className="w-full px-2 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-white text-sm"
              >
                <option value="">{copy.notTakenYet}</option>
                {['5.5', '6.0', '6.5', '7.0', '7.5', '8.0'].map((score, index) => <option key={score} value={score}>{copy.ieltsLevels[index]}</option>)}
              </select>
            </div>

            </>}

            {isStandardUniversityRoute && !isKzOnly && <>
            {/* TOEFL */}
            <div className="profile-score-field p-4 rounded-xl bg-zinc-950 border border-zinc-800/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-zinc-400 font-medium">TOEFL iBT</span>
                <span className="text-sm tabular-nums font-semibold text-zinc-100">{profile.toefl ?? copy.no}</span>
              </div>
              <input aria-label="TOEFL iBT" type="number" min="0" max="120" value={profile.toefl ?? ''} onChange={(e) => canKeepScore(e.target.value, 120) && updateProfile({ toefl: e.target.value ? parseInt(e.target.value) : null })} onBlur={(e) => updateProfile({ toefl: clampScore(e.target.value, 0, 120) })} placeholder={copy.toeflPlaceholder} className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-white text-sm" />
            </div>

            {/* Duolingo */}
            <div className="profile-score-field p-4 rounded-xl bg-zinc-950 border border-zinc-800/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-zinc-400 font-medium">Duolingo English Test</span>
                <span className="text-sm tabular-nums font-semibold text-zinc-100">{profile.duolingo ?? copy.no}</span>
              </div>
              <input aria-label="Duolingo English Test" type="number" min="10" max="160" step="5" value={profile.duolingo ?? ''} onChange={(e) => canKeepScore(e.target.value, 160) && updateProfile({ duolingo: e.target.value ? parseInt(e.target.value) : null })} onBlur={(e) => updateProfile({ duolingo: clampScore(e.target.value, 10, 160, 5) })} placeholder={copy.duolingoPlaceholder} className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-white text-sm" />
            </div>

            {/* SAT */}
            <div className="profile-score-field p-4 rounded-xl bg-zinc-950 border border-zinc-800/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-zinc-400 font-medium">SAT Digital</span>
                <span className="text-sm tabular-nums font-semibold text-zinc-100">
                  {profile.sat ? profile.sat : copy.no}
                </span>
              </div>
              <input
                type="number"
                aria-label="SAT Digital"
                min="800"
                max="1600"
                step="10"
                value={profile.sat || ''}
                onChange={(e) => canKeepScore(e.target.value, 1600) && updateProfile({ sat: e.target.value ? parseInt(e.target.value) : null })}
                onBlur={(e) => updateProfile({ sat: clampScore(e.target.value, 800, 1600, 10) })}
                placeholder={copy.satPlaceholder}
                className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-white text-sm"
              />
            </div>

            </>}
            {/* Full university UNT and the separate TVET shortened-route UNT never share a scale. */}
            {isStandardUniversityRoute && <div className="profile-score-field p-4 rounded-xl bg-zinc-950 border border-zinc-800/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-zinc-400 font-medium">{copy.entLabel}</span>
                <span className="text-sm tabular-nums font-semibold text-zinc-100">
                  {profile.ent ? `${profile.ent}/140` : copy.no}
                </span>
              </div>
              <input
                type="number"
                aria-label={copy.entLabel}
                min="0"
                max="140"
                value={profile.ent || ''}
                onChange={(e) => canKeepScore(e.target.value, 140) && updateProfile({ ent: e.target.value ? parseInt(e.target.value) : null })}
                onBlur={(e) => updateProfile({ ent: clampScore(e.target.value, 0, 140) })}
                placeholder={copy.entPlaceholder}
                className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-white text-sm"
              />
              {!isInternationalOnly && <div className="text-xs leading-relaxed text-sky-300">{selectedEntCombination ? `${entCombinationCopy[language][selectedEntCombination.id].subjects}. ${entCombinationCopy[language][selectedEntCombination.id].specialNote ?? copy.entAnnual}` : copy.entSelectFirst}</div>}
            </div>}
            {isTipoApplicant && universityRouteVariant === 'shortened_grant' && <div className="profile-score-field p-4 rounded-xl bg-zinc-950 border border-zinc-800/80 space-y-2 sm:col-span-2">
              <div className="flex items-center justify-between"><span className="text-sm text-zinc-400 font-medium">{copy.shortenedEntLabel}</span><span className="text-sm tabular-nums font-semibold text-zinc-100">{profile.tvetUntScore !== null && profile.tvetUntScore !== undefined ? `${profile.tvetUntScore}/70` : copy.no}</span></div>
              <input aria-label={copy.shortenedEntLabel} type="number" min="0" max="70" value={profile.tvetUntScore ?? ''} onChange={(e) => canKeepScore(e.target.value, 70) && updateProfile({ tvetUntScore: e.target.value ? parseInt(e.target.value) : null })} onBlur={(e) => updateProfile({ tvetUntScore: clampScore(e.target.value, 0, 70) })} placeholder="0–70" className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-white text-sm" />
              <div className="text-xs leading-relaxed text-sky-300">{copy.shortenedEntHint}</div>
            </div>}
          </div>

          {isUniversityRoute && isKzOnly && <div className="rounded-xl border border-sky-900/60 bg-sky-950/15 p-3 text-xs leading-relaxed text-sky-100">{tvetCopy.kzIelts}</div>}

          {isStandardUniversityRoute && <div className="rounded-2xl border border-zinc-800 bg-zinc-950/45 p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-zinc-100">{copy.additionalTitle}</h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">{copy.additionalText}</p>
              </div>
              <span className="text-xs tabular-nums text-zinc-500">{t('optional')}</span>
            </div>
              <div className="mt-4 grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 lg:grid-cols-3">
              {([
                ['nuet', 'NUET', '0–120', 0, 120],
                ['ib', 'IB Diploma', '24–45', 24, 45],
                ['a_level_ucas', 'A-Level', '0–168', 0, 168],
                ['gre', 'GRE', '260–340', 260, 340],
                ['gmat', 'GMAT', '205–805', 205, 805],
              ] as const).map(([key, label, placeholder, min, max], index) => (
                <label key={key} className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-3">
                  <span className="block text-sm font-medium text-zinc-200">{label}</span>
                  <span className="mt-0.5 block text-xs text-zinc-500">{copy.extraHints[index]}</span>
                  <input
                    type="number"
                    min={min}
                    max={max}
                    value={profile.additionalExams?.[key] ?? ''}
                    onChange={(e) => canKeepScore(e.target.value, max) && updateProfile({ additionalExams: { ...profile.additionalExams, [key]: e.target.value ? Number(e.target.value) : undefined } })}
                    onBlur={(e) => updateProfile({ additionalExams: { ...profile.additionalExams, [key]: clampScore(e.target.value, min, max) ?? undefined } })}
                    placeholder={placeholder}
                    className="mt-2 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-sm text-white outline-none focus:border-zinc-500"
                  />
                </label>
              ))}
            </div>
          </div>}

          {/* Олимпиады & Портфолио */}
          <div className="grid sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">
                {copy.olympiad}
              </label>
              <select
                value={profile.olympiadLevel}
                onChange={(e) =>
                  updateProfile({
                    olympiadLevel: e.target.value as UserProfile['olympiadLevel']
                  })
                }
                className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-white text-sm"
              >
                <option value="none">{copy.olympiadLevels[0]}</option>
                <option value="school">{copy.olympiadLevels[1]}</option>
                <option value="city">{copy.olympiadLevels[2]}</option>
                <option value="republic">{copy.olympiadLevels[3]}</option>
                <option value="international">{copy.olympiadLevels[4]}</option>
              </select>
            </div>

            <div className="flex items-center">
              <label className="flex items-center gap-3 p-3 rounded-xl bg-zinc-950 border border-zinc-800/80 cursor-pointer w-full hover:border-zinc-700 transition-colors">
                <input
                  type="checkbox"
                  checked={profile.hasVolunteeringOrProjects}
                  onChange={(e) =>
                    updateProfile({ hasVolunteeringOrProjects: e.target.checked })
                  }
                  className="w-4 h-4 rounded text-zinc-200 accent-zinc-200 cursor-pointer"
                />
                <div>
                  <div className="text-sm font-medium text-zinc-200">
                    {copy.activity}
                  </div>
                  <div className="text-xs text-zinc-400">
                    {copy.activityHint}
                  </div>
                </div>
              </label>
            </div>
          </div>

          <fieldset className="rounded-2xl border border-zinc-800/90 bg-zinc-950/35 p-4 sm:p-5">
            <legend className="sr-only">{copy.achievementsTitle}</legend>
            <div className="max-w-2xl">
              <h3 className="text-sm font-semibold text-zinc-100 text-balance">{copy.achievementsTitle}</h3>
              <p id="achievement-guidance" className="mt-1 text-xs leading-relaxed text-zinc-400 text-pretty">{copy.achievementsText}</p>
            </div>

            <div className="mt-4 grid gap-3 lg:grid-cols-2">
              {([
                {
                  kind: 'sports',
                  icon: Trophy,
                  label: copy.sportAchievement,
                  level: profile.sportsAchievementLevel ?? 'none',
                  levelKey: 'sportsAchievementLevel' as const,
                  details: profile.sportsAchievementDetails ?? '',
                  detailsKey: 'sportsAchievementDetails' as const,
                  placeholder: copy.sportPlaceholder,
                },
                {
                  kind: 'music',
                  icon: Music2,
                  label: copy.musicAchievement,
                  level: profile.musicAchievementLevel ?? 'none',
                  levelKey: 'musicAchievementLevel' as const,
                  details: profile.musicAchievementDetails ?? '',
                  detailsKey: 'musicAchievementDetails' as const,
                  placeholder: copy.musicPlaceholder,
                },
              ]).map(item => {
                const AchievementIcon = item.icon;
                const hasAchievement = item.level !== 'none';
                const levelId = `${item.kind}-achievement-level`;
                const detailsId = `${item.kind}-achievement-details`;
                return (
                  <section key={item.kind} className={`rounded-xl border p-3.5 transition-colors ${hasAchievement ? 'border-blue-500/50 bg-blue-500/[0.07]' : 'border-zinc-800 bg-zinc-950/55'}`}>
                    <div className="flex items-center gap-2.5">
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${hasAchievement ? 'bg-blue-500/15 text-blue-300' : 'bg-zinc-900 text-zinc-400'}`} aria-hidden="true">
                        <AchievementIcon className="h-4 w-4" strokeWidth={1.5} />
                      </span>
                      <label htmlFor={levelId} className="text-sm font-semibold text-zinc-200">{item.label}</label>
                    </div>
                    <select
                      id={levelId}
                      name={item.levelKey}
                      value={item.level}
                      aria-describedby="achievement-guidance"
                      onChange={(event) => updateProfile({
                        [item.levelKey]: event.target.value as UserProfile[typeof item.levelKey],
                        ...(event.target.value === 'none' ? { [item.detailsKey]: '' } : {}),
                      })}
                      className="mt-3 min-h-11 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none transition-colors focus-visible:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-400/25"
                    >
                      {copy.achievementLevels.map((label, index) => {
                        const value = ['none', 'school', 'city', 'regional', 'national', 'international'][index];
                        return <option key={value} value={value}>{label}</option>;
                      })}
                    </select>
                    {hasAchievement && (
                      <div className="mt-3">
                        <label htmlFor={detailsId} className="text-xs font-medium text-zinc-300">{copy.achievementDetails}</label>
                        <textarea
                          id={detailsId}
                          name={item.detailsKey}
                          value={item.details}
                          maxLength={240}
                          rows={2}
                          placeholder={item.placeholder}
                          onChange={(event) => updateProfile({ [item.detailsKey]: event.target.value.slice(0, 240) })}
                          className="mt-1.5 min-h-20 w-full resize-y rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm leading-relaxed text-white outline-none transition-colors placeholder:text-zinc-600 focus-visible:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-400/25"
                        />
                        <div className="mt-1 text-right tabular-nums text-xs tabular-nums text-zinc-500">{item.details.length}/240</div>
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-zinc-500">{copy.achievementProof}</p>
          </fieldset>
        </div>

        {/* Section 5: Financing and geography */}
        {(isStandardUniversityRoute || isCollegeRoute) && <div id="profile-financial" className="workflow-section profile-mobile-section space-y-4">
          <div className="workflow-section__title flex items-center gap-2 text-sm tabular-nums font-semibold   text-zinc-300 border-b border-zinc-800 pb-2">
            <DollarSign className="w-3.5 h-3.5 text-zinc-400" />
            <span>{sectionNumbers.financial}. {t('financial')}</span>
          </div>

          {isStandardUniversityRoute && <>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-zinc-300">
              {t('budget')}
            </label>
            <div className="grid sm:grid-cols-4 gap-2.5">
              {(isKzOnly ? copy.kzBudgets : copy.globalBudgets).map(([id, label, desc]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={profile.budget === id}
                  onClick={() => updateProfile({ budget: id as BudgetTier })}
                  className={`choice-card p-3 rounded-xl text-left border transition-all cursor-pointer ${
                    profile.budget === id
                      ? 'choice-card--selected text-white '
                      : 'bg-zinc-950/70 border-zinc-800/80 text-zinc-400 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-sm font-semibold text-zinc-200"><span>{label}</span>{profile.budget === id && <span className="choice-selection-mark"><Check className="h-3.5 w-3.5" /></span>}</div>
                  <div className="text-xs text-zinc-400 mt-0.5">{desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Страны */}
          {!isKzOnly && <div className="space-y-2 pt-2">
            <label className="block text-sm font-medium text-zinc-300">
              {t('countries')}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {targetCountryOptions.filter(tc => admissionScope === 'both' || tc.id !== 'kz').map((tc) => {
                const isSelected = profile.targetCountries.includes(tc.id);
                return (
                  <button
                    key={tc.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleCountryToggle(tc.id)}
                    className={`choice-card p-3 rounded-xl text-left border transition-all cursor-pointer ${
                      isSelected
                        ? 'choice-card--selected text-white '
                        : 'bg-zinc-950/70 border-zinc-800/80 text-zinc-400 hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="tabular-nums text-xs text-zinc-400 font-semibold">{tc.flag}</span>
                      {isSelected && <span className="choice-selection-mark"><Check className="w-3 h-3" /></span>}
                    </div>
                    <div className="text-sm font-semibold text-zinc-200 mt-1">{countryLabels[language][tc.id]}</div>
                    <div className="text-xs text-zinc-400 mt-0.5 line-clamp-1">{tc.hint[language]}</div>
                  </button>
                );
              })}
            </div>
          </div>}
          </>}

          {isCollegeRoute && <div className="space-y-2">
            <label className="block text-sm font-medium text-zinc-300">{copy.fundingTitle}</label>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {copy.fundingOptions.map(([id, label, desc]) => (
                <button key={id} type="button" aria-pressed={profile.collegeFundingIntent === id} onClick={() => updateProfile({ collegeFundingIntent: id as UserProfile['collegeFundingIntent'] })} className={`choice-card rounded-xl border p-3 text-left transition-all ${profile.collegeFundingIntent === id ? 'choice-card--selected text-white ' : 'border-zinc-800/80 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700'}`}>
                  <div className="flex items-center justify-between gap-2 text-sm font-semibold text-zinc-200"><span>{label}</span>{profile.collegeFundingIntent === id && <span className="choice-selection-mark"><Check className="h-3.5 w-3.5" /></span>}</div>
                  <div className="mt-0.5 text-xs text-zinc-400">{desc}</div>
                </button>
              ))}
            </div>
          </div>}
        </div>}
      </div>

      {!isProfileComplete && (
        <p role="status" className="rounded-xl border border-amber-900/60 bg-amber-950/25 px-4 py-3 text-sm leading-relaxed text-amber-300">
          {isShortenedUniversityRoute && !profile.tvetField
            ? tvetCopy.required
            : isStandardUniversityRoute
              ? (profile.targetCountries.includes('kz') ? copy.incompleteKz : copy.incompleteGlobal)
              : copy.incompleteAlternative}
        </p>
      )}

      {/* Navigation Footer */}
      <div className="mobile-stage-nav flex items-center justify-between pt-2">
        <button
          onClick={() => setCurrentStage(1)}
          className="px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-sm font-medium border border-zinc-800 flex items-center gap-2 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('back')}</span>
        </button>

        <div className="flex flex-col items-end gap-1.5">
          <button
          onClick={() => setCurrentStage(3)}
          disabled={!isProfileComplete}
          className="px-6 py-3 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 text-sm font-semibold  flex items-center gap-2 cursor-pointer transition-all  disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
        >
          <span>{copy.continue}</span>
          <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
