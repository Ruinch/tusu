import React, { useMemo, useState } from 'react';
import { AlertCircle, Check, Loader2, LogIn, Sparkles } from 'lucide-react';
import type { AppLanguage } from '../../context/LanguageContext';
import { countryLabels, entCombinationCopy, studyFieldLabels } from '../../i18n/localizedData';
import {
  getStoredSession,
  requestProfileIntake,
  type ProfileIntakeResult,
} from '../../lib/supabase';
import type { AdmissionScope, BudgetTier, EducationLevel, UserProfile } from '../../types';
import { describeChachError } from '../../utils/chachError';

type AiQuickIntakeProps = {
  language: AppLanguage;
  profile: UserProfile;
  updateProfile: (patch: Partial<UserProfile>) => void;
};

const COPY = {
  ru: {
    kicker: 'AI-БЫСТРЫЙ СТАРТ',
    title: 'Расскажите о себе своими словами',
    description: 'Напишите класс, оценки, экзамены, интересы, страны и бюджет. AI подготовит изменения, но применит их только после вашего подтверждения.',
    placeholder: 'Например: Я в 10 классе, хочу изучать программирование в Казахстане и Корее. GPA 4,6 из 5, IELTS пока нет, нужен полный грант. Есть два проекта и городская олимпиада…',
    privacy: 'Не указывайте ИИН, адрес, номер документа и другие чувствительные данные.',
    analyze: 'Разобрать профиль', analyzing: 'Анализируем описание…', summary: 'Что понял AI', changes: 'Предлагаемые изменения',
    noChanges: 'Новых данных для анкеты не найдено. Дополните описание или заполните поля вручную.', missing: 'Что ещё стоит уточнить', apply: 'Применить изменения',
    applied: 'Изменения применены. Проверьте анкету ниже.', authTitle: 'Для AI-разбора нужен вход в аккаунт',
    authText: 'Войдите, затем повторите анализ. Ваш текст не применяется к анкете без подтверждения.', signIn: 'Войти',
    tooShort: 'Добавьте немного больше деталей — минимум 20 символов.', genericError: 'Не удалось разобрать профиль. Попробуйте ещё раз.',
    retryError: 'Сервис временно недоступен. Попробуйте ещё раз чуть позже.', yes: 'Да', no: 'Нет', empty: 'Не указано',
    fieldLabels: {
      name: 'Имя', age: 'Возраст', level: 'Текущий уровень', educationGoal: 'Маршрут обучения', targetYear: 'Год поступления', fields: 'Направления', gpa: 'GPA', gpaScale: 'Шкала GPA', targetCountries: 'Страны', admissionScope: 'География поступления', entCombination: 'Профильные предметы ЕНТ', budget: 'Бюджет', ielts: 'IELTS', sat: 'SAT', ent: 'ЕНТ', toefl: 'TOEFL', duolingo: 'Duolingo', additionalExams: 'Дополнительные экзамены', olympiadLevel: 'Олимпиадный уровень', hasVolunteeringOrProjects: 'Проекты / волонтёрство', sportsAchievementLevel: 'Уровень в спорте', sportsAchievementDetails: 'Спортивное достижение', musicAchievementLevel: 'Уровень в музыке', musicAchievementDetails: 'Музыкальное достижение', notes: 'Заметки',
    },
  },
  kk: {
    kicker: 'AI-ЖЫЛДАМ БАСТАУ', title: 'Өзіңіз туралы еркін түрде жазыңыз',
    description: 'Сыныбыңызды, бағаларыңызды, емтихандарыңызды, қызығушылықтарыңызды, елдер мен бюджетіңізді жазыңыз. AI өзгерістерді дайындайды, бірақ олар тек сіз растағаннан кейін қолданылады.',
    placeholder: 'Мысалы: Мен 10-сыныптамын, Қазақстанда және Кореяда бағдарламалауды оқығым келеді. GPA 5-тен 4,6, IELTS әлі жоқ, толық грант керек. Екі жобам және қалалық олимпиадам бар…',
    privacy: 'ЖСН, мекенжай, құжат нөмірі және басқа құпия деректерді көрсетпеңіз.', analyze: 'Профильді талдау', analyzing: 'Сипаттаманы талдап жатырмыз…',
    summary: 'AI түсінгені', changes: 'Ұсынылатын өзгерістер', noChanges: 'Сауалнамаға жаңа дерек табылмады. Сипаттаманы толықтырыңыз немесе өрістерді қолмен толтырыңыз.',
    missing: 'Тағы нені нақтылау керек', apply: 'Өзгерістерді қолдану', applied: 'Өзгерістер қолданылды. Төмендегі сауалнаманы тексеріңіз.',
    authTitle: 'AI талдауы үшін аккаунтқа кіру керек', authText: 'Кіріп, талдауды қайталаңыз. Мәтініңіз растаусыз сауалнамаға қолданылмайды.', signIn: 'Кіру',
    tooShort: 'Көбірек мәлімет қосыңыз — кемінде 20 таңба.', genericError: 'Профильді талдау мүмкін болмады. Қайталап көріңіз.',
    retryError: 'Сервис уақытша қолжетімсіз. Сәл кейінірек қайталап көріңіз.', yes: 'Иә', no: 'Жоқ', empty: 'Көрсетілмеген',
    fieldLabels: {
      name: 'Аты', age: 'Жасы', level: 'Қазіргі деңгейі', educationGoal: 'Оқу бағыты', targetYear: 'Түсу жылы', fields: 'Бағыттар', gpa: 'GPA', gpaScale: 'GPA шкаласы', targetCountries: 'Елдер', admissionScope: 'Түсу географиясы', entCombination: 'ҰБТ бейіндік пәндері', budget: 'Бюджет', ielts: 'IELTS', sat: 'SAT', ent: 'ҰБТ', toefl: 'TOEFL', duolingo: 'Duolingo', additionalExams: 'Қосымша емтихандар', olympiadLevel: 'Олимпиада деңгейі', hasVolunteeringOrProjects: 'Жобалар / волонтёрлік', sportsAchievementLevel: 'Спорт деңгейі', sportsAchievementDetails: 'Спорттық жетістік', musicAchievementLevel: 'Музыка деңгейі', musicAchievementDetails: 'Музыкалық жетістік', notes: 'Ескертпелер',
    },
  },
  en: {
    kicker: 'AI QUICK START', title: 'Describe yourself in your own words',
    description: 'Mention your grade, scores, exams, interests, countries and budget. AI will prepare suggested changes and apply them only after you confirm.',
    placeholder: 'For example: I am in Grade 10 and want to study computer science in Kazakhstan and Korea. My GPA is 4.6 out of 5, I have not taken IELTS yet, and I need a full scholarship. I have two projects and a city olympiad award…',
    privacy: 'Do not include national IDs, addresses, document numbers or other sensitive data.', analyze: 'Analyse my profile', analyzing: 'Analysing your description…',
    summary: 'What AI understood', changes: 'Suggested changes', noChanges: 'No new profile details were found. Add more detail or complete the fields manually.',
    missing: 'What is still worth clarifying', apply: 'Apply changes', applied: 'Changes applied. Review the form below.', authTitle: 'Sign in to use AI profile analysis',
    authText: 'Sign in and run the analysis again. Your text is never applied to the form without confirmation.', signIn: 'Sign in',
    tooShort: 'Add a little more detail — at least 20 characters.', genericError: 'We could not analyse the profile. Please try again.',
    retryError: 'The service is temporarily unavailable. Please try again shortly.', yes: 'Yes', no: 'No', empty: 'Not specified',
    fieldLabels: {
      name: 'Name', age: 'Age', level: 'Current level', educationGoal: 'Education route', targetYear: 'Entry year', fields: 'Study fields', gpa: 'GPA', gpaScale: 'GPA scale', targetCountries: 'Countries', admissionScope: 'Admission geography', entCombination: 'UNT subject combination', budget: 'Budget', ielts: 'IELTS', sat: 'SAT', ent: 'UNT', toefl: 'TOEFL', duolingo: 'Duolingo', additionalExams: 'Additional exams', olympiadLevel: 'Olympiad level', hasVolunteeringOrProjects: 'Projects / volunteering', sportsAchievementLevel: 'Sports level', sportsAchievementDetails: 'Sports achievement', musicAchievementLevel: 'Music level', musicAchievementDetails: 'Music achievement', notes: 'Notes',
    },
  },
} as const;

