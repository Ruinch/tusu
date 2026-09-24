import type { AppLanguage } from './messages';

export type QuizQuestion = [string, string[]];
export type CareerTrack = 'it' | 'social' | 'creative' | 'finance' | 'management';

type MbtiDetails = { title: string; strengths: string; fields: string };

export type AccountContent = {
  close: string;
  loginTitle: string;
  loginDescription: string;
  emailPlaceholder: string;
  password: string;
  signIn: string;
  noAccount: string;
  accountArea: string;
  workspaceTitle: string;
  workspaceDescription: string;
  overview: string;
  thinkingStyle: string;
  careerGuidance: string;
  portfolio: string;
  askChach: string;
  askChachDescription: string;
  thinkingDescription: string;
  careerDescription: string;
  portfolioDescription: string;
  resultPrefix: string;
  createProfile: string;
  createProfileDescription: string;
  lastName: string;
  firstName: string;
  middleName: string;
  nickname: string;
  age: string;
  emailExample: string;
  passwordPlaceholder: string;
  confirmPassword: string;
  passwordRequirementsTitle: string;
  passwordBrowserNote: string;
  privacyBefore: string;
  privacyPolicy: string;
  privacyAfter: string;
  createProfileButton: string;
  acceptPrivacyError: string;
  publicDataError: string;
  emailProviderError: string;
  passwordMismatchError: string;
  registerUnavailableError: string;
  emailConfirmationError: string;
  createAccountError: string;
  databaseUnavailableError: string;
  loginError: string;
  tourLabel: string;
  skipTour: string;
  start: string;
  next: string;
  chatRole: string;
  chatGreeting: string;
  typing: string;
  chatPlaceholder: string;
  serverUnavailable: string;
  aiBusy: string;
  chachFailed: string;
  chachTrace: {
    title: string;
    running: string;
    complete: string;
    failed: string;
    pending: string;
    active: string;
    requestId: string;
    httpStatus: string;
    provider: string;
    code: string;
    stages: {
      session: string;
      request: string;
      runtime: string;
      validation: string;
      authentication: string;
      configuration: string;
      rate_limit: string;
      openai: string;
      response: string;
    };
  };
  mbtiTitle: string;
  mbtiSubtitle: string;
  mbtiStrengths: string;
  mbtiFields: string;
  careerTitle: string;
  careerSubtitle: string;
  careerResult: string;
  careerResultAdvice: string;
  profilePortfolioTitle: string;
  addFiles: string;
  files: string;
  generateCv: string;
  resultSaved: string;
  yourResult: string;
  resultAdvice: string;
  returnToAccount: string;
  questionProgress: (current: number, total: number) => string;
  back: string;
  showResult: string;
  nextQuestion: string;
  careerFallback: string;
  portfolioFields: Record<'experience' | 'skills' | 'achievements' | 'volunteering' | 'hobbies', string>;
  passwordRules: Array<{ label: string; error: string }>;
  tour: Array<[string, string]>;
  careerTracks: Record<CareerTrack, string>;
  mbtiInfo: Record<string, MbtiDetails>;
  mbtiQuestions: QuizQuestion[];
  careerPrompts: string[];
  pdf: {
    nickname: string;
    age: string;
    experience: string;
    skills: string;
    achievements: string;
    volunteering: string;
    hobbies: string;
    attachments: string;
    notSpecified: string;
    noFiles: string;
  };
};

const commonCareerTrackOptions: CareerTrack[][] = [
  ['it', 'social', 'creative'],
  ['finance', 'management', 'it'],
  ['social', 'creative', 'finance'],
  ['management', 'it', 'social'],
];

export const careerTrackOptions = Array.from({ length: 35 }, (_, index) => commonCareerTrackOptions[index % commonCareerTrackOptions.length]);

