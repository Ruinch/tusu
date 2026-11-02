import React, { useEffect, useState } from 'react';
import {
  Cloud,
  ExternalLink,
  HardDrive,
  MessageCircle,
  ShieldCheck,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useLanguage, type AppLanguage } from '../../context/LanguageContext';
import { PRIVACY_POLICY_VERSION } from '../../config/privacy';
import { useModalAccessibility } from '../../hooks/useModalAccessibility';
import { loadPrivacyConsentOperator, type PrivacyConsentOperator } from '../../lib/privacyConsent';

const serviceName = 'TYSU';
const privacyEmail = import.meta.env.VITE_TYSU_PRIVACY_EMAIL?.trim();
const kzResidencyConfirmed = import.meta.env.VITE_TYSU_PERSONAL_DATA_RESIDENCY === 'KZ';
const supportTelegramUrl = 'https://t.me/Chach_ruina';
const supabasePrivacyUrl = 'https://supabase.com/privacy';
const openAiDataControlsUrl = 'https://developers.openai.com/api/docs/guides/your-data';

type DetailItem = readonly [title: string, text: string];
type ProviderItem = {
  name: string;
  purpose: string;
  data: string;
  note: string;
  href?: string;
  linkLabel?: string;
};
type SectionCopy = {
  title: string;
  intro?: string;
  items?: readonly DetailItem[];
  bullets?: readonly string[];
  note?: string;
};
type PolicyCopy = {
  close: string;
  label: string;
  title: string;
  consentLabel: string;
  consentTitle: string;
  effectiveDate: string;
  intro: (version: string, date: string) => string;
  consentIntro: (version: string, date: string) => string;
  warningTitle: string;
  warning: string;
  cards: readonly [DetailItem, DetailItem, DetailItem, DetailItem];
  operatorTitle: string;
  operatorIntro: string;
  operatorLabels: readonly [name: string, id: string, contact: string];
  consentIdentityTitle: string;
  loadingIdentity: string;
  unavailableIdentity: string;
  pending: string;
  supportLead: string;
  supportNote: string;
  sectionsBeforeProviders: readonly SectionCopy[];
  providersTitle: string;
  providersIntro: string;
  providers: readonly ProviderItem[];
  crossBorder: string;
  residencyConfirmed: string;
  residencyPending: string;
  noSale: string;
  sectionsAfterProviders: readonly [SectionCopy, SectionCopy, SectionCopy, SectionCopy];
  rightsTitle: string;
  rights: readonly string[];
  requestText: string;
  responseTerms: string;
  lawTitle: string;
  lawText: string;
  lawLabel: string;
  rulesLabel: string;
  lawUrl: string;
  rulesUrl: string;
  understood: string;
};