const LEVEL_LABELS: Record<AppLanguage, Record<EducationLevel, string>> = {
  ru: { grade_9: '9 класс', grade_10: '10 класс', grade_11: '11 класс', graduate: 'Выпускник школы', gap_year: 'Gap year', college_student: 'Студент колледжа / ТиПО', college_graduate: 'Выпускник колледжа / ТиПО' },
  kk: { grade_9: '9-сынып', grade_10: '10-сынып', grade_11: '11-сынып', graduate: 'Мектеп түлегі', gap_year: 'Gap year', college_student: 'Колледж / ТжКБ студенті', college_graduate: 'Колледж / ТжКБ түлегі' },
  en: { grade_9: 'Grade 9', grade_10: 'Grade 10', grade_11: 'Grade 11', graduate: 'School graduate', gap_year: 'Gap year', college_student: 'College / TVET student', college_graduate: 'College / TVET graduate' },
};
const SCOPE_LABELS: Record<AppLanguage, Record<AdmissionScope, string>> = {
  ru: { kz: 'Казахстан', international: 'Зарубежные вузы', both: 'Казахстан и зарубежные вузы' },
  kk: { kz: 'Қазақстан', international: 'Шетелдік ЖОО', both: 'Қазақстан және шетелдік ЖОО' },
  en: { kz: 'Kazakhstan', international: 'International', both: 'Kazakhstan and international' },
};
const BUDGET_LABELS: Record<AppLanguage, Record<BudgetTier, string>> = {
  ru: { grant_only: 'Только полный грант', low_5k: 'До $5,000 в год', mid_15k: 'До $15,000 в год', high_30k_plus: '$30,000+ в год' },
  kk: { grant_only: 'Тек толық грант', low_5k: 'Жылына $5,000 дейін', mid_15k: 'Жылына $15,000 дейін', high_30k_plus: 'Жылына $30,000+' },
  en: { grant_only: 'Full grant only', low_5k: 'Up to $5,000/year', mid_15k: 'Up to $15,000/year', high_30k_plus: '$30,000+/year' },
};
const EDUCATION_GOAL_LABELS = {
  ru: { university: 'Университет', college: 'Колледж', decide_after_grade_9: 'Сравнить колледж и 10–11 класс' },
  kk: { university: 'Университет', college: 'Колледж', decide_after_grade_9: 'Колледж бен 10–11 сыныпты салыстыру' },
  en: { university: 'University', college: 'College', decide_after_grade_9: 'Compare college with Grades 10–11' },
} as const;
const OLYMPIAD_LABELS = {
  ru: { none: 'Нет наград', school: 'Школьный уровень', city: 'Городской / районный', republic: 'Республиканский', international: 'Международный' },
  kk: { none: 'Марапат жоқ', school: 'Мектеп деңгейі', city: 'Қалалық / аудандық', republic: 'Республикалық', international: 'Халықаралық' },
  en: { none: 'No awards', school: 'School level', city: 'City / district', republic: 'National', international: 'International' },
} as const;
const ACHIEVEMENT_LABELS = {
  ru: { none: 'Нет достижений', school: 'Школьный', city: 'Городской / районный', regional: 'Областной / региональный', national: 'Республиканский', international: 'Международный' },
  kk: { none: 'Жетістік жоқ', school: 'Мектеп', city: 'Қалалық / аудандық', regional: 'Облыстық / өңірлік', national: 'Республикалық', international: 'Халықаралық' },
  en: { none: 'No achievement', school: 'School', city: 'City / district', regional: 'Regional', national: 'National', international: 'International' },
} as const;

