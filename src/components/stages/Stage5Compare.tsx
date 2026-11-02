import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { getLocalizedUniversityData } from '../../i18n/localizedData';
import { getPublishedComparisonEvidence } from '../../data/publishedComparisonEvidence';
import {
  requestComparisonVerdict,
  requestComparisonResearch,
  type ComparisonResearchField,
  type ComparisonResearchUniversity,
} from '../../lib/supabase';
import { buildAdmissionsAiContext } from '../../utils/aiContext';
import { describeChachError } from '../../utils/chachError';
import { buildComparisonEstimates, type ComparisonEstimates } from '../../utils/comparisonEstimates';
import {
  buildComparisonResearchCacheKey,
  readComparisonResearchCache,
  writeComparisonResearchCache,
} from '../../utils/comparisonResearchCache';
import { PRIVACY_CONSENT_EVENT } from '../../config/privacy';
import { AiRichText } from '../ai/AiRichText';
import {
  ArrowRight,
  ArrowLeft,
  ExternalLink,
  HelpCircle,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  MessageSquareText,
  ChevronDown,
  X
} from 'lucide-react';

type ComparisonPriority = 'funding' | 'cost' | 'fit' | 'career';
type ComparisonFieldKey = 'tuition' | 'funding' | 'livingCost' | 'requirements' | 'deadline';
type EvidenceTone = 'exact' | 'web' | 'forecast' | 'estimate';

type ComparisonCellValue = {
  display: string;
  badge: string;
  notice: string;
  tone: EvidenceTone;
  sourceUrl?: string;
  sourceTitle?: string;
};

const activeResearchRequests = new Map<string, Promise<ComparisonResearchUniversity[]>>();

function estimateForField(estimates: ComparisonEstimates, field: ComparisonFieldKey) {
  if (field === 'livingCost') return estimates.living;
  if (field === 'requirements') return estimates.tests;
  return estimates[field];
}

function ComparisonEvidenceCell({ value, sourceLabel }: { value: ComparisonCellValue; sourceLabel: string }) {
  const badgeClass = value.tone === 'exact'
    ? 'border-emerald-800/70 bg-emerald-950/35 text-emerald-300'
    : value.tone === 'web'
      ? 'border-sky-800/70 bg-sky-950/35 text-sky-300'
      : value.tone === 'forecast'
        ? 'border-violet-800/70 bg-violet-950/35 text-violet-300'
        : 'border-amber-800/70 bg-amber-950/30 text-amber-300';
  return <div className="space-y-2">
    <div className="font-medium leading-relaxed text-zinc-100">{value.display}</div>
    <div className={`comparison-evidence-badge comparison-evidence-badge--${value.tone} inline-flex rounded-md border px-2 py-1 text-xs tabular-nums ${badgeClass}`}>
      {value.badge}
    </div>
    <div className="text-xs leading-relaxed text-zinc-500">{value.notice}</div>
    {value.sourceUrl && <a
      href={value.sourceUrl}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 text-xs text-sky-300 underline decoration-sky-700 underline-offset-2 hover:text-sky-200"
      title={value.sourceTitle}
    >
      {sourceLabel}<ExternalLink className="h-3 w-3" />
    </a>}
  </div>;
}

