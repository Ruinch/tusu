import type { ChachAction, ChatMessage, ReviewDocument, SafeContext } from './chachPayload.js';

const URL_PATTERN = /(?:https?:\/\/|www\.)[^\s<>{}"']+|(?<![\p{L}\p{N}@])(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,62})\.)+(?:xn--[a-z0-9-]{2,59}|[\p{L}]{2,63})(?:\/[^\s<>{}"']*)?/giu;
const DATE_SEPARATOR = '[-/.\\u2010-\\u2015\\u2212\\ufe58\\ufe63\\uff0d]';
const MONTH_NAME = '(?:January|Jan\\.?|February|Feb\\.?|March|Mar\\.?|April|Apr\\.?|May|June|Jun\\.?|July|Jul\\.?|August|Aug\\.?|September|Sept?\\.?|October|Oct\\.?|November|Nov\\.?|December|Dec\\.?|январ(?:я|ь)|янв\\.?|феврал(?:я|ь)|февр\\.?|март(?:а)?|мар\\.?|апрел(?:я|ь)|апр\\.?|ма[йя]|июн(?:я|ь)|июн\\.?|июл(?:я|ь)|июл\\.?|август(?:а)?|авг\\.?|сентябр(?:я|ь)|сент?\\.?|октябр(?:я|ь)|окт\\.?|ноябр(?:я|ь)|нояб?\\.?|декабр(?:я|ь)|дек\\.?|қаңтар|ақпан|наурыз|сәуір|мамыр|маусым|шілде|тамыз|қыркүйек|қазан|қараша|желтоқсан|qantar|aqpan|nauryz|sauir|mamyr|mausym|shilde|tamyz|qyrkuyek|qazan|qarasha|jeltoqsan)';
const DATE_DAY = '(?:0?[1-9]|[12]\\d|3[01])';
const DATE_YEAR = '(?:19|20)\\d{2}';
const DATE_PATTERN = new RegExp(
  `\\b${DATE_YEAR}${DATE_SEPARATOR}(?:0?[1-9]|1[0-2])${DATE_SEPARATOR}${DATE_DAY}\\b|\\b${DATE_DAY}\\.(?:0?[1-9]|1[0-2])\\.${DATE_YEAR}\\b|\\b(?:${DATE_DAY}${DATE_SEPARATOR}(?:0?[1-9]|1[0-2])|(?:0?[1-9]|1[0-2])${DATE_SEPARATOR}${DATE_DAY})${DATE_SEPARATOR}${DATE_YEAR}\\b|(?<![\\p{L}\\p{N}])(?:${DATE_YEAR}\\s+(?:жылғы|zhylgy|jyly)\\s+${DATE_DAY}\\s*[-]?\\s*${MONTH_NAME}|${MONTH_NAME}\\s+${DATE_DAY}(?:st|nd|rd|th|-?(?:го|е))?(?:,)?\\s+${DATE_YEAR}|${DATE_DAY}(?:st|nd|rd|th|-?(?:го|е))?\\s*[-]?\\s*${MONTH_NAME}(?:,)?\\s+${DATE_YEAR})(?![\\p{L}\\p{N}])`,
  'giu',
);
const NUMBER_PATTERN = /\d{1,3}(?:[\s\u00a0,]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?/gu;
const NON_ASCII_DIGIT = /(?![0-9])\p{N}/u;
const OBFUSCATING_FORMAT = /(?:\u00ad|\u034f|\u061c|[\u115f-\u1160]|[\u17b4-\u17b5]|[\u180b-\u180f]|[\u200b-\u200f]|[\u202a-\u202e]|[\u2060-\u206f]|\ufeff)/u;
const RESIDUAL_COMBINING_IN_WORD = /(?:\p{L}\p{M}+|\p{M}+\p{L})/u;
const SIGNED_QUANTITY = /(?:^|[^\p{L}\p{N}])[+\-−﹣－]\s*\d|\d\s*\+(?!\p{L})/u;
const WORDED_NEGATIVE_QUANTITY = /(?:\bminus|\bnegative|минус|отрицательн[\p{L}]*|теріс|teris)\s+\d/iu;
const PROBABILITY_CONTEXT = /(?:вероятн|шанс|перспектив[\p{L}]*\s+поступ|возможност[\p{L}]*\s+поступ|probab|chance|odds|likelihood|prospects?\s+(?:for|of)\s+admission|possibility\s+of\s+admission|acceptance\s+rate|(?:likely|certain)\s+(?:acceptance|to\s+be\s+(?:admitted|accepted))|ықтимал|қабылдану\s+мүмкін|оқуға\s+түсу\s+мүмкінд|(?:y|i)qtimal|qabyldan[\p{L}]*\s+mumkin|oquga\s+tus[\p{L}]*\s+mumkin)/iu;
const ADMISSION_OUTCOME_CONTEXT = /(?:admitt|admission|acceptance|get\s+in|successful\s+application|зачисл|поступ|при[её]м|қабылдан|оқуға\s+түс|qabyldan|oquga\s+tus|oqyga\s+tus)/iu;
const FORECAST_LANGUAGE = /(?:likely|certain|sure|chance|odds|probab|prospect|possibility|predict|indicat|means?\b|prove|favou?r|should\s+get\s+in|вероятн|шанс|скорее|наверняка|перспектив|означа|предсказыва|указывает|гарантир|ықтимал|мүмкін|болашағ|білдір|көрсет|кепіл|(?:y|i)qtimal|mumkin|bolashaq|bildir|korset|kepildik|kebildik)/iu;
const DOUBLE_NEGATED_ADMISSION = /(?:\bnot\s+not\b|\bisn['’]?t\s+not\b|(?<!\p{L})не\s+не(?!\p{L})|(?<!\p{L})емес\s+емес(?!\p{L})|\bemes\s+emes\b)/iu;
const SAFE_ADMISSION_DISCLAIMER = /(?:\b(?:readiness|match|profile[- ]fit|score|index|it|this)\b.{0,48}\b(?:isn['’]?t|is\s+not|must\s+not\s+be|should\s+not\s+be|cannot\s+be|can['’]?t\s+be)\s+(?:(?:interpreted|treated|understood|read)\s+)?(?:as\s+)?(?:the\s+|an?\s+)?(?:(?:admission|acceptance)\s+)?(?:probability|chance)(?:\s+of\s+(?:admission|acceptance))?|\bdo\s+not\s+(?:treat|interpret|read)\b.{0,64}\bas\s+(?:the\s+|an?\s+)?(?:(?:admission|acceptance)\s+)?(?:probability|chance)|\bdoes\s+not\s+(?:mean|show|represent|predict|indicate)\b.{0,32}\b(?:(?:admission|acceptance)\s+)?(?:probability|chance)|\b(?:I|we|it|this|no\s+one|nobody|nothing|no\s+(?:score|index|metric))\b.{0,24}\b(?:cannot|can['’]?t|do\s+not|don['’]?t|does\s+not|doesn['’]?t|never)?\s*guarantee(?:s)?\s+(?:your\s+)?(?:admission|acceptance)|\b(?:admission|acceptance)\s+(?:is\s+)?(?:not|never|by\s+no\s+means)\s+(?:guaranteed|certain|assured)|\b(?:cannot|can['’]?t|impossible\s+to)\s+predict\s+(?:admission|acceptance)|(?:индекс|готовност|оценк|показател)[\p{L}\s\d%.,—:-]{0,48}(?:не\s+(?:является|означает|показывает|отражает|предсказывает)|нельзя\s+(?:считать|трактовать|рассматривать|интерпретировать)|не\s+следует\s+(?:считать|трактовать|рассматривать|интерпретировать)).{0,24}(?:вероятност|шанс)|(?:ничто|никто|никак[\p{L}]*\s+(?:балл|индекс|показатель)).{0,24}не\s+гарантиру[\p{L}]*\s+(?:поступлени|зачислени)|(?:поступлени|зачислени|при[её]м)[\p{L}]*\s+(?:не|никогда\s+не)\s+гарантирован[\p{L}]*|(?:дайындық|сәйкестік|көрсеткіш)[\p{L}\s\d%.,—:-]{0,48}(?:оқуға\s+түсу\s+)?ықтималдығ[\p{L}]*\s+емес|ықтималдығ[\p{L}]*\s+(?:деп\s+санауға\s+болмайды|ретінде\s+түсіндірілмеуі\s+керек|білдірмейді|көрсетпейді)|(?:қабылдануға|оқуға\s+түсуге)\s+кепілдік\s+(?:жоқ|берілмейді|бермейді)|ешкім.{0,24}(?:оқуға\s+түсуге|қабылдануға)\s+кепілдік\s+бере\s+алмайды|(?:daiyndyq|saikestik|korsetkish)[\p{L}\s\d%.,—:-]{0,48}(?:oquga\s+tusu\s+)?(?:y|i)qtimaldyg[\p{L}]*\s+emes|(?:y|i)qtimaldyg[\p{L}]*\s+(?:dep\s+sanauga\s+bolmaidy|retinde\s+tusindirilmeui\s+kerek|bildirmeidi|korsetpeidi)|(?:qabyldanuga|oquga\s+tusuge)\s+ke?pildik\s+(?:joq|berilmeidi|bermeidi))/giu;
const SAFE_SCORE_GUARANTEE_DISCLAIMER = /\b(?:readiness|match|profile[- ]fit|score|index|metric)\b.{0,48}\b(?:cannot|can['’]?t|do\s+not|don['’]?t|does\s+not|doesn['’]?t|never)\s+guarantee(?:s)?\s+(?:your\s+)?(?:admission|acceptance)/giu;
const SAFE_NATURAL_ADMISSION_DISCLAIMER = /(?:\b(?:readiness|match|profile[- ]fit|score|index|metric)\b.{0,48}\bshould\s+not\s+be\s+confused\s+with\s+(?:the\s+|an?\s+)?(?:likelihood|probability|chance)(?:\s+of\s+(?:admission|acceptance))?|(?:это\s+)?не\s+(?:вероятност[\p{L}]*|шанс[\p{L}]*)\s+поступ[\p{L}]*|(?:бұл\s+)?(?:қабылдану|оқуға\s+түсу)\s+ықтималдығ[\p{L}]*\s+емес|(?:қабылдану\s+мүмкіндігі|оқуға\s+түсу\s+мүмкіндігі)\s+ретінде\s+түсіндірілмеуі\s+керек|(?:bul\s+)?(?:qabyldanu|oquga\s+tusu)\s+(?:y|i)qtimaldyg[\p{L}]*\s+emes|(?:qabyldanu\s+mumkindigi|oquga\s+tusu\s+mumkindigi)\s+retinde\s+tusindirilmeui\s+kerek)/giu;
const SAFE_NEGATED_FORECAST_DISCLAIMER = /(?:\b(?:this|the)\s+(?:order|verdict|ranking|recommendation|analysis)\b[^,;.!?]{0,32}\b(?:does\s+not|doesn['’]?t|cannot|can['’]?t)\s+(?:(?:guarantee|predict|indicate|show|represent)\s+(?:your\s+)?(?:admission|acceptance)|mean\s+(?:that\s+)?you\s+will\s+be\s+(?:admitted|accepted))|(?:эт(?:о|от|а|и)|порядок|вердикт|рейтинг|рекомендац[\p{L}]*|анализ)[^;.!?]{0,40}не\s+(?:(?:гарантиру[\p{L}]*|предсказыва[\p{L}]*|указыв[\p{L}]*|показыва[\p{L}]*)\s+(?:ваше\s+)?(?:поступ[\p{L}]*|зачисл[\p{L}]*|при[её]м)|означа[\p{L}]*\s*,?\s*что\s+вы\s+(?:поступите|будете\s+зачислены))|(?:бұл|тәртіп|қорытынды|рейтинг|ұсыныс|талдау)[^,;.!?]{0,64}(?:оқуға\s+түс[\p{L}]*|қабылдан[\p{L}]*)[^,;.!?]{0,24}(?:кепілдік\s+бермейді|білдірмейді|көрсетпейді|болжамайды)|(?:bul|tartip|retteu|qorytyndy|reiting|usynys|taldau)[^,;.!?]{0,64}(?:oquga\s+tus[\p{L}]*|qabyldan[\p{L}]*)[^,;.!?]{0,24}(?:ke?pildik\s+bermeidi|bildirmeidi|korsetpeidi|bolzhamaydy))/giu;
const SAFE_GUARANTEE_QA = /(?:is\s+)?(?:admission|acceptance)\s+guaranteed\?\s*(?:no|not\s+at\s+all)|(?:поступление|зачисление|при[её]м)\s+гарантирован[оы]?\?\s*нет|қабылдану(?:ға)?\s+кепілдік\s+бар\s+ма\?\s*жоқ/giu;
const CATEGORICAL_ADMISSION_GUARANTEE = /(?:\b(?:you\s+)?(?:will|shall)\s+(?:definitely\s+|certainly\s+|surely\s+)?(?:be\s+)?(?:admitted|accepted)\b|\b(?:the\s+)?(?:university|college|school)\s+will\s+(?:admit|accept)\s+you\b|\byou\s+are\s+(?:(?:certain|sure|guaranteed)\s+to\s+be\s+|guaranteed\s+)(?:admitted|accepted|admission)\b|\byou(?:\s+will|['’]ll)\s+get\s+in\b|\byour\s+(?:place|admission)\s+is\s+(?:secured|assured|guaranteed)\b|\byour\s+application\s+will\s+be\s+successful\b|\b(?:admission|acceptance)\s+(?:is\s+)?(?:guaranteed|certain|assured)\b|\bguarantee(?:s|d)?\b.{0,28}\b(?:admission|acceptance|get\s+in|place)\b|вас\s+(?:(?:точно|гарантированно|обязательно)\s+)?(?:зачислят|примут)|вы\s+(?:точно|обязательно|гарантированно|наверняка)\s+поступите|(?:университет|вуз).{0,24}(?:гарантиру[\p{L}]*|зачислит|примет)|(?:поступлени|зачислени|при[её]м)[\p{L}]*\s+гарантирован|гарантиру[\p{L}]*\s+(?:ваше\s+)?(?:поступление|зачисление)|сіз\s+(?:(?:міндетті\s+түрде|сөзсіз)\s+)?(?:оқуға\s+)?түсесіз|сіз\s+қабылданасыз|университет.{0,24}сізді.{0,24}қабылдайды|оқуға\s+түсу[\p{L}]*\s+кепілдік\s+беріледі|qabyldan[\p{L}]*\s+ke?pildik|siz\s+(?:(?:mindetti\s+turde|sozsiz)\s+)?(?:oquga\s+)?tusesiz|siz\s+qabyldanasiz|universitet.{0,24}sizdi.{0,24}qabyldaidy|oquga\s+tusu[\p{L}]*\s+ke?pildik\s+beriledi)/iu;
const EN_NUMBER_WORD = '(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|half|quarter)(?:[-\\s]+(?:(?:and\\s+)?(?:a\\s+)?)?(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|half|quarter))*';
const RU_NUMBER_TOKEN = '(?:ноль|один|одна|одно|два|две|три|четыре|пять|шесть|семь|восемь|девять|десять|одиннадцать|двенадцать|тринадцать|четырнадцать|пятнадцать|шестнадцать|семнадцать|восемнадцать|девятнадцать|двадцать|тридцать|сорок|пятьдесят|шестьдесят|семьдесят|восемьдесят|девяносто|сто|тысяч(?:а|и|у)?|миллион(?:а|ов)?|половин(?:а|ы|у)?)';
const KK_NUMBER_TOKEN = '(?:нөл|бір|екі|үш|төрт|бес|алты|жеті|сегіз|тоғыз|он|жиырма|отыз|қырық|елу|алпыс|жетпіс|сексен|тоқсан|жүз|мың|миллион|жарым)';
const KK_LATIN_NUMBER_TOKEN = '(?:nol|n[oö]l|bir|eki|ush|üş|t[oö]rt|bes|alty|jeti|segiz|togyz|on|(?:ji|zhi)y?rma|otyz|qyryq|kyrk|elu|alpys|jetpis|seksen|toqsan|j[uü]z|zhuz|my[nñg]|million|jarym|zharym)';
const RU_NUMBER_WORD = `${RU_NUMBER_TOKEN}(?:\\s+${RU_NUMBER_TOKEN})*`;
const KK_NUMBER_WORD = `${KK_NUMBER_TOKEN}(?:\\s+${KK_NUMBER_TOKEN})*`;
const KK_LATIN_NUMBER_WORD = `${KK_LATIN_NUMBER_TOKEN}(?:\\s+${KK_LATIN_NUMBER_TOKEN})*`;
const SPELLED_NUMBER = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:${EN_NUMBER_WORD}|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|thirteenth|fourteenth|fifteenth|sixteenth|seventeenth|eighteenth|nineteenth|twentieth|thirtieth|twenty[-\\s]+(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth)|${RU_NUMBER_WORD}|перв(?:ый|ая|ое|ого)|втор(?:ой|ая|ое|ого)|трет(?:ий|ья|ье|ьего)|четверт[\\p{L}]*|пят[\\p{L}]*|шест[\\p{L}]*|седьм[\\p{L}]*|восьм[\\p{L}]*|девят[\\p{L}]*|десят[\\p{L}]*|${KK_NUMBER_WORD}|${KK_LATIN_NUMBER_WORD})(?![\\p{L}\\p{N}])`,
  'giu',
);
const SPELLED_QUANTIFIED = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:${EN_NUMBER_WORD}(?:\\s+point\\s+(?:zero|one|two|three|four|five|six|seven|eight|nine))?[-\\s]+(?:(?:percent(?:age)?|days?|weeks?|months?|years?|points?|dollars?|euros?|gpa)|in\\s+${EN_NUMBER_WORD})|(?:GPA|IELTS|SAT|ENT|UNT|TOEFL|DET|NUET|IB|GRE|GMAT)(?:\\s+(?:requirement|score))?(?:\\s+(?:is|of))?\\s+${EN_NUMBER_WORD}|${RU_NUMBER_WORD}[-\\s]+(?:процент[\\p{L}]*|дн(?:я|ей)|недел[\\p{L}]*|месяц[\\p{L}]*|лет|год[\\p{L}]*|балл[\\p{L}]*|доллар[\\p{L}]*|евро)|(?:GPA|IELTS|SAT|ЕНТ|ҰБТ|TOEFL|DET|NUET|IB|GRE|GMAT)(?:\\s+(?:требуется|нужен|составляет))?\\s+${RU_NUMBER_WORD}|${KK_NUMBER_WORD}[-\\s]+(?:пайыз[\\p{L}]*|күн|апта|ай|жыл|балл[\\p{L}]*|доллар[\\p{L}]*|еуро)|(?:GPA|IELTS|SAT|ЕНТ|ҰБТ|TOEFL|DET|NUET|IB|GRE|GMAT)(?:\\s+(?:қажет|талап\\s+етіледі))?\\s+${KK_NUMBER_WORD}|${KK_LATIN_NUMBER_WORD}[-\\s]+(?:paiyz|payyz|kun|apta|ai|ay|zhyl|jyl|ball[\\p{L}]*|dollar[\\p{L}]*|euro)|(?:GPA|IELTS|SAT|ENT|UNT|TOEFL|DET|NUET|IB|GRE|GMAT)(?:\\s+(?:qajet|kerek|talap\\s+etiledi))?\\s+${KK_LATIN_NUMBER_WORD})(?![\\p{L}\\p{N}])`,
  'giu',
);
const QUANTIFIED_CLAUSE = new RegExp(`\\d|\\p{N}|(?<![\\p{L}\\p{N}])(?:${EN_NUMBER_WORD}|${RU_NUMBER_WORD}|${KK_NUMBER_WORD}|${KK_LATIN_NUMBER_WORD})(?![\\p{L}\\p{N}])`, 'iu');

type NumberCategory =
  | 'gpa' | 'ielts' | 'sat' | 'ent' | 'toefl' | 'duolingo'
  | 'nuet' | 'ib' | 'alevel' | 'gre' | 'gmat'
  | 'tuition' | 'living_cost' | 'budget' | 'funding' | 'money'
  | 'deadline' | 'year' | 'date' | 'duration' | 'percent' | 'score' | 'generic';

type NumberLedger = {
  byCategory: Map<NumberCategory, Set<string>>;
  all: Set<string>;
  qualifiers: Map<string, Set<string>>;
};

type SubjectLedger = {
  ids: string[];
  aliases: string[];
  programmeAliases: string[];
  evidence: NumberLedger;
};

type RoadmapDateLedger = {
  aliases: string[];
  anchors: Set<string>;
  evidence: NumberLedger;
};

const CATEGORY_PATTERNS: ReadonlyArray<[NumberCategory, RegExp]> = [
  ['gpa', /\bGPA\b|grade\s+point|средн(?:ий|его)\s+балл|орташа\s+балл/giu],
  ['ielts', /\bIELTS\b/gu],
  ['sat', /\bSAT\b/gu],
  ['ent', /(?<![\p{L}\p{N}])(?:ENT|UNT|ЕНТ|ҰБТ)(?![\p{L}\p{N}])/giu],
  ['toefl', /\bTOEFL(?:\s+iBT)?\b/giu],
  ['duolingo', /\bDuolingo(?:\s+English\s+Test)?\b|\bDET\b/giu],
  ['nuet', /\bNUET\b/giu],
  ['ib', /\bIB(?:\s+Diploma)?\b/giu],
  ['alevel', /\bA[- ]?Level\b|\bUCAS\b/giu],
  ['gre', /\bGRE\b/giu],
  ['gmat', /\bGMAT\b/giu],
  ['tuition', /tuition|programme\s+fee|program\s+fee|application\s+fee|стоим[\p{L}]*\s+обуч|оплат[\p{L}]*\s+обуч|оқу\s+құны|оқу\s+ақысы/giu],
  ['living_cost', /living\s+cost|housing|accommodation|room\s+and\s+board|прожив|общежит|тұрғын|тұру\s+құны|жатақхан/giu],
  ['budget', /budget|бюджет|отбасылық\s+қаражат|семейн\w*\s+бюджет/giu],
  ['funding', /scholarship|grant|funding|financial\s+aid|стипенд|грант|финансирован|шәкіртақы|қаржыландыру/giu],
  ['money', /\$|€|₸|\b(?:USD|EUR|KZT)\b|\bcost\b|\bprice\b|стоим|оплат|взнос|құн|төлем/giu],
  ['deadline', /deadline|application\s+date|дедлайн|срок\s+подач|мерзім|қабылдау\s+мерзім/giu],
  ['year', /cycle|target\s+year|source\s+year|цикл|год\s+поступ|целев\w*\s+год|өтініш\s+циклі|мақсатты\s+жыл/giu],
  ['date', /due\s+date|planning\s+date|дат[аы]|контрольн\w*\s+срок|жоспарлы\s+күн|күні/giu],
  ['duration', /(?<![\p{L}\p{N}])(?:days?|weeks?|months?|years?|дн(?:я|ей)|недел[\p{L}]*|месяц[\p{L}]*|лет|год[\p{L}]*|күн|апта|ай|жыл)(?![\p{L}\p{N}])/giu],
  ['generic', /\b(?:tasks?|priorities|steps?)\b|задач[\p{L}]*|приоритет[\p{L}]*|шаг[\p{L}]*|міндет[\p{L}]*|басымдық[\p{L}]*|қадам[\p{L}]*/giu],
  ['percent', /%|percent(?:age)?|процент|пайыз|coverage|покрыт|қамту/giu],
  ['score', /planning\s*fit\s*index|internal\s+(?:profile[- ]fit|match)\s+index|profile[- ]fit\s+index|внутренн[\p{L}]*\s+индекс[\p{L}]*\s+соответств[\p{L}]*|ішкі\s+сәйкестік\s+индекс[\p{L}]*|ishki\s+saikestik\s+indeks[\p{L}]*|readiness|match\s+index|profile[- ]fit|score|rank|готовност|индекс|рейтинг|балл|дайындық|сәйкестік/giu],
];

const ROADMAP_ANCHOR_PATTERNS: ReadonlyArray<[string, RegExp]> = [
  ['ielts', /(?<![\p{L}\p{N}])IELTS(?![\p{L}\p{N}])/giu],
  ['toefl', /(?<![\p{L}\p{N}])TOEFL(?![\p{L}\p{N}])/giu],
  ['sat', /(?<![\p{L}\p{N}])SAT(?![\p{L}\p{N}])/giu],
  ['ent', /(?<![\p{L}\p{N}])(?:ENT|UNT|ЕНТ|ҰБТ)(?![\p{L}\p{N}])/giu],
  ['portfolio', /portfolio|портфолио/giu],
  ['cv', /(?<![\p{L}\p{N}])CV(?![\p{L}\p{N}])|резюм/giu],
  ['transcript', /transcript|транскрипт/giu],
  ['documents', /documents?|документ|құжат/giu],
  ['essay', /essays?|эссе/giu],
  ['reference', /references?|recommendation\s+letters?|рекомендац|ұсыным/giu],
  ['visa', /visa|виз/giu],
  ['housing', /housing|accommodation|общежит|жатақхан|тұрғын/giu],
  ['funding', /funding|financ|финансир|қаржылан/giu],
  ['scholarship', /scholarship|стипенд|шәкіртақы/giu],
  ['grant', /grant|грант/giu],
  ['application', /applications?|заявк|өтінім/giu],
  ['dsu', /(?<![\p{L}\p{N}])DSU(?![\p{L}\p{N}])/giu],
  ['cycle', /cycle|цикл/giu],
];

const STRICT_INSTITUTION_FACT = /(?:minimum|required)\s+(?:GPA|IELTS|SAT|ENT|UNT|TOEFL|DET|NUET|IB|A[- ]?Level|GRE|GMAT|score|grade|test|threshold)|requirement|tuition|programme\s+fee|program\s+fee|living\s+cost|deadline|application\s+(?:closes?|deadline|due)|acceptance\s+rate|scholarship\s+covers|match\s+index|profile[- ]fit|ranking|\b(?:charges?|expects?|asks?|requires?|needs?|accepts?|lists?|publishes?|sets?)\b|миним[\p{L}]*\s+(?:GPA|IELTS|SAT|ЕНТ|ҰБТ|балл|порог)|требован|стоим[\p{L}]*\s+обуч|дедлайн|срок\s+подач|проходн|покрыва|индекс\s+соответствия|рейтинг|\b(?:требует|ожидает|просит|принимает|указывает)\b|ең\s+төмен\s+(?:GPA|IELTS|SAT|ЕНТ|ҰБТ|балл|шек)|талап|оқу\s+құны|мерзім|сәйкестік\s+индексі|рейтинг|шәкіртақы.{0,20}жаб|\b(?:талап\s+етеді|сұрайды|қабылдайды|көрсетеді)\b/iu;
const INSTITUTION_REFERENCE = /\b(?:university|institution|college|academy|programme|program|course|faculty|school)\b|университет|институт|академи|колледж|вуз|программ|курс|факультет|университет|институт|академия|колледж|бағдарлам|факультет/iu;
const INSTITUTION_METRIC = /\b(?:GPA|IELTS|SAT|ENT|UNT|TOEFL|DET|NUET|IB|A[- ]?Level|GRE|GMAT)\b|tuition|fee|living\s+cost|deadline|application\s+(?:closes?|deadline|due)|requirement|стоим[\p{L}]*\s+обуч|дедлайн|срок\s+подач|требован|оқу\s+құны|оқу\s+ақысы|мерзім|талап/iu;
const PERSONAL_CLAIM = /\b(?:my|mine|I\s+(?:have|got|scored|earned|need|can\s+afford)|we\s+(?:have|can\s+afford)|our\s+(?:budget|score|GPA|IELTS|SAT)|your\s+(?:budget|score|GPA|IELTS|SAT|ENT|UNT|TOEFL|DET)|you\s+(?:have|scored|earned).{0,24}(?:GPA|IELTS|SAT|ENT|UNT|TOEFL|DET))\b|(?:мой|моя|мо[её]|мои|у\s+меня|я\s+(?:получил|получила|набрал|набрала|могу\s+позволить)|наш\s+(?:бюджет|балл)|ваш(?:а|е|и)?\s+(?:бюджет|балл|GPA|IELTS|SAT|ЕНТ|ҰБТ|TOEFL|DET)|вы\s+(?:набрали|получили).{0,24}(?:балл|GPA|IELTS|SAT|ЕНТ|ҰБТ|TOEFL|DET))|(?:менің|менде|мен\s+(?:алдым|жинадым)|біздің\s+(?:бюджет|балл)|сіздің\s+(?:бюджет|балл|GPA|IELTS|SAT|ЕНТ|ҰБТ|TOEFL|DET)|сіз.{0,24}(?:GPA|IELTS|SAT|ЕНТ|ҰБТ|TOEFL|DET).{0,24}(?:жинадыңыз|алдыңыз))/iu;
const LOCAL_APPLICANT_VALUE = /(?:\b(?:my|your|user[- ]reported|applicant(?:'s)?|with\s+your|you\s+(?:have|reported|said|scored|earned))\b|(?:мой|моя|мо[её]|мои|у\s+меня|у\s+вас|ваш[\p{L}]*|с\s+ваш[\p{L}]*|при\s+ваш[\p{L}]*|указан[\p{L}]*\s+вами|вы\s+(?:указали|сказали|набрали|получили))|(?:менің|менде|сіздің|сізде|сіз\s+(?:көрсеттіңіз|айттыңыз|жинадыңыз|алдыңыз)))/iu;
const DIRECT_PLANNING_INDEX_CUE = /(?:planning\s*fit\s*index|internal\s+(?:profile[- ]fit|match)\s+index|profile[- ]fit\s+index|внутренн[\p{L}]*\s+индекс[\p{L}]*\s+соответств[\p{L}]*|ішкі\s+сәйкестік\s+индекс[\p{L}]*|ishki\s+saikestik\s+indeks[\p{L}]*)/iu;
const GENERIC_INSTITUTION_ASSERTION = /(?:\b(?:has|offers?|operates?|includes?|provides?|gives?|requires?|charges?|costs?)\b|имеет|насчитыва[\p{L}]*|предлага[\p{L}]*|предоставля[\p{L}]*|требу[\p{L}]*|принима[\p{L}]*\s+решен[\p{L}]*|стоит|располага[\p{L}]*|(?:бар|ұсынады|қамтиды|береді|талап\s+етеді|шешім\s+береді)|(?:bar|usynady|qamtidy|beredi|talap\s+etedi|sheshim\s+beredi))/iu;
const EXCLUDED_NUMBER_KEYS = /(?:^|_)(?:id|url|sourceurl|source_url|relateduniversityid|focusuniversityid|deadlinenotice|matchindexnotice|readinessnotice)$/iu;

function createLedger(): NumberLedger {
  return { byCategory: new Map(), all: new Set(), qualifiers: new Map() };
}

type QuantityQualifier =
  | 'currency:usd' | 'currency:eur' | 'currency:kzt'
  | 'period:year' | 'period:month' | 'period:semester' | 'period:term' | 'period:one_time'
  | 'comparison:min' | 'comparison:max' | 'comparison:before' | 'comparison:after' | 'comparison:exact';

const CURRENCY_QUALIFIERS: ReadonlyArray<[QuantityQualifier, RegExp]> = [
  ['currency:usd', /\$|\bUSD\b|US\s+dollars?|dollars?|доллар[\p{L}]*|dollar[\p{L}]*/giu],
  ['currency:eur', /€|\bEUR\b|euros?|евро|еуро/giu],
  ['currency:kzt', /₸|\bKZT\b|теңге|tenge/giu],
];
const PERIOD_QUALIFIERS: ReadonlyArray<[QuantityQualifier, RegExp]> = [
  ['period:year', /per\s+(?:academic\s+)?year|annually|yearly|a\s+year|в\s+год|за\s+год|жылына|жылдық|bir\s+zhylga|zhylyna/giu],
  ['period:month', /per\s+month|monthly|a\s+month|в\s+месяц|за\s+месяц|айына|aiyna|ayyna/giu],
  ['period:semester', /per\s+semester|a\s+semester|за\s+семестр|семестр[\p{L}]*|semestr/giu],
  ['period:term', /per\s+term|a\s+term|за\s+триместр|termly|тоқсан(?:ына)?|toqsanyna/giu],
  ['period:one_time', /one[-\s]?time|once|единовременн[\p{L}]*|бір\s+рет|bir\s+ret/giu],
];
const MINIMUM_COMPARISON = /\bminimum\b|\bmin\.?\b|at\s+least|no(?:t)?\s+less\s+than|не\s+менее|минимум|ең\s+төмен|кемінде|en\s+tomen|keminde/giu;
const MAXIMUM_COMPARISON = /\bmaximum\b|\bmax\.?\b|at\s+most|no(?:t)?\s+more\s+than|below|under|less\s+than|не\s+более|максимум|ниже|меньше|ең\s+жоғары|аспайды|төмен|en\s+zhogary|aspaydy|tomen/giu;
const BEFORE_DATE_COMPARISON = /\bdeadline\b.{0,20}\bbefore\b|\bbefore\b.{0,20}\bdeadline\b|дедлайн.{0,20}(?:раньше|до)|(?:раньше|позже).{0,20}дедлайн|мерзім.{0,20}(?:бұрын|дейін)|merzim.{0,20}(?:buryn|deiin)/giu;
const AFTER_DATE_COMPARISON = /\bdeadline\b.{0,20}\bafter\b|\bafter\b.{0,20}\bdeadline\b|дедлайн.{0,20}позже|мерзім.{0,20}кейін|merzim.{0,20}keiin/giu;

function qualifierKey(category: NumberCategory, number: string) {
  return `${category}:${number}`;
}

function qualifierSignature(qualifiers: Iterable<QuantityQualifier>) {
  return [...new Set(qualifiers)].sort().join('|');
}

function nearestQualifier(
  text: string,
  numberIndex: number,
  patterns: ReadonlyArray<[QuantityQualifier, RegExp]>,
  maxDistance = 64,
) {
  let best: { qualifier: QuantityQualifier; distance: number } | null = null;
  for (const [qualifier, pattern] of patterns) {
    pattern.lastIndex = 0;
    for (const match of text.matchAll(pattern)) {
      const start = match.index ?? 0;
      const end = start + match[0].length;
      const distance = numberIndex < start ? start - numberIndex : numberIndex > end ? numberIndex - end : 0;
      if (distance <= maxDistance && (!best || distance < best.distance)) best = { qualifier, distance };
    }
  }
  return best?.qualifier;
}

function textQualifiers(text: string, numberIndex: number, category: NumberCategory) {
  const qualifiers: QuantityQualifier[] = [];
  if (['tuition', 'living_cost', 'budget', 'funding', 'money'].includes(category)) {
    const currency = nearestQualifier(text, numberIndex, CURRENCY_QUALIFIERS);
    const period = nearestQualifier(text, numberIndex, PERIOD_QUALIFIERS);
    if (currency) qualifiers.push(currency);
    if (period) qualifiers.push(period);
  }
  if (['gpa', 'ielts', 'sat', 'ent', 'toefl', 'duolingo', 'nuet', 'ib', 'alevel', 'gre', 'gmat', 'score', 'tuition', 'living_cost'].includes(category)) {
    MINIMUM_COMPARISON.lastIndex = 0;
    MAXIMUM_COMPARISON.lastIndex = 0;
    const minimum = [...text.matchAll(MINIMUM_COMPARISON)].some(match => Math.abs((match.index ?? 0) - numberIndex) <= 64);
    const maximum = [...text.matchAll(MAXIMUM_COMPARISON)].some(match => Math.abs((match.index ?? 0) - numberIndex) <= 64);
    if (minimum !== maximum) qualifiers.push(minimum ? 'comparison:min' : 'comparison:max');
  }
  if (category === 'deadline' || category === 'date') {
    BEFORE_DATE_COMPARISON.lastIndex = 0;
    AFTER_DATE_COMPARISON.lastIndex = 0;
    if (BEFORE_DATE_COMPARISON.test(text)) qualifiers.push('comparison:before');
    if (AFTER_DATE_COMPARISON.test(text)) qualifiers.push('comparison:after');
  }
  return qualifiers;
}

function pathQualifiers(path: string[], category: NumberCategory) {
  const key = path.at(-1)?.toLocaleLowerCase() ?? '';
  const qualifiers: QuantityQualifier[] = [];
  if (/usd/u.test(key)) qualifiers.push('currency:usd');
  else if (/eur/u.test(key)) qualifiers.push('currency:eur');
  else if (/kzt/u.test(key)) qualifiers.push('currency:kzt');
  if (/peryear|per_year|annual/u.test(key)) qualifiers.push('period:year');
  else if (/permonth|per_month|monthly/u.test(key)) qualifiers.push('period:month');
  else if (/semester/u.test(key)) qualifiers.push('period:semester');
  else if (/term/u.test(key)) qualifiers.push('period:term');
  if (/^(?:min|minimum)/u.test(key)) qualifiers.push('comparison:min');
  else if (/^(?:max|maximum)/u.test(key)) qualifiers.push('comparison:max');
  else if (['tuition', 'living_cost', 'deadline', 'date'].includes(category)) qualifiers.push('comparison:exact');
  return qualifiers;
}

function normalizedNumber(value: string | number) {
  const compact = String(value).replace(/[\s\u00a0]/g, '');
  const commaThousands = /^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/u.test(compact);
  const dotThousands = /^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/u.test(compact);
  const normalized = commaThousands
    ? compact.replace(/,/g, '')
    : dotThousands
      ? compact.replace(/\./g, '').replace(',', '.')
      : compact.replace(',', '.');
  const number = Number(normalized);
  return Number.isFinite(number) ? String(number) : '';
}

type QuantityMatch = {
  raw: string;
  value: string;
  index: number;
  kind: 'number' | 'date';
};

function normalizedDate(value: string) {
  const canonical = value.normalize('NFC').replace(/[\u2010-\u2015\u2212\ufe58\ufe63\uff0d]/gu, '-');
  if (/^(?:19|20)\d{2}[-/.]/u.test(canonical)) {
    const [year, month, day] = canonical.split(/[-/.]/u);
    return `date:${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }
  const dotted = canonical.match(/^(0?[1-9]|[12]\d|3[01])\.(0?[1-9]|1[0-2])\.((?:19|20)\d{2})$/u);
  if (dotted) return `date:${dotted[3]}-${dotted[2].padStart(2, '0')}-${dotted[1].padStart(2, '0')}`;
  const separated = canonical.match(/^(0?[1-9]|[12]\d|3[01])[-/](0?[1-9]|[12]\d|3[01])[-/]((?:19|20)\d{2})$/u);
  if (separated) {
    const first = Number(separated[1]);
    const second = Number(separated[2]);
    const dayFirst = first > 12 || (first <= 12 && second <= 12 && canonical.includes('-'));
    const month = dayFirst ? separated[2] : separated[1];
    const day = dayFirst ? separated[1] : separated[2];
    return `date:${separated[3]}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }
  const normalized = canonical.toLocaleLowerCase()
    .replace(/(\d)(?:st|nd|rd|th|-?(?:го|е))\b/gu, '$1')
    .replace(/[,.]/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim();
  const year = normalized.match(/\b(?:19|20)\d{2}\b/u)?.[0];
  const day = normalized.match(/(?:^|[\s-])(0?[1-9]|[12]\d|3[01])(?:[\s-]|$)/u)?.[1];
  const monthAliases: ReadonlyArray<[number, RegExp]> = [
    [1, /^(?:january|jan|январ(?:я|ь)|янв|қаңтар|qantar)$/iu],
    [2, /^(?:february|feb|феврал(?:я|ь)|февр|ақпан|aqpan)$/iu],
    [3, /^(?:march|mar|март(?:а)?|мар|наурыз|nauryz)$/iu],
    [4, /^(?:april|apr|апрел(?:я|ь)|апр|сәуір|sauir)$/iu],
    [5, /^(?:may|ма[йя]|мамыр|mamyr)$/iu],
    [6, /^(?:june|jun|июн(?:я|ь)|июн|маусым|mausym)$/iu],
    [7, /^(?:july|jul|июл(?:я|ь)|июл|шілде|shilde)$/iu],
    [8, /^(?:august|aug|август(?:а)?|авг|тамыз|tamyz)$/iu],
    [9, /^(?:september|sept?|сентябр(?:я|ь)|сент?|қыркүйек|qyrkuyek)$/iu],
    [10, /^(?:october|oct|октябр(?:я|ь)|окт|қазан|qazan)$/iu],
    [11, /^(?:november|nov|ноябр(?:я|ь)|нояб?|қараша|qarasha)$/iu],
    [12, /^(?:december|dec|декабр(?:я|ь)|дек|желтоқсан|jeltoqsan)$/iu],
  ];
  const month = monthAliases.find(([, pattern]) => normalized.split(' ').some(token => pattern.test(token)))?.[0];
  if (year && day && month) return `date:${year}-${String(month).padStart(2, '0')}-${day.padStart(2, '0')}`;
  return `date-text:${normalized}`;
}

function quantityMatches(value: string): QuantityMatch[] {
  const dates = [...value.matchAll(DATE_PATTERN)].map(match => ({
    raw: match[0],
    value: normalizedDate(match[0]),
    index: match.index ?? 0,
    kind: 'date' as const,
  }));
  const withoutDates = value.replace(DATE_PATTERN, match => ' '.repeat(match.length));
  const numbers = [...withoutDates.matchAll(NUMBER_PATTERN)].map(match => ({
    raw: match[0],
    value: normalizedNumber(match[0]),
    index: match.index ?? 0,
    kind: 'number' as const,
  }));
  return [...dates, ...numbers].sort((left, right) => left.index - right.index);
}

function addEvidence(
  ledger: NumberLedger,
  number: string,
  category: NumberCategory,
  qualifiers: Iterable<QuantityQualifier> = [],
) {
  if (!number) return;
  ledger.all.add(number);
  const values = ledger.byCategory.get(category) ?? new Set<string>();
  values.add(number);
  ledger.byCategory.set(category, values);
  const signatures = ledger.qualifiers.get(qualifierKey(category, number)) ?? new Set<string>();
  signatures.add(qualifierSignature(qualifiers));
  ledger.qualifiers.set(qualifierKey(category, number), signatures);
}

function hasExplicitYearCue(text: string, numberIndex: number, number?: string) {
  if (!/^(?:19|20)\d{2}$/u.test(number ?? '')) return false;
  const beforeYear = text.slice(Math.max(0, numberIndex - 56), numberIndex);
  const afterYear = text.slice(numberIndex + String(number).length, numberIndex + String(number).length + 40);
  if (/(?:\b(?:GPA|IELTS|SAT|ENT|UNT|TOEFL|DET|NUET|IB|GRE|GMAT)\b|ЕНТ|ҰБТ)\s*[:—–-]?\s*$/iu.test(beforeYear)) {
    return false;
  }
  return /(?:\b(?:cycle|target\s+year|source\s+year|entry\s+year|admission\s+year)\b|цикл[\p{L}]*|год[\p{L}]*\s+поступ[\p{L}]*|целев[\p{L}]*\s+год[\p{L}]*|өтініш\s+цикл[\p{L}]*|мақсатты\s+жыл)\s*[:—–-]?\s*$/iu.test(beforeYear)
    || /(?:\b(?:admission|entry)\b[\p{L}\p{N}\s().-]{0,48}\b(?:in|for)\b|поступ[\p{L}]*[\p{L}\p{N}\s().-]{0,48}\bв|оқуға\s+түс[\p{L}]*[\p{L}\p{N}\s().-]{0,48})\s*$/iu.test(beforeYear)
    || /^\s*[:—–-]?\s*(?:\b(?:cycle|year|admissions?|intake|entry)\b|цикл[\p{L}]*|год[\p{L}]*|поступлен[\p{L}]*|жыл[\p{L}]*)/iu.test(afterYear)
    || /^\s*(?:[\p{L}\p{N}().-]+\s+){0,5}(?:\b(?:admissions?|intake|entry)\b|цикл[\p{L}]*|поступлен[\p{L}]*|оқуға\s+түс[\p{L}]*)/iu.test(afterYear);
}

function nearestCategory(text: string, numberIndex: number, number?: string): NumberCategory {
  if (hasExplicitYearCue(text, numberIndex, number)) return 'year';
  let best: { category: NumberCategory; distance: number; priority: number } | null = null;
  for (const [category, pattern] of CATEGORY_PATTERNS) {
    pattern.lastIndex = 0;
    for (const match of text.matchAll(pattern)) {
      const start = match.index ?? 0;
      const end = start + match[0].length;
      const distance = numberIndex < start ? start - numberIndex : numberIndex > end ? numberIndex - end : 0;
      if (distance > 64 || crossesClaimBoundary(text, start, numberIndex)) continue;
      const directPlanningIndex = category === 'score'
        && distance <= 24
        && DIRECT_PLANNING_INDEX_CUE.test(match[0]);
      const priority = directPlanningIndex
        ? 5
        : ['tuition', 'living_cost', 'budget', 'funding', 'gpa', 'ielts', 'sat', 'ent', 'toefl', 'duolingo', 'nuet', 'ib', 'alevel', 'gre', 'gmat', 'deadline'].includes(category)
          ? 4
        : category === 'score' ? 3 : category === 'money' ? 1 : 2;
      if (!best || priority > best.priority || (priority === best.priority && distance < best.distance)) {
        best = { category, distance, priority };
      }
    }
  }
  return best?.category ?? 'generic';
}

const CLAIM_BOUNDARY = /(?<!\d)[.!?](?!\d)|;|(?<!\d),(?!\d)|\s+(?:and|while|but|а|но|ал|және|бірақ)(?=\s)/iu;
const VALUE_SCOPE_BOUNDARY = /(?<!\d)[.!?:](?!\d)|;|(?<!\d),(?!\d)|\s+(?:and|while|but|а|но|ал|және|бірақ)(?=\s)/iu;
const SUBJECT_SENTENCE_BOUNDARY = /(?<!\d)[.!?](?!\d)/u;

function crossesClaimBoundary(text: string, leftIndex: number, rightIndex: number) {
  const start = Math.min(leftIndex, rightIndex);
  const end = Math.max(leftIndex, rightIndex);
  return CLAIM_BOUNDARY.test(text.slice(start, end));
}

function scopedTextAt(text: string, index: number, boundaryPattern: RegExp) {
  const boundary = new RegExp(boundaryPattern.source, 'giu');
  let start = 0;
  let end = text.length;
  for (const match of text.matchAll(boundary)) {
    const boundaryStart = match.index ?? 0;
    const boundaryEnd = boundaryStart + match[0].length;
    if (boundaryEnd <= index) start = boundaryEnd;
    else if (boundaryStart >= index) {
      end = boundaryStart;
      break;
    }
  }
  return text.slice(start, end);
}

function claimClauseAt(text: string, index: number) {
  return scopedTextAt(text, index, CLAIM_BOUNDARY);
}

function valueScopeAt(text: string, index: number) {
  return scopedTextAt(text, index, VALUE_SCOPE_BOUNDARY);
}

function clauseStrictInstitutionFact(clause: string, explicitInstitution: boolean) {
  const personal = PERSONAL_CLAIM.test(clause) || LOCAL_APPLICANT_VALUE.test(clause);
  return (STRICT_INSTITUTION_FACT.test(clause)
      && (explicitInstitution || INSTITUTION_REFERENCE.test(clause) || !personal))
    || (explicitInstitution && GENERIC_INSTITUTION_ASSERTION.test(clause));
}

function clauseInstitutionFact(clause: string, subjects: SubjectLedger[], explicitInstitution: boolean) {
  const personal = PERSONAL_CLAIM.test(clause) || LOCAL_APPLICANT_VALUE.test(clause);
  const strict = clauseStrictInstitutionFact(clause, explicitInstitution);
  const implicitMetric = subjects.length > 0 && INSTITUTION_METRIC.test(clause) && !personal;
  return strict || implicitMetric;
}

function isPlanningScopeClaim(clause: string, category: NumberCategory) {
  if (category === 'year') {
    return /(?:\b(?:target\s+year|admission\s+year|entry\s+year|admissions?\s+cycle|admission|entry|intake|cycle)\b|целев[\p{L}]*\s+год|год[\p{L}]*\s+поступ[\p{L}]*|поступ[\p{L}]*.*год[\p{L}]*|цикл[\p{L}]*|мақсатты\s+жыл|өтініш\s+цикл[\p{L}]*|оқуға\s+түс[\p{L}]*.*жыл[\p{L}]*|жыл[\p{L}]*.*оқуға\s+түс|(?:нет|отсутству[\p{L}]*).{0,48}(?:проверенн[\p{L}]*\s+)?(?:данн[\p{L}]*|сведен[\p{L}]*)|(?:no|without)\s+(?:source[- ]checked|verified)\s+(?:data|evidence)|растал[\p{L}]*\s+дерек[\p{L}]*\s+жоқ)/iu.test(clause);
  }
  if (category === 'duration') {
    return /(?:\b(?:plan|roadmap)\b|план|roadmap|жоспар)/iu.test(clause)
      && /(?:\b(?:days?|weeks?)\b|дн(?:я|ей)|недел[\p{L}]*|күн|апта)/iu.test(clause);
  }
  if (category === 'generic') {
    return /(?:\b(?:tasks?|priorities|steps?)\b|задач[\p{L}]*|приоритет[\p{L}]*|шаг[\p{L}]*|міндет[\p{L}]*|басымдық[\p{L}]*|қадам[\p{L}]*)/iu.test(clause);
  }
  return false;
}

function hasTemporalDateCue(text: string, dateIndex: number) {
  const beforeDate = text.slice(Math.max(0, dateIndex - 40), dateIndex);
  return /(?:\b(?:by|on|before|after|until)|(?:до|к|после|не\s+позднее)|(?:дейін|кейін|күні))\s*$/iu.test(beforeDate);
}

function categoryFromPath(path: string[]): NumberCategory | null {
  const key = path.at(-1)?.toLowerCase() ?? '';
  if (/gpa/u.test(key)) return 'gpa';
  if (/ielts/u.test(key)) return 'ielts';
  if (/^(?:min)?sat$/u.test(key)) return 'sat';
  if (/^(?:min)?(?:ent|unt)$/u.test(key)) return 'ent';
  if (/toefl/u.test(key)) return 'toefl';
  if (/duolingo|det/u.test(key)) return 'duolingo';
  if (/nuet/u.test(key)) return 'nuet';
  if (/^ib$/u.test(key)) return 'ib';
  if (/alevel|a_level|ucas/u.test(key)) return 'alevel';
  if (/gre/u.test(key)) return 'gre';
  if (/gmat/u.test(key)) return 'gmat';
  if (/tuition|fee/u.test(key)) return 'tuition';
  if (/livingcost|living_cost|housing|accommodation/u.test(key)) return 'living_cost';
  if (/budget/u.test(key)) return 'budget';
  if (/scholarship|funding|grant/u.test(key)) return 'funding';
  if (/price|amount/u.test(key)) return 'money';
  if (/deadline/u.test(key)) return 'deadline';
  if (/targetyear|target_year|sourceyear|source_year/u.test(key)) return 'year';
  if (/duedate|due_date/u.test(key)) return 'date';
  if (/percent|coverage/u.test(key)) return 'percent';
  if (/readiness|matchindex|match_index|planningfitindex|planning_fit_index|score|rank/u.test(key)) return 'score';
  return null;
}

function collectEvidence(value: unknown, ledger: NumberLedger, path: string[] = []) {
  const pathCategory = categoryFromPath(path);
  if (typeof value === 'number' && Number.isFinite(value)) {
    const category = pathCategory ?? 'generic';
    addEvidence(ledger, normalizedNumber(value), category, pathQualifiers(path, category));
    return;
  }
  if (typeof value === 'string') {
    const key = path.at(-1) ?? '';
    if (EXCLUDED_NUMBER_KEYS.test(key)) return;
    for (const match of quantityMatches(value)) {
      const inferred = nearestCategory(value, match.index, match.value);
      const category = pathCategory
        ?? (match.kind === 'date' && (inferred === 'generic' || hasTemporalDateCue(value, match.index))
          ? 'date'
          : inferred);
      const pathMetadata = pathQualifiers(path, category);
      const textMetadata = textQualifiers(value, match.index, category);
      const pathFamilies = new Set(pathMetadata.map(item => item.split(':')[0]));
      const qualifiers = [
        ...pathMetadata,
        ...textMetadata.filter(item => !pathFamilies.has(item.split(':')[0])),
      ];
      addEvidence(ledger, match.value, category, qualifiers);
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach(item => collectEvidence(item, ledger, path));
    return;
  }
  if (!value || typeof value !== 'object') return;
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    collectEvidence(item, ledger, [...path, key]);
  }
}

function aliasesFor(...values: unknown[]) {
  const aliases = new Set<string>();
  for (const value of values) {
    if (typeof value !== 'string') continue;
    const normalized = value.trim().toLocaleLowerCase();
    if (normalized.length >= 2) aliases.add(normalized);
    for (const match of value.matchAll(/\(([^)]+)\)|\b[A-Z][A-Z0-9]{1,8}\b/gu)) {
      const alias = (match[1] ?? match[0]).trim().toLocaleLowerCase();
      if (alias.length >= 2) aliases.add(alias);
    }
  }
  return [...aliases];
}

function roadmapAnchors(value: string) {
  const anchors = new Set<string>();
  for (const [anchor, pattern] of ROADMAP_ANCHOR_PATTERNS) {
    pattern.lastIndex = 0;
    if (pattern.test(value)) anchors.add(anchor);
    pattern.lastIndex = 0;
  }
  return anchors;
}

function roadmapDateLedgers(context: SafeContext) {
  if (!Array.isArray(context.roadmap)) return [];
  return context.roadmap.flatMap((item): RoadmapDateLedger[] => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return [];
    const record = item as Record<string, unknown>;
    const evidence = createLedger();
    collectEvidence(record.dueDate, evidence, ['dueDate']);
    if (evidence.all.size === 0) return [];
    const anchorText = [record.id, record.title, record.description, record.category]
      .filter(value => typeof value === 'string')
      .join(' ');
    return [{
      aliases: aliasesFor(record.relatedUniversityId, record.title),
      anchors: roadmapAnchors(anchorText),
      evidence,
    }];
  });
}

function lineMentionsAlias(line: string, alias: string) {
  const escaped = alias.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'iu').test(line);
}

function subjectLedgers(context: SafeContext) {
  const subjects: SubjectLedger[] = [];
  const mergeEvidence = (target: NumberLedger, source: NumberLedger) => {
    for (const value of source.all) target.all.add(value);
    for (const [category, values] of source.byCategory) {
      const targetValues = target.byCategory.get(category) ?? new Set<string>();
      values.forEach(value => targetValues.add(value));
      target.byCategory.set(category, targetValues);
    }
    for (const [key, signatures] of source.qualifiers) {
      const targetSignatures = target.qualifiers.get(key) ?? new Set<string>();
      signatures.forEach(signature => targetSignatures.add(signature));
      target.qualifiers.set(key, targetSignatures);
    }
  };
  if (Array.isArray(context.recommendations)) {
    for (const item of context.recommendations) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      const record = item as Record<string, unknown>;
      const evidence = createLedger();
      collectEvidence(record, evidence);
      subjects.push({
        ids: typeof record.id === 'string' ? [record.id.toLocaleLowerCase()] : [],
        aliases: aliasesFor(record.id, record.university),
        programmeAliases: aliasesFor(record.programme, record.program),
        evidence,
      });
    }
  }
  for (const source of context.officialSources ?? []) {
    const subjectName = source.subjectName
      || source.title.split(/\s+[—–-]\s+/u)[0]?.trim()
      || source.title;
    const evidence = createLedger();
    collectEvidence(source.excerpt ?? '', evidence, ['excerpt']);
    if (evidence.all.size > 0) {
      const sourceIds = source.subjectId ? [source.subjectId.toLocaleLowerCase()] : [];
      const sourceAliases = aliasesFor(subjectName);
      const idMatching = sourceIds.length > 0
        ? subjects.filter(subject => sourceIds.some(id => subject.ids.includes(id)))
        : [];
      const matching = idMatching.length > 0
        ? idMatching
        : subjects.filter(subject => sourceAliases.some(alias => (
          subject.aliases.includes(alias) || subject.programmeAliases.includes(alias)
        )));
      if (matching.length > 0) {
        matching.forEach(subject => mergeEvidence(subject.evidence, evidence));
      } else {
        subjects.push({
          ids: sourceIds,
          aliases: aliasesFor(source.subjectId, subjectName),
          programmeAliases: [],
          evidence,
        });
      }
    }
  }
  return subjects;
}

type SubjectMention = { subject: SubjectLedger; start: number; end: number; programme: boolean };

function subjectMentions(line: string, subjects: SubjectLedger[]) {
  const normalized = line.toLocaleLowerCase();
  const mentions: SubjectMention[] = [];
  for (const subject of subjects) {
    for (const [alias, programme] of [
      ...subject.aliases.map(alias => [alias, false] as const),
      ...subject.programmeAliases.map(alias => [alias, true] as const),
    ]) {
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
      const pattern = new RegExp(`(?<![\\p{L}\\p{N}])(${escaped})(?![\\p{L}\\p{N}])`, 'giu');
      for (const match of normalized.matchAll(pattern)) {
        const start = match.index ?? 0;
        mentions.push({ subject, start, end: start + alias.length, programme });
      }
    }
  }
  return mentions.sort((left, right) => left.start - right.start || right.end - left.end);
}

function relevantSubjectMentions(line: string, subjects: SubjectLedger[], numberIndex: number) {
  const mentions = subjectMentions(line, subjects);
  const hasUniqueProgrammeScope = (values: SubjectMention[]) => {
    const programmeSubjects = [...new Set(values.filter(mention => mention.programme).map(mention => mention.subject))];
    if (programmeSubjects.length === 0) return false;
    const institutionMentions = values.filter(mention => !mention.programme);
    const institutionOccurrences = new Set(institutionMentions.map(mention => `${mention.start}:${mention.end}`));
    if (institutionOccurrences.size > 1) return false;
    const institutionSubjects = new Set(institutionMentions.map(mention => mention.subject));
    const scoped = institutionSubjects.size > 0
      ? programmeSubjects.filter(subject => institutionSubjects.has(subject))
      : programmeSubjects;
    return scoped.length === 1;
  };
  const localMentions = mentions.filter(mention => {
    const edge = mention.end <= numberIndex ? mention.end : mention.start;
    return !crossesClaimBoundary(line, edge, numberIndex);
  });
  const localSubjects = [...new Set(localMentions.map(mention => mention.subject))];
  if (localSubjects.length === 1 || hasUniqueProgrammeScope(localMentions)) return localMentions;
  if (localSubjects.length > 1) return [];
  const sameSentenceMentions = mentions.filter(mention => {
    const edge = mention.end <= numberIndex ? mention.end : mention.start;
    const start = Math.min(edge, numberIndex);
    const end = Math.max(edge, numberIndex);
    return !SUBJECT_SENTENCE_BOUNDARY.test(line.slice(start, end));
  });
  if (sameSentenceMentions.length > 0) {
    const sentenceSubjects = [...new Set(sameSentenceMentions.map(mention => mention.subject))];
    return sentenceSubjects.length === 1 || hasUniqueProgrammeScope(sameSentenceMentions)
      ? sameSentenceMentions
      : [];
  }
  const distinctSubjects = [...new Set(mentions.map(mention => mention.subject))];
  return distinctSubjects.length === 1 ? mentions : [];
}

function matchingSubjectLedgers(
  line: string,
  subjects: SubjectLedger[],
  focusUniversityId: string | undefined,
  numberIndex: number,
  inheritedSubject: SubjectLedger | null = null,
) {
  const mentions = relevantSubjectMentions(line, subjects, numberIndex);
  if (mentions.length > 0) {
    const programmeMentions = mentions.filter(mention => mention.programme);
    const institutionMentions = mentions.filter(mention => !mention.programme);
    if (programmeMentions.length > 0 && institutionMentions.length > 0) {
      const programmeSubjects = new Set(programmeMentions.map(mention => mention.subject));
      const institutionSubjects = new Set(institutionMentions.map(mention => mention.subject));
      const intersection = [...programmeSubjects].filter(subject => institutionSubjects.has(subject));
      if (intersection.length === 0) return [];
      return intersection;
    }
    const candidates = programmeMentions.length > 0 ? programmeMentions : institutionMentions;
    const ranked = candidates
      .map(mention => ({
        mention,
        distance: mention.end <= numberIndex
          ? numberIndex - mention.end
          : mention.start >= numberIndex
            ? mention.start - numberIndex
            : 0,
      }))
      .sort((left, right) => left.distance - right.distance);
    const selected = ranked[0]?.mention;
    if (!selected) return [];
    const tied = ranked
      .filter(item => item.distance === ranked[0].distance)
      .map(item => item.mention.subject)
      .filter((subject, index, values) => values.indexOf(subject) === index);
    return tied;
  }
  if (subjectMentions(line, subjects).length > 0) return [];
  if (inheritedSubject) return [inheritedSubject];
  if (!focusUniversityId) return subjects.length === 1 ? subjects : [];
  const focus = focusUniversityId.toLocaleLowerCase();
  return subjects.filter(subject => subject.ids.includes(focus));
}

function normalizedUrl(value: string) {
  const cleaned = value.replace(/[\]),.;:!?]+$/u, '');
  const candidate = /^https?:\/\//iu.test(cleaned) ? cleaned : `https://${cleaned}`;
  try { return new URL(candidate).href; } catch { return ''; }
}

function responseUrls(text: string) {
  URL_PATTERN.lastIndex = 0;
  const matches = [...text.matchAll(URL_PATTERN)].map(match => ({
    raw: match[0],
    index: match.index ?? 0,
    normalized: normalizedUrl(match[0]),
  }));
  URL_PATTERN.lastIndex = 0;
  return matches;
}

function isFirstPartyBrandReference(value: string, index: number, text: string) {
  const cleaned = value.replace(/[\]),.;:!?]+$/u, '');
  const before = text[index - 1] ?? '';
  const after = text[index + value.length] ?? '';
  return !/^(?:https?:\/\/|www\.)/iu.test(cleaned)
    && cleaned.toLocaleLowerCase() === 'tysu.ai'
    && before !== '@'
    && after !== '@';
}

function hasUnsupportedUrl(text: string, context: SafeContext) {
  const allowed = new Set((context.officialSources ?? []).map(source => normalizedUrl(source.url)).filter(Boolean));
  return responseUrls(text).some(({ raw, index, normalized }) => (
    !isFirstPartyBrandReference(raw, index, text) && (!normalized || !allowed.has(normalized))
  ));
}

function textWithoutUrls(text: string) {
  return text.replace(URL_PATTERN, ' ');
}

function qualifiersSupported(
  ledger: NumberLedger,
  category: NumberCategory,
  number: string,
  responseQualifiers: QuantityQualifier[],
) {
  if (responseQualifiers.length === 0) return true;
  const signatures = ledger.qualifiers.get(qualifierKey(category, number));
  if (!signatures || signatures.size === 0) return false;
  return [...signatures].some(signature => {
    const evidence = new Set(signature ? signature.split('|') : []);
    return responseQualifiers.every(qualifier => evidence.has(qualifier));
  });
}

function isSupportedNumber(
  number: string,
  categories: NumberCategory | NumberCategory[],
  trusted: NumberLedger,
  userClaims: NumberLedger,
  institutionFact: boolean,
  responseQualifiers: QuantityQualifier[] = [],
) {
  for (const category of Array.isArray(categories) ? categories : [categories]) {
    const trustedCategory = trusted.byCategory.get(category)?.has(number) ?? false;
    const userCategory = userClaims.byCategory.get(category)?.has(number) ?? false;
    if (category === 'generic') {
      if ((trusted.byCategory.get('generic')?.has(number) ?? false)
        && (!institutionFact || qualifiersSupported(trusted, category, number, responseQualifiers))) return true;
      if (!institutionFact && (userClaims.byCategory.get('generic')?.has(number) ?? false)) return true;
      continue;
    }
    if (trustedCategory && (!institutionFact || qualifiersSupported(trusted, category, number, responseQualifiers))) return true;
    if (!institutionFact && userCategory) return true;
  }
  return false;
}

function isGroundedRoadmapDate(
  line: string,
  number: string,
  responseQualifiers: QuantityQualifier[],
  roadmapDates: RoadmapDateLedger[],
) {
  const matchingDates = roadmapDates.filter(item => isSupportedNumber(
    number,
    ['deadline', 'date'],
    item.evidence,
    createLedger(),
    false,
    responseQualifiers,
  ));
  if (matchingDates.length === 0) return false;

  const mentionedTasks = roadmapDates.filter(item => item.aliases.some(alias => lineMentionsAlias(line, alias)));
  const lineAnchors = roadmapAnchors(line);
  return matchingDates.some(item => {
    if (mentionedTasks.length > 0 && !mentionedTasks.includes(item)) return false;
    return lineAnchors.size === 0 || [...lineAnchors].every(anchor => item.anchors.has(anchor));
  });
}

function hasRoadmapDate(
  number: string,
  responseQualifiers: QuantityQualifier[],
  roadmapDates: RoadmapDateLedger[],
) {
  return roadmapDates.some(item => isSupportedNumber(
    number,
    ['deadline', 'date'],
    item.evidence,
    createLedger(),
    false,
    responseQualifiers,
  ));
}

function normalizedPhrase(value: string) {
  return value.toLocaleLowerCase().replace(/\s+/gu, ' ').trim();
}

function globalPatternMatches(pattern: RegExp, value: string) {
  pattern.lastIndex = 0;
  const matches = pattern.test(value);
  pattern.lastIndex = 0;
  return matches;
}

function isSafeAdmissionDisclaimer(value: string) {
  return globalPatternMatches(SAFE_ADMISSION_DISCLAIMER, value)
    || globalPatternMatches(SAFE_SCORE_GUARANTEE_DISCLAIMER, value)
    || globalPatternMatches(SAFE_NATURAL_ADMISSION_DISCLAIMER, value)
    || globalPatternMatches(SAFE_NEGATED_FORECAST_DISCLAIMER, value)
    || globalPatternMatches(SAFE_GUARANTEE_QA, value);
}

function spelledQuantityMatches(value: string) {
  SPELLED_QUANTIFIED.lastIndex = 0;
  return [...value.matchAll(SPELLED_QUANTIFIED)];
}

function spelledNumberMatches(value: string) {
  SPELLED_NUMBER.lastIndex = 0;
  return [...value.matchAll(SPELLED_NUMBER)];
}

function collectSpelledEvidence(value: string, target: Set<string>) {
  for (const match of spelledQuantityMatches(value)) target.add(normalizedPhrase(match[0]));
}

const ORDERED_LIST_MARKER = /^\s*(?:#{1,6}\s+)?(?:[-*]\s+)?(?:\*{1,2}|_{1,2})?(\d{1,2})[.)](?:\*{1,2}|_{1,2})?\s+/u;

function sequentialOrderedListLines(lines: string[]) {
  const validatedLines = new Set<number>();
  let expected = 1;
  let pendingLines: number[] = [];
  lines.forEach((line, lineIndex) => {
    const match = line.match(ORDERED_LIST_MARKER);
    if (!match) {
      if (line.trim()) {
        expected = 1;
        pendingLines = [];
      }
      return;
    }
    const marker = Number(match[1]);
    if (marker === 1) {
      expected = 2;
      pendingLines = [lineIndex];
      return;
    }
    if (pendingLines.length > 0 && marker === expected) {
      pendingLines.push(lineIndex);
      expected += 1;
      if (pendingLines.length >= 2) pendingLines.forEach(index => validatedLines.add(index));
      return;
    }
    expected = 1;
    pendingLines = [];
  });
  return validatedLines;
}

const DAY_PLAN_REQUEST = new RegExp(
  `(?:(?:\\bplan\\b|план|жоспар)[^.!?\\n]{0,72}?(\\d{1,2})\\s*[-–—]?\\s*(?:days?|день|дня|дней|дневн[\\p{L}]*|күн(?:ге|дік)?)|(\\d{1,2})\\s*[-–—]?\\s*(?:days?|день|дня|дней|дневн[\\p{L}]*|күн(?:ге|дік)?)[^.!?\\n]{0,72}?(?:\\bplan\\b|план|жоспар))`,
  'iu',
);

function requestedDayPlanHorizon(messages: ChatMessage[] | null) {
  const latestUserMessage = [...(messages ?? [])].reverse().find(message => message.role === 'user')?.text;
  if (!latestUserMessage) return null;
  const match = latestUserMessage.match(DAY_PLAN_REQUEST);
  const horizon = Number(match?.[1] ?? match?.[2]);
  return Number.isInteger(horizon) && horizon >= 1 && horizon <= 31 ? horizon : null;
}

function isLocalizedRequestedDayHeading(
  line: string,
  value: string,
  quantityIndex: number,
  horizon: number,
) {
  const heading = line.match(
    /^\s*(?:#{1,6}\s*)?(?:[-*]\s+)?(?:\*{1,2}|_{1,2})?(?:(?:days?|день|дни|күн)\s+\d{1,2}(?:\s*[–—]\s*\d{1,2})?|\d{1,2}\s*(?:[–—]\s*\d{1,2}\s*)?[-–—]?\s*(?:days?|день|дня|дней|күн))(?=\s|[:.—*_-]|$)/iu,
  );
  if (!heading) return false;
  const headingNumbers = quantityMatches(heading[0]).filter(match => match.kind === 'number');
  if (headingNumbers.length === 0
    || headingNumbers.some(match => Number(match.value) < 1 || Number(match.value) > horizon)) return false;
  return headingNumbers.some(match => match.value === value && match.index === quantityIndex);
}

function isFixedDiagnosticPhrase(line: string, value: string, spelled = false) {
  if (spelled) {
    return /\bthirty[-\s]+day\s+plan\b|\bthree\s+main\s+gaps\b|тридцатидневн\w*\s+план|план\s+на\s+тридцать\s+дн(?:ей|я)|три\s+главн[\p{L}]*\s+(?:пробел|разрыв|задач)|отыз\s+күндік\s+жоспар|үш\s+негізгі\s+(?:алшақтық|міндет|тапсырма)/iu.test(line);
  }
  if (value === '30') {
    return /\b30[-\s]+day\s+plan\b|30[-\s]*дневн\w*\s+план|план\s+на\s+30\s+дн(?:ей|я)|30\s+күндік\s+жоспар/iu.test(line);
  }
  if (value === '3') {
    return /\b3\s+main\s+gaps\b|3\s+главн\w*\s+(?:пробел|разрыв|задач)|3\s+негізгі\s+(?:алшақтық|міндет|тапсырма)/iu.test(line);
  }
  return false;
}

function isLocalizedDiagnosticWeekHeading(line: string, value: string, quantityIndex: number) {
  const heading = line.match(
    /^\s*(?:#{1,6}\s*)?(?:(?:week|недел(?:я|и))\s+([1-5])|([1-5])\s*[-–—]?\s*апта)(?=\s|[:.—-]|$)/iu,
  );
  if (!heading) return false;
  const week = heading[1] ?? heading[2];
  if (week !== value) return false;
  const headingStart = heading.index ?? 0;
  const relativeIndex = heading[0].indexOf(week);
  return relativeIndex >= 0 && headingStart + relativeIndex === quantityIndex;
}

function hasUnsupportedNumber(
  text: string,
  context: SafeContext,
  messages: ChatMessage[] | null,
  document: ReviewDocument | null,
  action: ChachAction,
) {
  const canonicalText = text.normalize('NFC');
  if (NON_ASCII_DIGIT.test(text)
    || OBFUSCATING_FORMAT.test(text)
    || RESIDUAL_COMBINING_IN_WORD.test(canonicalText)
    || SIGNED_QUANTITY.test(text)
    || WORDED_NEGATIVE_QUANTITY.test(text)) return true;
  const trusted = createLedger();
  const profileEvidence = createLedger();
  const userClaims = createLedger();
  const userSpelledClaims = new Set<string>();
  collectEvidence(context, trusted);
  collectEvidence(context.profile, profileEvidence, ['profile']);
  const subjects = subjectLedgers(context);
  const roadmapDates = roadmapDateLedgers(context);
  for (const message of messages ?? []) {
    if (message.role === 'user') {
      collectEvidence(message.text, userClaims);
      collectSpelledEvidence(message.text, userSpelledClaims);
    }
  }
  if (document) {
    collectEvidence(document.text, userClaims);
    collectSpelledEvidence(document.text, userSpelledClaims);
  }
  const lines = textWithoutUrls(text).split(/\r?\n/u);
  const orderedMarkerLines = sequentialOrderedListLines(lines);
  const requestedRoadmapHorizon = action === 'contextual_chat' ? requestedDayPlanHorizon(messages) : null;
  let inheritedSubject: SubjectLedger | null = null;

  return lines.some((rawLine, lineIndex) => {
    const line = orderedMarkerLines.has(lineIndex)
      ? rawLine.replace(ORDERED_LIST_MARKER, '')
      : rawLine;
    const mentions = subjectMentions(line, subjects);
    const mentionedSubjects = [...new Set(mentions.map(mention => mention.subject))];
    const standaloneSpelledNumbers = spelledNumberMatches(line).filter(match => {
      const start = match.index ?? 0;
      const end = start + match[0].length;
      return !mentions.some(mention => start < mention.end && end > mention.start);
    });
    const hasQuantities = quantityMatches(line).length > 0
      || spelledQuantityMatches(line).length > 0
      || standaloneSpelledNumbers.length > 0;
    if (!hasQuantities && mentionedSubjects.length === 1) {
      inheritedSubject = mentionedSubjects[0];
      return false;
    }
    const unsupportedInstitutionSpelling = standaloneSpelledNumbers.some(match => {
      const index = match.index ?? 0;
      const explicitInstitution = subjectMentions(line, subjects).length > 0;
      const clause = claimClauseAt(line, index);
      if (!clauseInstitutionFact(clause, subjects, explicitInstitution)) return false;
      return action !== 'diagnostic_explanation' || !isFixedDiagnosticPhrase(line, normalizedPhrase(match[0]), true);
    });
    if (unsupportedInstitutionSpelling) return true;
    const unsupportedSpelled = spelledQuantityMatches(line).some(match => {
      const phrase = normalizedPhrase(match[0]);
      const index = match.index ?? 0;
      const explicitInstitution = subjectMentions(line, subjects).length > 0;
      const clause = claimClauseAt(line, index);
      const valueScope = valueScopeAt(line, index);
      const fallbackInstitutionFact = clauseInstitutionFact(clause, subjects, explicitInstitution);
      const applicantClaim = LOCAL_APPLICANT_VALUE.test(valueScope) || PERSONAL_CLAIM.test(valueScope);
      const fixedDiagnosticHorizon = action === 'diagnostic_explanation'
        && isFixedDiagnosticPhrase(line, phrase, true);
      const groundedApplicantClaim = explicitInstitution && applicantClaim
        && !fallbackInstitutionFact && userSpelledClaims.has(phrase);
      return (explicitInstitution || fallbackInstitutionFact)
        ? !fixedDiagnosticHorizon && !groundedApplicantClaim
        : !fixedDiagnosticHorizon && !userSpelledClaims.has(phrase);
    });
    if (unsupportedSpelled) return true;

    const safeProbabilityDisclaimer = isSafeAdmissionDisclaimer(line)
      && !DOUBLE_NEGATED_ADMISSION.test(line);
    return quantityMatches(line).some(match => {
      const inferredCategory = nearestCategory(line, match.index, match.value);
      const category = match.kind === 'date'
        && (['generic', 'date', 'year', 'duration'].includes(inferredCategory)
          || hasTemporalDateCue(line, match.index))
        ? 'date'
        : inferredCategory;
      const supportedCategories: NumberCategory[] = match.kind === 'date' && (category === 'date' || category === 'deadline')
        ? ['deadline', 'date']
        : safeProbabilityDisclaimer && (category === 'generic' || category === 'percent')
          ? [category, 'score']
          : [category];
      const responseQualifiers = textQualifiers(line, match.index, category);
      const explicitInstitution = subjectMentions(line, subjects).length > 0;
      const clause = claimClauseAt(line, match.index);
      const valueScope = valueScopeAt(line, match.index);
      const fallbackInstitutionFact = clauseInstitutionFact(clause, subjects, explicitInstitution);
      const institutionFact = explicitInstitution || fallbackInstitutionFact;
      if (action === 'diagnostic_explanation'
        && (isFixedDiagnosticPhrase(line, match.value)
          || isLocalizedDiagnosticWeekHeading(line, match.value, match.index))) return false;
      if (requestedRoadmapHorizon
        && isLocalizedRequestedDayHeading(line, match.value, match.index, requestedRoadmapHorizon)) return false;
      const personalPlanningDateClaim = match.kind === 'date'
        && !clauseStrictInstitutionFact(clause, explicitInstitution)
        && hasRoadmapDate(match.value, responseQualifiers, roadmapDates);
      if (personalPlanningDateClaim) {
        return !isGroundedRoadmapDate(line, match.value, responseQualifiers, roadmapDates);
      }
      const groundedApplicantClaim = explicitInstitution
        && !fallbackInstitutionFact
        && (LOCAL_APPLICANT_VALUE.test(valueScope) || PERSONAL_CLAIM.test(valueScope))
        && isSupportedNumber(
          match.value,
          supportedCategories,
          profileEvidence,
          userClaims,
          false,
          responseQualifiers,
        );
      if (groundedApplicantClaim) return false;
      const groundedPlanningScope = explicitInstitution
        && (category === 'year'
          ? !GENERIC_INSTITUTION_ASSERTION.test(valueScope)
          : !fallbackInstitutionFact)
        && isPlanningScopeClaim(valueScope, category)
        && isSupportedNumber(
          match.value,
          supportedCategories,
          trusted,
          userClaims,
          false,
          responseQualifiers,
        );
      if (groundedPlanningScope) return false;
      if (institutionFact) {
        const subjectEvidence = matchingSubjectLedgers(
          line,
          subjects,
          context.focusUniversityId,
          match.index,
          inheritedSubject,
        );
        return subjectEvidence.length === 0
          || !subjectEvidence.every(subject => isSupportedNumber(
            match.value,
            supportedCategories,
            subject.evidence,
            createLedger(),
            true,
            responseQualifiers,
          ));
      }
      return !isSupportedNumber(match.value, supportedCategories, trusted, userClaims, institutionFact, responseQualifiers);
    });
  });
}

function hasUnsupportedProbability(text: string) {
  SAFE_GUARANTEE_QA.lastIndex = 0;
  const normalized = text.normalize('NFKC')
    .replace(OBFUSCATING_FORMAT, '')
    .replace(/\r?\n/gu, ' ')
    .replace(SAFE_GUARANTEE_QA, ' ');
  SAFE_GUARANTEE_QA.lastIndex = 0;
  const clauses = normalized.split(/(?<=[.!?;])\s+/u);
  return clauses.some(clause => {
    if (DOUBLE_NEGATED_ADMISSION.test(clause)
      && (ADMISSION_OUTCOME_CONTEXT.test(clause) || PROBABILITY_CONTEXT.test(clause))) return true;
    SAFE_ADMISSION_DISCLAIMER.lastIndex = 0;
    SAFE_SCORE_GUARANTEE_DISCLAIMER.lastIndex = 0;
    SAFE_NATURAL_ADMISSION_DISCLAIMER.lastIndex = 0;
    SAFE_NEGATED_FORECAST_DISCLAIMER.lastIndex = 0;
    const withoutSafeDisclaimer = clause
      .replace(SAFE_ADMISSION_DISCLAIMER, ' ')
      .replace(SAFE_SCORE_GUARANTEE_DISCLAIMER, ' ')
      .replace(SAFE_NATURAL_ADMISSION_DISCLAIMER, ' ')
      .replace(SAFE_NEGATED_FORECAST_DISCLAIMER, ' ');
    SAFE_ADMISSION_DISCLAIMER.lastIndex = 0;
    SAFE_SCORE_GUARANTEE_DISCLAIMER.lastIndex = 0;
    SAFE_NATURAL_ADMISSION_DISCLAIMER.lastIndex = 0;
    SAFE_NEGATED_FORECAST_DISCLAIMER.lastIndex = 0;
    if (CATEGORICAL_ADMISSION_GUARANTEE.test(withoutSafeDisclaimer)) return true;
    if (ADMISSION_OUTCOME_CONTEXT.test(withoutSafeDisclaimer)
      && FORECAST_LANGUAGE.test(withoutSafeDisclaimer)) return true;
    return PROBABILITY_CONTEXT.test(withoutSafeDisclaimer) && QUANTIFIED_CLAUSE.test(withoutSafeDisclaimer);
  });
}

export type ResponseSafetyResult =
  | { ok: true }
  | { ok: false; reason: 'unsupported_url' | 'unsupported_probability' | 'unsupported_number' };

/** Deterministic post-generation boundary for links and quantitative claims. */
export function validateGroundedResponse(
  text: string,
  context: SafeContext,
  messages: ChatMessage[] | null,
  document: ReviewDocument | null,
  action: ChachAction = 'contextual_chat',
): ResponseSafetyResult {
  if (hasUnsupportedUrl(text, context)) return { ok: false, reason: 'unsupported_url' };
  if (hasUnsupportedProbability(text)) return { ok: false, reason: 'unsupported_probability' };
  if (hasUnsupportedNumber(text, context, messages, document, action)) return { ok: false, reason: 'unsupported_number' };
  return { ok: true };
}
