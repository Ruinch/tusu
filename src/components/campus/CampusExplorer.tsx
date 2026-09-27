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
  name: string;
  city?: string;
  country?: string;
  country_name?: string;
  official_domain?: string;
  match_kind?: 'exact' | 'best_wikidata' | 'name' | 'similar';
  matched_alias?: string;
};

type CampusSearchResult = {
  items: CampusInstitution[];
  ambiguous: boolean;
  warning: boolean;
};

type CampusAsset = {
  id: string;
  title?: string;
  thumbnail_url?: string;
  image_url?: string;
  source_url?: string;
  author?: string;
  license?: string;
  category?: string;
  status?: string;
  evidence_level?: string | number;
  uploaded_at?: string;
  captured_at?: string;
  reliability?: { level?: 'high' | 'medium' | 'low'; supporting?: number; disputed?: boolean };
  evidence?: Array<{ label?: string; title?: string; url?: string; kind?: string; detail?: string; supports?: boolean }>;
};

type CampusProfile = {
  institution: CampusInstitution & Record<string, unknown>;
  assets: CampusAsset[];
  coverage?: Record<string, number>;
  category_status?: Record<string, string>;
  profile_status?: 'complete' | 'partial';
  warnings?: string[];
  timings?: Record<string, number>;
  candidate_count?: number;
  license_eligible_count?: number;
  duplicate_count?: number;
  rejected_license_count?: number;
  unclassified_count?: number;
  rejected_by_vision?: Array<{ title?: string; source_url?: string; scene?: string }>;
  source_events?: Array<{ source?: string; provider?: string; count?: number; outcome?: string }>;
};

type CampusAnswer = {
  text: string;
  sources: Array<{ id?: string; kind?: string; url: string }>;
};

