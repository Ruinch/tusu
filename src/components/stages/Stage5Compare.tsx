import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { getDeadlineForTargetYear } from '../../utils/admissionCycle';
import { isSourceCheckedForTargetCycle } from '../../utils/catalogEvidence';
import { formatDate, getLocalizedUniversityData } from '../../i18n/localizedData';
import { requestChach } from '../../lib/supabase';
import { buildAdmissionsAiContext } from '../../utils/aiContext';
import { describeChachError } from '../../utils/chachError';
import { AiRichText } from '../ai/AiRichText';
import {
  ArrowRight,
  ArrowLeft,
  ExternalLink,
  HelpCircle,
  LoaderCircle,
  ShieldCheck,
  Sparkles,
  X
} from 'lucide-react';

type ComparisonPriority = 'funding' | 'cost' | 'fit' | 'career';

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
    code: '05 / САЛЫСТЫРУ МАТРИЦАСЫ', report: 'НҰСҚАЛАРДЫ САЛЫСТЫРУ', title: 'Негізгі бағдарламаларды салыстырмалы талдау', description: 'Талаптарды, мерзімдерді, құнын және шәкіртақы мүмкіндіктерін салыстыру.', choose: 'Салыстыру үшін кемінде 2 университет таңдаңыз', chooseText: 'Жеке ұсыныстарға оралып, кемінде екі сәйкес нұсқаны таңдаңыз.', catalog: 'Каталогқа оралу', verdict: 'TYSU.AI АЛГОРИТМІНІҢ ТАЛДАУ ҚОРЫТЫНДЫСЫ:', preparing: 'IELTS-ке дайындалуда', grant: '100% грант', family: 'отбасылық', verdictText: 'таңдалған нұсқалар ішінде қазіргі профильге ең жоғары сәйкестікке ие, ал', then: 'келесі сәйкестікке ие. Қаржыландыру шарттары мен шәкіртақы конкурсын әр бағдарлама үшін бөлек тексеріңіз.', parameter: 'ПАРАМЕТР', remove: 'Жою', location: 'Орналасуы', tuition: 'Жылдық құны', scholarship: 'Шәкіртақы', housing: 'Тұру', tests: 'Емтихандар минимумы', deadline: 'Өтінім беру мерзімі', career: 'Мансап бағыты', official: 'Ресми сайт', full: 'Толық қамту мүмкін', partial: 'Ішінара қамту', competitive: 'Конкурстық қаржыландыру', perYear: 'жылына', portal: 'Қабылдау порталы', back: 'Ұсыныстарға оралу', forward: 'Жеке жол картасы (6-қадам)', aiTitle: 'Chach AI жеке қорытындысы', aiText: 'Басымдықты таңдаңыз: AI тек салыстырудағы бағдарламаларды және тексерілген контексті талдайды.', aiAction: 'AI қорытындысын алу', aiAgain: 'Қайта талдау', aiLoading: 'Нұсқалар талдануда…', aiError: 'AI қорытындысын қазір алу мүмкін болмады. Жоғарыдағы тексерілген салыстыру қолжетімді.', aiSafety: 'Сәйкестік индексі — қабылдау ықтималдығы емес. Баллдар, құн және мерзімдер тек берілген фактілер мен ресми дереккөздерден алынады.', aiSources: 'Тексеруге арналған ресми дереккөздер', priorityLabel: 'НЕ МАҢЫЗДЫ?', priorities: { funding: 'Қаржыландыру', cost: 'Жалпы шығын', fit: 'Профильге сәйкестік', career: 'Мансап' }
  } : language === 'en' ? {
    code: '05 / COMPARISON MATRIX', report: 'OPTION COMPARISON', title: 'Comparative analysis of key programmes', description: 'Compare requirements, deadlines, cost and scholarship prospects.', choose: 'Select at least two universities to compare', chooseText: 'Return to personalised recommendations and select at least two suitable options.', catalog: 'Return to catalogue', verdict: 'TYSU.AI ALGORITHM VERDICT:', preparing: 'IELTS in preparation', grant: '100% grant', family: 'family-funded', verdictText: 'is the strongest match for your current profile among the selected options, while', then: 'is the next-best match. Check funding terms and scholarship competitions separately for every programme.', parameter: 'PARAMETER', remove: 'Remove', location: 'Location', tuition: 'Annual tuition', scholarship: 'Scholarship', housing: 'Living costs', tests: 'Minimum tests', deadline: 'Application deadline', career: 'Career path', official: 'Official website', full: 'Full coverage possible', partial: 'Partial coverage', competitive: 'Competitive funding', perYear: 'per year', portal: 'Admissions portal', back: 'Back to recommendations', forward: 'Personal roadmap (Step 6)', aiTitle: 'Personal Chach AI verdict', aiText: 'Choose your priority. AI analyses only the compared programmes and the verified context supplied to it.', aiAction: 'Generate AI verdict', aiAgain: 'Analyse again', aiLoading: 'Analysing options…', aiError: 'The AI verdict is temporarily unavailable. The verified comparison above remains available.', aiSafety: 'The match index is not an admission probability. Scores, costs and deadlines come only from supplied facts and official sources.', aiSources: 'Official sources to verify', priorityLabel: 'WHAT MATTERS MOST?', priorities: { funding: 'Funding', cost: 'Total cost', fit: 'Profile fit', career: 'Career' }
  } : {
    code: '05 / МАТРИЦА СРАВНЕНИЯ', report: 'СОПОСТАВЛЕНИЕ ВАРИАНТОВ', title: 'Сравнительный анализ ключевых программ', description: 'Сравнение требований, дедлайнов, стоимости и перспектив стипендий.', choose: 'Выберите минимум 2 университета для сравнения', chooseText: 'Вернитесь к персональным рекомендациям и выберите там минимум два подходящих варианта.', catalog: 'Вернуться к каталогу', verdict: 'АНАЛИТИЧЕСКИЙ ВЕРДИКТ АЛГОРИТМА TYSU.AI:', preparing: 'IELTS в подготовке', grant: '100% грант', family: 'семейный', verdictText: 'имеет наивысшее соответствие текущему профилю среди выбранных вариантов, а', then: '— следующий по соответствию. Условия финансирования и конкурс на стипендию проверяйте отдельно для каждой программы.', parameter: 'ПАРАМЕТР', remove: 'Удалить', location: 'Локация', tuition: 'Стоимость в год', scholarship: 'Стипендия', housing: 'Проживание', tests: 'Минимум тестов', deadline: 'Дедлайн подачи', career: 'Карьерный трек', official: 'Официальный сайт', full: 'Полное покрытие возможно', partial: 'Частичное покрытие', competitive: 'Конкурсное финансирование', perYear: 'в год', portal: 'Admissions Portal', back: 'Назад к рекомендациям', forward: 'Персональный Roadmap (Этап 6)', aiTitle: 'Персональный вердикт Chach AI', aiText: 'Выберите приоритет: AI проанализирует только сравниваемые программы и переданный ему проверенный контекст.', aiAction: 'Получить AI-вердикт', aiAgain: 'Проанализировать заново', aiLoading: 'Анализируем варианты…', aiError: 'AI-вердикт временно недоступен. Проверенное сравнение выше остаётся доступным.', aiSafety: 'Индекс соответствия — не вероятность поступления. Баллы, стоимость и дедлайны берутся только из переданных фактов и официальных источников.', aiSources: 'Официальные источники для проверки', priorityLabel: 'ЧТО ВАЖНЕЕ?', priorities: { funding: 'Финансирование', cost: 'Общие расходы', fit: 'Соответствие профилю', career: 'Карьера' }
  };
  const evidenceCopy = language === 'kk' ? {
    safety: 'Сәйкестік индексі — қабылдау ықтималдығы емес. Баллдар, құн және мерзімдер серверлік каталог пен келтірілген дәлелдер бойынша тексеріледі.',
    sources: 'Тексеру дереккөздері',
    verify: 'Осы цикл үшін бағдарлама бетінен тексеріңіз',
    noNumbers: 'Расталған сандық дерек жоқ',
  } : language === 'en' ? {
    safety: 'The match index is not an admission probability. Scores, costs and deadlines are checked against the server catalogue and cited evidence.',
    sources: 'Sources to verify',
    verify: 'Verify on the programme page for this cycle',
    noNumbers: 'No source-checked numeric data',
  } : {
    safety: 'Индекс соответствия — не вероятность поступления. Баллы, стоимость и дедлайны сверяются с серверным каталогом и приведёнными доказательствами.',
    sources: 'Источники для проверки',
    verify: 'Проверьте на странице программы для этого цикла',
    noNumbers: 'Нет проверенных числовых данных',
  };

  const comparedRecommendations = recommendations.filter(rec => comparedUniIds.includes(rec.university.id));
  // Comparison is intentionally limited to the personalised results from step 4.
  // Old IDs can remain in local storage after a profile changes, so do not render them.
  const comparedUnis = comparedRecommendations.map(rec => rec.university);
  const [comparisonPriority, setComparisonPriority] = useState<ComparisonPriority>('funding');
  const [aiVerdict, setAiVerdict] = useState<{ key: string; text: string; sources: Array<{ title: string; url: string }> } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<{ key: string; text: string } | null>(null);
  const comparisonSignature = comparedUnis.map(university => university.id).join('|');
  const aiRequestKey = `${comparisonSignature}|${comparisonPriority}`;
  const visibleAiVerdict = aiVerdict?.key === aiRequestKey ? aiVerdict.text : '';
  const visibleAiSources = aiVerdict?.key === aiRequestKey ? aiVerdict.sources : [];
  const visibleAiError = aiError?.key === aiRequestKey ? aiError.text : '';
  const aiContext = useMemo(
    () => buildAdmissionsAiContext(profile, diagnostics, comparedRecommendations, roadmapTasks, language),
    [profile, diagnostics, comparedRecommendations, roadmapTasks, language],
  );
  const bestOption = comparedRecommendations[0]?.university;
  const nextBestOption = comparedRecommendations[1]?.university;
  const hasClearLeader = (comparedRecommendations[0]?.matchScore ?? 0) > (comparedRecommendations[1]?.matchScore ?? 0);
  const isReady = comparedUnis.length >= 2;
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
    if (aiLoading || !isReady) return;
    setAiLoading(true);
    setAiError(null);
    const requestKey = aiRequestKey;
    const comparedList = comparedUnis.map(university => `${university.id} — ${university.name}`).join('; ');
    const prompts = {
      ru: `Сравни только эти варианты: ${comparedList}. Выбранный приоритет: ${copy.priorities[comparisonPriority]}. Дай короткий персональный вердикт и практический порядок выбора. Перечисли все варианты ненумерованными пунктами, начиная с наиболее подходящего по выбранному приоритету; неподтверждённые параметры помечай «проверить отдельно». Опирайся исключительно на переданные факты и источники для проверки; если данных не хватает, прямо укажи это. Если используешь planningFitIndex, в ответе называй его «внутренним индексом соответствия» и поясняй, что это только ориентир для планирования, а не вероятность поступления, требование программы или официальный рейтинг.`,
      kk: `Тек осы нұсқаларды салыстыр: ${comparedList}. Таңдалған басымдық: ${copy.priorities[comparisonPriority]}. Қысқа жеке қорытынды және практикалық таңдау ретін бер. Барлық нұсқаны таңдалған басымдыққа ең сай келетінінен бастап нөмірленбеген тармақтармен көрсет; расталмаған параметрлерді «бөлек тексеру керек» деп белгіле. Тек берілген фактілер мен тексеру дереккөздеріне сүйен; дерек жетіспесе, оны ашық айт. planningFitIndex мәнін қолдансаң, жауапта оны «ішкі сәйкестік индексі» деп ата және оның оқуға түсу ықтималдығы, бағдарлама талабы немесе ресми рейтинг емес, тек жоспарлауға арналған бағдар екенін түсіндір.`,
      en: `Compare only these options: ${comparedList}. Selected priority: ${copy.priorities[comparisonPriority]}. Give a concise personalised verdict and a practical choice order. List every option in unnumbered bullets, starting with the strongest option for the selected priority; label unverified factors “verify separately”. Use only the supplied facts and verification sources; explicitly state when evidence is missing. If you use planningFitIndex, call it the “internal profile-fit index” in the answer and explain that it is only a planning aid, not an admission probability, programme requirement, or official ranking.`,
    };
    try {
      const result = await requestChach([{ role: 'user', text: prompts[language] }], language, undefined, aiContext);
      setAiVerdict({ key: requestKey, text: result.text, sources: result.sources });
    } catch (error) {
      setAiError({ key: requestKey, text: describeChachError(error, language).message });
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-mono text-xs text-zinc-400">
            <span>{copy.code}</span>
            <span>•</span>
            <span>{copy.report}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {copy.title}
          </h1>
          <p className="text-sm text-zinc-400">
            {copy.description}
          </p>
        </div>
        {comparedUnis.length > 0 && <div className="flex items-center gap-3 self-start sm:self-auto"><span className="rounded-lg border border-emerald-900/70 bg-emerald-950/30 px-3 py-2 text-xs font-medium text-emerald-300">{selectionLabel}</span><button type="button" onClick={clearCompare} className="rounded-lg px-3 py-2 text-xs text-zinc-400 transition hover:bg-zinc-900 hover:text-white">{clearLabel}</button></div>}
      </div>

      {!isReady ? (
        <div className="p-8 rounded-2xl bg-zinc-900/40 border border-zinc-800 text-center space-y-4">
          <HelpCircle className="w-8 h-8 text-zinc-400 mx-auto" />
          <h3 className="text-base font-semibold text-white">{copy.choose}</h3>
          <p className="text-xs text-zinc-400 max-w-sm mx-auto">
            {copy.chooseText}
          </p>
          <button
            onClick={() => setCurrentStage(4)}
            className="px-4 py-2 rounded-xl bg-zinc-100 text-zinc-950 text-xs font-semibold hover:bg-white transition-colors"
          >
            {copy.catalog}
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Executive Comparative Verdict */}
          <div className="p-5 sm:p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-2.5">
            <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
              {copy.verdict}
            </div>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              GPA {profile.gpa.toFixed(2)}, {profile.ielts !== null ? `IELTS ${profile.ielts.toFixed(1)}` : copy.preparing}; {profile.budget === 'grant_only' ? copy.grant : copy.family}.{' '}
              {hasClearLeader ? <><strong className="text-white">{bestOption?.name}</strong> {copy.verdictText} <strong className="text-white">{nextBestOption?.name}</strong> {copy.then}</> : <><strong className="text-white">{bestOption?.name}</strong> {language === 'en' ? 'and' : language === 'kk' ? 'және' : 'и'} <strong className="text-white">{nextBestOption?.name}</strong> {tieText}</>}
            </p>
          </div>

          <section className="rounded-2xl border border-emerald-900/60 bg-zinc-950/20 p-5 sm:p-6">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-2xl">
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-300">
                  <Sparkles className="h-4 w-4" />
                  <span>{copy.aiTitle}</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-zinc-300">{safeAiText}</p>
                <p className="mt-2 flex items-start gap-2 text-[11px] leading-relaxed text-zinc-500">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  {evidenceCopy.safety}
                </p>
              </div>
              <button
                type="button"
                onClick={generateAiVerdict}
                disabled={aiLoading}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-xs font-bold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-wait disabled:opacity-70"
              >
                {aiLoading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {aiLoading ? copy.aiLoading : visibleAiVerdict ? copy.aiAgain : copy.aiAction}
              </button>
            </div>

            <div className="mt-5">
              <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">{copy.priorityLabel}</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {(Object.keys(copy.priorities) as ComparisonPriority[]).map(priority => (
                  <button
                    key={priority}
                    type="button"
                    onClick={() => setComparisonPriority(priority)}
                    aria-pressed={comparisonPriority === priority}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium transition ${comparisonPriority === priority ? 'border-emerald-500/70 bg-emerald-400/15 text-emerald-200' : 'border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'}`}
                  >
                    {copy.priorities[priority]}
                  </button>
                ))}
              </div>
            </div>

            {visibleAiError && <p role="alert" className="mt-4 rounded-xl border border-amber-900/60 bg-amber-950/30 p-3 text-xs leading-relaxed text-amber-200">{visibleAiError}</p>}
            {visibleAiVerdict && (
              <div className="mt-5 rounded-xl border border-zinc-800 bg-zinc-950/65 p-4 text-sm leading-relaxed text-zinc-200">
                <AiRichText text={visibleAiVerdict} allowedUrls={visibleAiSources.map(source => source.url)} />
                {visibleAiSources.length > 0 && <div className="mt-4 border-t border-zinc-800 pt-3">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">{evidenceCopy.sources}</div>
                  <ul className="mt-2 space-y-1.5">
                    {visibleAiSources.map(source => (
                      <li key={source.url}>
                        <a href={source.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300">
                          {source.title}<ExternalLink className="h-3 w-3" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>}
              </div>
            )}
          </section>

          {/* Table */}
          <div className="compare-matrix rounded-2xl border border-zinc-800 bg-zinc-900/30">
            <div className="border-b border-zinc-800 px-4 py-2.5 text-xs text-zinc-500">{scrollHint}</div>
            <div className="compare-matrix-scroll overflow-x-auto">
            <table className="w-full min-w-max text-left border-collapse text-xs sm:text-sm" style={{ minWidth: `${210 + comparedUnis.length * 264}px` }}>
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-950">
                  <th className="sticky left-0 z-20 min-w-52 bg-zinc-950 p-4 text-zinc-400 font-mono text-xs uppercase">{copy.parameter}</th>
                  {comparedUnis.map((uni) => (
                    <th key={uni.id} className="min-w-64 p-4 text-white font-bold border-l border-zinc-800">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="font-semibold text-sm sm:text-base text-zinc-100">{uni.name}</div>
                          <div className="text-xs font-normal text-zinc-400 mt-0.5">{getLocalizedUniversityData(uni, language).programName}</div>
                        </div>
                        <button
                          onClick={() => toggleCompareUni(uni.id)}
                          className="p-1 rounded text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
                          title={copy.remove}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60 text-zinc-300 text-xs">
                {/* Локация */}
                <tr className="hover:bg-zinc-800/20">
                  <td className="sticky left-0 z-10 bg-[#17171a] p-4 font-mono text-zinc-400 text-[11px] uppercase">{copy.location}</td>
                  {comparedUnis.map((uni) => (
                    <td key={uni.id} className="min-w-64 p-4 border-l border-zinc-800">
                      {getLocalizedUniversityData(uni, language).city}, {getLocalizedUniversityData(uni, language).countryName}
                    </td>
                  ))}
                </tr>

                {/* Стоимость */}
                <tr className="hover:bg-zinc-800/20 bg-zinc-950/40">
                  <td className="sticky left-0 z-10 bg-[#101014] p-4 font-mono text-zinc-400 text-[11px] uppercase">{copy.tuition}</td>
                  {comparedUnis.map((uni) => (
                    <td key={uni.id} className="min-w-64 p-4 border-l border-zinc-800 font-semibold text-zinc-100">
                      {isSourceCheckedForTargetCycle(uni, profile.targetYear)
                        ? (uni.tuitionUsdPerYear === 0
                          ? (uni.scholarshipCoverage === 'full' ? `${copy.grant} ($0)` : '$0')
                          : `$${uni.tuitionUsdPerYear.toLocaleString()}`)
                        : evidenceCopy.noNumbers}
                    </td>
                  ))}
                </tr>

                {/* Стипендия */}
                <tr className="hover:bg-zinc-800/20">
                  <td className="sticky left-0 z-10 bg-[#17171a] p-4 font-mono text-zinc-400 text-[11px] uppercase">{copy.scholarship}</td>
                  {comparedUnis.map((uni) => (
                    <td key={uni.id} className="min-w-64 p-4 border-l border-zinc-800">
                      {isSourceCheckedForTargetCycle(uni, profile.targetYear) ? <>
                        <div className="font-medium text-white">{uni.scholarshipName}</div>
                        <div className="mt-0.5 text-[10px] font-mono text-amber-300">
                          {uni.scholarshipCoverage === 'full' ? copy.full : uni.scholarshipCoverage === 'partial' ? copy.partial : copy.competitive}
                        </div>
                        <div className="text-[11px] text-zinc-400 mt-0.5">{getLocalizedUniversityData(uni, language).scholarshipDetails}</div>
                      </> : evidenceCopy.verify}
                    </td>
                  ))}
                </tr>

                {/* Расходы */}
                <tr className="hover:bg-zinc-800/20 bg-zinc-950/40">
                  <td className="sticky left-0 z-10 bg-[#101014] p-4 font-mono text-zinc-400 text-[11px] uppercase">{copy.housing}</td>
                  {comparedUnis.map((uni) => (
                    <td key={uni.id} className="min-w-64 p-4 border-l border-zinc-800 text-zinc-300">
                      {isSourceCheckedForTargetCycle(uni, profile.targetYear)
                        ? `~$${uni.livingCostUsdPerYear.toLocaleString()} ${copy.perYear}`
                        : evidenceCopy.noNumbers}
                    </td>
                  ))}
                </tr>

                {/* Тесты */}
                <tr className="hover:bg-zinc-800/20">
                  <td className="sticky left-0 z-10 bg-[#17171a] p-4 font-mono text-zinc-400 text-[11px] uppercase">{copy.tests}</td>
                  {comparedUnis.map((uni) => (
                    <td key={uni.id} className="min-w-64 p-4 border-l border-zinc-800 space-y-1">
                      {isSourceCheckedForTargetCycle(uni, profile.targetYear) ? <>
                        <div>IELTS: <strong className="text-white">{uni.minIelts}+</strong></div>
                        {uni.minSat && <div>SAT: <strong className="text-white">{uni.minSat}+</strong></div>}
                        {uni.minEnt && <div>{language === 'en' ? 'UNT' : language === 'kk' ? 'ҰБТ' : 'ЕНТ'}: <strong className="text-white">{uni.minEnt}+</strong></div>}
                      </> : evidenceCopy.noNumbers}
                    </td>
                  ))}
                </tr>

                {/* Дедлайн */}
                <tr className="hover:bg-zinc-800/20 bg-zinc-950/40">
                  <td className="sticky left-0 z-10 bg-[#101014] p-4 font-mono text-zinc-400 text-[11px] uppercase">{copy.deadline}</td>
                  {comparedUnis.map((uni) => (
                    <td key={uni.id} className="min-w-64 p-4 border-l border-zinc-800 font-mono text-zinc-200">
                      {isSourceCheckedForTargetCycle(uni, profile.targetYear)
                        ? language === 'ru' ? uni.deadlineLabel : `${formatDate(getDeadlineForTargetYear(uni.applicationDeadline, uni.deadlineLabel, profile.targetYear).date, language)} — ${language === 'kk' ? 'барлық санатты дереккөзден тексеріңіз' : 'check the source for every intake category'}`
                        : evidenceCopy.verify}
                    </td>
                  ))}
                </tr>

                {/* Карьера */}
                <tr className="hover:bg-zinc-800/20">
                  <td className="sticky left-0 z-10 bg-[#17171a] p-4 font-mono text-zinc-400 text-[11px] uppercase">{copy.career}</td>
                  {comparedUnis.map((uni) => (
                    <td key={uni.id} className="min-w-64 p-4 border-l border-zinc-800 text-zinc-400 leading-relaxed">
                      {getLocalizedUniversityData(uni, language).careerProspects}
                    </td>
                  ))}
                </tr>

                {/* Сайт */}
                <tr className="hover:bg-zinc-800/20">
                  <td className="sticky left-0 z-10 bg-[#17171a] p-4 font-mono text-zinc-400 text-[11px] uppercase">{copy.official}</td>
                  {comparedUnis.map((uni) => (
                    <td key={uni.id} className="min-w-64 p-4 border-l border-zinc-800">
                      <a
                        href={uni.officialSourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-zinc-300 hover:text-white underline text-xs"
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
      <div className="flex items-center justify-between pt-4 border-t border-zinc-800">
        <button
          onClick={() => setCurrentStage(4)}
          className="px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-medium border border-zinc-800 flex items-center gap-2 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{copy.back}</span>
        </button>

        <button
          onClick={() => setCurrentStage(6)}
          className="px-6 py-3 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-bold shadow-sm flex items-center gap-2 cursor-pointer transition-all hover:scale-[1.01]"
        >
          <span>{copy.forward}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
