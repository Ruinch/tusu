import type { EntCombinationId } from '../data/entCombinations';
import type { AppLanguage } from './messages';
import type { StudyField, TargetCountry, UniversityProgram } from '../types';

type LocalizedRecord<Key extends PropertyKey, Value = string> = Record<AppLanguage, Record<Key, Value>>;

export const studyFieldLabels: LocalizedRecord<StudyField> = {
  ru: {
    cs_it: 'Computer Science, AI, Data и кибербезопасность', engineering: 'Инженерия, робототехника и технологии', business_econ: 'Бизнес, экономика, финансы и менеджмент', medicine_bio: 'Медицина, биология и биотехнологии', design_media: 'Архитектура, дизайн и цифровые медиа', humanities_law: 'Право, психология, языки и международные отношения', creative_arts: 'Искусство: музыка, кино, театр, живопись и анимация', sports_tourism: 'Спорт, фитнес, туризм и гостиничный бизнес', military_security: 'Военное дело, оборона и государственная безопасность', agriculture_environment: 'Агро, ветеринария, экология и продовольственные технологии', aviation_transport: 'Авиация, пилотирование, воздушный и морской транспорт',
  },
  kk: {
    cs_it: 'Computer Science, AI, Data және киберқауіпсіздік', engineering: 'Инженерия, робототехника және технологиялар', business_econ: 'Бизнес, экономика, қаржы және менеджмент', medicine_bio: 'Медицина, биология және биотехнология', design_media: 'Сәулет, дизайн және цифрлық медиа', humanities_law: 'Құқық, психология, тілдер және халықаралық қатынастар', creative_arts: 'Өнер: музыка, кино, театр, кескіндеме және анимация', sports_tourism: 'Спорт, фитнес, туризм және қонақжайлылық', military_security: 'Әскери іс, қорғаныс және мемлекеттік қауіпсіздік', agriculture_environment: 'Агро, ветеринария, экология және тағам технологиялары', aviation_transport: 'Авиация, ұшқыштық, әуе және теңіз көлігі',
  },
  en: {
    cs_it: 'Computer science, AI, data and cybersecurity', engineering: 'Engineering, robotics and technology', business_econ: 'Business, economics, finance and management', medicine_bio: 'Medicine, biology and biotechnology', design_media: 'Architecture, design and digital media', humanities_law: 'Law, psychology, languages and international relations', creative_arts: 'Arts: music, film, theatre, fine art and animation', sports_tourism: 'Sport, fitness, tourism and hospitality', military_security: 'Military studies, defence and public security', agriculture_environment: 'Agriculture, veterinary science, environment and food technology', aviation_transport: 'Aviation, piloting, air and maritime transport',
  },
};

export const countryLabels: LocalizedRecord<TargetCountry> = {
  ru: { kz: 'Казахстан', eu_germany: 'Германия', eu_italy: 'Италия', eu_france: 'Франция', eu_netherlands: 'Нидерланды', eu_uk: 'Великобритания', eu_finland: 'Финляндия', eu_sweden: 'Швеция', eu_poland: 'Польша', eu_czech: 'Чехия', eu_hungary: 'Венгрия', canada: 'Канада', australia: 'Австралия', turkey: 'Турция', uae: 'ОАЭ', china: 'Китай', japan: 'Япония', singapore: 'Сингапур', malaysia: 'Малайзия', hong_kong: 'Гонконг', usa: 'США', asia_korea: 'Южная Корея' },
  kk: { kz: 'Қазақстан', eu_germany: 'Германия', eu_italy: 'Италия', eu_france: 'Франция', eu_netherlands: 'Нидерланд', eu_uk: 'Ұлыбритания', eu_finland: 'Финляндия', eu_sweden: 'Швеция', eu_poland: 'Польша', eu_czech: 'Чехия', eu_hungary: 'Мажарстан', canada: 'Канада', australia: 'Аустралия', turkey: 'Түркия', uae: 'БАӘ', china: 'Қытай', japan: 'Жапония', singapore: 'Сингапур', malaysia: 'Малайзия', hong_kong: 'Гонконг', usa: 'АҚШ', asia_korea: 'Оңтүстік Корея' },
  en: { kz: 'Kazakhstan', eu_germany: 'Germany', eu_italy: 'Italy', eu_france: 'France', eu_netherlands: 'Netherlands', eu_uk: 'United Kingdom', eu_finland: 'Finland', eu_sweden: 'Sweden', eu_poland: 'Poland', eu_czech: 'Czechia', eu_hungary: 'Hungary', canada: 'Canada', australia: 'Australia', turkey: 'Türkiye', uae: 'United Arab Emirates', china: 'China', japan: 'Japan', singapore: 'Singapore', malaysia: 'Malaysia', hong_kong: 'Hong Kong', usa: 'United States', asia_korea: 'South Korea' },
};

