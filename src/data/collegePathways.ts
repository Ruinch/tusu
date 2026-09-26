import type { CollegePathway } from '../types';

const CLASSIFIER_SOURCE = 'https://adilet.zan.kz/rus/docs/V1800017564';
const COLLEGE_MAP_SOURCE = 'https://map.talap.edu.kz/map/';

export const COLLEGE_PATHWAYS: CollegePathway[] = [
  {
    id: 'software-development', specialtyCode: '06130100', qualificationCode: '4S06130103', field: 'cs_it',
    title: { ru: 'Программное обеспечение', kk: 'Бағдарламалық қамтамасыз ету', en: 'Software development' },
    qualification: { ru: 'Разработчик программного обеспечения', kk: 'Бағдарламалық қамтамасыз етуді әзірлеуші', en: 'Software developer' },
    summary: { ru: 'Разработка, тестирование и сопровождение цифровых продуктов.', kk: 'Цифрлық өнімдерді әзірлеу, тестілеу және сүйемелдеу.', en: 'Building, testing and supporting digital products.' },
    workFormat: { ru: 'Много практики за компьютером, логика и проектная работа.', kk: 'Компьютердегі практика, логика және жобалық жұмыс.', en: 'Hands-on computer work, logic and projects.' },
    nextEducation: { ru: 'Можно проверять родственные IT-направления в вузах для сокращённого срока.', kk: 'ЖОО-дағы туыстас IT бағыттарын қысқартылған оқу үшін тексеруге болады.', en: 'Related university IT routes may offer shortened study.' },
    admissionRule: 'certificate_gpa', entryBases: ['grade_9', 'grade_11'], officialSourceUrl: CLASSIFIER_SOURCE, catalogueSourceUrl: COLLEGE_MAP_SOURCE, sourceCycle: 2026,
  },
  {
    id: 'automation', specialtyCode: '07140100', field: 'engineering',
    title: { ru: 'Автоматизация и управление процессами', kk: 'Автоматтандыру және процестерді басқару', en: 'Automation and process control' },
    qualification: { ru: 'Техник / прикладной бакалавр по автоматизации', kk: 'Автоматтандыру технигі / қолданбалы бакалавр', en: 'Automation technician / applied bachelor' },
    summary: { ru: 'Датчики, контроллеры, производственные линии и технические системы.', kk: 'Датчиктер, контроллерлер, өндірістік желілер және техникалық жүйелер.', en: 'Sensors, controllers, production lines and technical systems.' },
    workFormat: { ru: 'Лабораторные стенды, оборудование, математика и диагностика.', kk: 'Зертханалық стендтер, жабдық, математика және диагностика.', en: 'Lab rigs, equipment, maths and troubleshooting.' },
    nextEducation: { ru: 'Родственные направления: автоматизация, робототехника, электроника.', kk: 'Туыстас бағыттар: автоматтандыру, робототехника, электроника.', en: 'Related routes include automation, robotics and electronics.' },
    admissionRule: 'certificate_gpa', entryBases: ['grade_9', 'grade_11'], officialSourceUrl: CLASSIFIER_SOURCE, catalogueSourceUrl: COLLEGE_MAP_SOURCE, sourceCycle: 2026,
  },
  {
    id: 'construction', specialtyCode: '07320100', qualificationCode: '3W07320104', field: 'engineering',
    title: { ru: 'Строительство и эксплуатация зданий', kk: 'Ғимараттарды салу және пайдалану', en: 'Building construction and operation' },
    qualification: { ru: 'Мастер-строитель / техник', kk: 'Құрылыс шебері / техник', en: 'Construction craftsperson / technician' },
    summary: { ru: 'Строительные процессы, чертежи, материалы и контроль качества.', kk: 'Құрылыс процестері, сызбалар, материалдар және сапаны бақылау.', en: 'Construction processes, drawings, materials and quality control.' },
    workFormat: { ru: 'Объекты, мастерские, чертежи и командная работа.', kk: 'Нысандар, шеберханалар, сызбалар және командалық жұмыс.', en: 'Sites, workshops, drawings and teamwork.' },
    nextEducation: { ru: 'Можно продолжить в строительстве, архитектуре или управлении объектами.', kk: 'Құрылыс, сәулет немесе нысандарды басқару бағытында жалғастыруға болады.', en: 'Can lead to construction, architecture or facilities study.' },
    admissionRule: 'certificate_gpa', entryBases: ['grade_9', 'grade_11'], officialSourceUrl: CLASSIFIER_SOURCE, catalogueSourceUrl: COLLEGE_MAP_SOURCE, sourceCycle: 2026,
  },
  {
    id: 'graphic-design', specialtyCode: '02110300', qualificationCode: '4S02110304', field: 'design_media',
    title: { ru: 'Графический и мультимедийный дизайн', kk: 'Графикалық және мультимедиялық дизайн', en: 'Graphic and multimedia design' },
    qualification: { ru: 'Графический дизайнер', kk: 'Графикалық дизайнер', en: 'Graphic designer' },
    summary: { ru: 'Визуальные системы, графика, анимация и цифровые медиа.', kk: 'Визуалды жүйелер, графика, анимация және цифрлық медиа.', en: 'Visual systems, graphics, animation and digital media.' },
    workFormat: { ru: 'Портфолио, творческие задания и работа с графическими инструментами.', kk: 'Портфолио, шығармашылық тапсырмалар және графикалық құралдар.', en: 'Portfolio work, creative assignments and design tools.' },
    nextEducation: { ru: 'Дальше — дизайн, медиа, анимация или визуальные коммуникации.', kk: 'Кейін дизайн, медиа, анимация немесе визуалды коммуникациялар.', en: 'Progression into design, media, animation or visual communication.' },
    admissionRule: 'creative_exam', entryBases: ['grade_9', 'grade_11'], officialSourceUrl: CLASSIFIER_SOURCE, catalogueSourceUrl: COLLEGE_MAP_SOURCE, sourceCycle: 2026,
  },
  {
    id: 'nursing', specialtyCode: '09130100', qualificationCode: '4S09130103', field: 'medicine_bio',
    title: { ru: 'Сестринское дело', kk: 'Мейіргер ісі', en: 'Nursing' },
    qualification: { ru: 'Медицинская сестра / брат общей практики', kk: 'Жалпы практика мейіргері', en: 'General-practice nurse' },
    summary: { ru: 'Уход за пациентами, клинические навыки и работа в системе здравоохранения.', kk: 'Пациенттерге күтім, клиникалық дағдылар және денсаулық сақтау жүйесіндегі жұмыс.', en: 'Patient care, clinical skills and healthcare practice.' },
    workFormat: { ru: 'Высокая ответственность, клиническая практика и общение с людьми.', kk: 'Жоғары жауапкершілік, клиникалық практика және адамдармен қарым-қатынас.', en: 'High responsibility, clinical placements and people contact.' },
    nextEducation: { ru: 'Проверяйте требования к сертификации и родственным программам отдельно.', kk: 'Сертификаттау мен туыстас бағдарламалар талаптарын бөлек тексеріңіз.', en: 'Check certification and related higher-education routes separately.' },
    admissionRule: 'psychometric', entryBases: ['grade_9', 'grade_11'], officialSourceUrl: CLASSIFIER_SOURCE, catalogueSourceUrl: COLLEGE_MAP_SOURCE, sourceCycle: 2026,
  },
  {
    id: 'preschool-education', specialtyCode: '01120100', field: 'humanities_law',
    title: { ru: 'Дошкольное воспитание и обучение', kk: 'Мектепке дейінгі тәрбие және оқыту', en: 'Early childhood education' },
    qualification: { ru: 'Воспитатель организации дошкольного образования', kk: 'Мектепке дейінгі ұйым тәрбиешісі', en: 'Early childhood educator' },
    summary: { ru: 'Развитие ребёнка, педагогика, коммуникация и организация занятий.', kk: 'Баланың дамуы, педагогика, коммуникация және сабақты ұйымдастыру.', en: 'Child development, pedagogy, communication and learning activities.' },
    workFormat: { ru: 'Постоянное общение, практика с детьми и подготовка занятий.', kk: 'Үнемі қарым-қатынас, балалармен практика және сабақ дайындау.', en: 'Continuous communication, placements with children and lesson planning.' },
    nextEducation: { ru: 'Можно продолжить педагогическое образование по родственной программе.', kk: 'Туыстас бағдарлама бойынша педагогикалық білімді жалғастыруға болады.', en: 'Can progress into a related teacher-education programme.' },
    admissionRule: 'special_exam', entryBases: ['grade_9', 'grade_11'], officialSourceUrl: CLASSIFIER_SOURCE, catalogueSourceUrl: COLLEGE_MAP_SOURCE, sourceCycle: 2026,
  },
  {
    id: 'accounting', specialtyCode: '04110100', field: 'business_econ',
    title: { ru: 'Учёт и аудит', kk: 'Есеп және аудит', en: 'Accounting and audit' },
    qualification: { ru: 'Бухгалтер', kk: 'Бухгалтер', en: 'Accountant' },
    summary: { ru: 'Документы, расчёты, налоги, учёт и финансовая дисциплина.', kk: 'Құжаттар, есептеулер, салықтар, есеп және қаржылық тәртіп.', en: 'Documents, calculations, tax, records and financial discipline.' },
    workFormat: { ru: 'Точность, таблицы, нормативные документы и регулярная отчётность.', kk: 'Дәлдік, кестелер, нормативтік құжаттар және тұрақты есептілік.', en: 'Precision, spreadsheets, rules and recurring reporting.' },
    nextEducation: { ru: 'Родственные направления: финансы, учёт, экономика и менеджмент.', kk: 'Туыстас бағыттар: қаржы, есеп, экономика және менеджмент.', en: 'Related routes include finance, accounting, economics and management.' },
    admissionRule: 'certificate_gpa', entryBases: ['grade_9', 'grade_11'], officialSourceUrl: CLASSIFIER_SOURCE, catalogueSourceUrl: COLLEGE_MAP_SOURCE, sourceCycle: 2026,
  },
  {
    id: 'catering', specialtyCode: '10130300', qualificationCode: '3W10130302', field: 'sports_tourism',
    title: { ru: 'Организация питания', kk: 'Тамақтандыруды ұйымдастыру', en: 'Catering and food production' },
    qualification: { ru: 'Повар', kk: 'Аспаз', en: 'Cook' },
    summary: { ru: 'Технология приготовления, безопасность питания и работа кухни.', kk: 'Тағам дайындау технологиясы, тамақ қауіпсіздігі және асүй жұмысы.', en: 'Food production, safety and kitchen operations.' },
    workFormat: { ru: 'Практика руками, быстрый темп и строгая санитарная дисциплина.', kk: 'Қолмен практика, жылдам қарқын және қатаң санитарлық тәртіп.', en: 'Hands-on practice, a fast pace and strict food-safety routines.' },
    nextEducation: { ru: 'Можно развиваться в технологии питания, сервисе и управлении заведением.', kk: 'Тамақ технологиясы, сервис және мекемені басқару бағытында өсуге болады.', en: 'Can progress into food technology, service or hospitality management.' },
    admissionRule: 'interview', entryBases: ['grade_9', 'grade_11'], officialSourceUrl: CLASSIFIER_SOURCE, catalogueSourceUrl: COLLEGE_MAP_SOURCE, sourceCycle: 2026,
  },
];