export const Stage5Compare: React.FC = () => {
  const {
    comparedUniIds,
    toggleCompareUni,
    clearCompare,
    setCurrentStage,
    profile,
    diagnostics,
    recommendations,
    roadmapTasks,
  } = useApp();
  const { language } = useLanguage();
  const copy = language === 'kk' ? {
    code: 'Бағдарламаларды салыстыру', report: 'Нұсқаларды салыстыру', title: 'Негізгі бағдарламаларды салыстырмалы талдау', description: 'Талаптарды, мерзімдерді, құнын және шәкіртақы мүмкіндіктерін салыстыру.', choose: 'Салыстыру үшін кемінде 2 университет таңдаңыз', chooseText: 'Жеке ұсыныстарға оралып, кемінде екі сәйкес нұсқаны таңдаңыз.', catalog: 'Каталогқа оралу', verdict: 'Tysu алгоритмінің талдау қорытындысы:', preparing: 'IELTS-ке дайындалуда', grant: '100% грант', family: 'отбасылық', verdictText: 'таңдалған нұсқалар ішінде қазіргі профильге ең жоғары сәйкестікке ие, ал', then: 'келесі сәйкестікке ие. Қаржыландыру шарттары мен шәкіртақы конкурсын әр бағдарлама үшін бөлек тексеріңіз.', parameter: 'Параметр', remove: 'Жою', location: 'Орналасуы', tuition: 'Жылдық құны', scholarship: 'Шәкіртақы', housing: 'Тұру', tests: 'Емтихандар / бағдарлар', deadline: 'Өтінім беру кезеңі', career: 'Мансап бағыты', official: 'Ресми сайт', full: 'Толық қамту мүмкін', partial: 'Ішінара қамту', competitive: 'Конкурстық қаржыландыру', perYear: 'жылына', portal: 'Қабылдау порталы', back: 'Ұсыныстарға оралу', forward: 'Жеке жоспарды ашу', aiTitle: 'Chach AI жеке қорытындысы', aiText: 'Басымдықты таңдаңыз: AI тек салыстырудағы бағдарламаларды және тексерілген контексті талдайды.', aiAction: 'AI қорытындысын алу', aiAgain: 'Қайта талдау', aiLoading: 'Нұсқалар талдануда…', aiError: 'AI қорытындысын қазір алу мүмкін болмады. Жоғарыдағы тексерілген салыстыру қолжетімді.', aiSafety: 'Сәйкестік индексі - қабылдау ықтималдығы емес. Баллдар, құн және мерзімдер тек берілген фактілер мен ресми дереккөздерден алынады.', aiSources: 'Тексеруге арналған ресми дереккөздер', priorityLabel: 'Не маңызды?', priorities: { funding: 'Қаржыландыру', cost: 'Жалпы шығын', fit: 'Профильге сәйкестік', career: 'Мансап' }
  } : language === 'en' ? {
    code: 'Programme comparison', report: 'Option comparison', title: 'Comparative analysis of key programmes', description: 'Compare requirements, deadlines, cost and scholarship prospects.', choose: 'Select at least two universities to compare', chooseText: 'Return to personalised recommendations and select at least two suitable options.', catalog: 'Return to catalogue', verdict: 'Tysu algorithm verdict:', preparing: 'IELTS in preparation', grant: '100% grant', family: 'family-funded', verdictText: 'is the strongest match for your current profile among the selected options, while', then: 'is the next-best match. Check funding terms and scholarship competitions separately for every programme.', parameter: 'Parameter', remove: 'Remove', location: 'Location', tuition: 'Annual tuition', scholarship: 'Scholarship', housing: 'Living costs', tests: 'Tests / guide values', deadline: 'Application window', career: 'Career path', official: 'Official website', full: 'Full coverage possible', partial: 'Partial coverage', competitive: 'Competitive funding', perYear: 'per year', portal: 'Admissions portal', back: 'Back to recommendations', forward: 'Open personal plan', aiTitle: 'Personal Chach AI verdict', aiText: 'Choose your priority. AI analyses only the compared programmes and the verified context supplied to it.', aiAction: 'Generate AI verdict', aiAgain: 'Analyse again', aiLoading: 'Analysing options…', aiError: 'The AI verdict is temporarily unavailable. The verified comparison above remains available.', aiSafety: 'The match index is not an admission probability. Scores, costs and deadlines come only from supplied facts and official sources.', aiSources: 'Official sources to verify', priorityLabel: 'What matters most?', priorities: { funding: 'Funding', cost: 'Total cost', fit: 'Profile fit', career: 'Career' }
  } : {
    code: 'Сравнение программ', report: 'Сопоставление вариантов', title: 'Сравнительный анализ ключевых программ', description: 'Сравнение требований, дедлайнов, стоимости и перспектив стипендий.', choose: 'Выберите минимум 2 университета для сравнения', chooseText: 'Вернитесь к персональным рекомендациям и выберите там минимум два подходящих варианта.', catalog: 'Вернуться к каталогу', verdict: 'Аналитический вердикт алгоритма tysu:', preparing: 'IELTS в подготовке', grant: '100% грант', family: 'семейный', verdictText: 'имеет наивысшее соответствие текущему профилю среди выбранных вариантов, а', then: '- следующий по соответствию. Условия финансирования и конкурс на стипендию проверяйте отдельно для каждой программы.', parameter: 'Параметр', remove: 'Удалить', location: 'Локация', tuition: 'Стоимость в год', scholarship: 'Стипендия', housing: 'Проживание', tests: 'Экзамены / ориентиры', deadline: 'Окно подачи', career: 'Карьерный трек', official: 'Официальный сайт', full: 'Полное покрытие возможно', partial: 'Частичное покрытие', competitive: 'Конкурсное финансирование', perYear: 'в год', portal: 'Admissions Portal', back: 'Назад к рекомендациям', forward: 'Открыть личный план', aiTitle: 'Персональный вердикт Chach AI', aiText: 'Выберите приоритет: AI проанализирует только сравниваемые программы и переданный ему проверенный контекст.', aiAction: 'Получить AI-вердикт', aiAgain: 'Проанализировать заново', aiLoading: 'Анализируем варианты…', aiError: 'AI-вердикт временно недоступен. Проверенное сравнение выше остаётся доступным.', aiSafety: 'Индекс соответствия - не вероятность поступления. Баллы, стоимость и дедлайны берутся только из переданных фактов и официальных источников.', aiSources: 'Официальные источники для проверки', priorityLabel: 'Что важнее?', priorities: { funding: 'Финансирование', cost: 'Общие расходы', fit: 'Соответствие профилю', career: 'Карьера' }
  };
  const evidenceCopy = language === 'kk' ? {
    safety: 'Сәйкестік индексі - қабылдау ықтималдығы емес. Ресми дерек, өткен цикл бағдары және болжам кестеде бөлек белгіленеді.',
    sources: 'Тексеру дереккөздері',
    source: 'Дереккөзді ашу',
    researching: 'Жетіспейтін мәндер ресми сайттардан ізделуде… Әзірге болжамды ауқымдар көрсетілді.',
    researchReady: 'Кесте жарияланған деректермен толықтырылды. Дерек табылмаған жерде анық белгіленген болжам көрсетіледі.',
    researchFailed: 'Интернеттен жаңарту әзірге қолжетімсіз. Кестеде жасырын бос орынның орнына жоспарлау ауқымдары қалды.',
    retry: 'Қайта іздеу',
    legend: 'Белгілеулер: жасыл - мақсатты циклге тексерілген; көк - интернеттен табылған жарияланған бағдар; күлгін - AI болжамы; сары - каталогтық ауқым.',
    webBadge: (year?: number) => year ? `Дереккөз бағдары · ${year}` : 'Дереккөз бағдары',
    webNotice: 'Бұл жарияланған дерек, бірақ мақсатты қабылдау циклі үшін кепілдік емес.',
    forecastBadge: 'AI болжамы',
    forecastNotice: 'Дереккөзден нақты мән табылмады; бұл ресми талап немесе баға емес.',
    partial: 'Толық AI жауабы аяқталмады. Төменде тек салыстырудағы расталған деректерден жиналған қысқа қорытынды көрсетілді.',
  } : language === 'en' ? {
    safety: 'The match index is not an admission probability. Official data, past-cycle references and forecasts are labelled separately.',
    sources: 'Sources to verify',
    source: 'Open source',
    researching: 'Searching official sites for missing values… Planning ranges are shown in the meantime.',
    researchReady: 'The table now includes published references. Clearly labelled forecasts remain where no usable source was found.',
    researchFailed: 'The web update is unavailable for now. Planning ranges remain visible instead of blank cells.',
    retry: 'Search again',
    legend: 'Labels: green - checked for the target cycle; blue - published web reference; purple - AI forecast; amber - catalogue range.',
    webBadge: (year?: number) => year ? `Published reference · ${year}` : 'Published reference',
    webNotice: 'This is published reference data, not a guarantee for the target admission cycle.',
    forecastBadge: 'AI forecast',
    forecastNotice: 'No directly supporting source was found; this is not an official requirement or price.',
    partial: 'The full AI response did not finish. The shorter verdict below was assembled only from verified comparison data.',
  } : {
    safety: 'Индекс соответствия - не вероятность поступления. Официальные данные, ориентиры прошлых циклов и прогнозы помечаются отдельно.',
    sources: 'Источники для проверки',
    source: 'Открыть источник',
    researching: 'Ищем недостающие значения на официальных сайтах… Пока показываем прогнозные диапазоны.',
    researchReady: 'Таблица дополнена опубликованными данными. Где источник не найден, остаётся явно помеченный прогноз.',
    researchFailed: 'Обновление из интернета сейчас недоступно. Вместо пустых ячеек остаются плановые диапазоны.',
    retry: 'Повторить поиск',
    legend: 'Метки: зелёная - проверено для целевого цикла; синяя - опубликованный ориентир; фиолетовая - AI-прогноз; жёлтая - каталожный диапазон.',
    webBadge: (year?: number) => year ? `Опубликованный ориентир · ${year}` : 'Опубликованный ориентир',
    webNotice: 'Это опубликованные данные, но не гарантия условий целевого цикла поступления.',
    forecastBadge: 'AI-прогноз',
    forecastNotice: 'Прямой подтверждающий источник не найден; это не официальное требование и не цена.',
    partial: 'Полный AI-ответ не завершился. Ниже показан сокращённый вывод, собранный только из подтверждённых данных сравнения.',
  };

  const comparedRecommendations = useMemo(
    () => recommendations.filter(rec => comparedUniIds.includes(rec.university.id)),
    [recommendations, comparedUniIds],
  );
  // Comparison is intentionally limited to the personalised results from step 4.
  // Old IDs can remain in local storage after a profile changes, so do not render them.
  const comparedUnis = useMemo(
    () => comparedRecommendations.map(rec => rec.university),
    [comparedRecommendations],
  );
  const isTipoRoute = (profile.level === 'college_student' || profile.level === 'college_graduate')
    && (profile.universityRouteVariant ?? 'full') !== 'full';
  const tvetCopy = language === 'kk' ? {
    title: 'Колледжден кейінгі маршруттарды салыстыру',
    safety: 'Бұл сәйкестік индексі, түсу ықтималдығы емес. Туыстықты, мерзімді және пәндерді қайта есептеуді ЖОО жазбаша растауы тиіс.',
    steps: 'Қадамдар', source: 'Ресми маршрут', noRoute: 'ЖОО растауы қажет', group: 'Бағдарлама тобы',
  } : language === 'en' ? {
    title: 'Compare after-college routes',
    safety: 'This is a fit index, not admission probability. The university must confirm relatedness, duration and recognised credits in writing.',
    steps: 'Steps', source: 'Official route', noRoute: 'University confirmation needed', group: 'Programme group',
  } : {
    title: 'Сравнение маршрутов после колледжа',
    safety: 'Это индекс соответствия, а не вероятность поступления. Родственность, срок и перезачёт дисциплин вуз должен подтвердить письменно.',
    steps: 'Шаги', source: 'Официальный маршрут', noRoute: 'Нужно подтверждение вуза', group: 'Группа программы',
  };
  const [comparisonPriority, setComparisonPriority] = useState<ComparisonPriority>('funding');
  const [aiVerdict, setAiVerdict] = useState<{ key: string; text: string; sources: Array<{ title: string; url: string }>; groundingFallback?: boolean } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<{ key: string; text: string } | null>(null);
  const [researchResult, setResearchResult] = useState<{ key: string; values: ComparisonResearchUniversity[] } | null>(null);
  const [researchError, setResearchError] = useState<{ key: string } | null>(null);
  const [researchRefresh, setResearchRefresh] = useState(0);
  const comparisonSignature = comparedUnis.map(university => university.id).join('|');
  const aiRequestKey = `${comparisonSignature}|${comparisonPriority}`;
  const visibleAiVerdict = aiVerdict?.key === aiRequestKey ? aiVerdict.text : '';
  const visibleAiSources = aiVerdict?.key === aiRequestKey ? aiVerdict.sources : [];
  const visibleAiFallback = aiVerdict?.key === aiRequestKey && aiVerdict.groundingFallback;
  const visibleAiError = aiError?.key === aiRequestKey ? aiError.text : '';
  const aiContext = useMemo(
    () => buildAdmissionsAiContext(profile, diagnostics, comparedRecommendations, roadmapTasks, language),
    [profile, diagnostics, comparedRecommendations, roadmapTasks, language],
  );
  const comparisonEstimates = useMemo(() => new Map(comparedUnis.map(university => [
    university.id,
    buildComparisonEstimates(university, profile.targetYear, language),
  ])), [comparedUnis, profile.targetYear, language]);
  const publishedEvidence = useMemo(() => new Map(comparedUnis.flatMap(university => {
    const evidence = getPublishedComparisonEvidence(university.id, language);
    return evidence ? [[university.id, evidence] as const] : [];
  })), [comparedUnis, language]);
  const researchCacheKey = buildComparisonResearchCacheKey(
    language,
    profile.targetYear,
    comparedUnis.map(university => university.id),
  );
  const researchRequestKey = `${researchCacheKey ?? `${language}:${profile.targetYear}:${comparisonSignature}`}|${researchRefresh}`;
  const researchById = useMemo(
    () => new Map((researchResult?.key === researchRequestKey ? researchResult.values : [])
      .map(item => [item.id, item])),
    [researchResult, researchRequestKey],
  );
  const needsResearch = !isTipoRoute && comparedUnis.some(university => (
    !comparisonEstimates.get(university.id)?.exactForTargetCycle
    && !publishedEvidence.has(university.id)
  ));

  useEffect(() => {
    if (!researchError) return;
    const retryAfterConsent = () => {
      setResearchError(null);
      setResearchRefresh(value => value + 1);
    };
    window.addEventListener(PRIVACY_CONSENT_EVENT, retryAfterConsent);
    return () => window.removeEventListener(PRIVACY_CONSENT_EVENT, retryAfterConsent);
  }, [researchError]);

  useEffect(() => {
    if (comparedUnis.length < 2 || !needsResearch) return;
    let cancelled = false;
    if (researchRefresh === 0 && researchCacheKey) {
      const cached = readComparisonResearchCache(researchCacheKey);
      if (cached) {
        void Promise.resolve().then(() => {
          if (!cancelled) setResearchResult({ key: researchRequestKey, values: cached });
        });
        return () => { cancelled = true; };
      }
    }
    let pending = activeResearchRequests.get(researchRequestKey);
    if (!pending) {
      pending = requestComparisonResearch(aiContext, language).then(result => result.research);
      activeResearchRequests.set(researchRequestKey, pending);
      void pending.then(
        () => activeResearchRequests.delete(researchRequestKey),
        () => activeResearchRequests.delete(researchRequestKey),
      );
    }
    void pending.then(values => {
      if (cancelled) return;
      if (researchCacheKey) writeComparisonResearchCache(researchCacheKey, values);
      setResearchResult({ key: researchRequestKey, values });
    }).catch(() => {
      if (cancelled) return;
      setResearchError({ key: researchRequestKey });
    });
    return () => { cancelled = true; };
  }, [aiContext, comparedUnis.length, language, needsResearch, researchCacheKey, researchRefresh, researchRequestKey]);

  const comparisonCell = (universityId: string, field: ComparisonFieldKey): ComparisonCellValue => {
    const estimates = comparisonEstimates.get(universityId);
    if (!estimates) {
      return { display: '-', badge: '', notice: '', tone: 'estimate' };
    }
    const estimate = estimateForField(estimates, field);
    if (estimate.kind === 'exact') {
      return {
        display: estimate.display,
        badge: estimate.badge,
        notice: estimate.notice,
        tone: 'exact',
        sourceUrl: estimate.sourceUrl,
      };
    }
    const researched = researchById.get(universityId)?.[field] as ComparisonResearchField | undefined;
    if (researched?.basis === 'web_source') {
      return {
        display: researched.value,
        badge: evidenceCopy.webBadge(researched.sourceYear),
        notice: evidenceCopy.webNotice,
        tone: 'web',
        sourceUrl: researched.sourceUrl,
        sourceTitle: researched.sourceTitle,
      };
    }
    const published = publishedEvidence.get(universityId)?.[field];
    if (published) {
      return {
        display: published.value,
        badge: evidenceCopy.webBadge(published.sourceYear),
        notice: `${published.cycleLabel}. ${evidenceCopy.webNotice}`,
        tone: 'web',
        sourceUrl: published.sourceUrl,
        sourceTitle: published.sourceTitle,
      };
    }
    if (researched?.basis === 'forecast') {
      return {
        display: researched.value,
        badge: evidenceCopy.forecastBadge,
        notice: evidenceCopy.forecastNotice,
        tone: 'forecast',
      };
    }
    return {
      display: estimate.display,
      badge: estimate.badge,
      notice: estimate.notice,
      tone: 'estimate',
    };
  };
  const bestOption = comparedRecommendations[0]?.university;
  const nextBestOption = comparedRecommendations[1]?.university;
  const hasClearLeader = (comparedRecommendations[0]?.matchScore ?? 0) > (comparedRecommendations[1]?.matchScore ?? 0);
  const isReady = comparedUnis.length >= 2;
  const researchLoading = needsResearch
    && researchResult?.key !== researchRequestKey
    && researchError?.key !== researchRequestKey;
  const selectionLabel = language === 'kk' ? `${comparedUnis.length} / 8 таңдалды` : language === 'en' ? `${comparedUnis.length} / 8 selected` : `Выбрано: ${comparedUnis.length} / 8`;
  const clearLabel = language === 'kk' ? 'Тазарту' : language === 'en' ? 'Clear selection' : 'Очистить выбор';
  const scrollHint = language === 'kk' ? 'Барлық бағандарды көру үшін кестені көлденең айналдырыңыз.' : language === 'en' ? 'Scroll the table horizontally to view every programme.' : 'Прокручивайте таблицу по горизонтали, чтобы увидеть все программы.';
  const tieText = language === 'kk'
    ? 'бірдей профиль сәйкестігі индексіне ие; кестедегі рет артықшылықты білдірмейді.'
    : language === 'en'
      ? 'have equal profile-fit indexes; their table order is not a preference.'
      : 'имеют одинаковый индекс соответствия; порядок в таблице не означает приоритет.';
  const safeAiText = language === 'kk'
    ? 'Басымдықты таңдаңыз: AI салыстырудағы бағдарламаларды, сервер дайындаған контексті және тексеру сілтемелерін талдайды.'
    : language === 'en'
      ? 'Choose your priority. AI analyses the compared programmes, server-prepared context and verification links.'
      : 'Выберите приоритет: AI проанализирует сравниваемые программы, серверный контекст и ссылки для проверки.';
  const generateAiVerdict = async () => {
    if (aiLoading || researchLoading || !isReady) return;
    setAiLoading(true);
    setAiError(null);
    const requestKey = aiRequestKey;
    const comparedList = comparedUnis.map(university => `${university.id} - ${university.name}`).join('; ');
    const prompts = {
      ru: `Сравни только эти варианты: ${comparedList}. Выбранный приоритет: ${copy.priorities[comparisonPriority]}. Дай короткий персональный вердикт и практический порядок выбора. Перечисли все варианты ненумерованными пунктами, начиная с наиболее подходящего по выбранному приоритету; неподтверждённые параметры помечай «проверить отдельно». Опирайся исключительно на переданные факты и источники для проверки; если данных не хватает, прямо укажи это. Если используешь planningFitIndex, в ответе называй его «внутренним индексом соответствия» и поясняй, что это только ориентир для планирования, а не вероятность поступления, требование программы или официальный рейтинг.`,
      kk: `Тек осы нұсқаларды салыстыр: ${comparedList}. Таңдалған басымдық: ${copy.priorities[comparisonPriority]}. Қысқа жеке қорытынды және практикалық таңдау ретін бер. Барлық нұсқаны таңдалған басымдыққа ең сай келетінінен бастап нөмірленбеген тармақтармен көрсет; расталмаған параметрлерді «бөлек тексеру керек» деп белгіле. Тек берілген фактілер мен тексеру дереккөздеріне сүйен; дерек жетіспесе, оны ашық айт. planningFitIndex мәнін қолдансаң, жауапта оны «ішкі сәйкестік индексі» деп ата және оның оқуға түсу ықтималдығы, бағдарлама талабы немесе ресми рейтинг емес, тек жоспарлауға арналған бағдар екенін түсіндір.`,
      en: `Compare only these options: ${comparedList}. Selected priority: ${copy.priorities[comparisonPriority]}. Give a concise personalised verdict and a practical choice order. List every option in unnumbered bullets, starting with the strongest option for the selected priority; label unverified factors “verify separately”. Use only the supplied facts and verification sources; explicitly state when evidence is missing. If you use planningFitIndex, call it the “internal profile-fit index” in the answer and explain that it is only a planning aid, not an admission probability, programme requirement, or official ranking.`,
    };
    try {
      const result = await requestComparisonVerdict([{ role: 'user', text: prompts[language] }], language, aiContext);
      setAiVerdict({ key: requestKey, text: result.text, sources: result.sources, groundingFallback: result.groundingFallback });
    } catch (error) {
      setAiError({ key: requestKey, text: describeChachError(error, language).message });
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="workflow-page workflow-page--compare mobile-stage-shell py-8 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto space-y-8 ">
      {/* Header */}
      <div className="workflow-header flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="workflow-kicker flex items-center gap-2 tabular-nums text-sm text-zinc-400">
            <span>{copy.code}</span>
            <span>•</span>
            <span>{copy.report}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-white ">
            {copy.title}
          </h1>
          <p className="text-sm text-zinc-400">
            {copy.description}
          </p>
        </div>
        {comparedUnis.length > 0 && <div className="flex items-center gap-3 self-start sm:self-auto"><span className="rounded-lg border border-emerald-900/70 bg-emerald-950/30 px-3 py-2 text-sm font-medium text-emerald-300">{selectionLabel}</span><button type="button" onClick={clearCompare} className="rounded-lg px-3 py-2 text-sm text-zinc-400 transition hover:bg-zinc-900 hover:text-white">{clearLabel}</button></div>}
      </div>

      {!isReady ? (
        <div className="p-8 rounded-2xl bg-zinc-900/40 border border-zinc-800 text-center space-y-4">
          <HelpCircle className="w-8 h-8 text-zinc-400 mx-auto" />
          <h3 className="text-base font-semibold text-white">{copy.choose}</h3>
          <p className="text-sm text-zinc-400 max-w-sm mx-auto">
            {copy.chooseText}
          </p>
          <button
            onClick={() => setCurrentStage(4)}
            className="px-4 py-2 rounded-xl bg-zinc-100 text-zinc-950 text-sm font-semibold hover:bg-white transition-colors"
          >
            {copy.catalog}
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Executive Comparative Verdict */}
          <div className="p-5 sm:p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-2.5">
            <div className="text-xs tabular-nums   text-zinc-400">
              {copy.verdict}
            </div>
            <p className="text-sm sm:text-sm text-zinc-300 leading-relaxed">
              {!isTipoRoute && <>GPA {profile.gpa.toFixed(2)}, {profile.ielts !== null ? `IELTS ${profile.ielts.toFixed(1)}` : copy.preparing}; {profile.budget === 'grant_only' ? copy.grant : copy.family}.{' '}</>}
              {hasClearLeader ? <><strong className="text-white">{bestOption?.name}</strong> {copy.verdictText} <strong className="text-white">{nextBestOption?.name}</strong> {copy.then}</> : <><strong className="text-white">{bestOption?.name}</strong> {language === 'en' ? 'and' : language === 'kk' ? 'және' : 'и'} <strong className="text-white">{nextBestOption?.name}</strong> {tieText}</>}
            </p>
          </div>

          {isTipoRoute && <section className="rounded-2xl border border-sky-900/70 bg-sky-950/10 p-4 sm:p-6">
            <h2 className="text-lg font-semibold text-sky-100">{tvetCopy.title}</h2>
            <p className="mt-1 text-xs leading-relaxed text-amber-300">{tvetCopy.safety}</p>
            <div className="mt-4 grid gap-3 lg:grid-cols-2">
              {comparedRecommendations.map(({ university, tvetPathway, matchScore }) => <article key={university.id} className="rounded-xl border border-zinc-800 bg-zinc-950/55 p-4">
                <div className="flex items-start justify-between gap-3"><div><h3 className="text-sm font-semibold text-white">{university.name}</h3><p className="mt-0.5 text-sm text-zinc-400">{university.programName}</p></div><span className="rounded-lg border border-zinc-700 px-2 py-1 text-xs tabular-nums text-zinc-300">{language === 'kk' ? 'сәйкестік' : language === 'en' ? 'fit' : 'индекс'} {matchScore}</span></div>
                <p className="mt-3 text-sm font-semibold text-sky-200">{tvetPathway?.title ?? tvetCopy.noRoute}</p>
                {tvetPathway?.programmeGroup && <p className="mt-1 text-sm text-zinc-400"><span className="text-zinc-500">{tvetCopy.group}: </span>{tvetPathway.programmeGroup}</p>}
                <div className="mt-3 text-xs tabular-nums   text-zinc-500">{tvetCopy.steps}</div>
                <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-zinc-300">{(tvetPathway?.selectionSteps ?? []).map((step, index) => <li key={index} className="flex gap-2"><span className="text-sky-400">{index + 1}.</span>{step}</li>)}</ul>
                {tvetPathway?.languageBenefit && <p className="mt-3 rounded-lg border border-sky-900/60 bg-sky-950/20 p-2.5 text-xs leading-relaxed text-sky-200">{tvetPathway.languageBenefit}</p>}
                {tvetPathway && <a href={tvetPathway.sourceUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-sky-300 underline underline-offset-2">{tvetCopy.source}<ExternalLink className="h-3 w-3" /></a>}
              </article>)}
            </div>
          </section>}

          <details className="workflow-disclosure workflow-disclosure--comparison">
            <summary>
              <span>{language === 'kk' ? 'Салыстыруды Chach-пен талдау' : language === 'en' ? 'Review this comparison with Chach' : 'Разобрать сравнение с Chach'}</span>
              <ChevronDown aria-hidden="true" />
            </summary>
          <section className="workflow-assistant workflow-card rounded-2xl border border-emerald-900/60 bg-zinc-950/20 p-5 sm:p-6">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-2xl">
                <div className="flex items-center gap-2 text-sm tabular-nums   text-emerald-300">
                  <MessageSquareText className="h-4 w-4" />
                  <span>{copy.aiTitle}</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-zinc-300">{safeAiText}</p>
                <p className="mt-2 flex items-start gap-2 text-xs leading-relaxed text-zinc-500">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  {evidenceCopy.safety}
                </p>
              </div>
              <button
                type="button"
                onClick={generateAiVerdict}
                disabled={aiLoading || researchLoading}
                className="punch-primary inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-wait disabled:opacity-70"
              >
                {aiLoading || researchLoading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <MessageSquareText className="h-4 w-4" />}
                {aiLoading || researchLoading ? copy.aiLoading : visibleAiVerdict ? copy.aiAgain : copy.aiAction}
              </button>
            </div>

            <div className="mt-5">
              <div className="text-xs tabular-nums   text-zinc-500">{copy.priorityLabel}</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {(Object.keys(copy.priorities) as ComparisonPriority[]).map(priority => (
                  <button
                    key={priority}
                    type="button"
                    onClick={() => setComparisonPriority(priority)}
                    aria-pressed={comparisonPriority === priority}
                    className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${comparisonPriority === priority ? 'border-emerald-500/70 bg-emerald-400/15 text-emerald-200' : 'border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'}`}
                  >
                    {copy.priorities[priority]}
                  </button>
                ))}
              </div>
            </div>

            {visibleAiError && <p role="alert" className="mt-4 rounded-xl border border-amber-900/60 bg-amber-950/30 p-3 text-sm leading-relaxed text-amber-200">{visibleAiError}</p>}
            {visibleAiVerdict && (
              <div className="mt-5 rounded-xl border border-zinc-800 bg-zinc-950/65 p-4 text-sm leading-relaxed text-zinc-200">
                {visibleAiFallback && <p className="mb-4 rounded-lg border border-amber-900/60 bg-amber-950/25 p-3 text-sm leading-relaxed text-amber-200">{evidenceCopy.partial}</p>}
                <AiRichText text={visibleAiVerdict} allowedUrls={visibleAiSources.map(source => source.url)} />
                {visibleAiSources.length > 0 && <div className="mt-4 border-t border-zinc-800 pt-3">
                  <div className="text-xs tabular-nums   text-zinc-500">{evidenceCopy.sources}</div>
                  <ul className="mt-2 space-y-1.5">
                    {visibleAiSources.map(source => (
                      <li key={source.url}>
                        <a href={source.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-emerald-400 hover:text-emerald-300">
                          {source.title}<ExternalLink className="h-3 w-3" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>}
              </div>
            )}
          </section>
          </details>

          <div className="comparison-source-note rounded-xl border border-zinc-800 bg-zinc-950/55 px-4 py-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-2 text-sm leading-relaxed text-zinc-300">
                {researchLoading
                  ? <LoaderCircle className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-sky-300" />
                  : <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />}
                <span>{researchLoading
                  ? evidenceCopy.researching
                  : researchError?.key === researchRequestKey
                    ? evidenceCopy.researchFailed
                    : evidenceCopy.researchReady}</span>
              </div>
              {researchError?.key === researchRequestKey && <button
                type="button"
                onClick={() => setResearchRefresh(value => value + 1)}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-200 transition hover:border-zinc-600 hover:bg-zinc-900"
              >
                <RefreshCw className="h-3.5 w-3.5" />{evidenceCopy.retry}
              </button>}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-zinc-500">{evidenceCopy.legend}</p>
          </div>

          {/* Mobile comparison cards keep every value readable without a pinched table. */}
          <section className="sm:hidden" aria-label={copy.title}>
            <div className="mb-2 flex items-center justify-between gap-3 text-sm text-zinc-500">
              <span>{scrollHint}</span>
              <span className="shrink-0 tabular-nums">{comparedUnis.length}</span>
            </div>
            <div className="compare-matrix-scroll -mx-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-3 pb-3">
              {comparedUnis.map((uni, index) => {
                const localized = getLocalizedUniversityData(uni, language);
                return (
                  <article key={uni.id} className="w-[86vw] max-w-sm shrink-0 snap-center overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950/80">
                    <header className="border-b border-zinc-800 bg-zinc-950 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="mb-1 tabular-nums text-xs text-zinc-500">{index + 1} / {comparedUnis.length}</div>
                          <h3 className="break-words text-base font-semibold text-zinc-100">{uni.name}</h3>
                          <p className="mt-1 text-sm leading-relaxed text-zinc-400">{localized.programName}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleCompareUni(uni.id)}
                          aria-label={`${copy.remove}: ${uni.name}`}
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-3 text-sm text-zinc-300">{localized.city}, {localized.countryName}</p>
                    </header>
                    <dl className="divide-y divide-zinc-800/80">
                      {([
                        ['tuition', copy.tuition],
                        ['funding', copy.scholarship],
                        ['livingCost', copy.housing],
                        ['requirements', copy.tests],
                        ['deadline', copy.deadline],
                      ] as const).map(([field, label]) => (
                        <div key={field} className="p-4">
                          <dt className="mb-2 tabular-nums text-xs   text-zinc-500">{label}</dt>
                          <dd><ComparisonEvidenceCell value={comparisonCell(uni.id, field)} sourceLabel={evidenceCopy.source} /></dd>
                        </div>
                      ))}
                      <div className="p-4">
                        <dt className="mb-2 tabular-nums text-xs   text-zinc-500">{copy.career}</dt>
                        <dd className="text-sm leading-relaxed text-zinc-300">{localized.careerProspects}</dd>
                      </div>
                      <div className="p-4">
                        <dt className="mb-2 tabular-nums text-xs   text-zinc-500">{copy.official}</dt>
                        <dd>
                          <a href={uni.officialSourceUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 text-sm text-emerald-400 underline underline-offset-2">
                            {copy.portal}<ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </dd>
                      </div>
                    </dl>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Desktop comparison matrix */}
          <div className="compare-matrix hidden rounded-2xl border border-zinc-800 bg-zinc-900/30 sm:block">
            <div className="border-b border-zinc-800 px-4 py-2.5 text-sm text-zinc-500">{scrollHint}</div>
            <div className="compare-matrix-scroll overflow-x-auto" tabIndex={0} role="region" aria-label={copy.title}>
            <table className="w-full min-w-max text-left border-collapse text-sm sm:text-sm" style={{ minWidth: `${210 + comparedUnis.length * 264}px` }}>
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-950">
                  <th scope="col" className="sticky left-0 z-20 min-w-52 bg-zinc-950 p-4 text-zinc-400 tabular-nums text-sm ">{copy.parameter}</th>
                  {comparedUnis.map((uni) => (
                    <th scope="col" key={uni.id} className="min-w-64 p-4 text-white font-semibold border-l border-zinc-800">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="font-semibold text-sm sm:text-base text-zinc-100">{uni.name}</div>
                          <div className="text-sm font-normal text-zinc-400 mt-0.5">{getLocalizedUniversityData(uni, language).programName}</div>
                        </div>
                        <button
                          onClick={() => toggleCompareUni(uni.id)}
                          className="workflow-icon-button inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
                          title={copy.remove}
                          aria-label={`${copy.remove}: ${uni.name}`}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60 text-zinc-300 text-sm">
                {/* Локация */}
                <tr className="hover:bg-zinc-800/20">
                  <td className="compare-matrix__label sticky left-0 z-10 p-4 text-zinc-400 text-xs">{copy.location}</td>
                  {comparedUnis.map((uni) => (
                    <td key={uni.id} className="min-w-64 p-4 border-l border-zinc-800">
                      {getLocalizedUniversityData(uni, language).city}, {getLocalizedUniversityData(uni, language).countryName}
                    </td>
                  ))}
                </tr>

                {/* Стоимость */}
                <tr className="hover:bg-zinc-800/20 bg-zinc-950/40">
                  <td className="compare-matrix__label compare-matrix__label--alt sticky left-0 z-10 p-4 text-zinc-400 text-xs">{copy.tuition}</td>
                  {comparedUnis.map((uni) => (
                    <td key={uni.id} className="min-w-64 p-4 border-l border-zinc-800">
                      <ComparisonEvidenceCell value={comparisonCell(uni.id, 'tuition')} sourceLabel={evidenceCopy.source} />
                    </td>
                  ))}
                </tr>

                {/* Стипендия */}
                <tr className="hover:bg-zinc-800/20">
                  <td className="compare-matrix__label sticky left-0 z-10 p-4 text-zinc-400 text-xs">{copy.scholarship}</td>
                  {comparedUnis.map((uni) => (
                    <td key={uni.id} className="min-w-64 p-4 border-l border-zinc-800">
                      <ComparisonEvidenceCell value={comparisonCell(uni.id, 'funding')} sourceLabel={evidenceCopy.source} />
                    </td>
                  ))}
                </tr>

                {/* Расходы */}
                <tr className="hover:bg-zinc-800/20 bg-zinc-950/40">
                  <td className="compare-matrix__label compare-matrix__label--alt sticky left-0 z-10 p-4 text-zinc-400 text-xs">{copy.housing}</td>
                  {comparedUnis.map((uni) => (
                    <td key={uni.id} className="min-w-64 p-4 border-l border-zinc-800">
                      <ComparisonEvidenceCell value={comparisonCell(uni.id, 'livingCost')} sourceLabel={evidenceCopy.source} />
                    </td>
                  ))}
                </tr>

                {/* Тесты */}
                <tr className="hover:bg-zinc-800/20">
                  <td className="compare-matrix__label sticky left-0 z-10 p-4 text-zinc-400 text-xs">{copy.tests}</td>
                  {comparedUnis.map((uni) => (
                    <td key={uni.id} className="min-w-64 p-4 border-l border-zinc-800">
                      <ComparisonEvidenceCell value={comparisonCell(uni.id, 'requirements')} sourceLabel={evidenceCopy.source} />
                    </td>
                  ))}
                </tr>

                {/* Дедлайн */}
                <tr className="hover:bg-zinc-800/20 bg-zinc-950/40">
                  <td className="compare-matrix__label compare-matrix__label--alt sticky left-0 z-10 p-4 text-zinc-400 text-xs">{copy.deadline}</td>
                  {comparedUnis.map((uni) => (
                    <td key={uni.id} className="min-w-64 p-4 border-l border-zinc-800">
                      <ComparisonEvidenceCell value={comparisonCell(uni.id, 'deadline')} sourceLabel={evidenceCopy.source} />
                    </td>
                  ))}
                </tr>

                {/* Карьера */}
                <tr className="hover:bg-zinc-800/20">
                  <td className="compare-matrix__label sticky left-0 z-10 p-4 text-zinc-400 text-xs">{copy.career}</td>
                  {comparedUnis.map((uni) => (
                    <td key={uni.id} className="min-w-64 p-4 border-l border-zinc-800 text-zinc-400 leading-relaxed">
                      {getLocalizedUniversityData(uni, language).careerProspects}
                    </td>
                  ))}
                </tr>

                {/* Сайт */}
                <tr className="hover:bg-zinc-800/20">
                  <td className="compare-matrix__label sticky left-0 z-10 p-4 text-zinc-400 text-xs">{copy.official}</td>
                  {comparedUnis.map((uni) => (
                    <td key={uni.id} className="min-w-64 p-4 border-l border-zinc-800">
                      <a
                        href={uni.officialSourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-zinc-300 hover:text-white underline text-sm"
                      >
                        <span>{copy.portal}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <div className="mobile-stage-nav flex items-center justify-between pt-4 border-t border-zinc-800">
        <button
          onClick={() => setCurrentStage(4)}
          className="px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-sm font-medium border border-zinc-800 flex items-center gap-2 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{copy.back}</span>
        </button>

        <button
          onClick={() => setCurrentStage(6)}
          className="px-6 py-3 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 text-sm font-semibold  flex items-center gap-2 cursor-pointer transition-all "
        >
          <span>{copy.forward}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