export const targetCountryOptions: readonly { id: TargetCountry; flag: string; hint: Record<AppLanguage, string> }[] = [
  { id: 'kz', flag: 'KZ', hint: { ru: 'NU, AITU, КБТУ, КазНУ и гранты РК', kk: 'NU, AITU, КБТУ, ҚазҰУ және ҚР гранттары', en: 'NU, AITU, KBTU, KazNU and state grants' } },
  { id: 'eu_germany', flag: 'DE', hint: { ru: 'TUM, DAAD, семестровые сборы', kk: 'TUM, DAAD, семестрлік алымдар', en: 'TUM, DAAD and semester fees' } },
  { id: 'eu_italy', flag: 'IT', hint: { ru: 'Polimi, Sapienza, стипендии DSU', kk: 'Polimi, Sapienza және DSU шәкіртақылары', en: 'Polimi, Sapienza and DSU scholarships' } },
  { id: 'asia_korea', flag: 'KR', hint: { ru: 'KAIST, UNIST, полные стипендии', kk: 'KAIST, UNIST және толық шәкіртақылар', en: 'KAIST, UNIST and full scholarships' } },
  { id: 'usa', flag: 'US', hint: { ru: 'Georgia Tech, Minerva, need-based aid', kk: 'Georgia Tech, Minerva және need-based aid', en: 'Georgia Tech, Minerva and need-based aid' } },
  { id: 'canada', flag: 'CA', hint: { ru: 'Toronto, UBC, McGill', kk: 'Toronto, UBC, McGill', en: 'Toronto, UBC and McGill' } },
  { id: 'eu_uk', flag: 'UK', hint: { ru: 'UCL, Manchester, Warwick', kk: 'UCL, Manchester, Warwick', en: 'UCL, Manchester and Warwick' } },
  { id: 'eu_netherlands', flag: 'NL', hint: { ru: 'TU Delft, Amsterdam, Eindhoven', kk: 'TU Delft, Amsterdam, Eindhoven', en: 'TU Delft, Amsterdam and Eindhoven' } },
  { id: 'eu_france', flag: 'FR', hint: { ru: 'Paris-Saclay, Sciences Po, инженерные школы', kk: 'Paris-Saclay, Sciences Po және инженерлік мектептер', en: 'Paris-Saclay, Sciences Po and engineering schools' } },
  { id: 'eu_finland', flag: 'FI', hint: { ru: 'Aalto, Helsinki, scholarships', kk: 'Aalto, Helsinki және шәкіртақылар', en: 'Aalto, Helsinki and scholarships' } },
  { id: 'eu_sweden', flag: 'SE', hint: { ru: 'KTH, Lund, Chalmers', kk: 'KTH, Lund, Chalmers', en: 'KTH, Lund and Chalmers' } },
  { id: 'eu_poland', flag: 'PL', hint: { ru: 'Warsaw, Kraków, доступные расходы', kk: 'Warsaw, Kraków және қолжетімді шығындар', en: 'Warsaw, Kraków and affordable costs' } },
  { id: 'eu_czech', flag: 'CZ', hint: { ru: 'Charles University, CTU Prague', kk: 'Charles University, CTU Prague', en: 'Charles University and CTU Prague' } },
  { id: 'eu_hungary', flag: 'HU', hint: { ru: 'Stipendium Hungaricum, BME', kk: 'Stipendium Hungaricum, BME', en: 'Stipendium Hungaricum and BME' } },
  { id: 'turkey', flag: 'TR', hint: { ru: 'METU, Sabancı, Türkiye Scholarships', kk: 'METU, Sabancı, Türkiye Scholarships', en: 'METU, Sabancı and Türkiye Scholarships' } },
  { id: 'uae', flag: 'AE', hint: { ru: 'Khalifa, AUS, Dubai', kk: 'Khalifa, AUS, Dubai', en: 'Khalifa, AUS and Dubai' } },
  { id: 'china', flag: 'CN', hint: { ru: 'Tsinghua, Zhejiang, CSC', kk: 'Tsinghua, Zhejiang, CSC', en: 'Tsinghua, Zhejiang and CSC' } },
  { id: 'japan', flag: 'JP', hint: { ru: 'Tokyo, Kyoto, MEXT', kk: 'Tokyo, Kyoto, MEXT', en: 'Tokyo, Kyoto and MEXT' } },
  { id: 'singapore', flag: 'SG', hint: { ru: 'NUS, NTU, SMU', kk: 'NUS, NTU, SMU', en: 'NUS, NTU and SMU' } },
  { id: 'malaysia', flag: 'MY', hint: { ru: 'UM, Monash Malaysia, доступная стоимость', kk: 'UM, Monash Malaysia және қолжетімді құн', en: 'UM, Monash Malaysia and affordable costs' } },
  { id: 'hong_kong', flag: 'HK', hint: { ru: 'HKU, HKUST, CityU', kk: 'HKU, HKUST, CityU', en: 'HKU, HKUST and CityU' } },
];