const ru: AccountContent = {
  close: 'Закрыть',
  loginTitle: 'Войти в кабинет',
  loginDescription: 'Продолжите работу со своим маршрутом с любого устройства.',
  emailPlaceholder: 'Email',
  password: 'Пароль',
  signIn: 'Войти',
  noAccount: 'Нет аккаунта? Создать',
  accountArea: 'Личный кабинет',
  workspaceTitle: 'Твоя рабочая зона',
  workspaceDescription: 'Здесь собраны помощник Chach, расширенные тесты и портфолио для поступления — без мелких плавающих кнопок поверх страницы.',
  overview: 'Обзор',
  thinkingStyle: 'Стиль мышления',
  careerGuidance: 'Профориентация',
  portfolio: 'Портфолио',
  askChach: 'Спросить Chach',
  askChachDescription: 'Разобрать требования вузов, экзамены или стратегию поступления.',
  thinkingDescription: '40 вопросов о том, как ты учишься и работаешь в команде.',
  careerDescription: '35 вопросов об интересах, задачах и рабочей среде.',
  portfolioDescription: 'Собери достижения, проекты и черновик CV.',
  resultPrefix: 'Результат',
  createProfile: 'Создать профиль TYSU.AI',
  createProfileDescription: 'Начните свой маршрут поступления.',
  lastName: 'Фамилия',
  firstName: 'Имя',
  middleName: 'Отчество',
  nickname: 'Никнейм',
  age: 'Возраст',
  emailExample: 'Email (например, name@gmail.com)',
  passwordPlaceholder: 'Пароль: 8+ символов',
  confirmPassword: 'Подтвердите пароль',
  passwordRequirementsTitle: 'В пароле должно быть:',
  passwordBrowserNote: 'Вход выполняется сразу после регистрации; пароль не сохраняется в браузере.',
  privacyBefore: 'Я прочитал(а) и принимаю',
  privacyPolicy: 'Политику конфиденциальности',
  privacyAfter: 'Согласие фиксируется с версией документа и временем принятия.',
  createProfileButton: 'Создать профиль',
  acceptPrivacyError: 'Нужно принять Политику конфиденциальности, чтобы создать аккаунт.',
  publicDataError: 'Публичная обработка персональных данных ещё не настроена для Казахстана. Обратитесь к оператору сервиса.',
  emailProviderError: 'Укажите почту поддерживаемого провайдера: Gmail, Mail.ru, Yandex, Outlook, iCloud, Proton или Zoho.',
  passwordMismatchError: 'Пароли не совпадают.',
  registerUnavailableError: 'Регистрация временно недоступна: подключение к защищённой базе данных ещё не настроено.',
  emailConfirmationError: 'Регистрация ожидает подтверждения email в настройках Supabase. Отключите Confirm Email, чтобы вход выполнялся сразу.',
  createAccountError: 'Не удалось создать аккаунт.',
  databaseUnavailableError: 'Подключение к базе данных ещё не настроено.',
  loginError: 'Не удалось войти.',
  tourLabel: 'ЗНАКОМСТВО С CHACH',
  skipTour: 'Пропустить тур',
  start: 'Начать',
  next: 'Далее',
  chatRole: 'Образовательный советник',
  chatGreeting: 'Привет! Я Chach — помогу разобраться с учёбой, университетами и поступлением. С чего начнём?',
  typing: 'Chach печатает…',
  chatPlaceholder: 'Спросите об учёбе или поступлении',
  serverUnavailable: 'Не удалось связаться с сервером',
  aiBusy: 'AI-сервис временно недоступен — повторите вопрос через несколько секунд.',
  chachFailed: 'Chach пока не ответил',
  chachTrace: {
    title: 'Диагностика запроса',
    running: 'Выполняется',
    complete: 'Готово',
    failed: 'Ошибка',
    pending: 'Ожидание',
    active: 'Сейчас',
    requestId: 'ID запроса',
    httpStatus: 'HTTP',
    provider: 'OpenAI',
    code: 'Код',
    stages: {
      session: 'Сессия пользователя',
      request: 'Отправка в /api/chach',
      runtime: 'Запуск функции Vercel',
      validation: 'Проверка запроса',
      authentication: 'Авторизация на сервере',
      configuration: 'Проверка OPENAI_API_KEY',
      rate_limit: 'Проверка лимитов',
      openai: 'Запрос к OpenAI',
      response: 'Разбор ответа',
    },
  },
  mbtiTitle: 'Тест психотипа MBTI',
  mbtiSubtitle: '40 вопросов по четырём шкалам. Это профориентационный ориентир, а не психологическая диагностика.',
  mbtiStrengths: 'Сильные стороны',
  mbtiFields: 'Подходящие сферы',
  careerTitle: 'Тест профориентации',
  careerSubtitle: '35 вопросов об интересах, ценностях и стиле работы. Ответы собираются в несколько карьерных треков.',
  careerResult: 'Ваш ведущий ориентир',
  careerResultAdvice: 'Изучите программы в этой сфере, поговорите с практиками и соберите 2–3 проекта для портфолио.',
  profilePortfolioTitle: 'Профиль и портфолио',
  addFiles: 'Добавить дипломы, сертификаты, грамоты или проекты',
  files: 'Файлы',
  generateCv: 'Сгенерировать и скачать CV (PDF)',
  resultSaved: 'Результат сохранён',
  yourResult: 'Ваш результат',
  resultAdvice: 'Используйте результат как ориентир для развития и выбора проектов, а не как ограничение для профессии.',
  returnToAccount: 'Вернуться в кабинет',
  questionProgress: (current, total) => `Вопрос ${current} из ${total}`,
  back: 'Назад',
  showResult: 'Посмотреть результат',
  nextQuestion: 'Дальше',
  careerFallback: 'Исследование направлений',
  portfolioFields: { experience: 'Опыт', skills: 'Навыки', achievements: 'Достижения', volunteering: 'Волонтёрство', hobbies: 'Хобби' },
  passwordRules: [
    { label: 'Не менее 8 символов', error: 'Пароль должен содержать минимум 8 символов.' },
    { label: 'Заглавная латинская буква', error: 'Добавьте в пароль заглавную латинскую букву.' },
    { label: 'Строчная латинская буква', error: 'Добавьте в пароль строчную латинскую букву.' },
    { label: 'Цифра', error: 'Добавьте в пароль цифру.' },
    { label: 'Специальный символ (!, @, #…)', error: 'Добавьте в пароль специальный символ, например !, @ или #.' },
    { label: 'Без пробелов', error: 'Пароль не должен содержать пробелы.' },
  ],
  tour: [
    ['Добро пожаловать в TYSU.AI', 'Я Chach. Здесь мы превратим цели поступления в понятный маршрут.'],
    ['Анкета и рекомендации', 'Заполните профиль — сервис рассчитает подходящие университеты и стипендии.'],
    ['Ваш личный кабинет', 'Пройдите тесты, добавьте достижения и спросите меня об учёбе в любой момент.'],
  ],
  careerTracks: { it: 'IT и аналитика', social: 'Социальная сфера', creative: 'Креативные индустрии', finance: 'Финансы и бизнес', management: 'Управление и предпринимательство' },
  mbtiInfo: {
    ENTP: { title: 'Новатор', strengths: 'любознательность, аргументация, гибкость', fields: 'предпринимательство, product management, IT' },
    INFJ: { title: 'Советник', strengths: 'эмпатия, системное мышление, смысл', fields: 'психология, образование, международные отношения' },
    ISTJ: { title: 'Организатор', strengths: 'надёжность, внимание к деталям, дисциплина', fields: 'инженерия, финансы, право' },
    ESFP: { title: 'Энтузиаст', strengths: 'коммуникация, энергия, практичность', fields: 'медиа, маркетинг, мероприятия' },
    INTJ: { title: 'Стратег', strengths: 'анализ, самостоятельность, системное мышление', fields: 'инженерия, аналитика, исследования, IT' },
    ENFP: { title: 'Вдохновитель', strengths: 'креативность, коммуникация, эмпатия', fields: 'маркетинг, образование, HR, медиа' },
    ESTJ: { title: 'Организатор', strengths: 'дисциплина, управление, ответственность', fields: 'менеджмент, финансы, право, логистика' },
    ISFJ: { title: 'Хранитель', strengths: 'внимательность, поддержка, надёжность', fields: 'медицина, образование, HR' },
    INFP: { title: 'Медиатор', strengths: 'ценности, воображение, эмпатия', fields: 'психология, дизайн, литература' },
    ENFJ: { title: 'Наставник', strengths: 'лидерство, эмпатия, коммуникация', fields: 'образование, HR, международные отношения' },
    ENTJ: { title: 'Командир', strengths: 'стратегия, решения, организация', fields: 'предпринимательство, консалтинг, управление' },
    ISTP: { title: 'Мастер', strengths: 'практичность, спокойствие, диагностика', fields: 'инженерия, разработка, технологии' },
    ISFP: { title: 'Художник', strengths: 'эстетика, гибкость, наблюдательность', fields: 'дизайн, медиа, социальные проекты' },
    INTP: { title: 'Исследователь', strengths: 'логика, любознательность, концепции', fields: 'наука, программирование, аналитика' },
    ESTP: { title: 'Деятель', strengths: 'адаптивность, смелость, переговоры', fields: 'продажи, стартапы, мероприятия' },
    ESFJ: { title: 'Дипломат', strengths: 'забота, координация, коммуникация', fields: 'HR, образование, сервис' },
  },
  mbtiQuestions: [
    ['После сложного дня я восстанавливаюсь', ['в компании людей', 'в тишине']], ['На новом мероприятии я', ['легко знакомлюсь первым', 'сначала наблюдаю']], ['Мне легче', ['обсуждать мысли вслух', 'сначала обдумать мысли']], ['Меня заряжает', ['широкий круг общения', 'небольшой близкий круг']], ['В командной работе я', ['часто беру слово', 'подключаюсь по делу']], ['Свободный вечер я охотнее проведу', ['с друзьями', 'один']], ['Новостями я', ['быстро делюсь с окружающими', 'делюсь с немногими']], ['Новые люди', ['дают мне энергию', 'быстро утомляют меня']], ['В группе мне', ['комфортно быть заметным', 'комфортнее работать незаметно']], ['Я', ['думаю, чтобы говорить', 'говорю после того, как подумал']],
    ['Я больше доверяю', ['проверенным фактам', 'возможностям и предчувствию']], ['В задаче сначала вижу', ['детали', 'общую картину']], ['Мне интереснее', ['практический пример', 'новая идея']], ['Я предпочитаю', ['понятную инструкцию', 'искать свой способ']], ['Будущее представляю', ['через конкретный план', 'через варианты']], ['Мне легче запомнить', ['то, что видел', 'смысл и связи']], ['Я ценю', ['реалистичность', 'оригинальность']], ['Мне нравится', ['улучшать работающую систему', 'придумывать новую систему']], ['Я чаще опираюсь на', ['опыт', 'воображение']], ['Мне понятнее', ['конкретная польза', 'большая концепция']],
    ['Решение должно быть прежде всего', ['логичным', 'учитывающим людей']], ['В споре я ищу', ['объективную правду', 'взаимопонимание']], ['Обратную связь я даю', ['прямо', 'бережно']], ['Справедливость для меня — это', ['одинаковые правила', 'учёт ситуации каждого']], ['Меня убеждают', ['аргументы', 'ценности и намерения']], ['В работе я', ['отделяю чувства от решения', 'учитываю атмосферу команды']], ['Я чаще замечаю', ['слабые места идеи', 'сильные стороны людей']], ['Мне', ['комфортно критиковать проект', 'важно не задеть человека']], ['Я выбираю', ['эффективность', 'гармонию']], ['В сложном разговоре я', ['остаюсь рациональным', 'сопереживаю']],
    ['Мне спокойнее', ['с чётким планом', 'с возможностью менять план']], ['Я люблю', ['закрывать задачи заранее', 'работать в последнем рывке']], ['На столе мне помогает', ['порядок', 'творческий беспорядок']], ['Отпуск лучше', ['заранее распланировать', 'решать по ходу']], ['Я', ['быстро принимаю окончательные решения', 'оставляю варианты открытыми']], ['Меня мотивирует', ['список дел', 'свобода от списка дел']], ['Я предпочитаю', ['дедлайны и структуру', 'гибкий ритм']], ['Я', ['сначала завершаю одно дело', 'легко переключаюсь между делами']], ['Неопределённость меня', ['напрягает', 'вдохновляет']], ['Мне нравится', ['предсказуемый график', 'спонтанность']],
  ],
  careerPrompts: ['Мне нравится разбираться, как устроена техника', 'Я люблю объяснять и поддерживать людей', 'Мне интересно придумывать визуальный стиль', 'Мне нравится считать бюджет и искать выгоду', 'Я люблю организовывать людей и процессы', 'Мне нравится анализировать данные', 'Мне важно видеть пользу своей работы для общества', 'Я люблю писать, снимать или создавать контент', 'Мне интересно, как развивается бизнес', 'Я готов брать ответственность за команду', 'Я предпочитаю точные задачи с понятным результатом', 'Мне нравится слушать людей и находить решение вместе', 'Я получаю удовольствие от творческих экспериментов', 'Мне важна финансовая независимость', 'Мне подходит активная и быстро меняющаяся среда', 'Я хочу создавать цифровые продукты', 'Мне близки обучение, медицина или социальные проекты', 'Мне интересно рассказывать истории и убеждать аудиторию', 'Я хочу понимать рынки и инвестиции', 'Мне нравится вести проект от идеи до результата', 'Мне нравится работать с логикой и системами', 'Я хочу делать жизнь людей удобнее', 'Мне важна возможность выражать себя', 'Я ценю стабильность и карьерный рост', 'Мне нравится договариваться и распределять задачи', 'Я легко осваиваю новые программы', 'Мне важно быть полезным другим', 'Я замечаю красоту, стиль и детали', 'Я хочу принимать взвешенные решения о деньгах', 'Я люблю запускать инициативы', 'Моя сильная сторона — внимательность к деталям', 'Моя сильная сторона — эмпатия', 'Моя сильная сторона — воображение', 'Моя сильная сторона — аналитика', 'Моя сильная сторона — лидерство'],
  pdf: { nickname: 'Никнейм', age: 'Возраст', experience: 'ОПЫТ', skills: 'НАВЫКИ', achievements: 'ДОСТИЖЕНИЯ', volunteering: 'ВОЛОНТЁРСТВО', hobbies: 'ХОББИ', attachments: 'ПРИЛОЖЕНИЯ', notSpecified: 'Не указано', noFiles: 'Нет файлов' },
};