// Atlas is a first-party module of TYSU.AI. Keeping this relative is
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
    noMaterialsTitle: 'Проверенных фотографий пока нет', noMaterialsText: 'Это не оценка университета. Atlas нашёл его в реестре, но не нашёл фотографий одновременно с открытой лицензией и достаточными основаниями. Можно открыть сайт вуза, повторить проверку позже или выбрать другой вариант.', sourceIncompleteTitle: 'Проверка источников не завершена', sourceIncompleteText: 'Atlas подтвердил университет в открытом реестре, но часть источников не ответила, поэтому безопасно показать фотографии пока нельзя. Откройте сайт из реестра или повторите проверку позже.', openWebsite: 'Открыть сайт вуза', openRegistry: 'Запись в открытом реестре', chooseAnother: 'Выбрать другой вуз', partialTitle: 'Показаны доступные проверенные материалы', partialText: 'Часть открытых источников временно не ответила. Мы не заполняем пропуски неподтверждёнными фото.',
    assetAlt: 'Материал кампуса', material: 'Материал', openMaterial: 'Материал из открытого источника', authorUnknown: 'Автор не указан', licensePending: 'Лицензия уточняется', checkSource: 'Проверить источник',
    searchError: 'Не удалось выполнить поиск. Попробуйте ещё раз.', profileError: 'Не удалось собрать профиль университета. Попробуйте ещё раз.', registryError: 'Не удалось найти университет в открытом реестре.', noAnswer: 'В собранных источниках ответа нет.', answerError: 'Не удалось получить ответ из собранных источников.', compareError: 'Сравнение сейчас недоступно. Попробуйте ещё раз.',
    back: 'К маршруту поступления', kicker: '// TYSU ATLAS · КАМПУСЫ', hero: 'Университет — не только требования. Посмотрите, где вы будете учиться.', intro: 'TYSU Atlas собирает проверяемый визуальный профиль: кампус, общежития и студенческая жизнь — с первоисточником и лицензией у каждого кадра.', openLicenses: 'Открытые лицензии', evidenceVisible: 'Основания видны', search: 'НАЙТИ УНИВЕРСИТЕТ', searchHint: 'Ищите по полному названию, сокращению, русскому или казахскому варианту.', popularSearches: 'Быстрый поиск', searching: 'Ищем по ROR и Wikidata…', noSearchResults: 'Ничего не найдено. Введите полное официальное название вуза или добавьте город.', refineSearch: 'Найдено несколько организаций — выберите нужную по городу и домену.', registryWarning: 'Реестр ответил не полностью. Показаны найденные совпадения; поиск можно повторить.', bestMatch: 'Лучшее совпадение', exactMatch: 'Точное совпадение', matchedAs: 'Совпало с названием',
    loading: 'Собираем проверяемый профиль', loadingText: 'Ищем лицензированные материалы и не подменяем отсутствующие данные догадками.', previewAlt: 'Предпросмотр кампуса', visualProfile: '// ВИЗУАЛЬНЫЙ ПРОФИЛЬ', partial: 'Профиль собран частично', complete: 'Профиль собран', refresh: 'Обновить', sections: 'РАЗДЕЛЫ ПРОФИЛЯ', sectionHint: 'Городские кадры не считаются фотографиями кампуса. Пустой раздел и недоступный источник — разные состояния.', frames: '// КАДРЫ И КОНТЕКСТ', hideWeak: 'Скрыть слабые основания', showWeak: (count: number) => `Показать слабые (${count})`, materials: (count: number) => `${count} материалов`, hiddenWeak: 'Слабые кадры скрыты по умолчанию: у них недостаточно независимых оснований. Их можно открыть вручную.', emptySection: 'В этом разделе нет подтверждённых кадров', emptySectionText: 'Можно включить материалы со слабыми основаниями или выбрать другой раздел.', showWeakAction: 'Показать слабые основания →',
    coverage: '// ПОЛНОТА ИСТОЧНИКОВ', found: 'Что удалось найти', funnel: '// КАК ОТОБРАНЫ КАДРЫ', funnelTitle: 'Воронка проверки', funnelLabels: ['Кандидаты', 'С лицензией', 'Повторы исключены', 'Требуют проверки'], transparency: '// ПРОЗРАЧНОСТЬ ОТБОРА', notShown: (count: number) => `Не показано в галерее: ${count}`, notShownText: 'Фото без лицензии, повторы и нерелевантные кадры не попадают в подборку.', rejectedLabels: ['Без открытой лицензии', 'Повторы', 'Сняты визуальной проверкой'], untitled: 'Кадр без названия', source: 'Источник',
    askKicker: '// СПРОСИТЕ О ВУЗЕ', askTitle: 'Ответ только из собранных источников', askPlaceholder: 'Например: есть ли общежитие?', ask: 'Спросить', answerSources: 'Источники ответа', compareKicker: '// СРАВНЕНИЕ ПОКРЫТИЯ', compareTitle: 'Сравнить ещё один вуз', comparePlaceholder: 'Введите другой университет', compareCaution: 'Сравнивайте осторожно: один из профилей собран неполностью.', compareSame: 'Оба профиля собраны одной методикой.', section: 'Раздел',
    sourceDialog: 'Источник материала', passport: '// ПАСПОРТ МАТЕРИАЛА', imageSource: 'Источник изображения', close: 'Закрыть', evidenceDisclaimer: 'Это уровень оснований, а не вероятность поступления или доказательство точного места съёмки.', author: 'Автор', notProvided: 'Не указан источником', license: 'Лицензия', pending: 'Уточняется', category: 'Категория', evidenceCount: 'Независимых оснований', notSpecified: 'Не указано', evidence: 'ОСНОВАНИЯ', openEvidence: 'Открыть основание', evidenceItem: 'Основание', openOriginal: 'Открыть первоисточник',
  },
  kk: {
    categories: { all: 'Барлық кадр', campus: 'Кампус', dormitory: 'Жатақхана', classroom: 'Аудиториялар', library: 'Кітапхана', sports: 'Спорт', laboratories: 'Зертханалар', student_life: 'Студенттік өмір', city: 'Қала', unknown: 'Тексеру қажет' },
    trust: { high: ['Негізі мықты', 'Үш немесе одан көп тәуелсіз растау.'], medium: ['Негіз бар', 'Екі тәуелсіз растау.'], low: ['Тексеру қажет', 'Бір немесе одан аз негіз; кадрды абайлап бағалаңыз.'] },
    serviceUnavailable: 'TYSU Atlas уақытша қолжетімсіз', networkError: 'TYSU Atlas зерттеу модуліне қосылу мүмкін болмады. Кейінірек профильді жаңартып көріңіз.', notFound: 'Университет ашық тізілімнен табылмады. Толық атауын немесе басқа транслитерацияны қолданып көріңіз.', university: 'Университет',
    noMaterialsTitle: 'Расталған фотосуреттер әзірге жоқ', noMaterialsText: 'Бұл университетке берілген баға емес. Atlas университетті тізілімнен тапты, бірақ ашық лицензиясы және жеткілікті негізі бар фотосурет таба алмады. Университет сайтын ашуға, тексеруді кейін қайталауға немесе басқа нұсқаны таңдауға болады.', sourceIncompleteTitle: 'Дереккөздерді тексеру аяқталмады', sourceIncompleteText: 'Atlas университетті ашық тізілімнен растады, бірақ кейбір дереккөздер жауап бермеді. Сондықтан фотосуреттерді қауіпсіз көрсету әзірге мүмкін емес. Тізілімдегі сайтты ашыңыз немесе тексеруді кейін қайталаңыз.', openWebsite: 'Университет сайтын ашу', openRegistry: 'Ашық тізілімдегі жазба', chooseAnother: 'Басқа университетті таңдау', partialTitle: 'Қолжетімді тексерілген материалдар көрсетілді', partialText: 'Кейбір ашық дереккөздер уақытша жауап бермеді. Бос орынды расталмаған фотомен толтырмаймыз.',
    assetAlt: 'Кампус материалы', material: 'Материал', openMaterial: 'Ашық дереккөз материалы', authorUnknown: 'Автор көрсетілмеген', licensePending: 'Лицензия нақтылануда', checkSource: 'Дереккөзді тексеру',
    searchError: 'Іздеу орындалмады. Қайта көріңіз.', profileError: 'Университет профилін жинау мүмкін болмады. Қайта көріңіз.', registryError: 'Университет ашық тізілімнен табылмады.', noAnswer: 'Жиналған дереккөздерде жауап жоқ.', answerError: 'Жиналған дереккөздерден жауап алу мүмкін болмады.', compareError: 'Салыстыру қазір қолжетімсіз. Қайта көріңіз.',
    back: 'Оқуға түсу бағытына оралу', kicker: '// TYSU ATLAS · КАМПУСТАР', hero: 'Университет — тек талаптар емес. Қайда оқитыныңызды көріңіз.', intro: 'TYSU Atlas тексерілетін визуалды профильді жинайды: кампус, жатақхана және студенттік өмір — әр кадрдың бастапқы дереккөзі мен лицензиясы бар.', openLicenses: 'Ашық лицензиялар', evidenceVisible: 'Негіздер көрінеді', search: 'УНИВЕРСИТЕТТІ ТАБУ', searchHint: 'Толық атауы, қысқартуы, қазақша немесе орысша нұсқасы бойынша іздеңіз.', popularSearches: 'Жылдам іздеу', searching: 'ROR және Wikidata ішінен іздеп жатырмыз…', noSearchResults: 'Ештеңе табылмады. ЖОО-ның толық ресми атауын немесе қаланы енгізіңіз.', refineSearch: 'Бірнеше ұйым табылды — қала мен домен бойынша керегін таңдаңыз.', registryWarning: 'Тізілім толық жауап бермеді. Табылған сәйкестіктер көрсетілді; іздеуді қайталауға болады.', bestMatch: 'Үздік сәйкестік', exactMatch: 'Дәл сәйкестік', matchedAs: 'Осы атаумен сәйкес келді',
    loading: 'Тексерілетін профиль жиналуда', loadingText: 'Лицензияланған материалдарды іздейміз және жоқ деректі болжаммен толтырмаймыз.', previewAlt: 'Кампус алдын ала көрінісі', visualProfile: '// ВИЗУАЛДЫ ПРОФИЛЬ', partial: 'Профиль ішінара жиналды', complete: 'Профиль жиналды', refresh: 'Жаңарту', sections: 'ПРОФИЛЬ БӨЛІМДЕРІ', sectionHint: 'Қала кадрлары кампус фотосы болып саналмайды. Бос бөлім мен қолжетімсіз дереккөз — екі бөлек жағдай.', frames: '// КАДРЛАР ЖӘНЕ КОНТЕКСТ', hideWeak: 'Әлсіз негіздерді жасыру', showWeak: (count: number) => `Әлсіздерін көрсету (${count})`, materials: (count: number) => `${count} материал`, hiddenWeak: 'Негізі жеткіліксіз кадрлар әдепкіде жасырылған. Оларды қолмен ашуға болады.', emptySection: 'Бұл бөлімде расталған кадр жоқ', emptySectionText: 'Негізі әлсіз материалдарды қосыңыз немесе басқа бөлімді таңдаңыз.', showWeakAction: 'Әлсіз негіздерді көрсету →',
    coverage: '// ДЕРЕККӨЗДЕР ТОЛЫҚТЫҒЫ', found: 'Не табылды', funnel: '// КАДРЛАР ҚАЛАЙ ТАҢДАЛДЫ', funnelTitle: 'Тексеру сүзгісі', funnelLabels: ['Кандидаттар', 'Лицензиясы бар', 'Қайталанғаны алынды', 'Тексеру қажет'], transparency: '// ІРІКТЕУ АШЫҚТЫҒЫ', notShown: (count: number) => `Галереяда көрсетілмеді: ${count}`, notShownText: 'Лицензиясыз фото, қайталау және қатысы жоқ кадрлар іріктеуге кірмейді.', rejectedLabels: ['Ашық лицензиясыз', 'Қайталаулар', 'Визуалды тексеруден өтпеді'], untitled: 'Атаусыз кадр', source: 'Дереккөз',
    askKicker: '// УНИВЕРСИТЕТ ТУРАЛЫ СҰРАҢЫЗ', askTitle: 'Жауап тек жиналған дереккөздерден', askPlaceholder: 'Мысалы: жатақхана бар ма?', ask: 'Сұрау', answerSources: 'Жауап дереккөздері', compareKicker: '// ҚАМТУДЫ САЛЫСТЫРУ', compareTitle: 'Тағы бір университетті салыстыру', comparePlaceholder: 'Басқа университетті енгізіңіз', compareCaution: 'Абайлап салыстырыңыз: профильдердің бірі толық жиналмаған.', compareSame: 'Екі профиль де бір әдіспен жиналды.', section: 'Бөлім',
    sourceDialog: 'Материал дереккөзі', passport: '// МАТЕРИАЛ ПАСПОРТЫ', imageSource: 'Сурет дереккөзі', close: 'Жабу', evidenceDisclaimer: 'Бұл негіз деңгейі ғана; оқуға түсу ықтималдығы немесе түсірілім орнының нақты дәлелі емес.', author: 'Автор', notProvided: 'Дереккөзде көрсетілмеген', license: 'Лицензия', pending: 'Нақтылануда', category: 'Санат', evidenceCount: 'Тәуелсіз негіздер', notSpecified: 'Көрсетілмеген', evidence: 'НЕГІЗДЕР', openEvidence: 'Негізді ашу', evidenceItem: 'Негіз', openOriginal: 'Бастапқы дереккөзді ашу',
  },
  en: {
    categories: { all: 'All images', campus: 'Campus', dormitory: 'Dormitories', classroom: 'Classrooms', library: 'Library', sports: 'Sport', laboratories: 'Laboratories', student_life: 'Student life', city: 'City', unknown: 'Needs review' },
    trust: { high: ['Strong evidence', 'Three or more independent supporting sources.'], medium: ['Supported', 'Two independent supporting sources.'], low: ['Needs review', 'One or fewer supporting sources; assess this image carefully.'] },
    serviceUnavailable: 'TYSU Atlas is temporarily unavailable', networkError: 'The TYSU Atlas research module could not be reached. Try refreshing the profile later.', notFound: 'The university was not found in the open registry. Try its full name or another transliteration.', university: 'University',
    noMaterialsTitle: 'No verified campus photos yet', noMaterialsText: 'This is not a rating of the university. Atlas found the institution in the registry, but found no photos with both an open licence and sufficient evidence. Open the university website, try again later, or choose another option.', sourceIncompleteTitle: 'Source check is incomplete', sourceIncompleteText: 'Atlas verified the institution’s open-registry record, but some sources did not respond, so no photos can be shown safely yet. Open the registered website or try the check again later.', openWebsite: 'Open university website', openRegistry: 'Open-registry record', chooseAnother: 'Choose another university', partialTitle: 'Available verified material is shown', partialText: 'Some open sources did not respond. We do not fill gaps with unverified images.',
    assetAlt: 'Campus material', material: 'Material', openMaterial: 'Material from an open source', authorUnknown: 'Author not stated', licensePending: 'Licence pending review', checkSource: 'Check source',
    searchError: 'Search failed. Please try again.', profileError: 'The university profile could not be built. Please try again.', registryError: 'The university could not be found in the open registry.', noAnswer: 'The collected sources do not contain an answer.', answerError: 'An answer could not be produced from the collected sources.', compareError: 'Comparison is unavailable right now. Please try again.',
    back: 'Back to admissions route', kicker: '// TYSU ATLAS · CAMPUSES', hero: 'A university is more than requirements. See where you may study.', intro: 'TYSU Atlas builds a verifiable visual profile of the campus, dorms and student life, with an original source and licence for every image.', openLicenses: 'Open licences', evidenceVisible: 'Evidence is visible', search: 'FIND A UNIVERSITY', searchHint: 'Search by full name, acronym, or a Russian or Kazakh name variant.', popularSearches: 'Quick search', searching: 'Searching ROR and Wikidata…', noSearchResults: 'No matches found. Try the institution’s full official name or add its city.', refineSearch: 'Several organisations matched — choose the right city and domain.', registryWarning: 'The registry returned a partial response. Showing available matches; you can retry the search.', bestMatch: 'Best match', exactMatch: 'Exact match', matchedAs: 'Matched name',
    loading: 'Building a verifiable profile', loadingText: 'We look for licensed material and never replace missing data with guesses.', previewAlt: 'Campus preview', visualProfile: '// VISUAL PROFILE', partial: 'Profile partially complete', complete: 'Profile complete', refresh: 'Refresh', sections: 'PROFILE SECTIONS', sectionHint: 'City images are not counted as campus images. An empty section and an unavailable source are different states.', frames: '// IMAGES AND CONTEXT', hideWeak: 'Hide weak evidence', showWeak: (count: number) => `Show weak (${count})`, materials: (count: number) => `${count} materials`, hiddenWeak: 'Images with insufficient independent evidence are hidden by default. You can reveal them manually.', emptySection: 'No verified images in this section', emptySectionText: 'Show material with weak evidence or choose another section.', showWeakAction: 'Show weak evidence →',
    coverage: '// SOURCE COVERAGE', found: 'What was found', funnel: '// HOW IMAGES WERE SELECTED', funnelTitle: 'Verification funnel', funnelLabels: ['Candidates', 'Licensed', 'Duplicates removed', 'Needs review'], transparency: '// SELECTION TRANSPARENCY', notShown: (count: number) => `Not shown in the gallery: ${count}`, notShownText: 'Unlicensed, duplicate and irrelevant images are excluded.', rejectedLabels: ['No open licence', 'Duplicates', 'Rejected by visual review'], untitled: 'Untitled image', source: 'Source',
    askKicker: '// ASK ABOUT THE UNIVERSITY', askTitle: 'Answers only from collected sources', askPlaceholder: 'For example: are dormitories available?', ask: 'Ask', answerSources: 'Answer sources', compareKicker: '// COVERAGE COMPARISON', compareTitle: 'Compare another university', comparePlaceholder: 'Enter another university', compareCaution: 'Compare carefully: one profile is incomplete.', compareSame: 'Both profiles were built with the same method.', section: 'Section',
    sourceDialog: 'Material source', passport: '// MATERIAL RECORD', imageSource: 'Image source', close: 'Close', evidenceDisclaimer: 'This is an evidence level, not an admission probability or proof of the exact shooting location.', author: 'Author', notProvided: 'Not stated by the source', license: 'Licence', pending: 'Pending review', category: 'Category', evidenceCount: 'Independent sources', notSpecified: 'Not stated', evidence: 'EVIDENCE', openEvidence: 'Open evidence', evidenceItem: 'Evidence', openOriginal: 'Open original source',
  },
} satisfies Record<AppLanguage, Record<string, unknown>>;

