import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { requestAiDiagnostic, SupabaseRequestError, type ChachTextResult } from '../../lib/supabase';
import { buildAdmissionsAiContext } from '../../utils/aiContext';
import { AiRichText } from '../ai/AiRichText';
import {
  Activity,
  Check,
  AlertCircle,
  Target,
  ArrowRight,
  ArrowLeft,
  SlidersHorizontal,
  Sparkles,
  LoaderCircle,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';

export const Stage3Diagnostic: React.FC = () => {
  const { diagnostics, profile, recommendations, roadmapTasks, setCurrentStage } = useApp();
  const { language } = useLanguage();
  const [aiResult, setAiResult] = useState<ChachTextResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const aiContext = useMemo(
    () => buildAdmissionsAiContext(profile, diagnostics, recommendations, roadmapTasks, language),
    [profile, diagnostics, recommendations, roadmapTasks, language],
  );
  const translatedSummary = diagnostics.summary;
  const translatedGoal = diagnostics.educationalGoal;
  const translatedStrengths = diagnostics.strengths;
  const translatedLimitations = diagnostics.limitations;
  const translatedStrategy = diagnostics.recommendedStrategy;
  const copy = language === 'kk' ? {
    code: '03 / ҚАБЫЛДАУ АУДИТІ', report: 'СТРАТЕГИЯЛЫҚ ЕСЕП', title: 'Талапкердің диагностикалық аудиті', description: 'Академиялық нәтижелер, тәуекелдер және ұсынылған өтініш стратегиясының объективті бағасы.', edit: 'Параметрлерді өңдеу', applicant: 'Профиль', applicantFallback: 'Талапкер', goal: 'Қалыптастырылған білім беру мақсаты', readiness: 'Дайындық индексі', high: 'Ереже бойынша жоғары дайындық', baseline: 'Негізгі дайындық қалыптасқан', improve: 'Ерте толықтыру қажет', notChance: 'Оқуға түсу ықтималдығы емес', strengths: 'БӘСЕКЕЛЕСТІК АРТЫҚШЫЛЫҚТАР', risks: 'ӘЛСІЗ ТҰСТАР ЖӘНЕ МЕРЗІМ ТӘУЕКЕЛДЕРІ', strategy: 'БАҒДАРЛАМАЛАР ПОРТФЕЛІНІҢ ҰСЫНЫЛҒАН СТРАТЕГИЯСЫ', back: 'Сауалнамаға оралу', forward: 'Университет ұсыныстары (4-қадам)', aiTitle: 'Chach AI түсіндірмесі', aiText: 'Ережелерге негізделген есепті, бағдарлама тәуекелдерін және ресми дереккөздерді бір түсінікті стратегияға біріктіреді.', aiAction: 'AI талдауын жасау', aiAgain: 'Қайта талдау', aiLoading: 'Профиль талдануда…', aiError: 'AI түсіндірмесін қазір алу мүмкін болмады. Ережелерге негізделген есеп жоғарыда қолжетімді.', sources: 'Ресми дереккөздер', safety: 'AI баллдар мен дедлайндарды ойдан шығармайды; есептегі тексерілген деректерге сүйенеді.'
  } : language === 'en' ? {
    code: '03 / ADMISSION AUDIT', report: 'STRATEGIC REPORT', title: 'Applicant diagnostic audit', description: 'An objective assessment of academic results, risks and the recommended application strategy.', edit: 'Edit parameters', applicant: 'Profile', applicantFallback: 'Applicant', goal: 'Formulated education goal', readiness: 'Readiness index', high: 'High rules-based readiness', baseline: 'Baseline preparation in place', improve: 'Early improvement needed', notChance: 'Not an admission probability', strengths: 'COMPETITIVE ADVANTAGES', risks: 'BOTTLENECKS & DEADLINE RISKS', strategy: 'RECOMMENDED PROGRAMME PORTFOLIO STRATEGY', back: 'Back to profile', forward: 'University recommendations (Step 4)', aiTitle: 'Chach AI explanation', aiText: 'Combines the rules-based assessment, programme risks and official sources into one clear application strategy.', aiAction: 'Generate AI analysis', aiAgain: 'Analyse again', aiLoading: 'Analysing your profile…', aiError: 'The AI explanation is temporarily unavailable. Your rules-based assessment remains available above.', sources: 'Official sources', safety: 'AI does not invent scores or deadlines; it is grounded in the verified facts shown in this report.'
  } : {
    code: '03 / АУДИТ ПОСТУПЛЕНИЯ', report: 'СТРАТЕГИЧЕСКИЙ ОТЧЕТ', title: 'Диагностический аудит абитуриента', description: 'Объективная оценка академических баллов, рисков и рекомендованная формула подачи.', edit: 'Редактировать параметры', applicant: 'Профиль', applicantFallback: 'Абитуриент', goal: 'Сформулированная образовательная цель', readiness: 'Индекс готовности', high: 'Высокая готовность по правилам', baseline: 'Базовая подготовка сформирована', improve: 'Нужен ранний добор', notChance: 'Не является вероятностью поступления', strengths: 'КОНКУРЕНТНЫЕ ПРЕИМУЩЕСТВА', risks: 'УЗКИЕ МЕСТА И РИСКИ ДЕДЛАЙНОВ', strategy: 'РЕКОМЕНДОВАННАЯ СТРАТЕГИЯ ПОРТФЕЛЯ ПРОГРАММ', back: 'Назад к анкете', forward: 'Рекомендации университетов (Этап 4)', aiTitle: 'Объяснение Chach AI', aiText: 'Объединяет расчёт по правилам, риски программ и официальные источники в одну понятную стратегию поступления.', aiAction: 'Сформировать AI-анализ', aiAgain: 'Проанализировать заново', aiLoading: 'Анализируем профиль…', aiError: 'AI-объяснение временно недоступно. Проверенный расчёт по правилам остаётся доступен выше.', sources: 'Официальные источники', safety: 'AI не придумывает баллы и дедлайны: вывод строится только на проверенных данных этого отчёта.'
  };
  const evidenceCopy = language === 'kk' ? {
    description: 'Ережелерге негізделген есепті, бағдарлама тәуекелдерін және тексеру деректерін бір түсінікті стратегияға біріктіреді.',
    sources: 'Тексеру дереккөздері',
    safety: 'AI баллдар мен мерзімдерді ойдан шығармайды: сандық фактілер серверде тексеріледі, ал дерек жетіспесе, жауап тоқтатылады.',
  } : language === 'en' ? {
    description: 'Combines the rules-based assessment, programme risks and cited evidence into one clear application strategy.',
    sources: 'Sources to verify',
    safety: 'AI cannot introduce unsupported scores or deadlines: numeric facts are checked server-side and an unsafe answer is rejected.',
  } : {
    description: 'Объединяет расчёт по правилам, риски программ и данные для проверки в одну понятную стратегию поступления.',
    sources: 'Источники для проверки',
    safety: 'AI не может добавить неподтверждённые баллы или дедлайны: числовые факты проверяются сервером, небезопасный ответ отклоняется.',
  };
  const errorCopy = language === 'kk' ? {
    auth: 'Аккаунтқа қайта кіріңіз.',
    consent: 'Құпиялық шарттарын қайта қабылдап, сұрауды қайталаңыз.',
    configuration: 'AI серверде әлі бапталмаған: OPENAI_API_KEY серверлік айнымалысын қосу қажет.',
    rate: 'Сұрау лимиті уақытша аяқталды. Бірнеше секундтан кейін қайталап көріңіз.',
    provider: 'OpenAI сұрауды қабылдамады немесе уақытша қолжетімсіз. Жоба иесі OPENAI_API_KEY рұқсатын және API балансын тексеруі керек.',
    timeout: 'AI жауабы белгіленген уақытта келмеді. Сұрауды қайта жіберіп көріңіз.',
    rejected: 'AI жауабында тексерілмеген сандық тұжырым табылды, сондықтан қауіпсіздік тексеруі оны тоқтатты. Қайта талдап көріңіз.',
    network: 'AI серверіне қосылу мүмкін болмады. Байланысты тексеріп, қайта көріңіз.',
  } : language === 'en' ? {
    auth: 'Please sign in again.',
    consent: 'Accept the current privacy terms again, then retry.',
    configuration: 'AI is not configured on the server yet. Add the server-side OPENAI_API_KEY variable.',
    rate: 'The request limit has been reached temporarily. Try again in a few seconds.',
    provider: 'OpenAI rejected the request or is temporarily unavailable. The project owner should check OPENAI_API_KEY access and API billing.',
    timeout: 'The AI answer did not arrive before the timeout. Try the request again.',
    rejected: 'The AI answer contained an unverified numeric claim, so the safety check blocked it. Run the analysis again.',
    network: 'The AI server could not be reached. Check the connection and try again.',
  } : {
    auth: 'Войдите в аккаунт повторно.',
    consent: 'Повторно примите актуальные условия конфиденциальности и попробуйте ещё раз.',
    configuration: 'AI пока не настроен на сервере: нужно добавить серверную переменную OPENAI_API_KEY.',
    rate: 'Временный лимит запросов исчерпан. Повторите через несколько секунд.',
    provider: 'OpenAI отклонил запрос или временно недоступен. Владельцу проекта нужно проверить доступ OPENAI_API_KEY и баланс API.',
    timeout: 'AI не успел ответить за отведённое время. Повторите запрос.',
    rejected: 'В ответе AI нашлось неподтверждённое числовое утверждение, поэтому проверка безопасности остановила его. Запустите анализ ещё раз.',
    network: 'Не удалось связаться с AI-сервером. Проверьте соединение и повторите попытку.',
  };

  const generateAiExplanation = async () => {
    if (aiLoading) return;
    setAiLoading(true);
    setAiError('');
    try {
      setAiResult(await requestAiDiagnostic(aiContext, language));
    } catch (error) {
      if (!(error instanceof SupabaseRequestError)) {
        setAiError(errorCopy.network);
      } else if (error.status === 401) {
        setAiError(errorCopy.auth);
      } else if (error.status === 403 && error.code === 'privacy_consent_required') {
        setAiError(errorCopy.consent);
      } else if (error.code === 'service_not_configured') {
        setAiError(errorCopy.configuration);
      } else if (error.status === 429) {
        setAiError(errorCopy.rate);
      } else if (error.code === 'provider_error' || error.code === 'provider_unavailable') {
        setAiError(errorCopy.provider);
      } else if (error.code === 'timeout' || error.status === 504) {
        setAiError(errorCopy.timeout);
      } else if (error.code === 'unsafe_grounded_response') {
        setAiError(errorCopy.rejected);
      } else if (error.status === 0 || error.code === 'network_error') {
        setAiError(errorCopy.network);
      } else {
        setAiError(copy.aiError);
      }
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-8 animate-in fade-in duration-300">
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

        <button
          onClick={() => setCurrentStage(2)}
          className="self-start sm:self-auto px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-medium border border-zinc-800 transition-colors flex items-center gap-2 cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-400" />
          <span>{copy.edit}</span>
        </button>
      </div>

      {/* Overview Card */}
      <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-zinc-400">
              <Activity className="w-3.5 h-3.5 text-zinc-400" />
              <span>{copy.applicant}: {profile.name || copy.applicantFallback}</span>
            </div>
            <p className="text-sm sm:text-base text-zinc-200 leading-relaxed font-normal">
              {translatedSummary}
            </p>

            {/* Formulated Goal */}
            <div className="p-3.5 rounded-xl bg-zinc-950/80 border border-zinc-800 flex items-start gap-3">
              <Target className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  {copy.goal}
                </div>
                <div className="text-xs sm:text-sm font-semibold text-zinc-100 mt-0.5">
                  {translatedGoal}
                </div>
              </div>
            </div>
          </div>

          {/* Readiness Index */}
          <div className="p-5 rounded-2xl bg-zinc-950 border border-zinc-800 flex flex-col items-center justify-center text-center shrink-0 w-full md:w-48 space-y-2">
            <div className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider">
              {copy.readiness}
            </div>
            <div className="font-mono text-4xl font-extrabold text-white">
              {diagnostics.readinessScore}<span className="ml-1 text-base text-zinc-500">/100</span>
            </div>
            <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-400 rounded-full transition-all duration-500"
                style={{ width: `${diagnostics.readinessScore}%` }}
              />
            </div>
            <span className="text-[10px] font-mono text-zinc-400">
              {diagnostics.readinessScore >= 75
                ? copy.high
                : diagnostics.readinessScore >= 55
                ? copy.baseline
                : copy.improve}
            </span>
            <span className="text-[9px] leading-tight text-zinc-500">{copy.notChance}</span>
          </div>
        </div>
      </div>

      {/* Two Column Breakdown: Strengths & Bottlenecks */}
      <div className="grid md:grid-cols-2 gap-4">
        {/* Strengths */}
        <div className="bg-zinc-900/40 border border-zinc-800/90 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="font-mono text-xs uppercase tracking-wider text-zinc-300 font-semibold">
              {copy.strengths}
            </span>
          </div>

          <ul className="space-y-2.5">
            {translatedStrengths.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 p-3 rounded-xl bg-zinc-950/60 border border-zinc-800/80 text-xs sm:text-sm text-zinc-200 leading-relaxed"
              >
                <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Bottlenecks */}
        <div className="bg-zinc-900/40 border border-zinc-800/90 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            <span className="font-mono text-xs uppercase tracking-wider text-zinc-300 font-semibold">
              {copy.risks}
            </span>
          </div>

          <ul className="space-y-2.5">
            {translatedLimitations.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 p-3 rounded-xl bg-zinc-950/60 border border-zinc-800/80 text-xs sm:text-sm text-zinc-200 leading-relaxed"
              >
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Recommended Strategy Formula */}
      <div className="p-5 rounded-2xl bg-zinc-900/50 border border-zinc-800 flex items-start gap-4">
        <div className="space-y-1">
          <div className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider">
            {copy.strategy}
          </div>
          <p className="text-sm text-zinc-200 leading-relaxed">
            {translatedStrategy}
          </p>
        </div>
      </div>

      {/* Generative explanation grounded in the deterministic report. */}
      <section className="rounded-2xl border border-emerald-900/60 bg-zinc-950/20 p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-300">
              <Sparkles className="h-4 w-4" />
              <span>{copy.aiTitle}</span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-zinc-300">{evidenceCopy.description}</p>
            <p className="mt-2 flex items-start gap-2 text-[11px] leading-relaxed text-zinc-500">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              {evidenceCopy.safety}
            </p>
          </div>
          <button
            type="button"
            onClick={generateAiExplanation}
            disabled={aiLoading}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-xs font-bold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-wait disabled:opacity-70"
          >
            {aiLoading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {aiLoading ? copy.aiLoading : aiResult ? copy.aiAgain : copy.aiAction}
          </button>
        </div>

        {aiError && <p role="alert" className="mt-4 rounded-xl border border-amber-900/60 bg-amber-950/30 p-3 text-xs leading-relaxed text-amber-200">{aiError}</p>}
        {aiResult && (
          <div className="mt-5 rounded-xl border border-zinc-800 bg-zinc-950/65 p-4 text-sm leading-relaxed text-zinc-200">
            <AiRichText text={aiResult.text} allowedUrls={aiResult.sources.map(source => source.url)} />
            {aiResult.sources.length > 0 && (
              <div className="mt-4 border-t border-zinc-800 pt-3">
                <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">{evidenceCopy.sources}</div>
                <ul className="mt-2 space-y-1.5">
                  {aiResult.sources.map(source => (
                    <li key={source.url}>
                      <a href={source.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300">
                        {source.title}<ExternalLink className="h-3 w-3" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Navigation */}
      <div className="flex items-center justify-between pt-2">
        <button
          onClick={() => setCurrentStage(2)}
          className="px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-medium border border-zinc-800 flex items-center gap-2 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{copy.back}</span>
        </button>

        <button
          onClick={() => setCurrentStage(4)}
          className="px-6 py-3 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-bold shadow-sm flex items-center gap-2 cursor-pointer transition-all hover:scale-[1.01]"
        >
          <span>{copy.forward}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