type EntCopy = { subjects: string; title: string; groups: string; specialNote?: string };

export const entCombinationCopy: LocalizedRecord<EntCombinationId, EntCopy> = {
  ru: {
    math_physics: { subjects: 'Математика + Физика', title: 'Техника и инженерия', groups: 'Инженерия, энергетика, строительство, транспорт и педагогические направления' },
    math_informatics: { subjects: 'Математика + Информатика', title: 'IT и вычисления', groups: 'Информационные системы, Computer Science, кибербезопасность и data-направления' },
    math_geography: { subjects: 'Математика + География', title: 'Экономика и управление', groups: 'Экономика, финансы, менеджмент, маркетинг и логистика' },
    biology_chemistry: { subjects: 'Биология + Химия', title: 'Медицина и здоровье', groups: 'Медицина, стоматология, фармация, сестринское дело и биотехнологии' },
    biology_geography: { subjects: 'Биология + География', title: 'Агро и экология', groups: 'Агрономия, экология, животноводство, ветеринария и педагогика' },
    foreign_world_history: { subjects: 'Иностранный язык + Всемирная история', title: 'Языки и международные отношения', groups: 'Перевод, иностранная филология и международные отношения' },
    geography_foreign: { subjects: 'География + Иностранный язык', title: 'Туризм и сервис', groups: 'Туризм, гостинично-ресторанное дело и сервис' },
    world_history_law: { subjects: 'Всемирная история + Основы права', title: 'Право', groups: 'Право и правоохранительная деятельность' },
    world_history_geography: { subjects: 'Всемирная история + География', title: 'Общество и гуманитарные науки', groups: 'История, археология, философия, социология и регионоведение' },
    language_literature: { subjects: 'Язык + Литература', title: 'Филология и медиа', groups: 'Филология, журналистика и подготовка учителей языка' },
    chemistry_physics: { subjects: 'Химия + Физика', title: 'Химическая инженерия', groups: 'Химические процессы, производство и материалы' },
    creative_exams: { subjects: '2 творческих экзамена', title: 'Творческий конкурс', groups: 'Дизайн, архитектура, искусство, музыка, спорт и медиа', specialNote: 'Обязательные предметы сдаются на ЕНТ, а два творческих экзамена проводит выбранный вуз.' },
  },
  kk: {
    math_physics: { subjects: 'Математика + Физика', title: 'Техника және инженерия', groups: 'Инженерия, энергетика, құрылыс, көлік және педагогикалық бағыттар' },
    math_informatics: { subjects: 'Математика + Информатика', title: 'IT және есептеу', groups: 'Ақпараттық жүйелер, Computer Science, киберқауіпсіздік және data бағыттары' },
    math_geography: { subjects: 'Математика + География', title: 'Экономика және басқару', groups: 'Экономика, қаржы, менеджмент, маркетинг және логистика' },
    biology_chemistry: { subjects: 'Биология + Химия', title: 'Медицина және денсаулық', groups: 'Медицина, стоматология, фармация, мейіргер ісі және биотехнология' },
    biology_geography: { subjects: 'Биология + География', title: 'Агро және экология', groups: 'Агрономия, экология, мал шаруашылығы, ветеринария және педагогика' },
    foreign_world_history: { subjects: 'Шет тілі + Дүниежүзі тарихы', title: 'Тілдер және халықаралық қатынастар', groups: 'Аударма, шетел филологиясы және халықаралық қатынастар' },
    geography_foreign: { subjects: 'География + Шет тілі', title: 'Туризм және сервис', groups: 'Туризм, қонақүй-мейрамхана ісі және сервис' },
    world_history_law: { subjects: 'Дүниежүзі тарихы + Құқық негіздері', title: 'Құқық', groups: 'Құқық және құқық қорғау қызметі' },
    world_history_geography: { subjects: 'Дүниежүзі тарихы + География', title: 'Қоғам және гуманитарлық ғылымдар', groups: 'Тарих, археология, философия, әлеуметтану және аймақтану' },
    language_literature: { subjects: 'Тіл + Әдебиет', title: 'Филология және медиа', groups: 'Филология, журналистика және тіл мұғалімдерін даярлау' },
    chemistry_physics: { subjects: 'Химия + Физика', title: 'Химиялық инженерия', groups: 'Химиялық үдерістер, өндіріс және материалдар' },
    creative_exams: { subjects: '2 шығармашылық емтихан', title: 'Шығармашылық конкурс', groups: 'Дизайн, сәулет, өнер, музыка, спорт және медиа', specialNote: 'Міндетті пәндер ҰБТ-да тапсырылады, ал екі шығармашылық емтиханды таңдалған университет өткізеді.' },
  },
  en: {
    math_physics: { subjects: 'Mathematics + Physics', title: 'Technology and engineering', groups: 'Engineering, energy, construction, transport and teaching programmes' },
    math_informatics: { subjects: 'Mathematics + Informatics', title: 'IT and computing', groups: 'Information systems, computer science, cybersecurity and data programmes' },
    math_geography: { subjects: 'Mathematics + Geography', title: 'Economics and management', groups: 'Economics, finance, management, marketing and logistics' },
    biology_chemistry: { subjects: 'Biology + Chemistry', title: 'Medicine and health', groups: 'Medicine, dentistry, pharmacy, nursing and biotechnology' },
    biology_geography: { subjects: 'Biology + Geography', title: 'Agriculture and environment', groups: 'Agronomy, ecology, animal science, veterinary science and teaching' },
    foreign_world_history: { subjects: 'Foreign language + World history', title: 'Languages and international relations', groups: 'Translation, foreign philology and international relations' },
    geography_foreign: { subjects: 'Geography + Foreign language', title: 'Tourism and service', groups: 'Tourism, hospitality and service' },
    world_history_law: { subjects: 'World history + Fundamentals of law', title: 'Law', groups: 'Law and law enforcement' },
    world_history_geography: { subjects: 'World history + Geography', title: 'Society and humanities', groups: 'History, archaeology, philosophy, sociology and regional studies' },
    language_literature: { subjects: 'Language + Literature', title: 'Philology and media', groups: 'Philology, journalism and language teaching' },
    chemistry_physics: { subjects: 'Chemistry + Physics', title: 'Chemical engineering', groups: 'Chemical processes, manufacturing and materials' },
    creative_exams: { subjects: '2 creative exams', title: 'Creative competition', groups: 'Design, architecture, arts, music, sport and media', specialNote: 'Compulsory subjects are taken in the UNT; the selected university runs two creative exams.' },
  },
};