const kk: AccountContent = {
  ...ru,
  close: 'Жабу',
  loginTitle: 'Кабинетке кіру',
  loginDescription: 'Өз маршрутыңызбен кез келген құрылғыдан жұмысты жалғастырыңыз.',
  password: 'Құпиясөз',
  signIn: 'Кіру',
  noAccount: 'Аккаунт жоқ па? Жасау',
  accountArea: 'Жеке кабинет',
  workspaceTitle: 'Сіздің жұмыс кеңістігіңіз',
  workspaceDescription: 'Мұнда Chach көмекшісі, кеңейтілген тесттер және оқуға түсу портфолиосы бір жерде жинақталған.',
  overview: 'Шолу',
  thinkingStyle: 'Ойлау стилі',
  careerGuidance: 'Кәсіптік бағдар',
  portfolio: 'Портфолио',
  askChach: 'Chach-тан сұрау',
  askChachDescription: 'ЖОО талаптарын, емтихандарды немесе түсу стратегиясын талқылау.',
  thinkingDescription: 'Қалай оқып, топта жұмыс істейтініңіз туралы 40 сұрақ.',
  careerDescription: 'Қызығушылықтар, міндеттер және жұмыс ортасы туралы 35 сұрақ.',
  portfolioDescription: 'Жетістіктерді, жобаларды және CV нобайын жинаңыз.',
  resultPrefix: 'Нәтиже',
  createProfile: 'TYSU.AI профилін жасау',
  createProfileDescription: 'Оқуға түсу маршрутыңызды бастаңыз.',
  lastName: 'Тегі',
  firstName: 'Аты',
  middleName: 'Әкесінің аты',
  nickname: 'Лақап ат',
  age: 'Жасы',
  emailExample: 'Email (мысалы, name@gmail.com)',
  passwordPlaceholder: 'Құпиясөз: 8+ таңба',
  confirmPassword: 'Құпиясөзді растаңыз',
  passwordRequirementsTitle: 'Құпиясөзде болуы керек:',
  passwordBrowserNote: 'Тіркелгеннен кейін кіру бірден орындалады; құпиясөз браузерде сақталмайды.',
  privacyBefore: 'Мен оқып шықтым және қабылдаймын:',
  privacyPolicy: 'Құпиялылық саясаты',
  privacyAfter: 'Келісім құжат нұсқасымен және қабылдау уақытымен бірге тіркеледі.',
  createProfileButton: 'Профиль жасау',
  acceptPrivacyError: 'Аккаунт жасау үшін Құпиялылық саясатын қабылдау қажет.',
  publicDataError: 'Қазақстанда дербес деректерді ашық өңдеу әлі бапталмаған. Сервис операторына хабарласыңыз.',
  emailProviderError: 'Қолдау көрсетілетін провайдердің поштасын енгізіңіз: Gmail, Mail.ru, Yandex, Outlook, iCloud, Proton немесе Zoho.',
  passwordMismatchError: 'Құпиясөздер сәйкес келмейді.',
  registerUnavailableError: 'Тіркелу уақытша қолжетімсіз: қорғалған дерекқорға қосылым бапталмаған.',
  emailConfirmationError: 'Тіркелу Supabase баптауларында email растауын күтуде. Бірден кіру үшін Confirm Email параметрін өшіріңіз.',
  createAccountError: 'Аккаунт жасау мүмкін болмады.',
  databaseUnavailableError: 'Дерекқорға қосылым әлі бапталмаған.',
  loginError: 'Кіру мүмкін болмады.',
  tourLabel: 'CHACH-ПЕН ТАНЫСУ',
  skipTour: 'Таныстыруды өткізіп жіберу',
  start: 'Бастау',
  next: 'Келесі',
  chatRole: 'Білім беру кеңесшісі',
  chatGreeting: 'Сәлем! Мен Chach-пын — оқу, университеттер және оқуға түсу мәселелерін түсінуге көмектесемін. Неден бастаймыз?',
  typing: 'Chach жазып жатыр…',
  chatPlaceholder: 'Оқу немесе оқуға түсу туралы сұраңыз',
  serverUnavailable: 'Сервермен байланысу мүмкін болмады',
  aiBusy: 'AI сервисі уақытша қолжетімсіз — бірнеше секундтан кейін қайталап көріңіз.',
  chachFailed: 'Chach әзірге жауап бермеді',
  chachTrace: {
    title: 'Сұрау диагностикасы',
    running: 'Орындалуда',
    complete: 'Дайын',
    failed: 'Қате',
    pending: 'Күтуде',
    active: 'Қазір',
    requestId: 'Сұрау ID',
    httpStatus: 'HTTP',
    provider: 'OpenAI',
    code: 'Код',
    stages: {
      session: 'Пайдаланушы сессиясы',
      request: '/api/chach сұрауын жіберу',
      runtime: 'Vercel функциясын іске қосу',
      validation: 'Сұрауды тексеру',
      authentication: 'Сервердегі авторизация',
      configuration: 'OPENAI_API_KEY тексеру',
      rate_limit: 'Лимиттерді тексеру',
      openai: 'OpenAI-ға сұрау',
      response: 'Жауапты өңдеу',
    },
  },
  mbtiTitle: 'MBTI психотип тесті',
  mbtiSubtitle: 'Төрт шкала бойынша 40 сұрақ. Бұл психологиялық диагноз емес, кәсіптік бағдарға арналған нұсқау.',
  mbtiStrengths: 'Күшті жақтары',
  mbtiFields: 'Сәйкес салалар',
  careerTitle: 'Кәсіптік бағдар тесті',
  careerSubtitle: 'Қызығушылықтар, құндылықтар және жұмыс стилі туралы 35 сұрақ. Жауаптар бірнеше мансап бағытына біріктіріледі.',
  careerResult: 'Сіздің негізгі бағытыңыз',
  careerResultAdvice: 'Осы саладағы бағдарламаларды зерттеп, мамандармен сөйлесіп, портфолиоға 2–3 жоба жинаңыз.',
  profilePortfolioTitle: 'Профиль және портфолио',
  addFiles: 'Дипломдар, сертификаттар, грамоталар немесе жобалар қосу',
  files: 'Файлдар',
  generateCv: 'CV жасап, жүктеп алу (PDF)',
  resultSaved: 'Нәтиже сақталды',
  yourResult: 'Сіздің нәтижеңіз',
  resultAdvice: 'Нәтижені мамандыққа шектеу ретінде емес, даму мен жоба таңдауға арналған бағыт ретінде пайдаланыңыз.',
  returnToAccount: 'Кабинетке оралу',
  questionProgress: (current, total) => `${total} сұрақтың ${current}-сұрағы`,
  back: 'Артқа',
  showResult: 'Нәтижені көру',
  nextQuestion: 'Келесі',
  careerFallback: 'Бағыттарды зерттеу',
  portfolioFields: { experience: 'Тәжірибе', skills: 'Дағдылар', achievements: 'Жетістіктер', volunteering: 'Еріктілік', hobbies: 'Хобби' },
  passwordRules: [
    { label: 'Кемінде 8 таңба', error: 'Құпиясөз кемінде 8 таңбадан тұруы керек.' },
    { label: 'Латын әліпбиінің бас әрпі', error: 'Құпиясөзге латын әліпбиінің бас әрпін қосыңыз.' },
    { label: 'Латын әліпбиінің кіші әрпі', error: 'Құпиясөзге латын әліпбиінің кіші әрпін қосыңыз.' },
    { label: 'Сан', error: 'Құпиясөзге сан қосыңыз.' },
    { label: 'Арнайы таңба (!, @, #…)', error: 'Құпиясөзге !, @ немесе # сияқты арнайы таңба қосыңыз.' },
    { label: 'Бос орынсыз', error: 'Құпиясөзде бос орын болмауы керек.' },
  ],
  tour: [
    ['TYSU.AI-ға қош келдіңіз', 'Мен Chach-пын. Мұнда оқуға түсу мақсаттарын түсінікті маршрутқа айналдырамыз.'],
    ['Сауалнама және ұсыныстар', 'Профильді толтырыңыз — сервис лайықты университеттер мен шәкіртақыларды есептейді.'],
    ['Сіздің жеке кабинетіңіз', 'Тесттерден өтіп, жетістіктерді қосыңыз және кез келген уақытта оқу туралы сұраңыз.'],
  ],
  careerTracks: { it: 'IT және аналитика', social: 'Әлеуметтік сала', creative: 'Креативті индустриялар', finance: 'Қаржы және бизнес', management: 'Басқару және кәсіпкерлік' },
  mbtiInfo: {
    ENTP: { title: 'Жаңашыл', strengths: 'білуге құштарлық, дәлелдеу, икемділік', fields: 'кәсіпкерлік, өнімді басқару, IT' },
    INFJ: { title: 'Кеңесші', strengths: 'эмпатия, жүйелі ойлау, мағына', fields: 'психология, білім беру, халықаралық қатынастар' },
    ISTJ: { title: 'Ұйымдастырушы', strengths: 'сенімділік, ұқыптылық, тәртіп', fields: 'инженерия, қаржы, құқық' },
    ESFP: { title: 'Энтузиаст', strengths: 'қарым-қатынас, қуат, практикалық ойлау', fields: 'медиа, маркетинг, іс-шаралар' },
    INTJ: { title: 'Стратег', strengths: 'талдау, дербестік, жүйелі ойлау', fields: 'инженерия, аналитика, зерттеу, IT' },
    ENFP: { title: 'Шабыттандырушы', strengths: 'шығармашылық, қарым-қатынас, эмпатия', fields: 'маркетинг, білім беру, HR, медиа' },
    ESTJ: { title: 'Ұйымдастырушы', strengths: 'тәртіп, басқару, жауапкершілік', fields: 'менеджмент, қаржы, құқық, логистика' },
    ISFJ: { title: 'Қамқоршы', strengths: 'ұқыптылық, қолдау, сенімділік', fields: 'медицина, білім беру, HR' },
    INFP: { title: 'Делдал', strengths: 'құндылықтар, қиял, эмпатия', fields: 'психология, дизайн, әдебиет' },
    ENFJ: { title: 'Тәлімгер', strengths: 'көшбасшылық, эмпатия, қарым-қатынас', fields: 'білім беру, HR, халықаралық қатынастар' },
    ENTJ: { title: 'Басқарушы', strengths: 'стратегия, шешім қабылдау, ұйымдастыру', fields: 'кәсіпкерлік, консалтинг, басқару' },
    ISTP: { title: 'Шебер', strengths: 'практикалық ойлау, сабыр, диагностика', fields: 'инженерия, әзірлеу, технологиялар' },
    ISFP: { title: 'Суретші', strengths: 'эстетика, икемділік, байқағыштық', fields: 'дизайн, медиа, әлеуметтік жобалар' },
    INTP: { title: 'Зерттеуші', strengths: 'логика, білуге құштарлық, тұжырымдамалар', fields: 'ғылым, бағдарламалау, аналитика' },
    ESTP: { title: 'Іскер', strengths: 'бейімделу, батылдық, келіссөз', fields: 'сату, стартаптар, іс-шаралар' },
    ESFJ: { title: 'Дипломат', strengths: 'қамқорлық, үйлестіру, қарым-қатынас', fields: 'HR, білім беру, сервис' },
  },
  mbtiQuestions: [
    ['Қиын күннен кейін мен күш жинаймын', ['адамдар ортасында', 'тыныштықта']], ['Жаңа іс-шарада мен', ['бірінші болып оңай танысамын', 'алдымен бақылаймын']], ['Маған оңайырақ', ['ойымды дауыстап талқылау', 'алдымен ой елегінен өткізу']], ['Маған қуат береді', ['кең қарым-қатынас ортасы', 'шағын жақын орта']], ['Топтық жұмыста мен', ['жиі сөз бастаймын', 'қажет кезде қосыламын']], ['Бос кешті өткізгенді ұнатамын', ['достарыммен', 'жалғыз']], ['Жаңалықтарды мен', ['айналадағылармен тез бөлісемін', 'аз адаммен бөлісемін']], ['Жаңа адамдар', ['маған қуат береді', 'мені тез шаршатады']], ['Топта маған', ['көзге түсу ыңғайлы', 'көзге түспей жұмыс істеу ыңғайлы']], ['Мен', ['сөйлей отырып ойланамын', 'ойланып алып сөйлеймін']],
    ['Мен көбірек сенемін', ['тексерілген деректерге', 'мүмкіндіктер мен ішкі сезімге']], ['Тапсырмада алдымен көремін', ['бөлшектерді', 'жалпы көріністі']], ['Маған қызығырақ', ['практикалық мысал', 'жаңа идея']], ['Мен таңдаймын', ['түсінікті нұсқаулықты', 'өз жолымды іздеуді']], ['Болашақты елестетемін', ['нақты жоспар арқылы', 'түрлі нұсқалар арқылы']], ['Маған есте сақтау оңай', ['көргенімді', 'мағына мен байланыстарды']], ['Мен бағалаймын', ['шынайылықты', 'бірегейлікті']], ['Маған ұнайды', ['жұмыс істейтін жүйені жақсарту', 'жаңа жүйе ойлап табу']], ['Мен жиі сүйенемін', ['тәжірибеге', 'қиялға']], ['Маған түсініктірек', ['нақты пайда', 'ауқымды тұжырымдама']],
    ['Шешім ең алдымен болуы керек', ['логикалық', 'адамдарды ескеретін']], ['Дауда мен іздеймін', ['объективті шындықты', 'өзара түсіністікті']], ['Кері байланысты беремін', ['тікелей', 'сақтықпен']], ['Мен үшін әділдік —', ['бәріне бірдей ереже', 'әркімнің жағдайын ескеру']], ['Мені сендіреді', ['дәлелдер', 'құндылықтар мен ниеттер']], ['Жұмыста мен', ['сезімді шешімнен бөлемін', 'топтың ахуалын ескеремін']], ['Мен жиірек байқаймын', ['идеяның әлсіз тұстарын', 'адамдардың күшті жақтарын']], ['Маған', ['жобаны сынау ыңғайлы', 'адамды ренжітпеу маңызды']], ['Мен таңдаймын', ['тиімділікті', 'үйлесімділікті']], ['Күрделі әңгімеде мен', ['ұтымды ойлауды сақтаймын', 'жанашырлық танытамын']],
    ['Маған тынышырақ', ['нақты жоспар болғанда', 'жоспарды өзгерту мүмкін болғанда']], ['Мен ұнатамын', ['тапсырманы алдын ала аяқтауды', 'соңғы сәтте қарқынды жұмыс істеуді']], ['Жұмыс үстелінде маған көмектеседі', ['тәртіп', 'шығармашылық ретсіздік']], ['Демалысты жақсысы', ['алдын ала жоспарлау', 'жол-жөнекей шешу']], ['Мен', ['соңғы шешімді тез қабылдаймын', 'нұсқаларды ашық қалдырамын']], ['Мені ынталандырады', ['істер тізімі', 'тізімнен еркіндік']], ['Мен таңдаймын', ['мерзімдер мен құрылымды', 'икемді ырғақты']], ['Мен', ['алдымен бір істі аяқтаймын', 'істер арасында оңай ауысамын']], ['Белгісіздік мені', ['алаңдатады', 'шабыттандырады']], ['Маған ұнайды', ['болжамды кесте', 'тосындық']],
  ],
  careerPrompts: ['Техниканың қалай жұмыс істейтінін түсінген ұнайды', 'Адамдарға түсіндіріп, қолдау көрсеткенді ұнатамын', 'Визуалды стиль ойлап табу маған қызық', 'Бюджет есептеп, тиімді жол іздеген ұнайды', 'Адамдар мен үдерістерді ұйымдастырғанды ұнатамын', 'Деректерді талдаған ұнайды', 'Жұмысымның қоғамға пайдасын көргім келеді', 'Жазуды, түсіруді немесе контент жасауды ұнатамын', 'Бизнестің қалай дамитыны маған қызық', 'Топ үшін жауапкершілік алуға дайынмын', 'Нәтижесі түсінікті нақты тапсырмаларды таңдаймын', 'Адамдарды тыңдап, шешімді бірге тапқан ұнайды', 'Шығармашылық тәжірибелер маған қуаныш береді', 'Қаржылық тәуелсіздік мен үшін маңызды', 'Белсенді әрі тез өзгеретін орта маған сай', 'Цифрлық өнімдер жасағым келеді', 'Білім беру, медицина немесе әлеуметтік жобалар маған жақын', 'Оқиға айтып, аудиторияны сендірген қызық', 'Нарықтар мен инвестицияларды түсінгім келеді', 'Жобаны идеядан нәтижеге дейін жүргізген ұнайды', 'Логика және жүйелермен жұмыс істеген ұнайды', 'Адамдардың өмірін ыңғайлы еткім келеді', 'Өзімді білдіру мүмкіндігі мен үшін маңызды', 'Тұрақтылық пен мансаптық өсуді бағалаймын', 'Келісіп, міндеттерді бөлген ұнайды', 'Жаңа бағдарламаларды оңай меңгеремін', 'Басқаларға пайдалы болу мен үшін маңызды', 'Әсемдік, стиль және бөлшектерді байқаймын', 'Ақша туралы салмақты шешім қабылдағым келеді', 'Бастамаларды іске қосқан ұнайды', 'Күшті тұсым — бөлшектерге ұқыптылық', 'Күшті тұсым — эмпатия', 'Күшті тұсым — қиял', 'Күшті тұсым — талдау', 'Күшті тұсым — көшбасшылық'],
  pdf: { nickname: 'Лақап ат', age: 'Жасы', experience: 'ТӘЖІРИБЕ', skills: 'ДАҒДЫЛАР', achievements: 'ЖЕТІСТІКТЕР', volunteering: 'ЕРІКТІЛІК', hobbies: 'ХОББИ', attachments: 'ҚОСЫМШАЛАР', notSpecified: 'Көрсетілмеген', noFiles: 'Файлдар жоқ' },
};

