import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowUpRight, CheckCircle2, ChevronDown, ChevronRight, CircleAlert, EyeOff,
  ExternalLink, FileSearch, ImageOff, LoaderCircle, MapPin, MessageCircleQuestion,
  RefreshCw, Scale, Search, ShieldCheck, X
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { type AppLanguage, useLanguage } from '../../context/LanguageContext';
import { useModalAccessibility } from '../../hooks/useModalAccessibility';

type CampusInstitution = {
  ror_id: string;
  institution_id?: string;
  institution_kind?: 'university' | 'college';
  institution_type?: 'university' | 'college';
  name: string;
  city?: string;
  region?: string;
  country?: string;
  country_name?: string;
  official_domain?: string;
  official_website?: string;
  registry_url?: string;
  address?: string;
  specialties?: Array<{ code?: string; title?: string }>;
  match_kind?: 'exact' | 'best_wikidata' | 'name' | 'similar' | 'specialty';
  matched_alias?: string;
};

type CampusSearchResult = {
  items: CampusInstitution[];
  ambiguous: boolean;
  warning: boolean;
  total: number;
  hasMore: boolean;
};

type CampusAsset = {
  id: string;
  title?: string;
  thumbnail_url?: string;
  image_url?: string;
  source_url?: string;
  provider?: string;
  author?: string;
  creator_url?: string;
  license?: string;
  license_url?: string;
  license_verified?: boolean;
  attribution?: string;
  category?: string;
  status?: string;
  evidence_level?: string | number;
  uploaded_at?: string;
  captured_at?: string;
  reliability?: { level?: 'high' | 'medium' | 'low'; supporting?: number; disputed?: boolean };
  evidence?: Array<{ label?: string; title?: string; url?: string; kind?: string; detail?: string; supports?: boolean }>;
};

type CampusSourceSummary = {
  id: string;
  label: string;
  status: 'ok' | 'partial' | 'failed' | 'skipped';
  requests?: number;
  successful_requests?: number;
  failed_requests?: number;
  assets?: number;
};

type CampusProfile = {
  institution: CampusInstitution & Record<string, unknown>;
  assets: CampusAsset[];
  coverage?: Record<string, number>;
  category_status?: Record<string, string>;
  profile_status?: 'complete' | 'partial';
  incomplete_sources?: string[];
  warnings?: string[];
  timings?: Record<string, number>;
  candidate_count?: number;
  license_eligible_count?: number;
  duplicate_count?: number;
  provider_limit_count?: number;
  rejected_license_count?: number;
  unclassified_count?: number;
  rejected_by_vision?: Array<{ title?: string; source_url?: string; scene?: string }>;
  source_events?: Array<{ source?: string; provider?: string; count?: number; outcome?: string }>;
  source_summary?: CampusSourceSummary[];
  source_sites?: string[];
  query_count?: number;
  refresh_degraded?: boolean;
};

type CampusAnswer = {
  text: string;
  sources: Array<{ id?: string; kind?: string; url: string }>;
};

// Atlas is a first-party module of TYSU. Keeping this relative is
// intentional: one Vercel deployment serves both the React app and the
// FastAPI routes, so no second domain or browser-visible service URL is
// required.
const API_BASE = '';
const CATEGORY_ORDER = ['all', 'campus', 'dormitory', 'classroom', 'library', 'sports', 'laboratories', 'student_life', 'city', 'unknown'];
const POPULAR_SEARCHES: Record<AppLanguage, string[]> = {
  ru: ['КазНУ', 'NU', 'AITU', 'MIT'],
  kk: ['ҚазҰУ', 'NU', 'AITU', 'MIT'],
  en: ['KazNU', 'NU', 'AITU', 'MIT'],
};
const POPULAR_COLLEGE_SEARCHES: Record<AppLanguage, string[]> = {
  ru: ['06130100', 'Медицинский колледж', 'Алматы', 'Астана'],
  kk: ['06130100', 'Медициналық колледж', 'Алматы', 'Астана'],
  en: ['06130100', 'Medical college', 'Almaty', 'Astana'],
};

const TRUST_STYLE = {
  high: { className: 'border-emerald-900 bg-emerald-950/70 text-emerald-200', Icon: CheckCircle2 },
  medium: { className: 'border-sky-900 bg-sky-950/60 text-sky-200', Icon: ShieldCheck },
  low: { className: 'border-amber-900 bg-amber-950/60 text-amber-200', Icon: CircleAlert },
} as const;