const careerByField: LocalizedRecord<StudyField> = {
  ru: Object.fromEntries((Object.keys(studyFieldLabels.ru) as StudyField[]).map((field) => [field, `Карьерные возможности по направлению «${studyFieldLabels.ru[field]}» зависят от программы, практики и рынка.`])) as Record<StudyField, string>,
  kk: {
    cs_it: 'Бағдарламалау, data, AI, өнімдік және киберқауіпсіздік командалары.', engineering: 'Инженерлік, өндірістік, R&D және автоматтандыру бағыттары.', business_econ: 'Қаржы, талдау, консалтинг, маркетинг және менеджмент.', medicine_bio: 'Клиникалық, зертханалық, фармацевтикалық және зерттеу бағыттары.', design_media: 'Сәулет, дизайн, визуализация және цифрлық медиа.', humanities_law: 'Құқық, саясат, талдау, коммуникация және халықаралық ұйымдар.', creative_arts: 'Өнер, кино, музыка, театр, анимация және мәдени жобалар.', sports_tourism: 'Спорт, фитнес, туризм, қонақжайлылық және event-менеджмент.', military_security: 'Қорғаныс, мемлекеттік қызмет және қауіпсіздік салалары.', agriculture_environment: 'Агробизнес, ветеринария, экология, food-tech және зертхана.', aviation_transport: 'Авиация, теңіз ісі, логистика және көлік инженериясы.',
  },
  en: {
    cs_it: 'Software, data, AI, product and cybersecurity teams.', engineering: 'Engineering, manufacturing, R&D and automation roles.', business_econ: 'Finance, analytics, consulting, marketing and management.', medicine_bio: 'Clinical, laboratory, pharmaceutical and research pathways.', design_media: 'Architecture, design, visualisation and digital media.', humanities_law: 'Law, policy, analytics, communications and international organisations.', creative_arts: 'Arts, film, music, theatre, animation and cultural projects.', sports_tourism: 'Sport, fitness, tourism, hospitality and event management.', military_security: 'Defence, public service and security pathways.', agriculture_environment: 'Agribusiness, veterinary science, environment, food tech and laboratories.', aviation_transport: 'Aviation, maritime, logistics and transport engineering.',
  },
};