const POLICY_COPY = {
  ru: {
    close: 'Закрыть политику конфиденциальности',
    label: 'TYSU · PRIVACY',
    title: 'Политика конфиденциальности и обработки данных',
    consentLabel: 'TYSU · СОГЛАСИЕ',
    consentTitle: 'Согласие на сбор и обработку персональных данных',
    effectiveDate: '28 сентября 2026 года',
    intro: (version, date) => `Без юридического тумана: что остаётся на вашем устройстве, что попадает в облако и что вы отправляете AI‑сервисам. Версия ${version}, действует с ${date}.`,
    consentIntro: (version, date) => `Условия для создания аккаунта: состав данных, цели, сроки, обработчики и трансграничная передача. Версия ${version}, действует с ${date}.`,
    warningTitle: 'Публичный запуск ещё не готов',
    warning: 'Не заполнены все реквизиты оператора или не подтверждено размещение основной базы в Казахстане. Поэтому регистрация новых аккаунтов в публичной версии заблокирована.',
    cards: [
      ['Локально по умолчанию', 'Анкета, тесты, портфолио и настройки сначала хранятся в браузере.'],
      ['Облако для синхронизации', 'При входе маршрут и прогресс сохраняются в Supabase для восстановления на другом устройстве.'],
      ['AI - для выбранной функции', 'Chach получает ограниченный контекст маршрута; текст CV или эссе уходит только по вашей команде. Atlas передаёт вопрос и открытые материалы; публичные фото могут передаваться для визуальной проверки.'],
      ['Без продажи и рекламы', 'Мы не продаём данные, не передаём их рекламным сетям и не используем аналитические cookies.'],
    ],
    operatorTitle: '1. Кто отвечает за данные',
    operatorIntro: 'Оператор TYSU определяет цели и способы обработки персональных данных.',
    operatorLabels: ['Сервис / оператор', 'БИН/ИИН оператора', 'Запросы по данным'],
    consentIdentityTitle: 'Реквизиты оператора',
    loadingIdentity: 'Загружаем реквизиты…',
    unavailableIdentity: 'Реквизиты временно недоступны',
    pending: 'будет указано до публичного запуска',
    supportLead: 'Техническая поддержка · @Chach_ruina.',
    supportNote: 'Не отправляйте в Telegram паспорта, ИИН, пароли или запросы на удаление - для этого используйте email оператора.',
    sectionsBeforeProviders: [
      {
        title: '2. Какие данные мы обрабатываем',
        intro: 'Состав данных зависит от того, какие функции вы используете.',
        items: [
          ['Аккаунт и согласие', 'Имя, фамилия, отчество (если указано), никнейм, возраст, email, версия и время согласия. Пароль передаётся в Supabase Auth и не записывается TYSU в браузер или базу маршрутов.'],
          ['Маршрут поступления', 'Уровень образования, год, направления, GPA, баллы IELTS/SAT/ЕНТ/TOEFL/Duolingo, предметы, олимпиады, проекты, заявленные спортивные и музыкальные достижения, бюджет, страны, заметки, выполненные задачи и идентификаторы сравниваемых университетов.'],
          ['По желанию', 'Итоги тестов, текст портфолио, черновик мотивационного письма и названия выбранных файлов. Содержимое файлов не читается и не загружается; текст передаётся AI только после нажатия кнопки анализа.'],
          ['Chach и TYSU Atlas', 'До 12 последних сообщений Chach, язык, ограниченный контекст маршрута, текст явно запрошенного AI‑анализа и псевдонимный ID. Для Atlas - название вуза, ROR ID, вопрос, фрагменты открытых источников, заголовки и описания материалов, а при визуальной проверке - копии публичных кандидатных фото кампуса.'],
          ['Технические', 'Язык, тема, токены сессии, ID запроса и ошибки. Хостинг и внешние сервисы могут обрабатывать IP‑адрес, браузер, время и заголовки запроса.'],
        ],
        note: 'Не вводите в TYSU ИИН, паспорта, банковские реквизиты, пароли, медицинские или чужие персональные данные.',
      },
      {
        title: '3. Зачем это нужно',
        bullets: [
          'Создать аккаунт, поддерживать вход и синхронизировать маршрут.',
          'Рассчитать на устройстве рекомендации, риски и дорожную карту.',
          'Сформировать CV и календарь без загрузки файлов на сервер.',
          'Ответить через Chach, объяснить диагностику, по вашей команде разобрать текст CV или мотивационного письма, а также ответить по источникам Atlas и проверить сцену на открытом фото.',
          'Защищать сервис, исправлять ошибки и отвечать на обращения.',
        ],
        note: 'Правовое основание - ваше согласие при регистрации. Отдельные операции выполняются только по вашему запросу; в прямо предусмотренных законом случаях обработка может продолжаться без согласия. Согласие действует до достижения целей или отзыва. Данные не публикуются. Рекомендации - ориентир, а не диагноз или гарантия поступления.',
      },
      {
        title: '4. Где данные находятся',
        items: [
          ['На устройстве', 'Профиль, этап маршрута, задачи, локальная копия аккаунта, портфолио, тесты, тема, язык, согласие и сессия хранятся в localStorage.'],
          ['В Supabase', 'Email, аутентификация, отображаемое имя, согласие, маршрут и задачи. Портфолио и файлы в текущей версии туда не отправляются.'],
          ['Временно', 'История Chach и результаты AI‑разбора живут в памяти страницы до перезагрузки. TYSU не создаёт свой серверный архив этих текстов.'],
        ],
      },
    ],
    providersTitle: '5. Кому мы передаём данные',
    providersIntro: 'Только сервисам, без которых не работает выбранная вами функция.',
    providers: [
      { name: 'Supabase', purpose: 'Аккаунт и синхронизация', data: 'Email и пароль для аутентификации, ID, имя, согласие, маршрут и прогресс. Supabase Auth хранит пароль в виде защищённого хэша; TYSU его не сохраняет.', note: 'Доступ к строкам ограничен аккаунтом.', href: supabasePrivacyUrl, linkLabel: 'Правила Supabase' },
      { name: 'OpenAI API', purpose: 'Chach и AI‑функции TYSU Atlas', data: 'Для Chach: последние сообщения, язык, академический профиль, диагностика, рекомендации, roadmap, результаты тестов, псевдонимный safety ID и текст CV или письма, если вы сами запустили анализ. Для Atlas: ваш вопрос, фрагменты источников, заголовки и описания материалов, а для необязательной визуальной проверки - копии публичных кандидатных фото кампуса. Профиль поступающего и данные аккаунта в Atlas AI не передаются.', note: 'Все AI‑запросы используют фиксированную модель gpt-6-luna с отключённым рассуждением (none) и store: false; по умолчанию они не идут на обучение. Защитные журналы OpenAI могут хранить текстовое и графическое содержимое до 30 дней.', href: openAiDataControlsUrl, linkLabel: 'Обработка API‑данных OpenAI' },
      { name: 'Vercel и серверные платформы', purpose: 'Передача запросов Chach и TYSU Atlas', data: 'Для Chach - сессионный токен, язык, до 12 сообщений и ограниченный контекст маршрута; для TYSU Atlas - поисковый текст, ROR ID и вопрос. Также обрабатываются IP‑адрес и заголовки.', note: 'Токен нужен для проверки входа и не передаётся OpenAI. Конкретная платформа зависит от конфигурации оператора.' },
      { name: 'TYSU Atlas и открытые источники', purpose: 'Поиск и проверка сведений о кампусах', data: 'Поисковый текст, ROR ID и вопрос; профиль поступающего в модуль поиска кампусов не передаётся.', note: 'Ответ доступен из кэша до 6 часов. Вопрос попадает в URL и может дольше сохраняться в технических журналах хостинга. Не включайте личные данные.' },
      { name: 'Хостинг, CDN, Google Fonts и внешние изображения', purpose: 'Доставка сайта, шрифтов и медиаматериалов', data: 'IP‑адрес, URL ресурса, заголовки, время, браузер и диагностические записи.', note: 'При открытии сайта браузер напрямую обращается к Google Fonts, а при просмотре кампуса - к хосту изображения. Сроки журналов задают провайдеры.' },
    ],
    crossBorder: 'Зарубежные AI‑ и инфраструктурные сервисы могут обрабатывать данные за пределами Казахстана. Устанавливая отметку при регистрации, вы явно соглашаетесь на описанные сбор, обработку, передачу получателям и трансграничную передачу данных в объёме, нужном для выбранной функции.',
    residencyConfirmed: 'Для этой сборки оператор подтвердил регион основной базы в Казахстане. Трансграничная передача в описанные выше сервисы при этом сохраняется.',
    residencyPending: 'Размещение основной базы в Казахстане не подтверждено; до подтверждения новые аккаунты в публичной версии не создаются.',
    noSale: 'Мы не продаём и не сдаём в аренду данные, не строим рекламные профили и не передаём данные рекламным сетям.',
    sectionsAfterProviders: [
      {
        title: '6. Сроки хранения',
        items: [
          ['Браузер', 'До сброса маршрута, очистки данных сайта или удаления с устройства.'],
          ['Аккаунт', 'До удаления аккаунта, отзыва согласия или прекращения цели. Автоматического срока удаления неактивного аккаунта сейчас нет.'],
          ['AI‑запросы', 'Текст Chach и его ответы - до перезагрузки страницы в интерфейсе; текстовое и графическое содержимое AI‑запроса - до 30 дней в защитных журналах OpenAI при стандартных настройках.'],
          ['«Кампусы» и журналы', 'Ответ доступен из кэша до 6 часов. Вопрос также попадает в URL и может храниться в технических журналах в течение срока, установленного хостингом. Закон может требовать более долгого хранения.'],
        ],
      },
      {
        title: '8. Безопасность',
        bullets: ['HTTPS и Supabase Auth с хэшированием паролей.', 'Доступ аккаунта только к своим строкам базы.', 'Ограничения размера, частоты и длительности Chach‑запросов.', 'Нет загрузки файлов портфолио и серверного архива Chach.'],
        note: 'Абсолютную безопасность гарантировать нельзя. Используйте уникальный пароль и не передавайте секреты или оригиналы документов.',
      },
      {
        title: '9. Несовершеннолетние',
        intro: 'Сервис создан для абитуриентов, среди которых есть несовершеннолетние. Если по закону вы не можете сами дать действительное согласие, покажите политику родителю или опекуну и не создавайте аккаунт без их участия и согласия.',
      },
      {
        title: '10. Изменения политики',
        intro: 'Мы обновляем версию и дату в начале документа. Если существенно изменятся цели, данные, получатели или трансграничная передача, попросим новое согласие.',
      },
    ],
    rightsTitle: '7. Ваши права',
    rights: [
      'узнать о наличии, составе, целях, источниках, способах и сроках обработки;',
      'получить доступ, исправить данные, потребовать блокирования или удаления;',
      'отозвать согласие и прекратить будущую обработку, если закон не требует иного;',
      'обратиться в уполномоченный орган или суд.',
    ],
    requestText: 'Напишите оператору с email аккаунта, укажите суть запроса. Мы можем попросить подтвердить владение аккаунтом. Сброс очищает браузер, но не удаляет облачный аккаунт.',
    responseTerms: 'Сведения предоставляются либо мотивированный отказ направляется в течение 3 рабочих дней, если закон не установил иной срок. После отзыва согласия обработка прекращается либо направляется мотивированный отказ в течение 15 рабочих дней.',
    lawTitle: '11. Применимое право',
    lawText: 'Для пользователей в Казахстане политика применяется с учётом Закона РК «О персональных данных и их защите», правил сбора и обработки и других применимых норм.',
    lawLabel: 'Закон в ИПС «Әділет»',
    rulesLabel: 'Правила сбора и обработки',
    lawUrl: 'https://adilet.zan.kz/rus/docs/Z1300000094',
    rulesUrl: 'https://adilet.zan.kz/rus/docs/V2000021498',
    understood: 'Понятно',
  },
  kk: {
    close: 'Құпиялылық және деректерді өңдеу саясатын жабу',
    label: 'TYSU · ҚҰПИЯЛЫЛЫҚ',
    title: 'Құпиялылық және деректерді өңдеу саясаты',
    consentLabel: 'TYSU · КЕЛІСІМ',
    consentTitle: 'Дербес деректерді жинауға және өңдеуге келісім',
    effectiveDate: '2026 жылғы 28 қыркүйек',
    intro: (version, date) => `Қарапайым тілмен: қандай ақпарат құрылғыңызда қалады, бұлтқа не түседі және AI сервистеріне нені өзіңіз жібересіз. ${version} нұсқасы. Күшіне ену күні: ${date}.`,
    consentIntro: (version, date) => `Аккаунт жасау шарттары: деректер құрамы, мақсаттар, мерзімдер, өңдеушілер және трансшекаралық беру. ${version} нұсқасы, ${date} бастап қолданылады.`,
    warningTitle: 'Жария іске қосуға әлі дайын емес',
    warning: 'Оператордың барлық деректемелері толтырылмаған немесе негізгі деректер базасының Қазақстанда орналасуы расталмаған. Сондықтан жария нұсқада жаңа аккаунттарды тіркеу бұғатталған.',
    cards: [
      ['Әдепкіде - құрылғыда', 'Сауалнама, тесттер, портфолио және баптаулар алдымен браузерде сақталады.'],
      ['Синхрондауға арналған бұлт', 'Аккаунтқа кіргенде бағыт пен ілгерілеу басқа құрылғыда қалпына келтіру үшін Supabase-те сақталады.'],
      ['AI - таңдалған функция үшін', 'Chach бағыттың шектеулі контекстін алады; CV немесе эссе мәтіні тек сіздің пәрменіңізбен жіберіледі. Atlas сұрақ пен ашық материалдарды береді; жария суреттер визуалды тексеру үшін жіберілуі мүмкін.'],
      ['Деректер сатылмайды', 'Біз деректерді сатпаймыз, жарнама желілеріне бермейміз және аналитикалық cookies қолданбаймыз.'],
    ],
    operatorTitle: '1. Деректерге кім жауап береді',
    operatorIntro: 'TYSU операторы дербес деректерді жинау және өңдеу мақсаттары мен тәсілдерін айқындайды.',
    operatorLabels: ['Сервис / оператор', 'Оператордың БСН/ЖСН-і', 'Деректер жөніндегі сұраулар'],
    consentIdentityTitle: 'Оператор деректемелері',
    loadingIdentity: 'Деректемелер жүктелуде…',
    unavailableIdentity: 'Деректемелер уақытша қолжетімсіз',
    pending: 'жария іске қосылғанға дейін көрсетіледі',
    supportLead: 'Техникалық қолдау · @Chach_ruina.',
    supportNote: 'Telegram арқылы паспорт, ЖСН, пароль немесе жою туралы сұрау жібермеңіз - ол үшін оператордың email-ін пайдаланыңыз.',
    sectionsBeforeProviders: [
      {
        title: '2. Қандай деректерді өңдейміз',
        intro: 'Деректер құрамы сіз қолданатын функцияларға байланысты.',
        items: [
          ['Аккаунт және келісім', 'Аты, тегі, әкесінің аты (көрсетілсе), никнейм, жас, email, келісімнің нұсқасы мен уақыты. Пароль Supabase Auth-қа беріледі және TYSU оны браузерге немесе бағыттар базасына жазбайды.'],
          ['Оқуға түсу бағыты', 'Білім деңгейі, жыл, бағыттар, GPA, IELTS/SAT/ҰБТ/TOEFL/Duolingo балдары, пәндер, олимпиадалар, жобалар, көрсетілген спорттық және музыкалық жетістіктер, бюджет, елдер, жазбалар, орындалған тапсырмалар және салыстырылатын ЖОО идентификаторлары.'],
          ['Қалауыңыз бойынша', 'Тест нәтижелері, портфолио мәтіні, мотивациялық хат жобасы және таңдалған файлдардың атаулары. Файл мазмұны оқылмайды және жүктелмейді; мәтін AI-ға тек талдау батырмасын басқаннан кейін беріледі.'],
          ['Chach және TYSU Atlas', 'Chach-тағы соңғы 12 хабарламаға дейін, тіл, бағыттың шектеулі контексті, нақты сұралған AI талдауының мәтіні және псевдонимделген идентификатор. Atlas үшін - ЖОО атауы, ROR ID, сұрақ, ашық дереккөз үзінділері, материалдардың тақырыптары мен сипаттамалары, ал визуалды тексеру кезінде кампустың жария кандидат суреттерінің көшірмелері.'],
          ['Техникалық деректер', 'Тіл, интерфейс тақырыбы, сессия токендері, сұрау ID-сі және қателер. Хостинг пен сыртқы сервистер IP-мекенжайды, браузерді, уақытты және сұрау тақырыптарын өңдеуі мүмкін.'],
        ],
        note: 'TYSU-ға ЖСН, паспорт, банк деректемелері, пароль, медициналық немесе басқа адамның дербес деректерін енгізбеңіз.',
      },
      {
        title: '3. Деректер не үшін керек',
        bullets: [
          'Аккаунт құру, кіруді қолдау және бағытты синхрондау.',
          'Құрылғыда ұсынымдар, тәуекелдер және жол картасын есептеу.',
          'Файлдарды серверге жүктемей CV және күнтізбе жасау.',
          'Chach арқылы жауап беру, диагностиканы түсіндіру, сіздің пәрменіңізбен CV немесе мотивациялық хат мәтінін талдау, сондай-ақ Atlas дереккөздері бойынша жауап беру және ашық суреттегі көріністі тексеру.',
          'Сервисті қорғау, қателерді түзету және өтініштерге жауап беру.',
        ],
        note: 'Құқықтық негіз - тіркелу кезіндегі келісіміңіз. Жекелеген операциялар тек сіздің сұрауыңыз бойынша орындалады; заңда тікелей көзделген жағдайларда өңдеу келісімсіз жалғасуы мүмкін. Келісім мақсаттарға жеткенге немесе кері қайтарып алынғанға дейін қолданылады. Деректер жария етілмейді. Ұсынымдар - бағдар, диагноз немесе оқуға түсу кепілдігі емес.',
      },
      {
        title: '4. Деректер қайда орналасады',
        items: [
          ['Құрылғыда', 'Профиль, бағыт кезеңі, тапсырмалар, аккаунттың жергілікті көшірмесі, портфолио, тесттер, интерфейс тақырыбы, тіл, келісім және сессия localStorage-та сақталады.'],
          ['Supabase-те', 'Email, аутентификация, көрсетілетін ат, келісім, бағыт және тапсырмалар. Қазіргі нұсқада портфолио мен файлдар ол жаққа жіберілмейді.'],
          ['Уақытша', 'Chach тарихы мен AI талдау нәтижелері бет қайта жүктелгенге дейін жадыда болады. TYSU бұл мәтіндердің жеке серверлік мұрағатын құрмайды.'],
        ],
      },
    ],
    providersTitle: '5. Деректерді кімге береміз',
    providersIntro: 'Тек сіз таңдаған функцияның жұмысына қажет сервистерге.',
    providers: [
      { name: 'Supabase', purpose: 'Аккаунт және синхрондау', data: 'Аутентификацияға арналған email мен пароль, ID, ат, келісім, бағыт және ілгерілеу. Supabase Auth парольді қорғалған хэш түрінде сақтайды; TYSU оны сақтамайды.', note: 'Әр аккаунт дерекқордағы тек өз жазбаларына қол жеткізе алады.', href: supabasePrivacyUrl, linkLabel: 'Supabase құпиялылық саясаты' },
      { name: 'OpenAI API', purpose: 'Chach және TYSU Atlas AI функциялары', data: 'Chach үшін: соңғы хабарламалар, тіл, академиялық профиль, диагностика, ұсыныстар, roadmap, тест нәтижелері, псевдонимделген safety ID және талдауды өзіңіз іске қоссаңыз, CV немесе хат мәтіні. Atlas үшін: сұрағыңыз, дереккөз үзінділері, материалдардың тақырыптары мен сипаттамалары, ал қосымша визуалды тексеру үшін кампустың жария кандидат суреттерінің көшірмелері. Талапкер профилі мен аккаунт деректері Atlas AI-ға берілмейді.', note: 'Барлық AI сұраулары тұрақты gpt-6-luna моделін, өшірілген пайымдау деңгейін (none) және store: false параметрін қолданады; әдепкіде олар модельдерді оқытуға қолданылмайды. OpenAI қауіпсіздік журналдары мәтіндік және кескін мазмұнын 30 күнге дейін сақтауы мүмкін.', href: openAiDataControlsUrl, linkLabel: 'OpenAI API деректерін өңдеу' },
      { name: 'Vercel және серверлік платформалар', purpose: 'Chach және TYSU Atlas сұрауларын жеткізу', data: 'Chach үшін - сессия токені, тіл, 12 хабарламаға дейін және бағыттың шектеулі контексті; TYSU Atlas үшін - іздеу мәтіні, ROR ID және сұрақ. IP-мекенжай мен сұрау тақырыптары да өңделеді.', note: 'Токен кіруді тексеруге қажет және OpenAI-ға берілмейді. Нақты платформа оператор баптауларына байланысты.' },
      { name: 'TYSU Atlas және ашық дереккөздер', purpose: 'Кампус туралы мәліметті іздеу және тексеру', data: 'Іздеу мәтіні, ROR ID және сұрақ; талапкердің профилі кампус іздеу модуліне берілмейді.', note: 'Жауап кэштен 6 сағатқа дейін қолжетімді. Сұрақ URL-ға түседі және хостингтің техникалық журналдарында ұзағырақ сақталуы мүмкін. Дербес деректерді қоспаңыз.' },
      { name: 'Хостинг, CDN, Google Fonts және сыртқы суреттер', purpose: 'Сайтты, қаріптер мен медианы жеткізу', data: 'IP-мекенжай, ресурс URL-ы, сұрау тақырыптары, уақыт, браузер және диагностикалық жазбалар.', note: 'Сайт ашылғанда браузер Google Fonts-қа, ал кампус қаралғанда сурет хостына тікелей қосылады. Журнал мерзімдерін провайдерлер белгілейді.' },
    ],
    crossBorder: 'Шетелдік AI және инфрақұрылым сервистері деректерді Қазақстаннан тыс жерде өңдеуі мүмкін. Тіркелу кезінде белгі қою арқылы сіз таңдалған функцияға қажетті көлемде сипатталған жинауға, өңдеуге, алушыларға беруге және трансшекаралық беруге тікелей келісесіз.',
    residencyConfirmed: 'Оператор осы жинақ үшін негізгі деректер базасының Қазақстандағы өңірін растады. Жоғарыда сипатталған сервистерге трансшекаралық беру жалғасуы мүмкін.',
    residencyPending: 'Негізгі деректер базасының Қазақстанда орналасуы расталмаған; расталғанға дейін жария нұсқада жаңа аккаунттар құрылмайды.',
    noSale: 'Біз деректерді сатпаймыз немесе жалға бермейміз, жарнамалық профиль құрмаймыз және жарнама желілеріне бермейміз.',
    sectionsAfterProviders: [
      {
        title: '6. Сақтау мерзімдері',
        items: [
          ['Браузер', 'Бағытты бастапқы күйге қайтарғанға, сайт деректерін тазалағанға немесе құрылғыдан жойғанға дейін.'],
          ['Аккаунт', 'Аккаунт жойылғанға, келісім кері қайтарып алынғанға немесе мақсат тоқтағанға дейін. Қазір белсенді емес аккаунттарды автоматты жою мерзімі жоқ.'],
          ['AI сұраулары', 'Chach мәтіні мен жауаптары интерфейсте бет қайта жүктелгенге дейін; AI сұрауының мәтіндік және кескін мазмұны стандартты баптауларда OpenAI қауіпсіздік журналдарында 30 күнге дейін.'],
          ['«Кампустар» және журналдар', 'Жауап кэштен 6 сағатқа дейін қолжетімді. Сұрақ URL-ға да түседі және хостинг белгілеген мерзім бойы техникалық журналдарда сақталуы мүмкін. Заң ұзағырақ сақтауды талап етуі мүмкін.'],
        ],
      },
      {
        title: '8. Қауіпсіздік',
        bullets: ['HTTPS және парольдерді хэштейтін Supabase Auth.', 'Аккаунттың дерекқордағы тек өз жазбаларына қол жеткізуі.', 'Chach сұрауларының көлемін, жиілігін және ұзақтығын шектеу.', 'Портфолио файлдарын жүктемеу және Chach-тың серверлік мұрағатының болмауы.'],
        note: 'Толық қауіпсіздікке кепілдік беру мүмкін емес. Бірегей пароль қолданыңыз және құпияларды немесе құжаттардың түпнұсқаларын жібермеңіз.',
      },
      {
        title: '9. Кәмелетке толмағандар',
        intro: 'Сервис талапкерлерге арналған, олардың арасында кәмелетке толмағандар да бар. Егер заң бойынша өзіңіз жарамды келісім бере алмасаңыз, саясатты ата-анаңызға немесе қамқоршыңызға көрсетіп, олардың қатысуы мен келісімінсіз аккаунт құрмаңыз.',
      },
      {
        title: '10. Саясаттағы өзгерістер',
        intro: 'Құжаттың басындағы нұсқа мен күнді жаңартамыз. Мақсаттар, деректер, алушылар немесе трансшекаралық беру елеулі өзгерсе, жаңа келісім сұраймыз.',
      },
    ],
    rightsTitle: '7. Сіздің құқықтарыңыз',
    rights: [
      'деректердің бар-жоғын, құрамын, мақсаттарын, көздерін, өңдеу тәсілдері мен мерзімдерін білу;',
      'өз деректеріңізге қол жеткізу, оларды түзету, бұғаттау немесе жоюды талап ету;',
      'заң өзгеше талап етпесе, келісімді кері қайтарып алып, болашақ өңдеуді тоқтату;',
      'уәкілетті органға немесе сотқа жүгіну.',
    ],
    requestText: 'Аккаунттың email-інен операторға жазып, сұрау мәнін көрсетіңіз. Аккаунтқа иелік ететініңізді растауды сұрауымыз мүмкін. Бағытты нөлдеу браузердегі деректерді тазартады, бірақ бұлттағы аккаунтты жоймайды.',
    responseTerms: 'Заңда өзге мерзім көзделмесе, ақпарат беріледі немесе дәлелді бас тарту 3 жұмыс күні ішінде жіберіледі. Келісім кері қайтарып алынғаннан кейін өңдеу тоқтатылады не 15 жұмыс күні ішінде дәлелді бас тарту жіберіледі.',
    lawTitle: '11. Қолданылатын құқық',
    lawText: 'Қазақстандағы пайдаланушылар үшін саясат ҚР «Дербес деректер және оларды қорғау туралы» Заңы, деректерді жинау және өңдеу қағидалары және басқа қолданылатын нормалар ескеріле отырып қолданылады.',
    lawLabel: '«Әділет» жүйесіндегі заң',
    rulesLabel: 'Жинау және өңдеу қағидалары',
    lawUrl: 'https://adilet.zan.kz/kaz/docs/Z1300000094',
    rulesUrl: 'https://adilet.zan.kz/kaz/docs/V2000021498',
    understood: 'Түсінікті',
  },
  en: {
    close: 'Close the privacy and data processing policy',
    label: 'TYSU · PRIVACY',
    title: 'Privacy and Data Processing Policy',
    consentLabel: 'TYSU · CONSENT',
    consentTitle: 'Consent to Personal-Data Collection and Processing',
    effectiveDate: '28 September 2026',
    intro: (version, date) => `No legal fog: what stays on your device, what goes to the cloud, and what you send to AI services. Version ${version}, effective ${date}.`,
    consentIntro: (version, date) => `Account-creation terms: data categories, purposes, periods, processors and cross-border transfers. Version ${version}, effective ${date}.`,
    warningTitle: 'Not ready for public launch yet',
    warning: 'The operator details are incomplete or primary database residency in Kazakhstan has not been confirmed. New account registration is therefore blocked in the public version.',
    cards: [
      ['Local by default', 'Your questionnaire, tests, portfolio and settings are first stored in the browser.'],
      ['Cloud for sync', 'When you sign in, your route and progress are stored in Supabase so they can be restored on another device.'],
      ['AI for the feature you choose', 'Chach receives a bounded route context; CV or essay text is sent only when you request a review. Atlas sends your question and public-source material; public candidate images may be sent for visual checking.'],
      ['No sale or advertising', 'We do not sell data, share it with ad networks or use analytics cookies.'],
    ],
    operatorTitle: '1. Who is responsible for the data',
    operatorIntro: 'The TYSU operator determines the purposes and methods of personal-data processing.',
    operatorLabels: ['Service / operator', 'Operator business/personal ID', 'Data requests'],
    consentIdentityTitle: 'Operator particulars',
    loadingIdentity: 'Loading operator details…',
    unavailableIdentity: 'Operator details are temporarily unavailable',
    pending: 'will be provided before public launch',
    supportLead: 'Technical support · @Chach_ruina.',
    supportNote: 'Do not send passports, national ID numbers, passwords or deletion requests through Telegram; use the operator email instead.',
    sectionsBeforeProviders: [
      {
        title: '2. Data we process',
        intro: 'The data depends on the features you use.',
        items: [
          ['Account and consent', 'First and last name, middle name if provided, nickname, age, email, and the consent version and time. Your password goes to Supabase Auth and is not written by TYSU to the browser or route database.'],
          ['Admissions route', 'Education level, year, fields, GPA, IELTS/SAT/UNT/TOEFL/Duolingo scores, subjects, competitions, projects, reported sports and music achievements, budget, countries, notes, completed tasks and IDs of compared universities.'],
          ['Optional', 'Test results, portfolio text, a motivation-letter draft and the names of selected files. File contents are neither read nor uploaded; text is sent to AI only after you press the review button.'],
          ['Chach and TYSU Atlas', 'Up to the 12 most recent Chach messages, language, a bounded route context, text explicitly submitted for AI review and a pseudonymous ID. For Atlas: university name, ROR ID, your question, public-source extracts, material titles and descriptions and, for visual checking, copies of public candidate campus images.'],
          ['Technical', 'Language, theme, session tokens, request IDs and errors. Hosting and external services may process your IP address, browser, time and request headers.'],
        ],
        note: 'Do not enter national ID numbers, passports, bank details, passwords, medical data or another person’s personal data into TYSU.',
      },
      {
        title: '3. Why we need it',
        bullets: [
          'Create an account, maintain sign-in and synchronise your route.',
          'Calculate recommendations, risks and your roadmap on your device.',
          'Generate a CV and calendar without uploading files to the server.',
          'Answer through Chach, explain diagnostics, review CV or motivation-letter text when you request it, answer from Atlas sources and check the scene in a public image.',
          'Protect the service, fix errors and respond to requests.',
        ],
        note: 'The legal basis is your registration consent. Individual operations run only when you request them; where the law expressly allows it, processing may continue without consent. Consent lasts until the purposes are achieved or you withdraw it. Data is not made public. Recommendations are guidance, not a diagnosis or an admission guarantee.',
      },
      {
        title: '4. Where data is held',
        items: [
          ['On your device', 'Your profile, route stage, tasks, local account copy, portfolio, tests, theme, language, consent and session are stored in localStorage.'],
          ['In Supabase', 'Email, authentication, display name, consent, route and tasks. The current version does not send your portfolio or files there.'],
          ['Temporarily', 'Chach history and AI-review results stay in page memory until reload. TYSU does not create its own server-side archive of these texts.'],
        ],
      },
    ],
    providersTitle: '5. Who receives data',
    providersIntro: 'Only services required for the feature you choose to use.',
    providers: [
      { name: 'Supabase', purpose: 'Account and synchronisation', data: 'Email and authentication password, ID, name, consent, route and progress. Supabase Auth stores the password as a protected hash; TYSU does not retain it.', note: 'Row access is restricted to the account owner.', href: supabasePrivacyUrl, linkLabel: 'Supabase privacy policy' },
      { name: 'OpenAI API', purpose: 'Chach and TYSU Atlas AI features', data: 'For Chach: recent messages, language, academic profile, diagnostics, recommendations, roadmap, test results, a pseudonymous safety ID and CV or letter text if you start a review. For Atlas: your question, source extracts, material titles and descriptions and, for the optional visual check, copies of public candidate campus images. Your admissions profile and account data are not sent to Atlas AI.', note: 'All AI requests use the fixed gpt-6-luna model with reasoning disabled (none) and store: false; they are not used to train models by default. OpenAI safety logs may retain text and image content for up to 30 days.', href: openAiDataControlsUrl, linkLabel: 'OpenAI API data controls' },
      { name: 'Vercel and server platforms', purpose: 'Relaying Chach and TYSU Atlas requests', data: 'For Chach: session token, language, up to 12 messages and a bounded route context; for TYSU Atlas: search text, ROR ID and question. IP address and headers are also processed.', note: 'The token verifies sign-in and is not sent to OpenAI. The exact platform depends on the operator configuration.' },
      { name: 'TYSU Atlas and open sources', purpose: 'Campus search and verification', data: 'Search text, ROR ID and your question; your admissions profile is not sent to the campus-search module.', note: 'The response is available from cache for up to 6 hours. The question appears in the URL and may remain longer in hosting logs. Do not include personal data.' },
      { name: 'Hosting, CDN, Google Fonts and external images', purpose: 'Delivering the site, fonts and media', data: 'IP address, resource URL, headers, time, browser and diagnostic records.', note: 'The browser contacts Google Fonts directly when the site opens and an image host when campus media is viewed. Providers set log-retention periods.' },
    ],
    crossBorder: 'Foreign AI and infrastructure services may process data outside Kazakhstan. By ticking the box at registration, you expressly consent to the described collection, processing, recipient disclosures and cross-border transfers to the extent required for the feature you choose.',
    residencyConfirmed: 'For this build, the operator has confirmed the Kazakhstan region of the primary database. The cross-border transfers to the services described above may still continue.',
    residencyPending: 'Primary database residency in Kazakhstan has not been confirmed; no new public-version accounts are created until it is.',
    noSale: 'We do not sell or rent data, build advertising profiles or share data with ad networks.',
    sectionsAfterProviders: [
      {
        title: '6. Retention',
        items: [
          ['Browser', 'Until you reset the route, clear site data or remove it from the device.'],
          ['Account', 'Until account deletion, consent withdrawal or the end of the purpose. There is currently no automatic deletion period for inactive accounts.'],
          ['AI requests', 'Chach text and its answers remain in the interface until page reload; text and image content in an AI request may remain in OpenAI safety logs for up to 30 days under standard settings.'],
          ['Campuses and logs', 'A response is available from cache for up to 6 hours. The question also appears in the URL and may remain in technical logs for the period set by the hosting provider. The law may require longer storage.'],
        ],
      },
      {
        title: '8. Security',
        bullets: ['HTTPS and Supabase Auth with password hashing.', 'Account access limited to its own database rows.', 'Size, rate and duration limits for Chach requests.', 'No portfolio-file upload and no TYSU server-side Chach archive.'],
        note: 'Absolute security cannot be guaranteed. Use a unique password and do not share secrets or original documents.',
      },
      {
        title: '9. Minors',
        intro: 'The service is for applicants, including minors. If the law does not allow you to provide valid consent yourself, show this policy to a parent or guardian and do not create an account without their involvement and consent.',
      },
      {
        title: '10. Policy changes',
        intro: 'We update the version and date at the top. If the purposes, data, recipients or cross-border transfers change materially, we will request new consent.',
      },
    ],
    rightsTitle: '7. Your rights',
    rights: [
      'learn whether data is processed and its scope, purposes, sources, methods and retention;',
      'obtain access or request correction, blocking or deletion;',
      'withdraw consent and stop future processing unless the law requires otherwise;',
      'contact the competent authority or a court.',
    ],
    requestText: 'Write to the operator from your account email and explain the request. We may ask you to confirm account ownership. Reset clears the browser but does not delete the cloud account.',
    responseTerms: 'Information is provided or a reasoned refusal is sent within 3 working days unless the law sets another period. After consent is withdrawn, processing stops or a reasoned refusal is sent within 15 working days.',
    lawTitle: '11. Applicable law',
    lawText: 'For users in Kazakhstan, this policy applies subject to Kazakhstan’s Law on Personal Data and its Protection, the collection and processing rules, and other applicable law.',
    lawLabel: 'Law in the Adilet system',
    rulesLabel: 'Collection and processing rules',
    lawUrl: 'https://adilet.zan.kz/eng/docs/Z1300000094',
    rulesUrl: 'https://adilet.zan.kz/eng/docs/V2000021498',
    understood: 'Understood',
  },
} satisfies Record<AppLanguage, PolicyCopy>;