type ProfileKey = keyof UserProfile;
const sameValue = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);

function formatValue(key: ProfileKey, value: unknown, language: AppLanguage, empty: string, yes: string, no: string) {
  if (value === null || value === undefined || value === '') return empty;
  if (key === 'level') return LEVEL_LABELS[language][value as EducationLevel] ?? String(value);
  if (key === 'educationGoal') return EDUCATION_GOAL_LABELS[language][value as keyof typeof EDUCATION_GOAL_LABELS.ru] ?? String(value);
  if (key === 'fields' && Array.isArray(value)) return value.map(item => studyFieldLabels[language][item as keyof typeof studyFieldLabels.ru] ?? String(item)).join(', ') || empty;
  if (key === 'targetCountries' && Array.isArray(value)) return value.map(item => countryLabels[language][item as keyof typeof countryLabels.ru] ?? String(item)).join(', ') || empty;
  if (key === 'admissionScope') return SCOPE_LABELS[language][value as AdmissionScope] ?? String(value);
  if (key === 'entCombination') return entCombinationCopy[language][value as keyof typeof entCombinationCopy.ru]?.subjects ?? String(value);
  if (key === 'budget') return BUDGET_LABELS[language][value as BudgetTier] ?? String(value);
  if (key === 'olympiadLevel') return OLYMPIAD_LABELS[language][value as keyof typeof OLYMPIAD_LABELS.ru] ?? String(value);
  if (key === 'sportsAchievementLevel' || key === 'musicAchievementLevel') return ACHIEVEMENT_LABELS[language][value as keyof typeof ACHIEVEMENT_LABELS.ru] ?? String(value);
  if (key === 'hasVolunteeringOrProjects') return value ? yes : no;
  if (key === 'additionalExams' && typeof value === 'object') return Object.entries(value as Record<string, unknown>).map(([exam, score]) => `${exam.toUpperCase()}: ${score}`).join(', ') || empty;
  if (Array.isArray(value)) return value.join(', ');
  return String(value);
}