export const getLocalizedUniversityData = (university: UniversityProgram, language: AppLanguage) => ({
  countryName: countryLabels[language][university.country],
  language: language === 'ru' ? university.language : language === 'kk' ? 'Оқыту тілін бағдарлама бетінен тексеріңіз' : 'Check the programme page for the language of instruction',
  scholarshipDetails: language === 'ru'
    ? university.scholarshipDetails
    : language === 'kk'
      ? university.scholarshipCoverage === 'full' ? 'Толық қаржыландыру мүмкіндігі бар; нақты шарттарды ресми дереккөзден тексеріңіз.' : university.scholarshipCoverage === 'partial' ? 'Шығындардың бір бөлігін жабуы мүмкін; нақты шарттарды ресми дереккөзден тексеріңіз.' : 'Қаржыландыру конкурс арқылы беріледі және кепілдендірілмейді.'
      : university.scholarshipCoverage === 'full' ? 'A full-funding path may be available; verify the exact terms with the official source.' : university.scholarshipCoverage === 'partial' ? 'Part of the costs may be covered; verify the exact terms with the official source.' : 'Funding is competitive and is not guaranteed.',
  careerProspects: language === 'ru' ? university.careerProspects : careerByField[language][university.field],
  dataSourceNotice: language === 'ru' ? university.dataSourceNotice : language === 'kk' ? 'Университеттің ресми қабылдау дереккөзі. Ағымдағы цикл талаптарын қайта тексеріңіз.' : 'Official university admissions source. Recheck the requirements for your application cycle.',
});

export const formatDate = (date: string, language: AppLanguage) => {
  const [year, month, day] = date.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (Number.isNaN(parsed.getTime())) return date;
  if (language === 'kk') {
    const months = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'];
    return `${year} жылғы ${day} ${months[month - 1]}`;
  }
  return new Intl.DateTimeFormat(language === 'en' ? 'en-US' : 'ru-RU', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  }).format(parsed);
};