const en: AccountContent = {
  ...ru,
  close: 'Close',
  loginTitle: 'Sign in to your account',
  loginDescription: 'Continue working on your admission route from any device.',
  password: 'Password',
  signIn: 'Sign in',
  noAccount: 'No account? Create one',
  accountArea: 'Account',
  workspaceTitle: 'Your workspace',
  workspaceDescription: 'Chach, extended assessments, and your admissions portfolio are collected here in one focused workspace.',
  overview: 'Overview',
  thinkingStyle: 'Thinking style',
  careerGuidance: 'Career guidance',
  portfolio: 'Portfolio',
  askChach: 'Ask Chach',
  askChachDescription: 'Review university requirements, exams, or your admissions strategy.',
  thinkingDescription: '40 questions about how you learn and work with a team.',
  careerDescription: '35 questions about your interests, tasks, and preferred work environment.',
  portfolioDescription: 'Collect achievements, projects, and a CV draft.',
  resultPrefix: 'Result',
  createProfile: 'Create a TYSU.AI profile',
  createProfileDescription: 'Start building your admissions route.',
  lastName: 'Last name',
  firstName: 'First name',
  middleName: 'Middle name',
  nickname: 'Nickname',
  age: 'Age',
  emailExample: 'Email (for example, name@gmail.com)',
  passwordPlaceholder: 'Password: 8+ characters',
  confirmPassword: 'Confirm password',
  passwordRequirementsTitle: 'Your password must include:',
  passwordBrowserNote: 'You will be signed in immediately after registration; your password is not stored in the browser.',
  privacyBefore: 'I have read and accept the',
  privacyPolicy: 'Privacy Policy',
  privacyAfter: 'Consent is recorded with the document version and acceptance time.',
  createProfileButton: 'Create profile',
  acceptPrivacyError: 'Accept the Privacy Policy to create an account.',
  publicDataError: 'Public personal-data processing has not yet been configured for Kazakhstan. Contact the service operator.',
  emailProviderError: 'Use an email from a supported provider: Gmail, Mail.ru, Yandex, Outlook, iCloud, Proton, or Zoho.',
  passwordMismatchError: 'Passwords do not match.',
  registerUnavailableError: 'Registration is temporarily unavailable because the secure database connection has not been configured.',
  emailConfirmationError: 'Registration is waiting for email confirmation in Supabase. Disable Confirm Email to sign users in immediately.',
  createAccountError: 'Could not create the account.',
  databaseUnavailableError: 'The database connection has not been configured yet.',
  loginError: 'Could not sign in.',
  tourLabel: 'MEET CHACH',
  skipTour: 'Skip tour',
  start: 'Start',
  next: 'Next',
  chatRole: 'Education advisor',
  chatGreeting: 'Hi! I’m Chach — I can help with studying, universities, and admissions. Where should we begin?',
  typing: 'Chach is typing…',
  chatPlaceholder: 'Ask about studying or admissions',
  serverUnavailable: 'Could not reach the server',
  aiBusy: 'The AI service is temporarily unavailable — try again in a few seconds.',
  chachFailed: 'Chach could not answer yet',
  chachTrace: {
    title: 'Request diagnostics',
    running: 'In progress',
    complete: 'Done',
    failed: 'Failed',
    pending: 'Waiting',
    active: 'Now',
    requestId: 'Request ID',
    httpStatus: 'HTTP',
    provider: 'OpenAI',
    code: 'Code',
    stages: {
      session: 'User session',
      request: 'Send to /api/chach',
      runtime: 'Start Vercel function',
      validation: 'Validate request',
      authentication: 'Server authorization',
      configuration: 'Check OPENAI_API_KEY',
      rate_limit: 'Check limits',
      openai: 'Request to OpenAI',
      response: 'Parse response',
    },
  },
  mbtiTitle: 'MBTI personality-style assessment',
  mbtiSubtitle: '40 questions across four scales. This is a career-guidance aid, not a psychological diagnosis.',
  mbtiStrengths: 'Strengths',
  mbtiFields: 'Suitable fields',
  careerTitle: 'Career guidance assessment',
  careerSubtitle: '35 questions about interests, values, and work style. Your answers are grouped into several career tracks.',
  careerResult: 'Your leading direction',
  careerResultAdvice: 'Explore programs in this field, speak with practitioners, and build 2–3 portfolio projects.',
  profilePortfolioTitle: 'Profile and portfolio',
  addFiles: 'Add diplomas, certificates, awards, or projects',
  files: 'Files',
  generateCv: 'Generate and download CV (PDF)',
  resultSaved: 'Result saved',
  yourResult: 'Your result',
  resultAdvice: 'Use this result as a guide for growth and project choices, not as a limit on your career.',
  returnToAccount: 'Return to account',
  questionProgress: (current, total) => `Question ${current} of ${total}`,
  back: 'Back',
  showResult: 'View result',
  nextQuestion: 'Next',
  careerFallback: 'Explore career fields',
  portfolioFields: { experience: 'Experience', skills: 'Skills', achievements: 'Achievements', volunteering: 'Volunteering', hobbies: 'Hobbies' },
  passwordRules: [
    { label: 'At least 8 characters', error: 'Password must contain at least 8 characters.' },
    { label: 'Uppercase Latin letter', error: 'Add an uppercase Latin letter.' },
    { label: 'Lowercase Latin letter', error: 'Add a lowercase Latin letter.' },
    { label: 'Number', error: 'Add a number.' },
    { label: 'Special character (!, @, #…)', error: 'Add a special character such as !, @, or #.' },
    { label: 'No spaces', error: 'Password must not contain spaces.' },
  ],
  tour: [
    ['Welcome to TYSU.AI', 'I am Chach. Here, we turn your admissions goals into a clear route.'],
    ['Profile and recommendations', 'Complete your profile and the service will calculate suitable universities and scholarships.'],
    ['Your account', 'Take assessments, add achievements, and ask me about studying at any time.'],
  ],
  careerTracks: { it: 'IT and analytics', social: 'Social impact', creative: 'Creative industries', finance: 'Finance and business', management: 'Management and entrepreneurship' },
  mbtiInfo: {
    ENTP: { title: 'Innovator', strengths: 'curiosity, argumentation, flexibility', fields: 'entrepreneurship, product management, IT' },
    INFJ: { title: 'Advisor', strengths: 'empathy, systems thinking, purpose', fields: 'psychology, education, international relations' },
    ISTJ: { title: 'Organizer', strengths: 'reliability, attention to detail, discipline', fields: 'engineering, finance, law' },
    ESFP: { title: 'Enthusiast', strengths: 'communication, energy, practicality', fields: 'media, marketing, events' },
    INTJ: { title: 'Strategist', strengths: 'analysis, independence, systems thinking', fields: 'engineering, analytics, research, IT' },
    ENFP: { title: 'Inspirer', strengths: 'creativity, communication, empathy', fields: 'marketing, education, HR, media' },
    ESTJ: { title: 'Organizer', strengths: 'discipline, management, responsibility', fields: 'management, finance, law, logistics' },
    ISFJ: { title: 'Protector', strengths: 'attention, support, reliability', fields: 'medicine, education, HR' },
    INFP: { title: 'Mediator', strengths: 'values, imagination, empathy', fields: 'psychology, design, literature' },
    ENFJ: { title: 'Mentor', strengths: 'leadership, empathy, communication', fields: 'education, HR, international relations' },
    ENTJ: { title: 'Commander', strengths: 'strategy, decision-making, organization', fields: 'entrepreneurship, consulting, management' },
    ISTP: { title: 'Craftsperson', strengths: 'practicality, composure, diagnosis', fields: 'engineering, development, technology' },
    ISFP: { title: 'Artist', strengths: 'aesthetics, flexibility, observation', fields: 'design, media, social projects' },
    INTP: { title: 'Researcher', strengths: 'logic, curiosity, concepts', fields: 'science, programming, analytics' },
    ESTP: { title: 'Entrepreneur', strengths: 'adaptability, courage, negotiation', fields: 'sales, startups, events' },
    ESFJ: { title: 'Diplomat', strengths: 'care, coordination, communication', fields: 'HR, education, service' },
  },
  mbtiQuestions: [
    ['After a difficult day, I recharge', ['around other people', 'in quiet solitude']], ['At a new event, I', ['introduce myself easily', 'observe first']], ['It is easier for me to', ['talk ideas through out loud', 'think ideas through first']], ['I gain energy from', ['a broad social circle', 'a small close circle']], ['In team projects, I', ['often speak up', 'join in when needed']], ['I would rather spend a free evening', ['with friends', 'alone']], ['When I have news, I', ['share it quickly', 'tell only a few people']], ['New people', ['give me energy', 'tire me quickly']], ['In a group, I am', ['comfortable being visible', 'more comfortable working quietly']], ['I', ['think by speaking', 'speak after thinking']],
    ['I trust', ['proven facts', 'possibilities and intuition']], ['In a task, I first see', ['the details', 'the big picture']], ['I am more interested in', ['a practical example', 'a new idea']], ['I prefer', ['clear instructions', 'finding my own approach']], ['I imagine the future through', ['a concrete plan', 'multiple possibilities']], ['I remember', ['what I have seen', 'meaning and connections']], ['I value', ['realism', 'originality']], ['I enjoy', ['improving a working system', 'inventing a new system']], ['I rely more on', ['experience', 'imagination']], ['I understand better', ['a concrete benefit', 'a broad concept']],
    ['A decision should first be', ['logical', 'considerate of people']], ['In a disagreement, I seek', ['objective truth', 'mutual understanding']], ['I give feedback', ['directly', 'gently']], ['Fairness means', ['the same rules for everyone', 'considering each person’s situation']], ['I am persuaded by', ['arguments', 'values and intentions']], ['At work, I', ['separate feelings from decisions', 'consider the team atmosphere']], ['I notice', ['weak points in an idea', 'strengths in people']], ['I am', ['comfortable criticizing a project', 'careful not to hurt a person']], ['I choose', ['efficiency', 'harmony']], ['In a difficult conversation, I', ['stay rational', 'respond with empathy']],
    ['I feel calmer', ['with a clear plan', 'when I can change the plan']], ['I prefer to', ['finish tasks early', 'work in a final sprint']], ['At my desk, I work better with', ['order', 'creative disorder']], ['A vacation is better', ['planned in advance', 'decided along the way']], ['I', ['make final decisions quickly', 'keep options open']], ['I am motivated by', ['a task list', 'freedom from a task list']], ['I prefer', ['deadlines and structure', 'a flexible rhythm']], ['I', ['finish one task first', 'switch easily between tasks']], ['Uncertainty', ['makes me tense', 'inspires me']], ['I enjoy', ['a predictable schedule', 'spontaneity']],
  ],
  careerPrompts: ['I enjoy understanding how technology works', 'I like explaining things and supporting people', 'I am interested in creating a visual style', 'I like budgeting and looking for value', 'I enjoy organizing people and processes', 'I like analyzing data', 'I want to see how my work benefits society', 'I enjoy writing, filming, or creating content', 'I am interested in how businesses grow', 'I am ready to take responsibility for a team', 'I prefer precise tasks with a clear outcome', 'I like listening to people and finding a solution together', 'I enjoy creative experiments', 'Financial independence matters to me', 'An active, fast-changing environment suits me', 'I want to create digital products', 'Education, medicine, or social projects appeal to me', 'I enjoy telling stories and persuading an audience', 'I want to understand markets and investments', 'I like leading a project from idea to outcome', 'I enjoy working with logic and systems', 'I want to make people’s lives easier', 'The ability to express myself matters to me', 'I value stability and career growth', 'I like negotiating and assigning tasks', 'I learn new software quickly', 'Being useful to others matters to me', 'I notice beauty, style, and details', 'I want to make informed decisions about money', 'I enjoy launching initiatives', 'My strength is attention to detail', 'My strength is empathy', 'My strength is imagination', 'My strength is analysis', 'My strength is leadership'],
  pdf: { nickname: 'Nickname', age: 'Age', experience: 'EXPERIENCE', skills: 'SKILLS', achievements: 'ACHIEVEMENTS', volunteering: 'VOLUNTEERING', hobbies: 'HOBBIES', attachments: 'ATTACHMENTS', notSpecified: 'Not specified', noFiles: 'No files' },
};

export const accountContent = { ru, kk, en } satisfies Record<AppLanguage, AccountContent>;