export const AiQuickIntake: React.FC<AiQuickIntakeProps> = ({ language, profile, updateProfile }) => {
  const copy = COPY[language];
  const fieldLabels = copy.fieldLabels as Partial<Record<keyof UserProfile, string>>;
  const [description, setDescription] = useState('');
  const [result, setResult] = useState<ProfileIntakeResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [authRequired, setAuthRequired] = useState(false);
  const [applied, setApplied] = useState(false);

  const changes = useMemo(() => {
    if (!result) return [];
    const proposals = (Object.entries(result.profile) as Array<[ProfileKey, unknown]>)
      .filter(([, value]) => value !== undefined);
    const setProposal = (key: ProfileKey, value: unknown) => {
      const existingIndex = proposals.findIndex(([proposalKey]) => proposalKey === key);
      if (existingIndex >= 0) proposals[existingIndex] = [key, value];
      else proposals.push([key, value]);
    };
    if (result.profile.educationGoal === 'decide_after_grade_9') {
      setProposal('level', 'grade_9');
      setProposal('targetCountries', []);
      setProposal('admissionScope', undefined);
      setProposal('entCombination', undefined);
    }
    return proposals.filter(([key, value]) => !sameValue(profile[key], value));
  }, [profile, result]);

  const handleDescriptionChange = (value: string) => {
    setDescription(value); setResult(null); setError(''); setAuthRequired(false); setApplied(false);
  };

  const handleAnalyze = async () => {
    const text = description.trim();
    if (text.length < 20) { setError(copy.tooShort); return; }
    if (!getStoredSession()?.access_token) { setAuthRequired(true); setError(''); return; }
    setLoading(true); setResult(null); setError(''); setAuthRequired(false); setApplied(false);
    try {
      setResult(await requestProfileIntake(text, language));
    } catch (requestError) {
      const presentation = describeChachError(requestError, language);
      setError(presentation.message);
      if (presentation.action === 'sign_in') setAuthRequired(true);
    } finally {
      setLoading(false);
    }
  };

  const handleApply = () => {
    if (!result || changes.length === 0) return;
    const patch = Object.fromEntries(changes) as Partial<UserProfile>;
    if (patch.additionalExams) patch.additionalExams = { ...profile.additionalExams, ...patch.additionalExams };
    if (patch.educationGoal === 'decide_after_grade_9') {
      patch.level = 'grade_9';
      patch.targetCountries = [];
      patch.admissionScope = undefined;
      patch.entCombination = undefined;
      patch.universityRouteVariant = 'full';
    }
    updateProfile(patch);
    setApplied(true);
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-emerald-900/70 bg-zinc-950/20">
      <div className="border-b border-emerald-900/50 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-400 text-zinc-950"><Sparkles className="h-4 w-4" /></div>
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-400">{copy.kicker}</div>
            <h2 id="ai-quick-intake-title" className="mt-1 text-base font-bold text-white sm:text-lg">{copy.title}</h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-zinc-400">{copy.description}</p>
          </div>
        </div>
        <textarea id="ai-quick-intake" name="profileDescription" aria-labelledby="ai-quick-intake-title" autoComplete="off" value={description} onChange={event => handleDescriptionChange(event.target.value)} disabled={loading} rows={5} maxLength={2_000} placeholder={copy.placeholder} className="mt-5 w-full resize-y rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm leading-relaxed text-white outline-none transition focus:border-emerald-500 disabled:opacity-60" />
        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[10px] leading-relaxed text-zinc-500">{copy.privacy} · {description.length}/2000</p>
          <button type="button" onClick={handleAnalyze} disabled={loading} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-xs font-bold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-wait disabled:opacity-60">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}{loading ? copy.analyzing : copy.analyze}
          </button>
        </div>
      </div>

      {(error || authRequired) && <div role="alert" className="m-5 flex items-start gap-3 rounded-xl border border-amber-800/60 bg-amber-950/20 p-4 sm:m-6">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <div className="min-w-0 flex-1"><div className="text-xs font-semibold text-amber-200">{authRequired ? copy.authTitle : error}</div>
          {authRequired && <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">{error || copy.authText}</p>}
          {authRequired && <button type="button" onClick={() => window.dispatchEvent(new Event('open-login-hub'))} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-amber-700/70 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-950/50"><LogIn className="h-3.5 w-3.5" />{copy.signIn}</button>}
        </div>
      </div>}

      {result && <div className="space-y-5 p-5 sm:p-6" aria-live="polite">
        <div><h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-400">{copy.summary}</h3><p className="mt-2 text-sm leading-relaxed text-zinc-200">{result.summary}</p></div>
        <div><h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-400">{copy.changes}</h3>
          {changes.length > 0 ? <dl className="mt-3 grid gap-2 sm:grid-cols-2">{changes.map(([key, value]) => <div key={key} className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3"><dt className="text-[10px] font-medium uppercase tracking-wide text-zinc-500">{fieldLabels[key] ?? key}</dt><dd className="mt-1 text-xs leading-relaxed text-zinc-200">{formatValue(key, value, language, copy.empty, copy.yes, copy.no)}</dd></div>)}</dl> : <p className="mt-2 text-xs leading-relaxed text-zinc-400">{copy.noChanges}</p>}
        </div>
        {result.missingQuestions.length > 0 && <div><h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-400">{copy.missing}</h3><ul className="mt-2 space-y-1.5">{result.missingQuestions.map((question, index) => <li key={`${index}-${question}`} className="flex gap-2 text-xs leading-relaxed text-zinc-300"><span className="font-mono text-emerald-400">{String(index + 1).padStart(2, '0')}.</span><span>{question}</span></li>)}</ul></div>}
        <div className="flex flex-col gap-3 border-t border-zinc-800 pt-4 sm:flex-row sm:items-center sm:justify-between">
          {applied ? <p className="flex items-center gap-2 text-xs font-medium text-emerald-300"><Check className="h-4 w-4" />{copy.applied}</p> : <span />}
          <button type="button" onClick={handleApply} disabled={changes.length === 0 || applied} className="inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-100 px-4 py-2.5 text-xs font-bold text-zinc-950 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"><Check className="h-4 w-4" />{copy.apply}</button>
        </div>
      </div>}
    </section>
  );
};
