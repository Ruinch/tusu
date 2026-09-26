import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { UNIVERSITIES } from '../../data/universities';
import { requestDocumentReview, type ChachTextResult } from '../../lib/supabase';
import { buildAdmissionsAiContext } from '../../utils/aiContext';
import { describeChachError } from '../../utils/chachError';
import { useModalAccessibility } from '../../hooks/useModalAccessibility';
import { AiRichText } from '../ai/AiRichText';
import {
  X,
  Copy,
  Check,
  FileText,
  Sparkles,
  LoaderCircle,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';

export const EssayAdvisorModal: React.FC = () => {
  const {
    isEssayModalOpen,
    setIsEssayModalOpen,
    profile,
    selectedUniForDetail,
    setSelectedUniForDetail,
    diagnostics,
    recommendations,
    roadmapTasks,
  } = useApp();
  const { language } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [draft, setDraft] = useState('');
  const [review, setReview] = useState<ChachTextResult | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [selectedUniId, setSelectedUniId] = useState<string>(() => {
    return selectedUniForDetail?.id || UNIVERSITIES[0].id;
  });
  useModalAccessibility(isEssayModalOpen, () => {
    setIsEssayModalOpen(false);
    setSelectedUniForDetail(null);
  });
  useEffect(() => {
    if (!isEssayModalOpen) return;
    if (selectedUniForDetail?.id) setSelectedUniId(selectedUniForDetail.id);
    setReview(null);
    setReviewError('');
  }, [isEssayModalOpen, selectedUniForDetail?.id]);
  const currentUni = UNIVERSITIES.find(u => u.id === selectedUniId) || UNIVERSITIES[0];
  const orderedRecommendations = useMemo(() => [
    ...recommendations.filter(item => item.university.id === selectedUniId),
    ...recommendations.filter(item => item.university.id !== selectedUniId),
  ], [recommendations, selectedUniId]);
  const aiContext = useMemo(
    () => ({
      ...buildAdmissionsAiContext(profile, diagnostics, orderedRecommendations, roadmapTasks, language),
      focusUniversityId: selectedUniId,
    }),
    [profile, diagnostics, orderedRecommendations, roadmapTasks, language, selectedUniId],
  );

  if (!isEssayModalOpen) return null;

  const copy = language === 'kk' ? {
    title: 'Мотивациялық эссе бойынша AI-кеңесші', subtitle: 'Құрылым және таңдалған бағдарламаға қатысты нақты AI-пікір', program: 'Бағдарлама:', principle: 'ҚАБЫЛДАУ КОМИССИЯСЫНЫҢ НЕГІЗГІ ҚАҒИДАСЫ:', principleText: 'Қабылдау комиссиясы үш сұраққа жауап іздейді: «Неліктен осы студент?», «Неліктен біздің университет?» және «Оның мақсаты қандай?». Жалпы сөздерден аулақ болып, әр ойды өлшенетін нәтижемен дәлелдеңіз.', copied: 'Аралық сақтағышқа көшірілді', copy: 'Үлгіні көшіру', close: 'Жабу', goal: 'МАҚСАТ:', reviewTitle: 'Эссеңіздің нұсқасын тексеріңіз', reviewText: 'Chach мәтіннің логикасын, нақтылығын, дәлелдерін және бағдарламаға сәйкестігін талдайды. Ол жаңа жетістіктерді ойдан шығармайды.', placeholder: 'Мотивациялық хатыңызды осында енгізіңіз…', reviewAction: 'AI талдауын жасау', reviewing: 'Эссе талдануда…', reviewAgain: 'Қайта талдау', reviewError: 'Талдауды қазір орындау мүмкін болмады. Мәтінді сақтап, кейінірек қайталап көріңіз.', reviewResult: 'CHACH AI ПІКІРІ', sources: 'Тексеру дереккөздері', privacy: 'Тек енгізілген мәтін және маршруттың шектеулі контексті жіберіледі. AI мәтінді сіздің орныңызға жазбайды.', minDraft: 'Талдау үшін кемінде 80 таңба енгізіңіз.'
  } : language === 'en' ? {
    title: 'AI motivation-essay advisor', subtitle: 'A practical framework plus programme-specific AI feedback', program: 'Programme:', principle: 'CORE ADMISSIONS PRINCIPLE:', principleText: 'The admissions committee looks for answers to three questions: “Why this student?”, “Why our university?” and “What is their goal?”. Avoid generic claims and support every point with a measurable outcome.', copied: 'Copied to clipboard', copy: 'Copy template', close: 'Close', goal: 'GOAL:', reviewTitle: 'Review your own essay draft', reviewText: 'Chach checks structure, specificity, evidence and programme fit. It will not invent new achievements.', placeholder: 'Paste your motivation-letter draft here…', reviewAction: 'Generate AI review', reviewing: 'Reviewing your essay…', reviewAgain: 'Review again', reviewError: 'The review is temporarily unavailable. Keep your draft and try again later.', reviewResult: 'CHACH AI FEEDBACK', sources: 'Verification sources', privacy: 'Only this draft and a bounded route context are sent. AI critiques your work rather than writing the application for you.', minDraft: 'Enter at least 80 characters for a meaningful review.'
  } : {
    title: 'AI-советник по мотивационному эссе', subtitle: 'Практическая структура и AI-разбор под выбранную программу', program: 'Программа:', principle: 'ГЛАВНЫЙ ПРИНЦИП КОМИССИИ:', principleText: 'Приемная комиссия ищет ответ на 3 вопроса: «Почему этот студент?», «Почему именно наш вуз?» и «Какова его цель?». Избегайте общих фраз и подтверждайте каждый тезис измеримым результатом.', copied: 'Скопировано в буфер', copy: 'Скопировать шаблон', close: 'Закрыть', goal: 'ЦЕЛЬ:', reviewTitle: 'Проверьте собственный черновик', reviewText: 'Chach проверит структуру, конкретику, доказательства и соответствие программе. Новые достижения он придумывать не будет.', placeholder: 'Вставьте сюда черновик мотивационного письма…', reviewAction: 'Сделать AI-разбор', reviewing: 'Анализируем эссе…', reviewAgain: 'Проверить заново', reviewError: 'Разбор временно недоступен. Сохраните текст и повторите позже.', reviewResult: 'РЕКОМЕНДАЦИИ CHACH AI', sources: 'Источники для проверки', privacy: 'Отправляется только этот текст и ограниченный контекст маршрута. AI критикует вашу работу, а не пишет заявление вместо вас.', minDraft: 'Для содержательного разбора введите минимум 80 символов.'
  };
  const templateLabel = language === 'kk'
    ? 'ТОЛТЫРУ ҮЛГІСІ:'
    : language === 'en'
      ? 'FILL-IN TEMPLATE:'
      : 'ШАБЛОН ДЛЯ ЗАПОЛНЕНИЯ:';
  const essayStructure = language === 'kk' ? [
    { section: '01 / Академиялық қызығушылықтың бастауы (10–15%)', goal: 'Өзіңіз шынымен жасаған нақты мәселені, жобаны немесе тәжірибені көрсетіңіз.', example: `[ӨЗІҢІЗДІҢ РАСТАЛҒАН ОҚИҒАҢЫЗ: не істедіңіз?] маған [НАҚТЫ ҚОРЫТЫНДЫ] түсіндірді. Сондықтан ${currentUni.programName} бағдарламасында [НАҚТЫ ДАҒДЫ/ТАҚЫРЫП] зерттегім келеді.` },
    { section: '02 / Академиялық және практикалық негіз (35–40%)', goal: 'Тек растай алатын GPA, курс, жоба және жетістіктерді жазып, өз үлесіңіз бен нәтижені ажыратыңыз.', example: `GPA: ${profile.gpa.toFixed(2)}. [ӨЗІҢІЗДІҢ ЖОБАҢЫЗ/КУРСЫҢЫЗ/ЖЕТІСТІГІҢІЗ]: мен [ӨЗ ҮЛЕСІМ] жасап, [ӨЛШЕНЕТІН НӘТИЖЕ] алдым. [ДӘЛЕЛ/СІЛТЕМЕ, егер бар болса].` },
    { section: `03 / Неліктен дәл ${currentUni.name}? (25–30%)`, goal: 'Тек университеттің ресми бетінен тексерілген профессор, зертхана, курс немесе мүмкіндікті қолданып, сілтемені сақтаңыз.', example: `${currentUni.name} ресми бетінде көрсетілген [ТЕКСЕРІЛГЕН КУРС/ЗЕРТХАНА/ПРОФЕССОР] мені қызықтырады, өйткені [ЖЕКЕ МАҚСАТПЕН БАЙЛАНЫС]. Ресми дереккөз: [HTTPS URL].` },
    { section: '04 / Ұзақ мерзімді үлес және мансап көрінісі (15–20%)', goal: 'Шынайы мақсатыңызды, оның кімге пайда әкелетінін және бағдарламаның неліктен қажет екенін түсіндіріңіз.', example: `Оқудан кейін [НАҚТЫ САЛА/РӨЛ] бойынша жұмыс істеп, [НАҚТЫ ТОП/ҚОҒАМ] үшін [НАҚТЫ ӘСЕР] жасағым келеді. Бұл мақсатқа ${currentUni.programName} маған [ТЕКСЕРІЛГЕН ДАҒДЫ/МҮМКІНДІК] арқылы жетуге көмектеседі.` },
  ] : language === 'en' ? [
    { section: '01 / Hook and origin of academic interest (10–15%)', goal: 'Use one real problem, project or experience that you can substantiate.', example: `[YOUR VERIFIED EXPERIENCE: what did you actually do?] taught me [SPECIFIC INSIGHT]. I now want to explore [SPECIFIC SKILL OR QUESTION] through ${currentUni.programName}.` },
    { section: '02 / Academic and practical foundation (35–40%)', goal: 'Use only GPA, courses, projects and achievements you can verify; separate your contribution from the team result.', example: `GPA: ${profile.gpa.toFixed(2)}. In [YOUR PROJECT/COURSE/ACHIEVEMENT], I contributed [YOUR OWN WORK] and achieved [MEASURABLE RESULT]. [EVIDENCE OR LINK, IF AVAILABLE].` },
    { section: `03 / Why ${currentUni.name}? (25–30%)`, goal: 'Use a professor, laboratory, course or opportunity verified on an official university page, and keep the URL.', example: `${currentUni.name}'s official page lists [VERIFIED COURSE/LAB/PROFESSOR]. It connects to my goal because [PERSONAL REASON]. Official source: [HTTPS URL].` },
    { section: '04 / Long-term contribution and career vision (15–20%)', goal: 'State your genuine goal, who benefits from it and why this programme is needed.', example: `After graduation, I aim to work in [SPECIFIC FIELD/ROLE] and create [SPECIFIC IMPACT] for [GROUP OR COMMUNITY]. ${currentUni.programName} supports this goal through [VERIFIED SKILL OR OPPORTUNITY].` },
  ] : [
    { section: '01 / Крючок и происхождение академического интереса (10–15%)', goal: 'Возьмите одну реальную проблему, проект или ситуацию, которую вы можете подтвердить.', example: `[ВАШ ПОДТВЕРЖДЁННЫЙ ОПЫТ: что именно вы сделали?] помог мне понять [КОНКРЕТНЫЙ ВЫВОД]. Теперь я хочу изучить [КОНКРЕТНЫЙ НАВЫК/ВОПРОС] на программе ${currentUni.programName}.` },
    { section: '02 / Академический и практический фундамент (35–40%)', goal: 'Используйте только те GPA, курсы, проекты и достижения, которые можно проверить; отделите свой вклад от результата команды.', example: `GPA: ${profile.gpa.toFixed(2)}. В [ВАШ ПРОЕКТ/КУРС/ДОСТИЖЕНИЕ] я выполнил [ВАШ ЛИЧНЫЙ ВКЛАД] и получил [ИЗМЕРИМЫЙ РЕЗУЛЬТАТ]. [ДОКАЗАТЕЛЬСТВО/ССЫЛКА, ЕСЛИ ЕСТЬ].` },
    { section: `03 / Почему именно ${currentUni.name}? (25–30%)`, goal: 'Выберите профессора, лабораторию, курс или возможность, проверенную на официальной странице вуза, и сохраните URL.', example: `На официальной странице ${currentUni.name} указан [ПРОВЕРЕННЫЙ КУРС/ЛАБОРАТОРИЯ/ПРОФЕССОР]. Это связано с моей целью, потому что [ЛИЧНАЯ СВЯЗЬ]. Официальный источник: [HTTPS URL].` },
    { section: '04 / Долгосрочный вклад и видение карьеры (15–20%)', goal: 'Опишите свою реальную цель, для кого она важна и зачем для неё нужна эта программа.', example: `После выпуска я хочу работать в [КОНКРЕТНАЯ СФЕРА/РОЛЬ] и создать [КОНКРЕТНЫЙ ЭФФЕКТ] для [ГРУППА/СООБЩЕСТВО]. ${currentUni.programName} поможет через [ПРОВЕРЕННЫЙ НАВЫК/ВОЗМОЖНОСТЬ].` },
  ];

  const fullTextToCopy = essayStructure.map(s => `${s.section}\n${copy.goal} ${s.goal}\n${templateLabel}\n${s.example}\n`).join('\n---\n\n');

  const handleCopy = () => {
    navigator.clipboard.writeText(fullTextToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReview = async () => {
    if (reviewing || draft.trim().length < 80) return;
    setReviewing(true);
    setReviewError('');
    try {
      setReview(await requestDocumentReview(
        { type: 'motivation_letter', text: draft.trim() },
        language,
        aiContext,
      ));
    } catch (error) {
      setReviewError(describeChachError(error, language).message);
    } finally {
      setReviewing(false);
    }
  };

  const closeAdvisor = () => {
    setIsEssayModalOpen(false);
    setSelectedUniForDetail(null);
  };

  return (
    <div role="dialog" aria-modal="true" className="mobile-modal-backdrop fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200" onMouseDown={event => { if (event.target === event.currentTarget) closeAdvisor(); }}>
      <div className="mobile-modal-panel bg-zinc-900 border border-zinc-700 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-zinc-800 flex shrink-0 items-start justify-between gap-3 bg-zinc-950/60">
          <div className="flex min-w-0 items-start gap-2.5">
            <FileText className="w-5 h-5 text-zinc-300" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="break-words text-base font-bold text-white">{copy.title}</h3>
                <span className="text-[10px] font-mono bg-zinc-800 text-zinc-300 px-1.5 py-0.5 rounded border border-zinc-700">SOP Framework</span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                {copy.subtitle}
              </p>
            </div>
          </div>

          <button
            onClick={closeAdvisor}
            aria-label={copy.close}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* University Selector */}
        <div className="px-4 sm:px-5 py-3 bg-zinc-950/40 border-b border-zinc-800 flex shrink-0 flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:gap-3">
          <span className="text-xs font-mono text-zinc-400">{copy.program}</span>
          <select
            value={selectedUniId}
            onChange={(e) => {
              setSelectedUniId(e.target.value);
              setReview(null);
              setReviewError('');
            }}
            className="min-w-0 w-full px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-base text-zinc-200 focus:outline-none sm:text-xs"
          >
            {UNIVERSITIES.map(u => (
              <option key={u.id} value={u.id}>
                {u.name} — {u.programName}
              </option>
            ))}
          </select>
        </div>

        {/* Body */}
        <div className="mobile-modal-scroll min-h-0 p-5 overflow-y-auto overscroll-contain space-y-4 text-xs text-zinc-300">
          <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800 space-y-1">
            <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">
              {copy.principle}
            </div>
            <p className="text-zinc-300 leading-relaxed">
              {copy.principleText}
            </p>
          </div>

          <div className="space-y-3">
            {essayStructure.map((part, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-zinc-950/60 border border-zinc-800/80 space-y-1.5"
              >
                <div className="font-semibold text-zinc-200">
                  {part.section}
                </div>
                <div className="text-[11px] text-zinc-400">
                  {part.goal}
                </div>
                <div className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800/60 text-zinc-300 italic text-[11px] leading-relaxed">
                  <span className="mb-1 block font-mono text-[9px] not-italic tracking-wider text-zinc-500">{templateLabel}</span>
                  {part.example}
                </div>
              </div>
            ))}
          </div>

          <section className="rounded-xl border border-emerald-900/60 bg-zinc-950/20 p-4">
            <div className="flex items-start gap-3">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <div>
                <h4 className="text-sm font-semibold text-zinc-100">{copy.reviewTitle}</h4>
                <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">{copy.reviewText}</p>
              </div>
            </div>
            <textarea
              value={draft}
              onChange={event => {
                setDraft(event.target.value.slice(0, 12_000));
                setReview(null);
                setReviewError('');
              }}
              maxLength={12_000}
              placeholder={copy.placeholder}
              className="mt-4 min-h-44 w-full resize-y rounded-xl border border-zinc-700 bg-zinc-950 p-3 text-sm leading-relaxed text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-emerald-600"
            />
            <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-zinc-500"><ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400" />{copy.privacy}</p>
                {draft.length > 0 && draft.trim().length < 80 && <p className="mt-1 text-[10px] text-amber-300">{copy.minDraft}</p>}
              </div>
              <button
                type="button"
                onClick={handleReview}
                disabled={reviewing || draft.trim().length < 80}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-400 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {reviewing ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                {reviewing ? copy.reviewing : review ? copy.reviewAgain : copy.reviewAction}
              </button>
            </div>
            {reviewError && <p role="alert" className="mt-3 rounded-lg border border-amber-900/60 bg-amber-950/30 p-3 text-[11px] text-amber-200">{reviewError}</p>}
            {review && (
              <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
                <div className="text-[10px] font-mono tracking-wider text-emerald-300">{copy.reviewResult}</div>
                <AiRichText text={review.text} allowedUrls={review.sources.map(source => source.url)} className="mt-2 text-xs leading-relaxed text-zinc-200" />
                {review.sources.length > 0 && <div className="mt-4 border-t border-zinc-800 pt-3"><div className="text-[10px] font-mono text-zinc-500">{copy.sources}</div><ul className="mt-2 space-y-1">{review.sources.map(source => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] text-emerald-400 hover:text-emerald-300">{source.title}<ExternalLink className="h-3 w-3" /></a></li>)}</ul></div>}
              </div>
            )}
          </section>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-zinc-800 bg-zinc-950/80 flex items-center justify-between gap-3">
          <button
            onClick={handleCopy}
            className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-medium border border-zinc-700 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-zinc-400" />}
            <span>{copied ? copy.copied : copy.copy}</span>
          </button>

          <button
            onClick={closeAdvisor}
            className="px-4 py-2 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold transition-colors cursor-pointer"
          >
            {copy.close}
          </button>
        </div>
      </div>
    </div>
  );
};