const cardIcons: readonly [LucideIcon, LucideIcon, LucideIcon, LucideIcon] = [HardDrive, Cloud, MessageCircle, ShieldCheck];

function DetailList({ items }: { items: readonly DetailItem[] }) {
  return (
    <dl className="mt-3 space-y-3">
      {items.map(([title, text]) => (
        <div key={title} className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
          <dt className="font-semibold text-zinc-100">{title}</dt>
          <dd className="mt-1 text-zinc-400">{text}</dd>
        </div>
      ))}
    </dl>
  );
}

function PolicySection({ section }: { section: SectionCopy }) {
  return (
    <section>
      <h2 className="text-lg font-semibold text-white">{section.title}</h2>
      {section.intro && <p className="mt-2 text-zinc-300">{section.intro}</p>}
      {section.items && <DetailList items={section.items} />}
      {section.bullets && (
        <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-emerald-400">
          {section.bullets.map(item => <li key={item}>{item}</li>)}
        </ul>
      )}
      {section.note && <p className="mt-3 rounded-xl border border-zinc-800 bg-zinc-950/40 p-4 text-zinc-400">{section.note}</p>}
    </section>
  );
}

type PrivacyPolicyMode = 'notice' | 'consent';
type ConsentIdentityState = 'idle' | 'loading' | 'ready' | 'error';