const CAMPUS_COPY = {
  ru: {
    categories: { all: 'Все кадры', campus: 'Кампус', dormitory: 'Общежития', classroom: 'Аудитории', library: 'Библиотека', sports: 'Спорт', laboratories: 'Лаборатории', student_life: 'Студенческая жизнь', city: 'Город', unknown: 'Требует проверки' },
    trust: { high: ['Сильные основания', 'Три или больше независимых подтверждений.'], medium: ['Есть основания', 'Два независимых подтверждения.'], low: ['Нужна проверка', 'Одно или меньше оснований; кадр стоит оценивать осторожно.'] },
    serviceUnavailable: 'TYSU Atlas временно недоступен', networkError: 'Не получилось связаться с исследовательским модулем TYSU Atlas. Попробуйте обновить профиль немного позже.', notFound: 'Университет не найден в открытом реестре. Попробуйте полное название или другую транслитерацию.', university: 'Университет',
    noMaterialsTitle: 'Проверенных фотографий пока нет', noMaterialsText: 'Это не оценка университета. Atlas нашёл его в реестре, но не нашёл фотографий одновременно с открытой лицензией и достаточными основаниями. Можно открыть сайт вуза, повторить проверку позже или выбрать другой вариант.', sourceIncompleteTitle: 'Проверка источников не завершена', sourceIncompleteText: 'Atlas подтвердил университет, но часть источников не ответила. Уже проверенные результаты не скрываются; можно повторить недостающую часть поиска.', openWebsite: 'Открыть сайт вуза', openRegistry: 'Запись в открытом реестре', chooseAnother: 'Выбрать другой вуз', partialTitle: 'Показаны доступные проверенные материалы', partialText: 'Часть открытых источников временно не ответила. Всё, что удалось проверить, уже показано.', retrySearch: 'Повторить поиск', refreshing: 'Ищем ещё…', refreshDegraded: 'Новый поиск завершился не полностью. Показываем сохранённую проверенную версию, чтобы найденные ранее материалы не пропали.',
    assetAlt: 'Материал кампуса', material: 'Материал', openMaterial: 'Материал из открытого источника', authorUnknown: 'Автор не указан', licensePending: 'Лицензия уточняется', checkSource: 'Проверить источник', imageUnavailable: 'Миниатюра недоступна - первоисточник всё ещё можно открыть', provider: 'Площадка',
    searchError: 'Не удалось выполнить поиск. Попробуйте ещё раз.', profileError: 'Не удалось собрать профиль университета. Попробуйте ещё раз.', registryError: 'Не удалось найти университет в открытом реестре.', noAnswer: 'В собранных источниках ответа нет.', answerError: 'Не удалось получить ответ из собранных источников.', compareError: 'Сравнение сейчас недоступно. Попробуйте ещё раз.',
    back: 'К маршруту поступления', kicker: 'TYSU Atlas · учебные заведения', hero: 'Университет - не только требования. Посмотрите, где вы будете учиться.', intro: 'TYSU Atlas собирает проверяемый визуальный профиль: кампус, общежития и студенческая жизнь - с первоисточником и лицензией у каждого кадра.', openLicenses: 'Открытые лицензии', evidenceVisible: 'Основания видны', search: 'Найти университет', searchHint: 'Ищите по полному названию, сокращению, русскому или казахскому варианту.', popularSearches: 'Быстрый поиск', searching: 'Ищем по ROR и Wikidata…', noSearchResults: 'Ничего не найдено. Введите полное официальное название вуза или добавьте город.', refineSearch: 'Найдено несколько организаций - выберите нужную по городу и домену.', registryWarning: 'Реестр ответил не полностью. Показаны найденные совпадения; поиск можно повторить.', bestMatch: 'Лучшее совпадение', exactMatch: 'Точное совпадение', matchedAs: 'Совпало с названием',
    loading: 'Собираем проверяемый профиль', loadingText: 'Параллельно проверяем Wikimedia, Wikipedia, Openverse и подключённые фотокаталоги.', previewAlt: 'Предпросмотр кампуса', visualProfile: 'Визуальный профиль', partial: 'Профиль собран частично', complete: 'Профиль собран', refresh: 'Обновить', sections: 'Разделы профиля', sectionHint: 'Городские кадры не считаются фотографиями кампуса. Пустой раздел и недоступный источник - разные состояния.', frames: 'Кадры и контекст', hideWeak: 'Скрыть слабые основания', showWeak: (count: number) => `Показать слабые (${count})`, materials: (count: number) => `${count} материалов`, hiddenWeak: 'Слабые кадры скрыты по умолчанию: у них недостаточно независимых оснований. Их можно открыть вручную.', emptySection: 'В этом разделе нет подтверждённых кадров', emptySectionText: 'Можно включить материалы со слабыми основаниями или выбрать другой раздел.', emptySectionIncomplete: 'Этот раздел проверен не полностью: один или несколько источников не ответили.', emptySectionConfirmed: 'Доступные источники проверены, подходящих открытых фотографий не найдено.', showWeakAction: 'Показать слабые основания →',
    coverage: 'Полнота источников', found: 'Что удалось найти', sourceReport: 'Где искал Atlas', sourceStats: (checked: number, working: number, failed: number, photos: number) => `Проверено источников: ${checked} · ответили: ${working} · недоступны: ${failed} · показано фото: ${photos}`, sourceStatuses: { ok: 'Ответил', partial: 'Ответил частично', failed: 'Недоступен', skipped: 'Пропущен' }, providerNotice: 'This product uses the Flickr API but is not endorsed or certified by SmugMug, Inc. Сервис создан с использованием Openverse, но не одобрен и не сертифицирован Openverse. Лицензию материала из агрегатора проверяйте в первоисточнике.', funnel: 'Как отобраны кадры', funnelTitle: 'Воронка проверки', funnelLabels: ['Кандидаты', 'С лицензией', 'Повторы исключены', 'Требуют проверки'], transparency: 'Прозрачность отбора', notShown: (count: number) => `Не показано в галерее: ${count}`, notShownText: 'Фото без лицензии, повторы и нерелевантные кадры не попадают в подборку.', rejectedLabels: ['Без открытой лицензии', 'Повторы', 'Сняты визуальной проверкой', 'Лимит площадки'], untitled: 'Кадр без названия', source: 'Источник',
    askKicker: 'Спросите о вузе', askTitle: 'Ответ только из собранных источников', askPlaceholder: 'Например: есть ли общежитие?', ask: 'Спросить', answerSources: 'Источники ответа', compareKicker: 'Сравнение покрытия', compareTitle: 'Сравнить ещё один вуз', comparePlaceholder: 'Введите другой университет', compareCaution: 'Сравнивайте осторожно: один из профилей собран неполностью.', compareSame: 'Оба профиля собраны одной методикой.', section: 'Раздел',
    sourceDialog: 'Источник материала', passport: 'Паспорт материала', imageSource: 'Источник изображения', close: 'Закрыть', evidenceDisclaimer: 'Это уровень оснований, а не вероятность поступления или доказательство точного места съёмки.', author: 'Автор', notProvided: 'Не указан источником', license: 'Лицензия', verifyLicense: 'Лицензия получена из метаданных агрегатора - проверьте её на странице первоисточника.', pending: 'Уточняется', category: 'Категория', evidenceCount: 'Независимых оснований', notSpecified: 'Не указано', evidence: 'Основания', openEvidence: 'Открыть основание', evidenceItem: 'Основание', openOriginal: 'Открыть первоисточник',
  },
  kk: {
    categories: { all: 'Барлық кадр', campus: 'Кампус', dormitory: 'Жатақхана', classroom: 'Аудиториялар', library: 'Кітапхана', sports: 'Спорт', laboratories: 'Зертханалар', student_life: 'Студенттік өмір', city: 'Қала', unknown: 'Тексеру қажет' },
    trust: { high: ['Негізі мықты', 'Үш немесе одан көп тәуелсіз растау.'], medium: ['Негіз бар', 'Екі тәуелсіз растау.'], low: ['Тексеру қажет', 'Бір немесе одан аз негіз; кадрды абайлап бағалаңыз.'] },
    serviceUnavailable: 'TYSU Atlas уақытша қолжетімсіз', networkError: 'TYSU Atlas зерттеу модуліне қосылу мүмкін болмады. Кейінірек профильді жаңартып көріңіз.', notFound: 'Университет ашық тізілімнен табылмады. Толық атауын немесе басқа транслитерацияны қолданып көріңіз.', university: 'Университет',
    noMaterialsTitle: 'Расталған фотосуреттер әзірге жоқ', noMaterialsText: 'Бұл университетке берілген баға емес. Atlas университетті тізілімнен тапты, бірақ ашық лицензиясы және жеткілікті негізі бар фотосурет таба алмады. Университет сайтын ашуға, тексеруді кейін қайталауға немесе басқа нұсқаны таңдауға болады.', sourceIncompleteTitle: 'Дереккөздерді тексеру аяқталмады', sourceIncompleteText: 'Atlas университетті растады, бірақ кейбір дереккөздер жауап бермеді. Тексерілген нәтижелер жасырылмайды; жетпеген бөлікті қайта іздеуге болады.', openWebsite: 'Университет сайтын ашу', openRegistry: 'Ашық тізілімдегі жазба', chooseAnother: 'Басқа университетті таңдау', partialTitle: 'Қолжетімді тексерілген материалдар көрсетілді', partialText: 'Кейбір ашық дереккөздер уақытша жауап бермеді. Тексерілген нәтиженің бәрі көрсетілді.', retrySearch: 'Қайта іздеу', refreshing: 'Тағы іздеп жатырмыз…', refreshDegraded: 'Жаңа іздеу толық аяқталмады. Бұрын табылған материалдар жоғалмауы үшін сақталған тексерілген нұсқа көрсетілді.',
    assetAlt: 'Кампус материалы', material: 'Материал', openMaterial: 'Ашық дереккөз материалы', authorUnknown: 'Автор көрсетілмеген', licensePending: 'Лицензия нақтылануда', checkSource: 'Дереккөзді тексеру', imageUnavailable: 'Миниатюра қолжетімсіз - бастапқы дереккөзді ашуға болады', provider: 'Платформа',
    searchError: 'Іздеу орындалмады. Қайта көріңіз.', profileError: 'Университет профилін жинау мүмкін болмады. Қайта көріңіз.', registryError: 'Университет ашық тізілімнен табылмады.', noAnswer: 'Жиналған дереккөздерде жауап жоқ.', answerError: 'Жиналған дереккөздерден жауап алу мүмкін болмады.', compareError: 'Салыстыру қазір қолжетімсіз. Қайта көріңіз.',
    back: 'Оқуға түсу бағытына оралу', kicker: 'TYSU Atlas · оқу орындары', hero: 'Университет - тек талаптар емес. Қайда оқитыныңызды көріңіз.', intro: 'TYSU Atlas тексерілетін визуалды профильді жинайды: кампус, жатақхана және студенттік өмір - әр кадрдың бастапқы дереккөзі мен лицензиясы бар.', openLicenses: 'Ашық лицензиялар', evidenceVisible: 'Негіздер көрінеді', search: 'Университетті табу', searchHint: 'Толық атауы, қысқартуы, қазақша немесе орысша нұсқасы бойынша іздеңіз.', popularSearches: 'Жылдам іздеу', searching: 'ROR және Wikidata ішінен іздеп жатырмыз…', noSearchResults: 'Ештеңе табылмады. ЖОО-ның толық ресми атауын немесе қаланы енгізіңіз.', refineSearch: 'Бірнеше ұйым табылды - қала мен домен бойынша керегін таңдаңыз.', registryWarning: 'Тізілім толық жауап бермеді. Табылған сәйкестіктер көрсетілді; іздеуді қайталауға болады.', bestMatch: 'Үздік сәйкестік', exactMatch: 'Дәл сәйкестік', matchedAs: 'Осы атаумен сәйкес келді',
    loading: 'Тексерілетін профиль жиналуда', loadingText: 'Wikimedia, Wikipedia, Openverse және қосылған фотокаталогтарды қатар тексеріп жатырмыз.', previewAlt: 'Кампус алдын ала көрінісі', visualProfile: 'Визуалды профиль', partial: 'Профиль ішінара жиналды', complete: 'Профиль жиналды', refresh: 'Жаңарту', sections: 'Профиль бөлімдері', sectionHint: 'Қала кадрлары кампус фотосы болып саналмайды. Бос бөлім мен қолжетімсіз дереккөз - екі бөлек жағдай.', frames: 'Кадрлар және контекст', hideWeak: 'Әлсіз негіздерді жасыру', showWeak: (count: number) => `Әлсіздерін көрсету (${count})`, materials: (count: number) => `${count} материал`, hiddenWeak: 'Негізі жеткіліксіз кадрлар әдепкіде жасырылған. Оларды қолмен ашуға болады.', emptySection: 'Бұл бөлімде расталған кадр жоқ', emptySectionText: 'Негізі әлсіз материалдарды қосыңыз немесе басқа бөлімді таңдаңыз.', emptySectionIncomplete: 'Бұл бөлім толық тексерілмеді: бір немесе бірнеше дереккөз жауап бермеді.', emptySectionConfirmed: 'Қолжетімді дереккөздер тексерілді, лайықты ашық фото табылмады.', showWeakAction: 'Әлсіз негіздерді көрсету →',
    coverage: 'Дереккөздер толықтығы', found: 'Не табылды', sourceReport: 'Atlas қайдан іздеді', sourceStats: (checked: number, working: number, failed: number, photos: number) => `Тексерілген дереккөз: ${checked} · жауап берді: ${working} · қолжетімсіз: ${failed} · көрсетілген фото: ${photos}`, sourceStatuses: { ok: 'Жауап берді', partial: 'Ішінара жауап берді', failed: 'Қолжетімсіз', skipped: 'Өткізілді' }, providerNotice: 'This product uses the Flickr API but is not endorsed or certified by SmugMug, Inc. Сервис Openverse көмегімен жасалған, бірақ Openverse оны мақұлдамаған немесе сертификаттамаған. Лицензияны бастапқы беттен тексеріңіз.', funnel: 'Кадрлар қалай таңдалды', funnelTitle: 'Тексеру сүзгісі', funnelLabels: ['Кандидаттар', 'Лицензиясы бар', 'Қайталанғаны алынды', 'Тексеру қажет'], transparency: 'Іріктеу ашықтығы', notShown: (count: number) => `Галереяда көрсетілмеді: ${count}`, notShownText: 'Лицензиясыз фото, қайталау және қатысы жоқ кадрлар іріктеуге кірмейді.', rejectedLabels: ['Ашық лицензиясыз', 'Қайталаулар', 'Визуалды тексеруден өтпеді', 'Платформа шегі'], untitled: 'Атаусыз кадр', source: 'Дереккөз',
    askKicker: 'Университет туралы сұраңыз', askTitle: 'Жауап тек жиналған дереккөздерден', askPlaceholder: 'Мысалы: жатақхана бар ма?', ask: 'Сұрау', answerSources: 'Жауап дереккөздері', compareKicker: 'Қамтуды салыстыру', compareTitle: 'Тағы бір университетті салыстыру', comparePlaceholder: 'Басқа университетті енгізіңіз', compareCaution: 'Абайлап салыстырыңыз: профильдердің бірі толық жиналмаған.', compareSame: 'Екі профиль де бір әдіспен жиналды.', section: 'Бөлім',
    sourceDialog: 'Материал дереккөзі', passport: 'Материал паспорты', imageSource: 'Сурет дереккөзі', close: 'Жабу', evidenceDisclaimer: 'Бұл негіз деңгейі ғана; оқуға түсу ықтималдығы немесе түсірілім орнының нақты дәлелі емес.', author: 'Автор', notProvided: 'Дереккөзде көрсетілмеген', license: 'Лицензия', verifyLicense: 'Лицензия агрегатор метадеректерінен алынған - оны бастапқы беттен тексеріңіз.', pending: 'Нақтылануда', category: 'Санат', evidenceCount: 'Тәуелсіз негіздер', notSpecified: 'Көрсетілмеген', evidence: 'Негіздер', openEvidence: 'Негізді ашу', evidenceItem: 'Негіз', openOriginal: 'Бастапқы дереккөзді ашу',
  },
  en: {
    categories: { all: 'All images', campus: 'Campus', dormitory: 'Dormitories', classroom: 'Classrooms', library: 'Library', sports: 'Sport', laboratories: 'Laboratories', student_life: 'Student life', city: 'City', unknown: 'Needs review' },
    trust: { high: ['Strong evidence', 'Three or more independent supporting sources.'], medium: ['Supported', 'Two independent supporting sources.'], low: ['Needs review', 'One or fewer supporting sources; assess this image carefully.'] },
    serviceUnavailable: 'TYSU Atlas is temporarily unavailable', networkError: 'The TYSU Atlas research module could not be reached. Try refreshing the profile later.', notFound: 'The university was not found in the open registry. Try its full name or another transliteration.', university: 'University',
    noMaterialsTitle: 'No verified campus photos yet', noMaterialsText: 'This is not a rating of the university. Atlas found the institution in the registry, but found no photos with both an open licence and sufficient evidence. Open the university website, try again later, or choose another option.', sourceIncompleteTitle: 'Source check is incomplete', sourceIncompleteText: 'Atlas verified the institution, but some sources did not respond. Verified results are never hidden; you can retry the missing part of the search.', openWebsite: 'Open university website', openRegistry: 'Open-registry record', chooseAnother: 'Choose another university', partialTitle: 'Available verified material is shown', partialText: 'Some open sources did not respond. Everything that passed verification is already shown.', retrySearch: 'Retry search', refreshing: 'Searching further…', refreshDegraded: 'The new search did not finish completely. The saved verified version is shown so previously found material is not lost.',
    assetAlt: 'Campus material', material: 'Material', openMaterial: 'Material from an open source', authorUnknown: 'Author not stated', licensePending: 'Licence pending review', checkSource: 'Check source', imageUnavailable: 'Preview unavailable - the original source can still be opened', provider: 'Platform',
    searchError: 'Search failed. Please try again.', profileError: 'The university profile could not be built. Please try again.', registryError: 'The university could not be found in the open registry.', noAnswer: 'The collected sources do not contain an answer.', answerError: 'An answer could not be produced from the collected sources.', compareError: 'Comparison is unavailable right now. Please try again.',
    back: 'Back to admissions route', kicker: 'TYSU Atlas · institutions', hero: 'A university is more than requirements. See where you may study.', intro: 'TYSU Atlas builds a verifiable visual profile of the campus, dorms and student life, with an original source and licence for every image.', openLicenses: 'Open licences', evidenceVisible: 'Evidence is visible', search: 'Find a university', searchHint: 'Search by full name, acronym, or a Russian or Kazakh name variant.', popularSearches: 'Quick search', searching: 'Searching ROR and Wikidata…', noSearchResults: 'No matches found. Try the institution’s full official name or add its city.', refineSearch: 'Several organisations matched - choose the right city and domain.', registryWarning: 'The registry returned a partial response. Showing available matches; you can retry the search.', bestMatch: 'Best match', exactMatch: 'Exact match', matchedAs: 'Matched name',
    loading: 'Building a verifiable profile', loadingText: 'Checking Wikimedia, Wikipedia, Openverse and connected photo catalogues in parallel.', previewAlt: 'Campus preview', visualProfile: 'Visual profile', partial: 'Profile partially complete', complete: 'Profile complete', refresh: 'Refresh', sections: 'Profile sections', sectionHint: 'City images are not counted as campus images. An empty section and an unavailable source are different states.', frames: 'Images and context', hideWeak: 'Hide weak evidence', showWeak: (count: number) => `Show weak (${count})`, materials: (count: number) => `${count} materials`, hiddenWeak: 'Images with insufficient independent evidence are hidden by default. You can reveal them manually.', emptySection: 'No verified images in this section', emptySectionText: 'Show material with weak evidence or choose another section.', emptySectionIncomplete: 'This section was not fully checked because one or more sources did not respond.', emptySectionConfirmed: 'Available sources were checked and no suitable open photographs were found.', showWeakAction: 'Show weak evidence →',
    coverage: 'Source coverage', found: 'What was found', sourceReport: 'Where Atlas searched', sourceStats: (checked: number, working: number, failed: number, photos: number) => `Sources checked: ${checked} · responded: ${working} · unavailable: ${failed} · photos shown: ${photos}`, sourceStatuses: { ok: 'Responded', partial: 'Partial response', failed: 'Unavailable', skipped: 'Skipped' }, providerNotice: 'This product uses the Flickr API but is not endorsed or certified by SmugMug, Inc. Made using Openverse; TYSU is not endorsed or certified by Openverse. Always verify an aggregator’s licence on the original page.', funnel: 'How images were selected', funnelTitle: 'Verification funnel', funnelLabels: ['Candidates', 'Licensed', 'Duplicates removed', 'Needs review'], transparency: 'Selection transparency', notShown: (count: number) => `Not shown in the gallery: ${count}`, notShownText: 'Unlicensed, duplicate and irrelevant images are excluded.', rejectedLabels: ['No open licence', 'Duplicates', 'Rejected by visual review', 'Provider page limit'], untitled: 'Untitled image', source: 'Source',
    askKicker: 'Ask about the university', askTitle: 'Answers only from collected sources', askPlaceholder: 'For example: are dormitories available?', ask: 'Ask', answerSources: 'Answer sources', compareKicker: 'Coverage comparison', compareTitle: 'Compare another university', comparePlaceholder: 'Enter another university', compareCaution: 'Compare carefully: one profile is incomplete.', compareSame: 'Both profiles were built with the same method.', section: 'Section',
    sourceDialog: 'Material source', passport: 'Material record', imageSource: 'Image source', close: 'Close', evidenceDisclaimer: 'This is an evidence level, not an admission probability or proof of the exact shooting location.', author: 'Author', notProvided: 'Not stated by the source', license: 'Licence', verifyLicense: 'The licence came from aggregator metadata - verify it on the original source page.', pending: 'Pending review', category: 'Category', evidenceCount: 'Independent sources', notSpecified: 'Not stated', evidence: 'Evidence', openEvidence: 'Open evidence', evidenceItem: 'Evidence', openOriginal: 'Open original source',
  },
} satisfies Record<AppLanguage, Record<string, unknown>>;