async function campusApi<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, { signal });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.detail || payload.error || 'CAMPUS_SERVICE_UNAVAILABLE');
  return payload as T;
}

function getInstitutionSearch(data: unknown, fallbackName: string): CampusSearchResult {
  const record = data as Record<string, unknown>;
  const items = (record.items || record.results || record.institutions || []) as Array<Record<string, unknown>>;
  return {
    items: items.map(item => ({
    ror_id: String(item.ror_id || item.id || ''), name: String(item.name || item.title || fallbackName),
    city: typeof item.city === 'string' ? item.city : undefined,
    country: typeof item.country === 'string' ? item.country : undefined,
    country_name: typeof item.country_name === 'string' ? item.country_name : undefined,
    official_domain: typeof item.official_domain === 'string' ? item.official_domain : undefined,
    match_kind: ['exact', 'best_wikidata', 'name', 'similar'].includes(String(item.match_kind))
      ? item.match_kind as CampusInstitution['match_kind']
      : undefined,
    matched_alias: typeof item.matched_alias === 'string' ? item.matched_alias : undefined,
    })).filter(item => item.ror_id),
    ambiguous: record.ambiguous === true,
    warning: typeof record.warning === 'string' && record.warning.length > 0,
  };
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
      || (profile.source_events || []).some(event => event.outcome === 'source_failed');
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

function AssetCard({ asset, onOpen, copy }: { asset: CampusAsset; onOpen: () => void; copy: (typeof CAMPUS_COPY)[AppLanguage] }) {
  const image = asset.thumbnail_url || asset.image_url;
  const trustKey = getTrust(asset);
  const trust = TRUST_STYLE[trustKey];
  const TrustIcon = trust.Icon;
  return <article className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50 text-left">
    <button type="button" onClick={onOpen} className="group relative block aspect-[4/3] w-full overflow-hidden bg-zinc-950">
      {image ? <img src={image} alt={asset.title || copy.assetAlt} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]" /> : <ImageOff className="absolute inset-0 m-auto h-7 w-7 text-zinc-700" />}
      <span className="absolute left-3 top-3 rounded-md border border-zinc-700 bg-zinc-950/80 px-2 py-1 text-[10px] font-mono text-zinc-200">{copy.categories[(asset.category || 'unknown') as keyof typeof copy.categories] || asset.category || copy.material}</span>
      <span className={`absolute right-3 top-3 inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold ${trust.className}`}><TrustIcon className="h-3 w-3" />{copy.trust[trustKey][0]}</span>
    </button>
    <div className="p-3">
      <p className="line-clamp-2 min-h-10 text-sm font-semibold text-zinc-100">{asset.title || copy.openMaterial}</p>
      <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-zinc-400"><span className="truncate">{asset.author || copy.authorUnknown}</span><span>{asset.license || copy.licensePending}</span></div>
      <button type="button" onClick={onOpen} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300">{copy.checkSource} <ChevronRight className="h-3.5 w-3.5" /></button>
    </div>
  </article>;
}

export const CampusExplorer: React.FC = () => {
  const { setCampusExplorerOpen, campusTarget } = useApp();
  const { language } = useLanguage();
  const copy = CAMPUS_COPY[language];
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CampusInstitution[]>([]);
  const [profile, setProfile] = useState<CampusProfile | null>(null);
  const [preview, setPreview] = useState<CampusAsset[]>([]);
  const [filter, setFilter] = useState('all');
  const [busy, setBusy] = useState(false);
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
    if (trimmed.length < 2) {
      setResults([]);
      setSearchAmbiguous(false);
      setSearchWarning(false);
      setSearching(false);
      return;
    }
    const controller = new AbortController();
    setSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const search = getInstitutionSearch(
          await campusApi(`/api/search/suggest?q=${encodeURIComponent(trimmed)}`, controller.signal),
          copy.university,
        );
        if (controller.signal.aborted) return;
        setResults(search.items);
        setSearchAmbiguous(search.ambiguous);
        setSearchWarning(search.warning);
        setActiveResultIndex(search.items.length ? 0 : -1);
        setError('');
      } catch (reason) {
        if (!controller.signal.aborted) setError(userFacingError(reason, copy.searchError, copy));
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 260);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, copy]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      if (compareQuery.trim().length < 2) { setCompareResults([]); return; }
      try {
        const search = getInstitutionSearch(
          await campusApi(`/api/search/suggest?q=${encodeURIComponent(compareQuery.trim())}`, controller.signal),
          copy.university,
        );
        if (!controller.signal.aborted) setCompareResults(search.items);
      } catch { if (!controller.signal.aborted) setCompareResults([]); }
    }, 260);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [compareQuery, copy]);

  const allFilteredAssets = useMemo(() => (profile?.assets?.length ? profile.assets : preview).filter(asset => filter === 'all' || (asset.category || 'unknown') === filter), [profile, preview, filter]);
  const visibleAssets = useMemo(() => allFilteredAssets.filter(asset => showLowConfidence || getTrust(asset) !== 'low'), [allFilteredAssets, showLowConfidence]);
  const hiddenLowConfidenceCount = allFilteredAssets.length - visibleAssets.length;
  const coverage = profile?.coverage || {};

  const chooseInstitution = async (institution: CampusInstitution, refresh = false) => {
    profileAbortRef.current?.abort();
    const controller = new AbortController();
    profileAbortRef.current = controller;
    const requestId = ++profileRequestRef.current;
    selectedQueryRef.current = institution.name;
    setBusy(true); setSearching(false); setError(''); setProfile(null); setPreview([]); setResults([]); setQuery(institution.name); setFilter('all'); setComparison(null); setAnswer(null);
    setSearchAmbiguous(false); setSearchWarning(false); setActiveResultIndex(-1);
    const profilePath = `/api/profiles/${encodeURIComponent(institution.ror_id)}${refresh ? '?refresh=true' : ''}`;
    try {
      // One cold research job is more reliable than racing preview and full
      // pipelines against the same public Wikimedia/ROR limits.
      const data = await campusApi<CampusProfile>(profilePath, controller.signal);
      if (requestId === profileRequestRef.current && !controller.signal.aborted) setProfile(data);
    } catch (reason) {
      if (!controller.signal.aborted && requestId === profileRequestRef.current) {
        setError(userFacingError(reason, copy.profileError, copy));
      }
    } finally {
      if (requestId === profileRequestRef.current) setBusy(false);
    }
  };

  useEffect(() => {
    if (!campusTarget?.name) return;
    const controller = new AbortController();
    setBusy(true);
    selectedQueryRef.current = campusTarget.name;
    setQuery(campusTarget.name);
    campusApi(`/api/search/suggest?q=${encodeURIComponent(campusTarget.name)}`, controller.signal)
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
          setActiveResultIndex(candidates.length ? 0 : -1);
          setBusy(false);
        }
      })
      .catch(reason => { if (!controller.signal.aborted) { setError(userFacingError(reason, copy.registryError, copy)); setBusy(false); } });
    return () => controller.abort();
  // The target changes only when navigation explicitly opens TYSU Atlas for a programme.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campusTarget?.name, campusTarget?.city, copy]);

  const openAsset = async (asset: CampusAsset) => {
    setSelectedAsset(asset);
    if (!profile || !asset.id) return;
    try { setSelectedAsset(await campusApi<CampusAsset>(`/api/assets/${encodeURIComponent(asset.id)}?ror_id=${encodeURIComponent(profile.institution.ror_id)}`)); }
    catch { /* The card still keeps its safe, already loaded metadata. */ }
  };

  const ask = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!profile || question.trim().length < 3) return;
    setAsking(true); setAnswer(null);
    try {
      const data = await campusApi<{ answer?: string; text?: string; sources?: Array<{ id?: string; kind?: string; url?: string }> }>(`/api/profiles/${encodeURIComponent(profile.institution.ror_id)}/ask?q=${encodeURIComponent(question.trim())}&lang=${encodeURIComponent(language)}`);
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
    setBusy(true); setError(''); setCompareQuery(''); setCompareResults([]);
    try {
      setComparison(await campusApi<Record<string, unknown>>(`/api/compare?left=${encodeURIComponent(profile.institution.ror_id)}&right=${encodeURIComponent(institution.ror_id)}`));
    } catch (reason) { setError(userFacingError(reason, copy.compareError, copy)); }
    finally { setBusy(false); }
  };

  const comparedProfiles = (comparison?.profiles || []) as Array<{ institution: CampusInstitution; coverage: Record<string, number>; profile_status: string }>;
  const availabilityNotice = profile ? profileNotice(profile, copy) : null;
  const institutionWebsite = profile ? safeHttpsSourceUrl(profile.institution.official_website ?? profile.institution.website) : null;
  const registryUrl = profile
    ? safeHttpsSourceUrl(String(profile.institution.ror_id).startsWith('https://ror.org/')
      ? profile.institution.ror_id
      : `https://ror.org/${String(profile.institution.ror_id).replace(/^\/+/, '')}`)
    : null;
  const filteredOutCount = profile ? (profile.rejected_license_count || 0) + (profile.duplicate_count || 0) + (profile.rejected_by_vision?.length || 0) : 0;
  const selectedTrustKey = selectedAsset ? getTrust(selectedAsset) : null;
  const selectedTrust = selectedTrustKey ? TRUST_STYLE[selectedTrustKey] : null;
  const SelectedTrustIcon = selectedTrust?.Icon;
  const changeSearchQuery = (value: string) => {
    profileAbortRef.current?.abort();
    profileRequestRef.current += 1;
    selectedQueryRef.current = null;
    setBusy(false);
    setQuery(value);
    setProfile(null);
    setPreview([]);
    setResults([]);
    setError('');
    setComparison(null);
    setSearchAmbiguous(false);
    setSearchWarning(false);
    setActiveResultIndex(-1);
  };
  const chooseAnotherInstitution = () => {
    changeSearchQuery('');
    window.requestAnimationFrame(() => {
      searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      searchInputRef.current?.focus({ preventScroll: true });
    });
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

  return <div className="mx-auto w-full max-w-7xl px-3 py-5 sm:px-6 sm:py-7 lg:px-8">
    <section className="punch-card overflow-visible rounded-3xl border border-zinc-800 bg-zinc-900/50">
      <div className="border-b border-zinc-800 px-3 py-2 sm:px-7 sm:py-4"><button type="button" onClick={() => setCampusExplorerOpen(false)} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-xs font-semibold text-zinc-400 hover:bg-zinc-950/50 hover:text-zinc-100"><ArrowLeft className="h-4 w-4" />{copy.back}</button></div>
      <div className="grid gap-8 px-5 py-9 sm:px-8 lg:grid-cols-[1.08fr_.92fr] lg:py-12">
        <div><p className="punch-kicker">{copy.kicker}</p><h1 className="mt-3 max-w-xl text-3xl font-bold tracking-tight text-zinc-100 sm:text-5xl">{copy.hero}</h1><p className="mt-4 max-w-xl text-sm leading-relaxed text-zinc-400">{copy.intro}</p><div className="mt-7 flex flex-wrap gap-3 text-xs text-zinc-400"><span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-400" />{copy.openLicenses}</span><span className="inline-flex items-center gap-2"><FileSearch className="h-4 w-4 text-emerald-400" />{copy.evidenceVisible}</span></div></div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4 sm:p-5">
          <label htmlFor="campus-search" className="text-xs font-mono text-zinc-400">{copy.search}</label>
          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-zinc-500" />
            <input
              ref={searchInputRef}
              id="campus-search"
              value={query}
              onChange={event => changeSearchQuery(event.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="NU, MIT, ҚазҰУ, Kyoto University…"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={searchResultsOpen}
              aria-controls="campus-search-results"
              aria-activedescendant={activeResultIndex >= 0 ? `campus-result-${activeResultIndex}` : undefined}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-900 py-3 pl-10 pr-10 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-emerald-500"
            />
            {searching && <LoaderCircle className="pointer-events-none absolute right-3 top-3.5 h-4 w-4 animate-spin text-emerald-400" />}
            {searchResultsOpen && <div id="campus-search-results" role="listbox" className="absolute z-20 mt-2 max-h-[min(18rem,40dvh)] w-full overscroll-contain overflow-auto rounded-xl border border-zinc-700 bg-zinc-950 p-1 shadow-2xl">
              {results.map((item, index) => {
                const matchLabel = item.match_kind === 'best_wikidata'
                  ? copy.bestMatch
                  : item.match_kind === 'exact'
                    ? copy.exactMatch
                    : null;
                return <button
                  type="button"
                  id={`campus-result-${index}`}
                  role="option"
                  aria-selected={index === activeResultIndex}
                  key={item.ror_id}
                  onMouseEnter={() => setActiveResultIndex(index)}
                  onClick={() => chooseInstitution(item)}
                  className={`block w-full rounded-lg px-3 py-3 text-left transition ${index === activeResultIndex ? 'bg-zinc-900' : 'hover:bg-zinc-900'}`}
                >
                  <span className="flex items-start justify-between gap-2">
                    <span className="text-sm font-semibold text-zinc-100">{item.name}</span>
                    {matchLabel && <span className="shrink-0 rounded-full border border-emerald-900 bg-emerald-950/60 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">{matchLabel}</span>}
                  </span>
                  <span className="mt-1 block text-xs text-zinc-500">{[item.city, item.country_name || item.country, item.official_domain].filter(Boolean).join(' · ')}</span>
                  {item.matched_alias && <span className="mt-1 block text-[11px] text-zinc-600">{copy.matchedAs}: {item.matched_alias}</span>}
                </button>;
              })}
            </div>}
          </div>
          {!query && <div className="mt-3 flex flex-wrap items-center gap-2"><span className="text-[11px] text-zinc-600">{copy.popularSearches}</span>{POPULAR_SEARCHES[language].map(term => <button type="button" key={term} onClick={() => changeSearchQuery(term)} className="min-h-9 rounded-full border border-zinc-800 px-3 text-xs font-semibold text-zinc-300 transition hover:border-emerald-700 hover:text-emerald-300">{term}</button>)}</div>}
          <div aria-live="polite" className="mt-3 min-h-5 text-xs leading-relaxed text-zinc-500">
            {searching ? copy.searching : searchWarning ? copy.registryWarning : searchAmbiguous && results.length > 1 ? copy.refineSearch : query.trim().length >= 2 && !busy && results.length === 0 && !error ? copy.noSearchResults : copy.searchHint}
          </div>
        </div>
      </div>
    </section>

    {error && <div role="alert" className="mt-5 rounded-xl border border-amber-900/70 bg-amber-950/30 p-4 text-sm text-amber-200">{error}</div>}
    {busy && <section className="mt-5 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6"><div className="flex items-center gap-3"><LoaderCircle className="h-5 w-5 animate-spin text-emerald-400" /><div><p className="font-semibold">{copy.loading}</p><p className="mt-1 text-xs text-zinc-400">{copy.loadingText}</p></div></div>{preview.length > 0 && <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6">{preview.slice(0, 6).map(asset => <div key={asset.id} className="aspect-square overflow-hidden rounded-lg bg-zinc-950">{(asset.thumbnail_url || asset.image_url) && <img src={asset.thumbnail_url || asset.image_url} alt={copy.previewAlt} className="h-full w-full object-cover" />}</div>)}</div>}</section>}

    {profile && <>
      <section className="mt-6 rounded-3xl border border-zinc-800 bg-zinc-900/40 p-5 sm:p-7"><div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between"><div><p className="punch-kicker">{copy.visualProfile}</p><h2 className="mt-2 text-2xl font-bold sm:text-3xl">{profile.institution.name}</h2><p className="mt-2 flex items-center gap-1.5 text-sm text-zinc-400"><MapPin className="h-4 w-4" />{[profile.institution.city, profile.institution.country_name || profile.institution.country].filter(Boolean).join(', ')}</p></div><div className="flex flex-wrap items-center gap-2"><span className={`rounded-lg border px-3 py-2 text-xs font-semibold ${profile.profile_status === 'partial' ? 'border-amber-800 bg-amber-950/40 text-amber-200' : 'border-emerald-900 bg-emerald-950/30 text-emerald-300'}`}>{profile.profile_status === 'partial' ? copy.partial : copy.complete}</span><button type="button" onClick={() => chooseInstitution(profile.institution, true)} className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-200 hover:border-zinc-500"><RefreshCw className="h-3.5 w-3.5" />{copy.refresh}</button></div></div>{availabilityNotice && profile.assets.length > 0 && <div className="mt-5 rounded-xl border border-amber-900/60 bg-amber-950/20 p-4"><p className="text-sm font-semibold text-amber-100">{availabilityNotice.title}</p><p className="mt-1 text-xs leading-relaxed text-amber-200/80">{availabilityNotice.detail}</p></div>}</section>

      {profile.assets.length === 0 && <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 sm:p-6"><ImageOff className="h-7 w-7 text-zinc-500" /><h3 className="mt-3 text-lg font-semibold text-zinc-100">{availabilityNotice?.title || copy.noMaterialsTitle}</h3><p className="mt-2 max-w-3xl text-sm leading-relaxed text-zinc-400">{availabilityNotice?.detail || copy.noMaterialsText}</p><div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">{institutionWebsite && <a href={institutionWebsite} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 text-xs font-bold text-zinc-950">{copy.openWebsite}<ExternalLink className="h-3.5 w-3.5" /></a>}{registryUrl && <a href={registryUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-zinc-700 px-4 text-xs font-semibold text-zinc-200">{copy.openRegistry}<ExternalLink className="h-3.5 w-3.5" /></a>}<button type="button" onClick={chooseAnotherInstitution} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-zinc-700 px-4 text-xs font-semibold text-zinc-200">{copy.chooseAnother}</button></div></section>}

      {profile.assets.length > 0 && <section className="mt-6 grid gap-6 lg:grid-cols-[220px_1fr]">
        <aside className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-3">
          <p className="px-2 pb-2 text-xs font-mono text-zinc-500">{copy.sections}</p>
          <div className="flex gap-2 overflow-x-auto pb-2 lg:block lg:space-y-1 lg:overflow-visible lg:pb-0">{CATEGORY_ORDER.map(category => <button type="button" key={category} onClick={() => setFilter(category)} className={`flex min-h-11 w-auto shrink-0 items-center justify-between gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm transition lg:w-full ${filter === category ? 'bg-zinc-100 font-semibold text-zinc-950' : 'text-zinc-300 hover:bg-zinc-800'}`}><span>{copy.categories[category as keyof typeof copy.categories]}</span>{category !== 'all' && <span className="text-xs opacity-70">{coverage[category] || 0}</span>}</button>)}</div>
          <p className="mt-4 px-2 text-xs leading-relaxed text-zinc-500">{copy.sectionHint}</p>
        </aside>
        <div>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="punch-kicker">{copy.frames}</p><h3 className="mt-1 text-xl font-bold">{copy.categories[filter as keyof typeof copy.categories]}</h3></div><div className="flex flex-wrap items-center gap-3"><button type="button" onClick={() => setShowLowConfidence(value => !value)} aria-pressed={showLowConfidence} className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${showLowConfidence ? 'border-amber-800 bg-amber-950/50 text-amber-100' : 'border-zinc-700 bg-zinc-950/60 text-zinc-300 hover:border-zinc-500'}`}><EyeOff className="h-3.5 w-3.5" />{showLowConfidence ? copy.hideWeak : copy.showWeak(hiddenLowConfidenceCount)}</button><span className="text-xs text-zinc-500">{copy.materials(visibleAssets.length)}</span></div></div>
          {!showLowConfidence && hiddenLowConfidenceCount > 0 && <p className="mb-4 rounded-lg border border-zinc-800 bg-zinc-950/40 px-3 py-2 text-xs leading-relaxed text-zinc-400">{copy.hiddenWeak}</p>}
          {visibleAssets.length ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{visibleAssets.map(asset => <AssetCard key={asset.id} asset={asset} copy={copy} onOpen={() => openAsset(asset)} />)}</div> : <div className="rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/30 p-10 text-center"><ImageOff className="mx-auto h-7 w-7 text-zinc-600" /><p className="mt-3 font-semibold text-zinc-300">{copy.emptySection}</p><p className="mt-1 text-sm text-zinc-500">{copy.emptySectionText}</p>{hiddenLowConfidenceCount > 0 && <button type="button" onClick={() => setShowLowConfidence(true)} className="mt-4 text-sm font-semibold text-emerald-400 hover:text-emerald-300">{copy.showWeakAction}</button>}</div>}
        </div>
      </section>}

      {profile.assets.length > 0 && <section className="mt-6 grid gap-5 lg:grid-cols-2"><article className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5"><p className="punch-kicker">{copy.coverage}</p><h3 className="mt-2 text-xl font-bold">{copy.found}</h3><div className="mt-5 space-y-3">{CATEGORY_ORDER.slice(1, -1).map(category => <div key={category} className="grid grid-cols-[minmax(80px,130px)_1fr_32px] items-center gap-2 text-xs sm:gap-3"><span className="truncate text-zinc-400">{copy.categories[category as keyof typeof copy.categories]}</span><div className="h-2 overflow-hidden rounded-full bg-zinc-800"><div className="h-full rounded-full bg-emerald-400" style={{ width: `${Math.min(100, (coverage[category] || 0) * 15)}%` }} /></div><span className="text-right font-mono text-zinc-300">{coverage[category] || 0}</span></div>)}</div></article><article className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5"><p className="punch-kicker">{copy.funnel}</p><h3 className="mt-2 text-xl font-bold">{copy.funnelTitle}</h3><div className="mt-5 grid grid-cols-2 gap-3 text-sm">{[[copy.funnelLabels[0], profile.candidate_count], [copy.funnelLabels[1], profile.license_eligible_count], [copy.funnelLabels[2], profile.duplicate_count], [copy.funnelLabels[3], profile.unclassified_count]].map(([label, value]) => <div key={String(label)} className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-3"><span className="block text-xs text-zinc-500">{label}</span><span className="mt-1 block text-xl font-bold">{typeof value === 'number' ? value : '—'}</span></div>)}</div></article></section>}

      {filteredOutCount > 0 && <details className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/30"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-left"><span><span className="punch-kicker">{copy.transparency}</span><span className="mt-1 block text-lg font-bold">{copy.notShown(filteredOutCount)}</span><span className="mt-1 block text-xs text-zinc-400">{copy.notShownText}</span></span><ChevronDown className="h-5 w-5 shrink-0 text-zinc-500 transition group-open:rotate-180" /></summary><div className="grid gap-3 border-t border-zinc-800 p-5 sm:grid-cols-3"><div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-3"><span className="text-xs text-zinc-500">{copy.rejectedLabels[0]}</span><strong className="mt-1 block text-xl">{profile.rejected_license_count || 0}</strong></div><div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-3"><span className="text-xs text-zinc-500">{copy.rejectedLabels[1]}</span><strong className="mt-1 block text-xl">{profile.duplicate_count || 0}</strong></div><div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-3"><span className="text-xs text-zinc-500">{copy.rejectedLabels[2]}</span><strong className="mt-1 block text-xl">{profile.rejected_by_vision?.length || 0}</strong></div></div>{profile.rejected_by_vision?.length ? <ul className="space-y-2 border-t border-zinc-800 p-5 text-sm text-zinc-300">{profile.rejected_by_vision.slice(0, 6).map((item, index) => <li key={`${item.source_url || item.title}-${index}`} className="flex items-center justify-between gap-3"><span className="truncate">{item.title || copy.untitled}</span>{item.source_url && <a href={item.source_url} target="_blank" rel="noreferrer" className="shrink-0 text-xs text-emerald-400 hover:text-emerald-300">{copy.source} <ExternalLink className="ml-1 inline h-3 w-3" /></a>}</li>)}</ul> : null}</details>}

      <section className={`mt-6 grid gap-5 ${profile.assets.length > 0 ? 'lg:grid-cols-2' : ''}`}>{profile.assets.length > 0 && <article className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5"><div className="flex items-start gap-3"><MessageCircleQuestion className="mt-0.5 h-5 w-5 text-emerald-400" /><div><p className="punch-kicker">{copy.askKicker}</p><h3 className="mt-1 text-xl font-bold">{copy.askTitle}</h3></div></div><form onSubmit={ask} className="mt-5 flex gap-2"><input value={question} onChange={event => setQuestion(event.target.value)} minLength={3} placeholder={copy.askPlaceholder} className="min-w-0 flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm outline-none focus:border-emerald-500" /><button type="submit" disabled={asking} className="rounded-lg bg-zinc-100 px-4 text-sm font-semibold text-zinc-950 disabled:opacity-60">{asking ? '…' : copy.ask}</button></form>{answer && <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-950/50 p-3"><p className="text-sm leading-relaxed text-zinc-300">{answer.text}</p>{answer.sources.length > 0 && <div className="mt-3 border-t border-zinc-800 pt-3"><p className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">{copy.answerSources}</p><ul className="mt-2 space-y-1.5">{answer.sources.map((source, index) => <li key={`${source.id || index}-${source.url}`}><a href={source.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300">{source.kind || copy.source}<ExternalLink className="h-3 w-3" /></a></li>)}</ul></div>}</div>}</article>}<article className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5"><div className="flex items-start gap-3"><Scale className="mt-0.5 h-5 w-5 text-emerald-400" /><div><p className="punch-kicker">{copy.compareKicker}</p><h3 className="mt-1 text-xl font-bold">{copy.compareTitle}</h3></div></div><div className="relative mt-5"><input value={compareQuery} onChange={event => setCompareQuery(event.target.value)} placeholder={copy.comparePlaceholder} className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm outline-none focus:border-emerald-500" />{compareResults.length > 0 && <div className="absolute z-20 mt-2 w-full rounded-xl border border-zinc-700 bg-zinc-950 p-1 shadow-2xl">{compareResults.map(item => <button type="button" key={item.ror_id} onClick={() => compareWith(item)} className="block w-full rounded-lg px-3 py-2.5 text-left hover:bg-zinc-900"><span className="block text-sm font-semibold">{item.name}</span><span className="text-xs text-zinc-500">{[item.city, item.country_name || item.country].filter(Boolean).join(' · ')}</span></button>)}</div>}</div>{comparison && <div className="mt-4 overflow-auto"><p className="mb-2 text-xs text-zinc-500">{comparison.comparable === false ? copy.compareCaution : copy.compareSame}</p><table className="w-full text-left text-xs"><thead><tr className="border-b border-zinc-800"><th className="pb-2 text-zinc-500">{copy.section}</th>{comparedProfiles.map(item => <th key={item.institution.ror_id} className="pb-2 px-2 text-zinc-300">{item.institution.name}</th>)}</tr></thead><tbody>{CATEGORY_ORDER.slice(1, -1).map(category => <tr key={category} className="border-b border-zinc-900"><td className="py-2 text-zinc-400">{copy.categories[category as keyof typeof copy.categories]}</td>{comparedProfiles.map(item => <td key={item.institution.ror_id} className="px-2 py-2 font-mono">{item.coverage[category] || 0}</td>)}</tr>)}</tbody></table></div>}</article></section>
    </>}

    {selectedAsset && <div role="dialog" aria-modal="true" aria-label={copy.sourceDialog} className="fixed inset-0 z-50 flex items-end bg-black/75 p-3 backdrop-blur-sm sm:items-center sm:justify-center"><div className="max-h-[90vh] w-full max-w-2xl overflow-auto rounded-2xl border border-zinc-700 bg-zinc-950 p-5 shadow-2xl"><div className="flex items-start justify-between gap-4"><div><p className="punch-kicker">{copy.passport}</p><h3 className="mt-2 text-lg font-bold">{selectedAsset.title || copy.imageSource}</h3></div><button type="button" onClick={() => setSelectedAsset(null)} className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100" aria-label={copy.close}><X className="h-5 w-5" /></button></div>{(selectedAsset.image_url || selectedAsset.thumbnail_url) && <img src={selectedAsset.image_url || selectedAsset.thumbnail_url} alt={selectedAsset.title || copy.material} className="mt-5 max-h-[45vh] w-full rounded-xl object-contain bg-zinc-900" />}{selectedTrust && selectedTrustKey && SelectedTrustIcon && <div className={`mt-5 rounded-xl border p-3 ${selectedTrust.className}`}><div className="flex items-center gap-2 text-sm font-semibold"><SelectedTrustIcon className="h-4 w-4" />{copy.trust[selectedTrustKey][0]}</div><p className="mt-1 text-xs opacity-85">{copy.trust[selectedTrustKey][1]} {copy.evidenceDisclaimer}</p></div>}<dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2"><div><dt className="text-xs text-zinc-500">{copy.author}</dt><dd className="mt-1 text-zinc-200">{selectedAsset.author || copy.notProvided}</dd></div><div><dt className="text-xs text-zinc-500">{copy.license}</dt><dd className="mt-1 text-zinc-200">{selectedAsset.license || copy.pending}</dd></div><div><dt className="text-xs text-zinc-500">{copy.category}</dt><dd className="mt-1 text-zinc-200">{copy.categories[(selectedAsset.category || 'unknown') as keyof typeof copy.categories] || selectedAsset.category}</dd></div><div><dt className="text-xs text-zinc-500">{copy.evidenceCount}</dt><dd className="mt-1 text-zinc-200">{selectedAsset.reliability?.supporting ?? selectedAsset.evidence_level ?? copy.notSpecified}</dd></div></dl>{selectedAsset.evidence?.length ? <div className="mt-5"><p className="text-xs font-mono text-zinc-500">{copy.evidence}</p><ul className="mt-2 space-y-2">{selectedAsset.evidence.map((evidence, index) => <li key={index} className={evidence.supports === false ? 'text-sm text-amber-200' : 'text-sm text-zinc-300'}>{evidence.url ? <a className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300" href={evidence.url} target="_blank" rel="noreferrer">{evidence.label || evidence.title || evidence.detail || copy.openEvidence} <ExternalLink className="h-3.5 w-3.5" /></a> : evidence.label || evidence.title || evidence.detail || copy.evidenceItem}</li>)}</ul></div> : null}{selectedAsset.source_url && <a href={selectedAsset.source_url} target="_blank" rel="noreferrer" className="mt-6 inline-flex items-center gap-2 rounded-lg bg-zinc-100 px-4 py-2.5 text-sm font-semibold text-zinc-950">{copy.openOriginal} <ArrowUpRight className="h-4 w-4" /></a>}</div></div>}
  </div>;
};