function PolicyContent({
  language,
  mode,
  consentOperator,
  consentIdentityState,
  onClose,
}: {
  language: AppLanguage;
  mode: PrivacyPolicyMode;
  consentOperator: PrivacyConsentOperator | null;
  consentIdentityState: ConsentIdentityState;
  onClose: () => void;
}) {
  const copy = POLICY_COPY[language];
  const hasConsentIdentity = consentIdentityState === 'ready' && Boolean(consentOperator);
  const isLaunchReady = Boolean(
    privacyEmail
    && kzResidencyConfirmed
    && (mode === 'notice' || hasConsentIdentity),
  );
  const showLaunchWarning = !isLaunchReady && consentIdentityState !== 'loading';
  const operatorDisplay = mode === 'consent'
    ? consentOperator?.name || (consentIdentityState === 'loading' ? copy.loadingIdentity : copy.unavailableIdentity)
    : serviceName;
  const [retentionSection, ...postRightsSections] = copy.sectionsAfterProviders;

  return (
    <div
      className="tool-modal privacy-policy-modal mobile-modal-backdrop fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-policy-title"
      onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}
    >
      <article className="mobile-modal-panel mobile-modal-panel--fullscreen punch-modal-surface relative max-h-[92vh] w-full max-w-5xl overflow-y-auto overscroll-contain rounded-2xl border border-zinc-700 bg-[#101114] p-5 shadow-2xl sm:p-8">
        <div className="pointer-events-none sticky top-0 z-20 flex h-0 justify-end">
          <button
            type="button"
            onClick={onClose}
            className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-950/90 text-zinc-300 shadow-lg backdrop-blur transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            aria-label={copy.close}
            title={copy.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <header className="pr-12">
          <div className="flex items-center gap-2 text-xs font-sans normal-case tracking-normal text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
            {mode === 'consent' ? copy.consentLabel : copy.label}
          </div>
          <h1 id="privacy-policy-title" className="mt-3 max-w-4xl text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            {mode === 'consent' ? copy.consentTitle : copy.title}
          </h1>
          <p className="mt-3 max-w-4xl text-sm leading-relaxed text-zinc-400">
            {mode === 'consent'
              ? copy.consentIntro(PRIVACY_POLICY_VERSION, copy.effectiveDate)
              : copy.intro(PRIVACY_POLICY_VERSION, copy.effectiveDate)}
          </p>
        </header>

        {showLaunchWarning && (
          <aside className="mt-6 rounded-xl border border-amber-700/50 bg-amber-950/30 p-4 text-sm leading-relaxed text-amber-100" aria-label={copy.warningTitle}>
            <strong className="block font-semibold">{copy.warningTitle}</strong>
            <span className="mt-1 block">{copy.warning}</span>
          </aside>
        )}

        <div className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {copy.cards.map(([title, text], index) => {
            const Icon = cardIcons[index];
            return (
              <div key={title} className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-4">
                <Icon className="h-5 w-5 text-emerald-400" />
                <strong className="mt-3 block text-sm text-zinc-100">{title}</strong>
                <p className="mt-1 text-sm leading-relaxed text-zinc-400">{text}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-8 space-y-8 text-sm leading-relaxed text-zinc-300">
          <section>
            <h2 className="text-lg font-semibold text-white">{copy.operatorTitle}</h2>
            <p className="mt-2">{copy.operatorIntro}</p>
            {mode === 'consent' && (
              <p className="mt-3 text-xs font-semibold normal-case tracking-normal text-zinc-400">{copy.consentIdentityTitle}</p>
            )}
            <dl className={`mt-3 grid gap-3 sm:grid-cols-2 ${mode === 'consent' ? 'lg:grid-cols-3' : ''}`}>
              <div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
                <dt className="text-xs font-medium normal-case tracking-normal text-zinc-500">{copy.operatorLabels[0]}</dt>
                <dd className="mt-1 font-medium text-zinc-100">{operatorDisplay}</dd>
              </div>
              {mode === 'consent' && (
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
                  <dt className="text-xs font-medium normal-case tracking-normal text-zinc-500">{copy.operatorLabels[1]}</dt>
                  <dd className="mt-1 font-sans text-sm text-zinc-200">
                    {consentOperator?.id || (consentIdentityState === 'loading' ? copy.loadingIdentity : copy.unavailableIdentity)}
                  </dd>
                </div>
              )}
              <div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
                <dt className="text-xs font-medium normal-case tracking-normal text-zinc-500">{copy.operatorLabels[2]}</dt>
                <dd className="mt-1 font-medium text-zinc-100">
                  {privacyEmail
                    ? <a className="text-emerald-400 hover:text-emerald-300" href={`mailto:${privacyEmail}`}>{privacyEmail}</a>
                    : copy.pending}
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-zinc-400">
              <a className="text-emerald-400 hover:text-emerald-300" href={supportTelegramUrl} target="_blank" rel="noreferrer">{copy.supportLead}</a>{' '}
              {copy.supportNote}
            </p>
          </section>

          {copy.sectionsBeforeProviders.map(section => <PolicySection key={section.title} section={section} />)}

          <section>
            <h2 className="text-lg font-semibold text-white">{copy.providersTitle}</h2>
            <p className="mt-2">{copy.providersIntro}</p>
            <div className="mt-3 grid gap-3 lg:grid-cols-2">
              {copy.providers.map(provider => (
                <article key={provider.name} className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-semibold text-zinc-100">{provider.name}</h3>
                    <span className="text-xs text-emerald-400">{provider.purpose}</span>
                  </div>
                  <p className="mt-2 text-zinc-300">{provider.data}</p>
                  <p className="mt-2 text-xs text-zinc-400">{provider.note}</p>
                  {provider.href && provider.linkLabel && (
                    <a className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300" href={provider.href} target="_blank" rel="noreferrer">
                      {provider.linkLabel}<ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </article>
              ))}
            </div>
            <div className="mt-3 space-y-2 rounded-xl border border-emerald-800/50 bg-zinc-950/30 p-4">
              <p>{copy.crossBorder}</p>
              <p className="text-zinc-400">{kzResidencyConfirmed ? copy.residencyConfirmed : copy.residencyPending}</p>
              <p className="font-medium text-zinc-100">{copy.noSale}</p>
            </div>
          </section>

          <PolicySection section={retentionSection} />

          <section>
            <h2 className="text-lg font-semibold text-white">{copy.rightsTitle}</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-emerald-400">
              {copy.rights.map(right => <li key={right}>{right}</li>)}
            </ul>
            <p className="mt-3">{copy.requestText}</p>
            <p className="mt-3 rounded-xl border border-zinc-800 bg-zinc-950/40 p-4 text-zinc-400">{copy.responseTerms}</p>
          </section>

          {postRightsSections.map(section => <PolicySection key={section.title} section={section} />)}

          <section className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-4">
            <h2 className="text-lg font-semibold text-white">{copy.lawTitle}</h2>
            <p className="mt-2 text-zinc-400">{copy.lawText}</p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
              <a className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300" href={copy.lawUrl} target="_blank" rel="noreferrer">
                {copy.lawLabel}<ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300" href={copy.rulesUrl} target="_blank" rel="noreferrer">
                {copy.rulesLabel}<ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </section>
        </div>

        <footer className="mt-8 flex justify-end border-t border-zinc-800 pt-5">
          <button type="button" onClick={onClose} className="rounded-xl bg-zinc-100 px-5 py-3 text-sm font-semibold text-zinc-950 transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
            {copy.understood}
          </button>
        </footer>
      </article>
    </div>
  );
}

export const PrivacyPolicyModal: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<PrivacyPolicyMode>('notice');
  const [consentOperator, setConsentOperator] = useState<PrivacyConsentOperator | null>(null);
  const [consentIdentityState, setConsentIdentityState] = useState<ConsentIdentityState>('idle');
  const { language } = useLanguage();
  useModalAccessibility(isOpen, () => setIsOpen(false));

  useEffect(() => {
    const open = (event: Event) => {
      const requestedMode = (event as CustomEvent<{ mode?: unknown }>).detail?.mode;
      const nextMode = requestedMode === 'consent' ? 'consent' : 'notice';
      setMode(nextMode);
      setConsentOperator(null);
      setConsentIdentityState(nextMode === 'consent' ? 'loading' : 'idle');
      setIsOpen(true);
    };
    window.addEventListener('open-privacy-policy', open);
    return () => {
      window.removeEventListener('open-privacy-policy', open);
    };
  }, []);

  useEffect(() => {
    if (!isOpen || mode !== 'consent') return;

    const controller = new AbortController();
    loadPrivacyConsentOperator(controller.signal)
      .then(operator => {
        setConsentOperator(operator);
        setConsentIdentityState('ready');
      })
      .catch(error => {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        setConsentOperator(null);
        setConsentIdentityState('error');
      });

    return () => controller.abort();
  }, [isOpen, mode]);

  if (!isOpen) return null;
  return (
    <PolicyContent
      language={language}
      mode={mode}
      consentOperator={consentOperator}
      consentIdentityState={consentIdentityState}
      onClose={() => setIsOpen(false)}
    />
  );
};