async function campusApi<T>(path: string, signal?: AbortSignal, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, { ...init, signal });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.detail || payload.error || 'CAMPUS_SERVICE_UNAVAILABLE');
  return payload as T;
}

function getInstitutionSearch(data: unknown, fallbackName: string): CampusSearchResult {
  const record = data as Record<string, unknown>;
  const items = (record.items || record.results || record.institutions || []) as Array<Record<string, unknown>>;
  return {
    items: items.map(item => ({
    ror_id: String(item.ror_id || item.institution_id || item.id || ''),
    institution_id: typeof item.institution_id === 'string' ? item.institution_id : undefined,
    institution_kind: item.institution_kind === 'college' || item.institution_type === 'college' ? 'college' as const : 'university' as const,
    institution_type: item.institution_kind === 'college' || item.institution_type === 'college' ? 'college' as const : 'university' as const,
    name: String(item.name || item.title || fallbackName),
    city: typeof item.city === 'string' ? item.city : undefined,
    region: typeof item.region === 'string' ? item.region : undefined,
    country: typeof item.country === 'string' ? item.country : undefined,
    country_name: typeof item.country_name === 'string' ? item.country_name : undefined,
    official_domain: typeof item.official_domain === 'string' ? item.official_domain : undefined,
    official_website: typeof item.official_website === 'string' ? item.official_website : undefined,
    registry_url: typeof item.registry_url === 'string' ? item.registry_url : undefined,
    address: typeof item.address === 'string' ? item.address : undefined,
    specialties: Array.isArray(item.specialties) ? item.specialties as CampusInstitution['specialties'] : undefined,
    match_kind: ['exact', 'best_wikidata', 'name', 'similar', 'specialty'].includes(String(item.match_kind))
      ? item.match_kind as CampusInstitution['match_kind']
      : undefined,
    matched_alias: typeof item.matched_alias === 'string' ? item.matched_alias : undefined,
    })).filter(item => item.ror_id),
    ambiguous: record.ambiguous === true,
    warning: typeof record.warning === 'string' && record.warning.length > 0,
    total: typeof record.total === 'number' ? record.total : items.length,
    hasMore: record.has_more === true,
  };
}

function institutionKey(institution: CampusInstitution): string {
  return institution.institution_id || institution.ror_id;
}

function institutionSpecificText(value: string, kind: 'university' | 'college'): string {
  if (kind !== 'college') return value;
  return value
    .replaceAll('университета', 'колледжа').replaceAll('университете', 'колледже').replaceAll('университет', 'колледж').replaceAll('вуза', 'колледжа')
    .replaceAll('University', 'College').replaceAll('university', 'college')
    .replaceAll('Университет', 'Колледж').replaceAll('университеті', 'колледжі').replaceAll('университет', 'колледж').replaceAll('ЖОО', 'колледж');
}

function isKazakhstanCountry(value: string | undefined): boolean {
  return ['kz', 'kazakhstan', 'казахстан', 'қазақстан'].includes((value || '').trim().toLocaleLowerCase());
}

function normalizeCampusProfile(profile: CampusProfile): CampusProfile {
  const id = profile.institution.institution_id || profile.institution.ror_id;
  return { ...profile, institution: { ...profile.institution, ror_id: id } };
}

function safeHttpsSourceUrl(value: unknown) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

function ResilientImage({
  sources,
  alt,
  className,
  fallback,
  loading = 'lazy',
  allowed = false,
}: {
  sources: Array<string | undefined>;
  alt: string;
  className: string;
  fallback: React.ReactNode;
  loading?: 'eager' | 'lazy';
  allowed?: boolean;
}) {
  const urls = Array.from(new Set(sources.flatMap(value => {
    const safe = safeHttpsSourceUrl(value);
    return safe ? [safe] : [];
  })));
  const fingerprint = urls.join('|');
  const [index, setIndex] = useState(0);
  useEffect(() => setIndex(0), [fingerprint]);
  const current = urls[index];
  if (!current || !allowed) return <>{fallback}</>;
  return <img src={current} alt={alt} loading={loading} referrerPolicy="no-referrer" onError={() => setIndex(value => value + 1)} className={className} />;
}

function userFacingError(reason: unknown, fallback: string, copy: (typeof CAMPUS_COPY)[AppLanguage]) {
  const detail = reason instanceof Error ? reason.message : '';
  if (/failed to fetch|network|unavailable|502|503|504|CAMPUS_SERVICE_UNAVAILABLE/i.test(detail)) {
    return copy.networkError;
  }
  if (/not found|не найден/i.test(detail)) {
    return copy.notFound;
  }
  return fallback;
}

function profileNotice(profile: CampusProfile, copy: (typeof CAMPUS_COPY)[AppLanguage]) {
  if (profile.assets.length === 0) {
    const sourceFailed = profile.profile_status === 'partial'
      || Object.values(profile.category_status || {}).some(status => status === 'source_failed')
      || Boolean(profile.incomplete_sources?.length)
      || (profile.source_events || []).some(event => event.outcome === 'error');
    return {
      title: sourceFailed ? copy.sourceIncompleteTitle : copy.noMaterialsTitle,
      detail: sourceFailed ? copy.sourceIncompleteText : copy.noMaterialsText,
    };
  }
  if (profile.profile_status === 'partial') {
    return {
      title: copy.partialTitle,
      detail: copy.partialText,
    };
  }
  return null;
}

function getTrust(asset: CampusAsset): keyof typeof TRUST_STYLE {
  if (asset.reliability?.level) return asset.reliability.level;
  const level = typeof asset.evidence_level === 'number' ? asset.evidence_level : 0;
  if (asset.category === 'unknown' || asset.category === 'city') return 'low';
  return level >= 3 ? 'high' : level === 2 ? 'medium' : 'low';
}

function AssetCard({ asset, onOpen, copy, allowMedia, mediaBlocked }: { asset: CampusAsset; onOpen: () => void; copy: (typeof CAMPUS_COPY)[AppLanguage]; allowMedia: boolean; mediaBlocked: string }) {
  const trustKey = getTrust(asset);
  const trust = TRUST_STYLE[trustKey];
  const TrustIcon = trust.Icon;
  return <article className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50 text-left">
    <button type="button" onClick={onOpen} className="group relative block aspect-[4/3] w-full overflow-hidden bg-zinc-950">
      <ResilientImage allowed={allowMedia} sources={[asset.thumbnail_url, asset.image_url]} alt={asset.title || copy.assetAlt} className="h-full w-full object-cover transition-colors duration-300 group-hover:scale-[1.03]" fallback={<span className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center text-xs text-zinc-500"><ImageOff className="h-7 w-7 text-zinc-700" />{allowMedia ? copy.imageUnavailable : mediaBlocked}</span>} />
      <span className="absolute left-3 top-3 rounded-md border border-zinc-700 bg-zinc-950/80 px-2 py-1 text-xs font-sans text-zinc-200">{copy.categories[(asset.category || 'unknown') as keyof typeof copy.categories] || asset.category || copy.material}</span>
      <span className={`absolute right-3 top-3 inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-semibold ${trust.className}`}><TrustIcon className="h-3 w-3" />{copy.trust[trustKey][0]}</span>
    </button>
    <div className="p-3">
      <p className="line-clamp-2 min-h-10 text-sm font-semibold text-zinc-100">{asset.title || copy.openMaterial}</p>
      <div className="mt-2 flex items-start justify-between gap-2 text-xs text-zinc-400"><span className="min-w-0 truncate">{asset.provider || asset.author || copy.authorUnknown}</span><span className="shrink-0 text-right">{asset.license || copy.licensePending}</span></div>
      <button type="button" onClick={onOpen} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300">{copy.checkSource} <ChevronRight className="h-3.5 w-3.5" /></button>
    </div>
  </article>;
}

export const CampusExplorer: React.FC = () => {
  const { setCampusExplorerOpen, campusTarget, profile: admissionProfile } = useApp();
  const { language } = useLanguage();
  const copy = CAMPUS_COPY[language];
  const [allowExternalMedia, setAllowExternalMedia] = useState(false);
  const mediaCopy = language === 'kk'
    ? { text: 'Фотолар сыртқы сайттардан жүктеледі. Оларды қосқанда, хосттарға IP мекенжайыңыз көрінеді. Таңдау осы бетте ғана сақталады.', allow: 'Сыртқы фотоларды көрсету', block: 'Сыртқы фотоларды өшіру', blocked: 'Сыртқы фото өшірулі' }
    : language === 'en'
      ? { text: 'Photos load from external sites, which receive your IP address when enabled. Your choice lasts only while this page is open.', allow: 'Show external photos', block: 'Disable external photos', blocked: 'External photo disabled' }
      : { text: 'Фотографии загружаются с внешних сайтов. При включении их хостам станет доступен ваш IP-адрес. Выбор действует только на этой странице.', allow: 'Показать внешние фото', block: 'Отключить внешние фото', blocked: 'Внешнее фото отключено' };
  const defaultInstitutionKind = campusTarget?.kind
    ?? ((admissionProfile.educationGoal ?? 'university') === 'college' ? 'college' : 'university');
  const [institutionKind, setInstitutionKind] = useState<'university' | 'college'>(defaultInstitutionKind);
  const [specialtyCode, setSpecialtyCode] = useState(campusTarget?.specialtyCode || '');
  const [countryCode, setCountryCode] = useState(
    defaultInstitutionKind === 'college'
      || isKazakhstanCountry(campusTarget?.country)
      || admissionProfile.targetCountries.length === 0
      || admissionProfile.targetCountries.includes('kz') ? 'KZ' : '',
  );
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CampusInstitution[]>([]);
  const [profile, setProfile] = useState<CampusProfile | null>(null);
  const [filter, setFilter] = useState('all');
  const [busy, setBusy] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [error, setError] = useState('');
  const [selectedAsset, setSelectedAsset] = useState<CampusAsset | null>(null);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<CampusAnswer | null>(null);
  const [asking, setAsking] = useState(false);
  const [compareQuery, setCompareQuery] = useState('');
  const [compareResults, setCompareResults] = useState<CampusInstitution[]>([]);
  const [comparison, setComparison] = useState<Record<string, unknown> | null>(null);
  const [showLowConfidence, setShowLowConfidence] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchAmbiguous, setSearchAmbiguous] = useState(false);
  const [searchWarning, setSearchWarning] = useState(false);
  const [searchTotal, setSearchTotal] = useState(0);
  const [searchHasMore, setSearchHasMore] = useState(false);
  const [searchPage, setSearchPage] = useState(1);
  const [activeResultIndex, setActiveResultIndex] = useState(-1);
  useModalAccessibility(Boolean(selectedAsset), () => setSelectedAsset(null));
  const searchInputRef = useRef<HTMLInputElement>(null);
  const profileAbortRef = useRef<AbortController | null>(null);
  const profileRequestRef = useRef(0);
  const selectedQueryRef = useRef<string | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (selectedQueryRef.current === trimmed) {
      selectedQueryRef.current = null;
      setSearching(false);
      return;
    }
    if (trimmed.length < 2 && !specialtyCode) {
      setResults([]);
      setSearchAmbiguous(false);
      setSearchWarning(false);
      setSearchTotal(0);
      setSearchHasMore(false);
      setSearchPage(1);
      setSearching(false);
      return;
    }
    const controller = new AbortController();
    setSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const search = getInstitutionSearch(
          await campusApi(`/api/search/suggest?q=${encodeURIComponent(trimmed)}&kind=${institutionKind}${specialtyCode ? `&specialty=${encodeURIComponent(specialtyCode)}` : ''}${countryCode ? `&country=${countryCode}` : ''}`, controller.signal),
          institutionKind === 'college'
            ? (language === 'kk' ? 'Колледж' : language === 'en' ? 'College' : 'Колледж')
            : copy.university,
        );
        if (controller.signal.aborted) return;
        setResults(search.items);
        setSearchAmbiguous(search.ambiguous);
        setSearchWarning(search.warning);
        setSearchTotal(search.total);
        setSearchHasMore(search.hasMore);
        setSearchPage(1);
        setActiveResultIndex(search.items.length ? 0 : -1);
        setError('');
      } catch (reason) {
        if (!controller.signal.aborted) setError(institutionSpecificText(userFacingError(reason, copy.searchError, copy), institutionKind));
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 260);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, copy, institutionKind, specialtyCode, countryCode, language]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      if (compareQuery.trim().length < 2) { setCompareResults([]); return; }
      try {
        const search = getInstitutionSearch(
          await campusApi(`/api/search/suggest?q=${encodeURIComponent(compareQuery.trim())}&kind=${institutionKind}${countryCode ? `&country=${countryCode}` : ''}`, controller.signal),
          institutionKind === 'college'
            ? (language === 'kk' ? 'Колледж' : language === 'en' ? 'College' : 'Колледж')
            : copy.university,
        );
        if (!controller.signal.aborted) setCompareResults(search.items);
      } catch { if (!controller.signal.aborted) setCompareResults([]); }
    }, 260);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [compareQuery, copy, institutionKind, countryCode, language]);

  const allFilteredAssets = useMemo(() => (profile?.assets || []).filter(asset => filter === 'all' || (asset.category || 'unknown') === filter), [profile, filter]);
  const visibleAssets = useMemo(() => allFilteredAssets.filter(asset => showLowConfidence || getTrust(asset) !== 'low'), [allFilteredAssets, showLowConfidence]);
  const hiddenLowConfidenceCount = allFilteredAssets.length - visibleAssets.length;
  const coverage = profile?.coverage || {};
  const sourceSummary = profile?.source_summary || [];
  const checkedSourceCount = sourceSummary.filter(source => source.status !== 'skipped').length;
  const workingSourceCount = sourceSummary.filter(source => source.status === 'ok' || source.status === 'partial').length;
  const failedSourceCount = sourceSummary.filter(source => source.status === 'failed').length;
  const usesAttributedApis = sourceSummary.some(source => source.id === 'flickr' || source.id === 'openverse');
  const activeCategoryStatus = profile?.category_status?.[filter];

  const chooseInstitution = async (institution: CampusInstitution, refresh = false) => {
    profileAbortRef.current?.abort();
    const controller = new AbortController();
    profileAbortRef.current = controller;
    const requestId = ++profileRequestRef.current;
    const keepCurrentProfile = refresh && profile && institutionKey(profile.institution) === institutionKey(institution);
    selectedQueryRef.current = institution.name;
    setBusy(true); setSearching(false); setError('');
    if (!keepCurrentProfile) {
      setProfile(null); setFilter('all'); setComparison(null); setAnswer(null);
    }
    setResults([]); setQuery(institution.name);
    setSearchAmbiguous(false); setSearchWarning(false); setActiveResultIndex(-1);
    const profilePath = `/api/profiles/${encodeURIComponent(institutionKey(institution))}${refresh ? '?refresh=true' : ''}`;
    try {
      // One cold research job is more reliable than racing preview and full
      // pipelines against the same public Wikimedia/ROR limits.
      const data = normalizeCampusProfile(await campusApi<CampusProfile>(profilePath, controller.signal));
      if (requestId === profileRequestRef.current && !controller.signal.aborted) setProfile(data);
    } catch (reason) {
      if (!controller.signal.aborted && requestId === profileRequestRef.current) {
        setError(institutionSpecificText(userFacingError(reason, copy.profileError, copy), institutionKind));
      }
    } finally {
      if (requestId === profileRequestRef.current) setBusy(false);
    }
  };

  useEffect(() => {
    if (!campusTarget) return;
    const targetKind = campusTarget.kind ?? 'university';
    setInstitutionKind(targetKind);
    setSpecialtyCode(campusTarget.specialtyCode || '');
    const targetCountryCode = targetKind === 'college' || isKazakhstanCountry(campusTarget.country) ? 'KZ' : '';
    setCountryCode(targetCountryCode);
    if (targetKind === 'college') {
      const collegeQuery = campusTarget.specialtyCode ? '' : campusTarget.name;
      selectedQueryRef.current = null;
      setQuery(collegeQuery);
      setBusy(false);
      return;
    }
    if (!campusTarget.name) return;
    const controller = new AbortController();
    setBusy(true);
    selectedQueryRef.current = campusTarget.name;
    setQuery(campusTarget.name);
    campusApi(`/api/search/suggest?q=${encodeURIComponent(campusTarget.name)}&kind=university${targetCountryCode ? `&country=${targetCountryCode}` : ''}`, controller.signal)
      .then(data => {
        if (controller.signal.aborted) return;
        const search = getInstitutionSearch(data, copy.university);
        const candidates = search.items;
        const normalizedName = campusTarget.name.trim().toLocaleLowerCase();
        const matching = candidates.find(item => item.name.trim().toLocaleLowerCase() === normalizedName
          && (!campusTarget.city || item.city?.toLocaleLowerCase() === campusTarget.city.toLocaleLowerCase()));
        if (matching) void chooseInstitution(matching);
        else {
          setResults(candidates);
          setSearchAmbiguous(search.ambiguous || candidates.length > 1);
          setSearchWarning(search.warning);
          setSearchTotal(search.total);
          setSearchHasMore(search.hasMore);
          setSearchPage(1);
          setActiveResultIndex(candidates.length ? 0 : -1);
          setBusy(false);
        }
      })
      .catch(reason => { if (!controller.signal.aborted) { setError(institutionSpecificText(userFacingError(reason, copy.registryError, copy), targetKind)); setBusy(false); } });
    return () => controller.abort();
  // The target changes only when navigation explicitly opens TYSU Atlas for a programme.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campusTarget?.name, campusTarget?.city, campusTarget?.country, campusTarget?.kind, campusTarget?.specialtyCode, copy]);

  const openAsset = async (asset: CampusAsset) => {
    setSelectedAsset(asset);
    if (!profile || !asset.id) return;
    try { setSelectedAsset(await campusApi<CampusAsset>(`/api/assets/${encodeURIComponent(asset.id)}?institution_id=${encodeURIComponent(institutionKey(profile.institution))}`)); }
    catch { /* The card still keeps its safe, already loaded metadata. */ }
  };

  const ask = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!profile || question.trim().length < 3) return;
    setAsking(true); setAnswer(null);
    try {
      const data = await campusApi<{ answer?: string; text?: string; sources?: Array<{ id?: string; kind?: string; url?: string }> }>(`/api/profiles/${encodeURIComponent(institutionKey(profile.institution))}/ask?lang=${encodeURIComponent(language)}`, undefined, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
        body: JSON.stringify({ question: question.trim().slice(0, 300) }),
      });
      setAnswer({
        text: data.answer || data.text || copy.noAnswer,
        sources: (data.sources || []).flatMap(source => {
          const url = safeHttpsSourceUrl(source.url);
          return url ? [{ id: source.id, kind: source.kind, url }] : [];
        }),
      });
    } catch (reason) { setAnswer({ text: userFacingError(reason, copy.answerError, copy), sources: [] }); }
    finally { setAsking(false); }
  };

  const compareWith = async (institution: CampusInstitution) => {
    if (!profile) return;
    setComparing(true); setError(''); setCompareQuery(''); setCompareResults([]);
    try {
      const data = await campusApi<Record<string, unknown>>(`/api/compare?left=${encodeURIComponent(institutionKey(profile.institution))}&right=${encodeURIComponent(institutionKey(institution))}`);
      const profiles = Array.isArray(data.profiles) ? data.profiles.map(value => {
        const item = value as CampusProfile;
        return item?.institution ? normalizeCampusProfile(item) : value;
      }) : data.profiles;
      setComparison({ ...data, profiles });
    } catch (reason) { setError(institutionSpecificText(userFacingError(reason, copy.compareError, copy), institutionKind)); }
    finally { setComparing(false); }
  };

  const comparedProfiles = (comparison?.profiles || []) as Array<{ institution: CampusInstitution; coverage: Record<string, number>; profile_status: string }>;
  const availabilityNotice = profile ? profileNotice(profile, copy) : null;
  const institutionWebsite = profile ? safeHttpsSourceUrl(profile.institution.official_website ?? profile.institution.website) : null;
  const registryUrl = profile
    ? safeHttpsSourceUrl(profile.institution.registry_url
      ?? (profile.institution.institution_kind === 'college' || profile.institution.institution_type === 'college'
        ? 'https://map.talap.edu.kz/map/'
        : String(profile.institution.ror_id).startsWith('https://ror.org/')
          ? profile.institution.ror_id
          : `https://ror.org/${String(profile.institution.ror_id).replace(/^\/+/, '')}`))
    : null;
  const filteredOutCount = profile ? (profile.rejected_license_count || 0) + (profile.duplicate_count || 0) + (profile.provider_limit_count || 0) + (profile.rejected_by_vision?.length || 0) : 0;
  const selectedTrustKey = selectedAsset ? getTrust(selectedAsset) : null;
  const selectedTrust = selectedTrustKey ? TRUST_STYLE[selectedTrustKey] : null;
  const SelectedTrustIcon = selectedTrust?.Icon;
  const selectedSourceUrl = safeHttpsSourceUrl(selectedAsset?.source_url);
  const selectedLicenseUrl = safeHttpsSourceUrl(selectedAsset?.license_url);
  const selectedCreatorUrl = safeHttpsSourceUrl(selectedAsset?.creator_url);
  const changeSearchQuery = (value: string) => {
    profileAbortRef.current?.abort();
    profileRequestRef.current += 1;
    selectedQueryRef.current = null;
    setBusy(false);
    setComparing(false);
    setQuery(value);
    setProfile(null);
    setResults([]);
    setError('');
    setComparison(null);
    setSearchAmbiguous(false);
    setSearchWarning(false);
    setSearchTotal(0);
    setSearchHasMore(false);
    setSearchPage(1);
    setActiveResultIndex(-1);
  };
  const chooseAnotherInstitution = () => {
    changeSearchQuery('');
    window.requestAnimationFrame(() => {
      searchInputRef.current?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'center',
      });
      searchInputRef.current?.focus({ preventScroll: true });
    });
  };
  const loadMoreSearchResults = async () => {
    const trimmed = query.trim();
    if (!searchHasMore || searching || (trimmed.length < 2 && !specialtyCode)) return;
    const nextPage = searchPage + 1;
    setSearching(true);
    try {
      const search = getInstitutionSearch(
        await campusApi(`/api/search/suggest?q=${encodeURIComponent(trimmed)}&page=${nextPage}&kind=${institutionKind}${specialtyCode ? `&specialty=${encodeURIComponent(specialtyCode)}` : ''}${countryCode ? `&country=${countryCode}` : ''}`),
        institutionKind === 'college'
          ? (language === 'kk' ? 'Колледж' : language === 'en' ? 'College' : 'Колледж')
          : copy.university,
      );
      setResults(current => {
        const known = new Set(current.map(institutionKey));
        return [...current, ...search.items.filter(item => !known.has(institutionKey(item)))];
      });
      setSearchTotal(search.total);
      setSearchHasMore(search.hasMore);
      setSearchPage(nextPage);
    } catch (reason) {
      setError(institutionSpecificText(userFacingError(reason, copy.searchError, copy), institutionKind));
    } finally {
      setSearching(false);
    }
  };
  const searchResultsOpen = results.length > 0 && !busy;
  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!searchResultsOpen) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveResultIndex(index => Math.min(results.length - 1, index + 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveResultIndex(index => Math.max(0, index - 1));
    } else if (event.key === 'Enter' && activeResultIndex >= 0) {
      event.preventDefault();
      void chooseInstitution(results[activeResultIndex]);
    } else if (event.key === 'Escape') {
      setResults([]);
      setActiveResultIndex(-1);
    }
  };

  const isCollegeMode = institutionKind === 'college';
  const modeCopy = language === 'kk'
    ? {
        university: 'ЖОО', college: 'Колледждер', search: 'Колледжді табу',
        hero: isCollegeMode || countryCode === 'KZ' ? 'Қазақстандағы ЖОО мен колледждер' : 'Әлем университеттері',
        intro: 'Колледждер ресми Talap каталогынан, ал ЖОО ROR және Wikidata арқылы табылады. Atlas ашық фотосуреттер мен бастапқы дереккөздерді бөлек тексереді.',
        hint: 'Атауы, қаласы немесе мамандық коды бойынша іздеңіз.', searching: 'Ресми ТжКБ каталогынан іздеп жатырмыз…',
        empty: 'Сәйкестік табылмады. Қаланы, толық атауды немесе 8 таңбалы мамандық кодын енгізіңіз.', filter: 'Мамандық сүзгісі', clearFilter: 'Сүзгіні алып тастау',
        openWebsite: 'Колледж сайтын ашу', openRegistry: 'Talap-тағы жазба', chooseAnother: 'Басқа колледжді таңдау',
        askKicker: 'Колледж туралы сұраңыз', askTitle: 'Жауап тек жиналған дереккөздерден', askPlaceholder: 'Мысалы: жатақхана немесе осы мамандық бар ма?', compareTitle: 'Тағы бір колледжді салыстыру', comparePlaceholder: 'Басқа колледжді енгізіңіз', specialtyMatch: 'Мамандық бойынша',
        admissionNote: 'Өтініште төрт колледжге дейін және төрт мамандыққа дейін таңдауға болады. Лицензияны, мемлекеттік тапсырысты және қабылдау мәртебесін бөлек тексеріңіз.',
        kazakhstan: 'Қазақстан', worldwide: 'Барлық елдер',
        apply: 'eGov арқылы өтініш беру',
      }
    : language === 'en'
      ? {
          university: 'Universities', college: 'Colleges', search: 'Find a college',
          hero: isCollegeMode || countryCode === 'KZ' ? 'Universities and colleges in Kazakhstan' : 'Universities worldwide',
          intro: 'Colleges come from the official Talap catalogue; universities are resolved through ROR and Wikidata. Atlas checks open photos and original sources separately.',
          hint: 'Search by name, city, or eight-digit specialty code.', searching: 'Searching the official TVET catalogue…',
          empty: 'No match found. Try a city, the full name, or an eight-digit specialty code.', filter: 'Specialty filter', clearFilter: 'Clear filter',
          openWebsite: 'Open college website', openRegistry: 'Talap record', chooseAnother: 'Choose another college',
          askKicker: 'Ask about the college', askTitle: 'Answers only from collected sources', askPlaceholder: 'For example: is this specialty or a dormitory available?', compareTitle: 'Compare another college', comparePlaceholder: 'Enter another college', specialtyMatch: 'Specialty match',
          admissionNote: 'An application can include up to four colleges and four specialties. Verify the licence, state-order places and current admissions separately.',
          kazakhstan: 'Kazakhstan', worldwide: 'All countries',
          apply: 'Apply through eGov',
        }
      : {
          university: 'Вузы', college: 'Колледжи', search: 'Найти колледж',
          hero: isCollegeMode || countryCode === 'KZ' ? 'Вузы и колледжи Казахстана' : 'Университеты мира',
          intro: 'Колледжи берутся из официального каталога Talap, вузы - из ROR и Wikidata. Atlas отдельно проверяет открытые фотографии и первоисточники.',
          hint: 'Ищите по названию, городу или восьмизначному коду специальности.', searching: 'Ищем по официальному каталогу ТиПО…',
          empty: 'Ничего не найдено. Попробуйте город, полное название или восьмизначный код специальности.', filter: 'Фильтр специальности', clearFilter: 'Снять фильтр',
          openWebsite: 'Открыть сайт колледжа', openRegistry: 'Запись в Talap', chooseAnother: 'Выбрать другой колледж',
          askKicker: 'Спросить о колледже', askTitle: 'Ответ только из собранных источников', askPlaceholder: 'Например: есть ли эта специальность или общежитие?', compareTitle: 'Сравнить ещё один колледж', comparePlaceholder: 'Введите другой колледж', specialtyMatch: 'По специальности',
          admissionNote: 'В заявлении можно выбрать до четырёх колледжей и до четырёх специальностей. Лицензию, госзаказ и текущий набор проверяйте отдельно.',
          kazakhstan: 'Казахстан', worldwide: 'Все страны',
          apply: 'Подать заявление через eGov',
        };
  const switchInstitutionKind = (kind: 'university' | 'college') => {
    if (kind === institutionKind) return;
    setInstitutionKind(kind);
    setSpecialtyCode('');
    if (kind === 'college') setCountryCode('KZ');
    changeSearchQuery('');
  };
  const switchCountryCode = (value: '' | 'KZ') => {
    if (value === countryCode) return;
    setCountryCode(value);
    changeSearchQuery('');
  };
  const institutionText = (value: string) => institutionSpecificText(value, institutionKind);

  return <div className="tools-workspace campus-workspace mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
    <section className="campus-search-panel overflow-visible rounded-2xl border border-zinc-800 bg-zinc-900/50">
      <div className="border-b border-zinc-800 px-3 py-2 sm:px-7 sm:py-4"><button type="button" onClick={() => setCampusExplorerOpen(false)} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-xs font-semibold text-zinc-400 hover:bg-zinc-950/50 hover:text-zinc-100"><ArrowLeft className="h-4 w-4" />{copy.back}</button></div>
      <div className="campus-search-layout grid gap-8 p-6 sm:p-8 lg:grid-cols-[1fr_1fr]">
        <div><p className="punch-kicker">{copy.kicker}</p><h1 className="mt-3 max-w-xl text-3xl font-semibold tracking-tight text-zinc-100 sm:text-4xl">{modeCopy.hero}</h1><p className="mt-4 max-w-xl text-sm leading-relaxed text-zinc-400">{modeCopy.intro}</p><div className="mt-8 flex flex-wrap gap-3 text-xs text-zinc-400"><span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-400" />{copy.openLicenses}</span><span className="inline-flex items-center gap-2"><FileSearch className="h-4 w-4 text-emerald-400" />{copy.evidenceVisible}</span></div></div>
        <div className="campus-search-controls min-w-0 w-full rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4 sm:p-5">
          <div className="mb-4 grid grid-cols-2 rounded-xl border border-zinc-800 bg-zinc-900 p-1" role="tablist" aria-label={language === 'kk' ? 'Оқу орнының түрі' : language === 'en' ? 'Institution type' : 'Тип учебного заведения'}><button type="button" role="tab" aria-selected={!isCollegeMode} onClick={() => switchInstitutionKind('university')} className={`min-h-10 rounded-lg px-3 text-xs font-semibold transition-colors ${!isCollegeMode ? 'bg-zinc-100 text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'}`}>{modeCopy.university}</button><button type="button" role="tab" aria-selected={isCollegeMode} onClick={() => switchInstitutionKind('college')} className={`min-h-10 rounded-lg px-3 text-xs font-semibold transition-colors ${isCollegeMode ? 'bg-sky-400 text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'}`}>{modeCopy.college}</button></div>
          {!isCollegeMode && <div className="mb-4 flex flex-wrap gap-2" aria-label={language === 'kk' ? 'Іздеу елі' : language === 'en' ? 'Search country' : 'Страна поиска'}><button type="button" aria-pressed={countryCode === 'KZ'} onClick={() => switchCountryCode('KZ')} className={`min-h-9 shrink-0 rounded-full border px-3 text-xs font-semibold ${countryCode === 'KZ' ? 'border-sky-500 bg-sky-950/50 text-sky-200' : 'border-zinc-800 text-zinc-400'}`}>{modeCopy.kazakhstan}</button><button type="button" aria-pressed={!countryCode} onClick={() => switchCountryCode('')} className={`min-h-9 shrink-0 rounded-full border px-3 text-xs font-semibold ${!countryCode ? 'border-sky-500 bg-sky-950/50 text-sky-200' : 'border-zinc-800 text-zinc-400'}`}>{modeCopy.worldwide}</button></div>}
          <label htmlFor="campus-search" className="text-xs font-sans text-zinc-400">{isCollegeMode ? modeCopy.search : copy.search}</label>
          {isCollegeMode && specialtyCode && <div className="mt-2 flex items-center justify-between gap-3 rounded-lg border border-sky-900/70 bg-sky-950/30 px-3 py-2 text-xs text-sky-200"><span>{modeCopy.filter}: <strong>{specialtyCode}</strong></span><button type="button" onClick={() => { if (!query.trim() || query.trim() === specialtyCode) changeSearchQuery(''); setSpecialtyCode(''); }} className="shrink-0 font-semibold text-sky-300 hover:text-white">{modeCopy.clearFilter}</button></div>}
          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-3 top-4 h-4 w-4 text-zinc-500" />
            <input
              ref={searchInputRef}
              id="campus-search"
              value={query}
              onChange={event => changeSearchQuery(event.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder={isCollegeMode ? (language === 'kk' ? 'Колледж, қала немесе 06130100…' : language === 'en' ? 'College, city, or 06130100…' : 'Колледж, город или 06130100…') : 'NU, MIT, ҚазҰУ, Kyoto University…'}
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={searchResultsOpen}
              aria-controls="campus-search-results"
              aria-activedescendant={activeResultIndex >= 0 ? `campus-result-${activeResultIndex}` : undefined}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-900 py-3 pl-10 pr-10 text-sm text-zinc-100 outline-none transition-colors placeholder:text-zinc-600 focus:border-emerald-500"
            />
            {searching && <LoaderCircle className="pointer-events-none absolute right-3 top-4 h-4 w-4 animate-spin text-emerald-400" />}
            {searchResultsOpen && <div id="campus-search-results" role="listbox" className="absolute z-20 mt-2 max-h-[min(18rem,40dvh)] w-full overscroll-contain overflow-auto rounded-xl border border-zinc-700 bg-zinc-950 p-1 shadow-2xl">
              {results.map((item, index) => {
                const matchLabel = item.match_kind === 'best_wikidata'
                  ? copy.bestMatch
                  : item.match_kind === 'exact'
                    ? copy.exactMatch
                    : item.match_kind === 'specialty'
                      ? modeCopy.specialtyMatch
                      : null;
                return <button
                  type="button"
                  id={`campus-result-${index}`}
                  role="option"
                  aria-selected={index === activeResultIndex}
                  key={institutionKey(item)}
                  onMouseEnter={() => setActiveResultIndex(index)}
                  onClick={() => chooseInstitution(item)}
                  className={`block w-full rounded-lg px-3 py-3 text-left transition-colors ${index === activeResultIndex ? 'bg-zinc-900' : 'hover:bg-zinc-900'}`}
                >
                  <span className="flex items-start justify-between gap-2">
                    <span className="text-sm font-semibold text-zinc-100">{item.name}</span>
                    {matchLabel && <span className="shrink-0 rounded-full border border-emerald-900 bg-emerald-950/60 px-2 py-0.5 text-xs font-semibold text-emerald-300">{matchLabel}</span>}
                  </span>
                  <span className="mt-1 block line-clamp-1 text-xs text-zinc-500">{[item.city || item.region || item.address, item.country_name || item.country, item.official_domain].filter(Boolean).join(' · ')}</span>
                  {isCollegeMode && item.specialties?.length ? <span className="mt-1 block line-clamp-1 text-xs text-sky-300/80">{item.specialties.slice(0, 3).map(specialty => [specialty.code, specialty.title].filter(Boolean).join(' · ')).join(' · ')}</span> : null}
                  {item.matched_alias && <span className="mt-1 block text-xs text-zinc-600">{copy.matchedAs}: {item.matched_alias}</span>}
                </button>;
              })}
              <div className="sticky bottom-0 flex items-center justify-between gap-3 border-t border-zinc-800 bg-zinc-950/95 px-3 py-2 text-xs text-zinc-500 backdrop-blur"><span>{results.length}{searchTotal > results.length ? ` / ${searchTotal}` : ''}</span>{searchHasMore && <button type="button" disabled={searching} onClick={loadMoreSearchResults} className="min-h-9 rounded-lg border border-zinc-700 px-3 font-semibold text-zinc-200 disabled:opacity-60">{language === 'kk' ? 'Тағы көрсету' : language === 'en' ? 'Show more' : 'Показать ещё'}</button>}</div>
            </div>}
          </div>
          {!query && <div className="campus-quick-search mt-3 flex flex-wrap gap-2"><span className="inline-flex w-full items-center text-xs text-zinc-600">{copy.popularSearches}</span>{(isCollegeMode ? POPULAR_COLLEGE_SEARCHES : POPULAR_SEARCHES)[language].map(term => <button type="button" key={term} onClick={() => changeSearchQuery(term)} className="min-h-9 max-w-full rounded-full border border-zinc-800 px-3 text-xs font-semibold text-zinc-300 transition-colors hover:border-emerald-700 hover:text-emerald-300">{term}</button>)}</div>}
          <div aria-live="polite" className="mt-3 min-h-5 text-sm leading-relaxed text-zinc-500">
            {searching ? (isCollegeMode ? modeCopy.searching : copy.searching) : searchWarning ? copy.registryWarning : searchAmbiguous && results.length > 1 ? copy.refineSearch : (query.trim().length >= 2 || Boolean(specialtyCode)) && !busy && results.length === 0 && !error ? (isCollegeMode ? modeCopy.empty : copy.noSearchResults) : (isCollegeMode ? modeCopy.hint : copy.searchHint)}
          </div>
          {isCollegeMode && <div className="mt-2 space-y-2"><a href="https://www.gov.kz/situations/752/intro?lang=ru" target="_blank" rel="noreferrer" className="block rounded-lg border border-zinc-800 bg-zinc-900/50 px-3 py-2 text-sm leading-relaxed text-zinc-400 hover:border-sky-900 hover:text-sky-200">{modeCopy.admissionNote} <span className="text-sky-300">{language === 'kk' ? 'Ресми нұсқаулық ↗' : language === 'en' ? 'Official guidance ↗' : 'Официальная инструкция ↗'}</span></a><a href="https://egov.kz/cms/ru/government-services/for_citizen/pr_5" target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-sky-300 hover:text-white">{modeCopy.apply}<ExternalLink className="h-3.5 w-3.5" /></a></div>}
        </div>
      </div>
    </section>

    {error && <div role="alert" className="mt-5 rounded-xl border border-amber-900/70 bg-amber-950/30 p-4 text-sm text-amber-200">{error}</div>}
    {busy && !profile && <section className="mt-5 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6"><div className="flex items-center gap-3"><LoaderCircle className="h-5 w-5 animate-spin text-emerald-400" /><div><p className="font-semibold">{copy.loading}</p><p className="mt-1 text-xs text-zinc-400">{copy.loadingText}</p></div></div></section>}

    {profile && <>
      <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 sm:p-8"><div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between"><div><p className="punch-kicker">{copy.visualProfile}</p><h2 className="mt-2 text-2xl font-semibold sm:text-3xl">{profile.institution.name}</h2><p className="mt-2 flex items-center gap-2 text-sm text-zinc-400"><MapPin className="h-4 w-4" />{[profile.institution.city || profile.institution.region, profile.institution.country_name || profile.institution.country].filter(Boolean).join(', ')}</p></div><div className="flex flex-wrap items-center gap-2"><span className={`rounded-lg border px-3 py-2 text-xs font-semibold ${profile.profile_status === 'partial' ? 'border-amber-800 bg-amber-950/40 text-amber-200' : 'border-emerald-900 bg-emerald-950/30 text-emerald-300'}`}>{profile.profile_status === 'partial' ? copy.partial : copy.complete}</span><button type="button" disabled={busy} onClick={() => chooseInstitution(profile.institution, true)} className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-200 hover:border-zinc-500 disabled:cursor-wait disabled:opacity-70">{busy ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}{busy ? copy.refreshing : copy.refresh}</button></div></div>{availabilityNotice && profile.assets.length > 0 && <div className="mt-5 rounded-xl border border-amber-900/60 bg-amber-950/20 p-4"><p className="text-sm font-semibold text-amber-100">{institutionText(availabilityNotice.title)}</p><p className="mt-1 text-sm leading-relaxed text-amber-200/80">{institutionText(availabilityNotice.detail)}</p></div>}</section>
      {(profile.institution.institution_kind === 'college' || profile.institution.institution_type === 'college') && (profile.institution.address || profile.institution.specialties?.length) && <section className="mt-4 grid gap-3 rounded-2xl border border-sky-900/60 bg-sky-950/15 p-4 sm:grid-cols-[minmax(0,.75fr)_minmax(0,1.25fr)] sm:p-5"><div><p className="punch-kicker">{language === 'kk' ? 'Ресми каталог' : language === 'en' ? 'Official catalogue' : 'Официальный каталог'}</p>{profile.institution.address && <p className="mt-2 text-sm leading-relaxed text-zinc-300">{profile.institution.address}</p>}{registryUrl && <a href={registryUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-sky-300">{modeCopy.openRegistry}<ExternalLink className="h-3.5 w-3.5" /></a>}</div>{profile.institution.specialties?.length ? <div><p className="text-xs font-sans normal-case tracking-normal text-zinc-500">{language === 'kk' ? 'Мамандықтар' : language === 'en' ? 'Specialties' : 'Специальности'}</p><div className="mt-2 flex max-h-32 flex-wrap gap-2 overflow-auto">{profile.institution.specialties.slice(0, 20).map((specialty, index) => <span key={`${specialty.code}-${index}`} className="rounded-lg border border-zinc-800 bg-zinc-950/50 px-2.5 py-1.5 text-xs text-zinc-300"><strong className="text-sky-300">{specialty.code}</strong>{specialty.title ? ` · ${specialty.title}` : ''}</span>)}</div></div> : null}</section>}
      {profile.refresh_degraded && <div className="mt-4 rounded-xl border border-amber-800/70 bg-amber-950/30 p-4 text-sm leading-relaxed text-amber-100">{copy.refreshDegraded}</div>}

      {sourceSummary.length > 0 && <details open={usesAttributedApis} className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-900/30">
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 sm:px-5">
          <span className="min-w-0"><span className="punch-kicker">{copy.sourceReport}</span><span className="mt-1 block text-sm leading-relaxed text-zinc-400">{copy.sourceStats(checkedSourceCount, workingSourceCount, failedSourceCount, profile.assets.length)}</span></span>
          <ChevronDown className="h-4 w-4 shrink-0 text-zinc-500" />
        </summary>
        <div className="flex snap-x gap-2 overflow-x-auto border-t border-zinc-800 px-4 py-3 sm:flex-wrap sm:overflow-visible sm:px-5">
          {sourceSummary.map(source => <div key={source.id} className="min-w-[11rem] snap-start rounded-xl border border-zinc-800 bg-zinc-950/50 px-3 py-2 sm:min-w-0">
            <div className="flex items-center justify-between gap-3"><span className="text-xs font-semibold text-zinc-200">{source.label}</span><span className={`h-2 w-2 shrink-0 rounded-full ${source.status === 'ok' ? 'bg-emerald-400' : source.status === 'partial' ? 'bg-sky-400' : source.status === 'failed' ? 'bg-amber-400' : 'bg-zinc-600'}`} /></div>
            <p className="mt-1 text-xs text-zinc-500">{copy.sourceStatuses[source.status]}{typeof source.assets === 'number' && source.assets > 0 ? ` · ${copy.materials(source.assets)}` : ''}</p>
          </div>)}
        </div>
        {usesAttributedApis && <p className="border-t border-zinc-800 px-4 py-3 text-sm leading-relaxed text-zinc-500 sm:px-5">{copy.providerNotice}</p>}
      </details>}

      {profile.assets.length === 0 && <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 sm:p-6"><ImageOff className="h-7 w-7 text-zinc-500" /><h3 className="mt-3 text-lg font-semibold text-zinc-100">{institutionText(availabilityNotice?.title || copy.noMaterialsTitle)}</h3><p className="mt-2 max-w-3xl text-sm leading-relaxed text-zinc-400">{institutionText(availabilityNotice?.detail || copy.noMaterialsText)}</p><div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap"><button type="button" disabled={busy} onClick={() => chooseInstitution(profile.institution, true)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 text-xs font-semibold text-zinc-950 disabled:cursor-wait disabled:opacity-70">{busy ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}{busy ? copy.refreshing : copy.retrySearch}</button>{institutionWebsite && <a href={institutionWebsite} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-zinc-700 px-4 text-xs font-semibold text-zinc-200">{isCollegeMode ? modeCopy.openWebsite : copy.openWebsite}<ExternalLink className="h-3.5 w-3.5" /></a>}{registryUrl && <a href={registryUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-zinc-700 px-4 text-xs font-semibold text-zinc-200">{isCollegeMode ? modeCopy.openRegistry : copy.openRegistry}<ExternalLink className="h-3.5 w-3.5" /></a>}<button type="button" onClick={chooseAnotherInstitution} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-zinc-700 px-4 text-xs font-semibold text-zinc-200">{isCollegeMode ? modeCopy.chooseAnother : copy.chooseAnother}</button></div></section>}

      {profile.assets.length > 0 && <section aria-label={mediaCopy.allow} className="mt-6 flex flex-col gap-3 rounded-xl border border-zinc-700 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-2xl text-zinc-400">{mediaCopy.text}</p>
        <button type="button" aria-pressed={allowExternalMedia} onClick={() => setAllowExternalMedia(value => !value)} className="min-h-11 shrink-0 rounded-lg border border-zinc-700 px-4 font-semibold text-emerald-400">{allowExternalMedia ? mediaCopy.block : mediaCopy.allow}</button>
      </section>}
      {profile.assets.length > 0 && <section className="mt-6 grid gap-6 lg:grid-cols-[220px_1fr]">
        <aside className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-3">
          <p className="px-2 pb-2 text-xs font-sans text-zinc-500">{copy.sections}</p>
          <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-2 lg:block lg:space-y-1 lg:overflow-visible lg:pb-0">{CATEGORY_ORDER.map(category => <button type="button" key={category} onClick={() => setFilter(category)} className={`flex min-h-11 w-auto shrink-0 snap-start items-center justify-between gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm transition-colors lg:w-full ${filter === category ? 'bg-zinc-100 font-semibold text-zinc-950' : 'text-zinc-300 hover:bg-zinc-800'}`}><span>{copy.categories[category as keyof typeof copy.categories]}</span>{category !== 'all' && <span className="text-xs opacity-70">{coverage[category] || 0}</span>}</button>)}</div>
          <p className="mt-4 px-2 text-sm leading-relaxed text-zinc-500">{copy.sectionHint}</p>
        </aside>
        <div>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="punch-kicker">{copy.frames}</p><h3 className="mt-1 text-xl font-semibold">{copy.categories[filter as keyof typeof copy.categories]}</h3></div><div className="flex flex-wrap items-center gap-3"><button type="button" onClick={() => setShowLowConfidence(value => !value)} aria-pressed={showLowConfidence} className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${showLowConfidence ? 'border-amber-800 bg-amber-950/50 text-amber-100' : 'border-zinc-700 bg-zinc-950/60 text-zinc-300 hover:border-zinc-500'}`}><EyeOff className="h-3.5 w-3.5" />{showLowConfidence ? copy.hideWeak : copy.showWeak(hiddenLowConfidenceCount)}</button><span className="text-xs text-zinc-500">{copy.materials(visibleAssets.length)}</span></div></div>
          {!showLowConfidence && hiddenLowConfidenceCount > 0 && <p className="mb-4 rounded-lg border border-zinc-800 bg-zinc-950/40 px-3 py-2 text-sm leading-relaxed text-zinc-400">{copy.hiddenWeak}</p>}
          {visibleAssets.length ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{visibleAssets.map(asset => <AssetCard key={asset.id} asset={asset} copy={copy} allowMedia={allowExternalMedia} mediaBlocked={mediaCopy.blocked} onOpen={() => openAsset(asset)} />)}</div> : <div className="rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/30 p-7 text-center sm:p-10"><ImageOff className="mx-auto h-7 w-7 text-zinc-600" /><p className="mt-3 font-semibold text-zinc-300">{copy.emptySection}</p><p className="mt-1 text-sm text-zinc-500">{hiddenLowConfidenceCount > 0 ? copy.emptySectionText : activeCategoryStatus === 'source_failed' ? copy.emptySectionIncomplete : copy.emptySectionConfirmed}</p>{hiddenLowConfidenceCount > 0 ? <button type="button" onClick={() => setShowLowConfidence(true)} className="mt-4 text-sm font-semibold text-emerald-400 hover:text-emerald-300">{copy.showWeakAction}</button> : activeCategoryStatus === 'source_failed' ? <button type="button" disabled={busy} onClick={() => chooseInstitution(profile.institution, true)} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg border border-zinc-700 px-3 text-sm font-semibold text-zinc-200 disabled:opacity-60"><RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />{busy ? copy.refreshing : copy.retrySearch}</button> : null}</div>}
        </div>
      </section>}

      {profile.assets.length > 0 && <section className="mt-6 grid gap-5 lg:grid-cols-2"><article className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5"><p className="punch-kicker">{copy.coverage}</p><h3 className="mt-2 text-xl font-semibold">{copy.found}</h3><div className="mt-5 space-y-3">{CATEGORY_ORDER.slice(1, -1).map(category => <div key={category} className="grid grid-cols-[minmax(80px,130px)_1fr_32px] items-center gap-2 text-xs sm:gap-3"><span className="truncate text-zinc-400">{copy.categories[category as keyof typeof copy.categories]}</span><div className="h-2 overflow-hidden rounded-full bg-zinc-800"><div className="h-full rounded-full bg-emerald-400" style={{ width: `${Math.min(100, (coverage[category] || 0) * 15)}%` }} /></div><span className="text-right font-sans text-zinc-300">{coverage[category] || 0}</span></div>)}</div></article><article className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5"><p className="punch-kicker">{copy.funnel}</p><h3 className="mt-2 text-xl font-semibold">{copy.funnelTitle}</h3><div className="mt-5 grid grid-cols-2 gap-3 text-sm">{[[copy.funnelLabels[0], profile.candidate_count], [copy.funnelLabels[1], profile.license_eligible_count], [copy.funnelLabels[2], profile.duplicate_count], [copy.funnelLabels[3], profile.unclassified_count]].map(([label, value]) => <div key={String(label)} className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-3"><span className="block text-xs text-zinc-500">{label}</span><span className="mt-1 block text-xl font-semibold">{typeof value === 'number' ? value : '-'}</span></div>)}</div></article></section>}

      {filteredOutCount > 0 && <details className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/30"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-left"><span><span className="punch-kicker">{copy.transparency}</span><span className="mt-1 block text-lg font-semibold">{copy.notShown(filteredOutCount)}</span><span className="mt-1 block text-xs text-zinc-400">{copy.notShownText}</span></span><ChevronDown className="h-5 w-5 shrink-0 text-zinc-500 transition-colors group-open:rotate-180" /></summary><div className="grid gap-3 border-t border-zinc-800 p-5 sm:grid-cols-2 xl:grid-cols-4"><div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-3"><span className="text-xs text-zinc-500">{copy.rejectedLabels[0]}</span><strong className="mt-1 block text-xl">{profile.rejected_license_count || 0}</strong></div><div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-3"><span className="text-xs text-zinc-500">{copy.rejectedLabels[1]}</span><strong className="mt-1 block text-xl">{profile.duplicate_count || 0}</strong></div><div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-3"><span className="text-xs text-zinc-500">{copy.rejectedLabels[2]}</span><strong className="mt-1 block text-xl">{profile.rejected_by_vision?.length || 0}</strong></div><div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-3"><span className="text-xs text-zinc-500">{copy.rejectedLabels[3]}</span><strong className="mt-1 block text-xl">{profile.provider_limit_count || 0}</strong></div></div>{profile.rejected_by_vision?.length ? <ul className="space-y-2 border-t border-zinc-800 p-5 text-sm text-zinc-300">{profile.rejected_by_vision.slice(0, 6).map((item, index) => { const sourceUrl = safeHttpsSourceUrl(item.source_url); return <li key={`${item.source_url || item.title}-${index}`} className="flex items-center justify-between gap-3"><span className="truncate">{item.title || copy.untitled}</span>{sourceUrl && <a href={sourceUrl} target="_blank" rel="noreferrer" className="shrink-0 text-xs text-emerald-400 hover:text-emerald-300">{copy.source} <ExternalLink className="ml-1 inline h-3 w-3" /></a>}</li>; })}</ul> : null}</details>}

      <section className={`mt-6 grid gap-5 ${profile.assets.length > 0 ? 'lg:grid-cols-2' : ''}`}>{profile.assets.length > 0 && <article className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5"><div className="flex items-start gap-3"><MessageCircleQuestion className="mt-0.5 h-5 w-5 text-emerald-400" /><div><p className="punch-kicker">{isCollegeMode ? modeCopy.askKicker : copy.askKicker}</p><h3 className="mt-1 text-xl font-semibold">{isCollegeMode ? modeCopy.askTitle : copy.askTitle}</h3></div></div><form onSubmit={ask} className="mt-5 flex flex-col gap-2 sm:flex-row"><input aria-label={isCollegeMode ? modeCopy.askTitle : copy.askTitle} value={question} onChange={event => setQuestion(event.target.value)} minLength={3} maxLength={300} placeholder={isCollegeMode ? modeCopy.askPlaceholder : copy.askPlaceholder} className="min-w-0 flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-3 text-sm outline-none focus:border-emerald-500" /><button type="submit" disabled={asking} className="min-h-11 rounded-lg bg-zinc-100 px-4 text-sm font-semibold text-zinc-950 disabled:opacity-60">{asking ? '…' : copy.ask}</button></form>{answer && <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-950/50 p-3"><p className="text-sm leading-relaxed text-zinc-300">{answer.text}</p>{answer.sources.length > 0 && <div className="mt-3 border-t border-zinc-800 pt-3"><p className="text-xs font-sans normal-case tracking-normal text-zinc-500">{copy.answerSources}</p><ul className="mt-2 space-y-2">{answer.sources.map((source, index) => <li key={`${source.id || index}-${source.url}`}><a href={source.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300">{source.kind || copy.source}<ExternalLink className="h-3 w-3" /></a></li>)}</ul></div>}</div>}</article>}<article className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5"><div className="flex items-start gap-3"><Scale className="mt-0.5 h-5 w-5 text-emerald-400" /><div className="min-w-0 flex-1"><p className="punch-kicker">{copy.compareKicker}</p><h3 className="mt-1 flex items-center gap-2 text-xl font-semibold">{isCollegeMode ? modeCopy.compareTitle : copy.compareTitle}{comparing && <LoaderCircle className="h-4 w-4 shrink-0 animate-spin text-emerald-400" />}</h3></div></div><div className="relative mt-5"><input aria-label={isCollegeMode ? modeCopy.compareTitle : copy.compareTitle} value={compareQuery} disabled={comparing} onChange={event => setCompareQuery(event.target.value)} placeholder={isCollegeMode ? modeCopy.comparePlaceholder : copy.comparePlaceholder} className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-3 text-sm outline-none focus:border-emerald-500 disabled:cursor-wait disabled:opacity-60" />{compareResults.length > 0 && <div className="absolute z-20 mt-2 max-h-[min(18rem,40dvh)] w-full overflow-auto rounded-xl border border-zinc-700 bg-zinc-950 p-1 shadow-2xl">{compareResults.map(item => <button type="button" disabled={comparing} key={institutionKey(item)} onClick={() => compareWith(item)} className="block w-full rounded-lg px-3 py-3 text-left hover:bg-zinc-900 disabled:opacity-60"><span className="block text-sm font-semibold">{item.name}</span><span className="text-xs text-zinc-500">{[item.city || item.region || item.address, item.country_name || item.country].filter(Boolean).join(' · ')}</span></button>)}</div>}</div>{comparison && <div className="mt-4 overflow-auto"><p className="mb-2 text-xs text-zinc-500">{comparison.comparable === false ? copy.compareCaution : copy.compareSame}</p><table className="w-full text-left text-xs"><thead><tr className="border-b border-zinc-800"><th className="pb-2 text-zinc-500">{copy.section}</th>{comparedProfiles.map(item => <th key={institutionKey(item.institution)} className="pb-2 px-2 text-zinc-300">{item.institution.name}</th>)}</tr></thead><tbody>{CATEGORY_ORDER.slice(1, -1).map(category => <tr key={category} className="border-b border-zinc-900"><td className="py-2 text-zinc-400">{copy.categories[category as keyof typeof copy.categories]}</td>{comparedProfiles.map(item => <td key={institutionKey(item.institution)} className="px-2 py-2 font-sans">{item.coverage[category] || 0}</td>)}</tr>)}</tbody></table></div>}</article></section>
    </>}

    {selectedAsset && <div role="dialog" aria-modal="true" aria-label={copy.sourceDialog} className="tool-modal campus-source-modal mobile-modal-backdrop fixed inset-0 z-50 flex items-end bg-black/75 p-3 backdrop-blur-sm sm:items-center sm:justify-center" onMouseDown={event => { if (event.target === event.currentTarget) setSelectedAsset(null); }}>
      <div className="mobile-modal-panel mobile-modal-panel--sheet flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-950 shadow-2xl">
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-zinc-800 bg-zinc-950/95 p-4 sm:p-5"><div className="min-w-0"><p className="punch-kicker">{copy.passport}</p><h3 className="mt-2 break-words text-lg font-semibold">{selectedAsset.title || copy.imageSource}</h3></div><button type="button" onClick={() => setSelectedAsset(null)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100" aria-label={copy.close}><X className="h-5 w-5" /></button></div>
        <div className="mobile-modal-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5">
        {!allowExternalMedia && <div className="mb-4 rounded-xl border border-zinc-700 p-3 text-sm"><p className="text-zinc-400">{mediaCopy.text}</p><button type="button" onClick={() => setAllowExternalMedia(true)} className="mt-2 min-h-11 font-semibold text-emerald-400">{mediaCopy.allow}</button></div>}
        <div className="relative min-h-44 overflow-hidden rounded-xl bg-zinc-900">
          <ResilientImage allowed={allowExternalMedia} sources={[selectedAsset.image_url, selectedAsset.thumbnail_url]} alt={selectedAsset.title || copy.material} loading="eager" className="max-h-[45vh] min-h-44 w-full object-contain" fallback={<span className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-5 text-center text-sm text-zinc-500"><ImageOff className="h-8 w-8 text-zinc-700" />{allowExternalMedia ? copy.imageUnavailable : mediaCopy.blocked}</span>} />
        </div>
        {selectedTrust && selectedTrustKey && SelectedTrustIcon && <div className={`mt-5 rounded-xl border p-3 ${selectedTrust.className}`}><div className="flex items-center gap-2 text-sm font-semibold"><SelectedTrustIcon className="h-4 w-4" />{copy.trust[selectedTrustKey][0]}</div><p className="mt-1 text-xs opacity-85">{copy.trust[selectedTrustKey][1]} {copy.evidenceDisclaimer}</p></div>}
        <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-xs text-zinc-500">{copy.provider}</dt><dd className="mt-1 break-words text-zinc-200">{selectedAsset.provider || copy.notProvided}</dd></div>
          <div><dt className="text-xs text-zinc-500">{copy.author}</dt><dd className="mt-1 break-words text-zinc-200">{selectedCreatorUrl ? <a href={selectedCreatorUrl} target="_blank" rel="noreferrer" className="text-emerald-400 hover:text-emerald-300">{selectedAsset.author || copy.notProvided}</a> : selectedAsset.author || copy.notProvided}</dd></div>
          <div><dt className="text-xs text-zinc-500">{copy.license}</dt><dd className="mt-1 break-words text-zinc-200">{selectedLicenseUrl ? <a href={selectedLicenseUrl} target="_blank" rel="noreferrer" className="text-emerald-400 hover:text-emerald-300">{selectedAsset.license || copy.pending}</a> : selectedAsset.license || copy.pending}</dd>{selectedAsset.license_verified === false && <p className="mt-1 text-sm leading-relaxed text-amber-300/80">{copy.verifyLicense}</p>}</div>
          <div><dt className="text-xs text-zinc-500">{copy.category}</dt><dd className="mt-1 text-zinc-200">{copy.categories[(selectedAsset.category || 'unknown') as keyof typeof copy.categories] || selectedAsset.category}</dd></div>
          <div><dt className="text-xs text-zinc-500">{copy.evidenceCount}</dt><dd className="mt-1 text-zinc-200">{selectedAsset.reliability?.supporting ?? selectedAsset.evidence_level ?? copy.notSpecified}</dd></div>
        </dl>
        {selectedAsset.evidence?.length ? <div className="mt-5"><p className="text-xs font-sans text-zinc-500">{copy.evidence}</p><ul className="mt-2 space-y-2">{selectedAsset.evidence.map((evidence, index) => {
          const evidenceUrl = safeHttpsSourceUrl(evidence.url);
          const label = evidence.label || evidence.title || evidence.detail || copy.evidenceItem;
          return <li key={index} className={evidence.supports === false ? 'text-sm text-amber-200' : 'text-sm text-zinc-300'}>{evidenceUrl ? <a className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300" href={evidenceUrl} target="_blank" rel="noreferrer">{label} <ExternalLink className="h-3.5 w-3.5" /></a> : label}</li>;
        })}</ul></div> : null}
        {selectedSourceUrl && <a href={selectedSourceUrl} target="_blank" rel="noreferrer" className="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-zinc-100 px-4 py-3 text-sm font-semibold text-zinc-950 sm:w-auto">{copy.openOriginal} <ArrowUpRight className="h-4 w-4" /></a>}
        </div>
      </div>
    </div>}
  </div>;
};
