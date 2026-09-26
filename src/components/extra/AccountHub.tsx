import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Brain,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Compass,
  FileText,
  ExternalLink,
  MessageCircle,
  Sparkles,
  X,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useApp } from '../../context/AppContext';
import { LanguageSwitcher } from '../layout/LanguageSwitcher';
import { AiRichText } from '../ai/AiRichText';
import {
  accountContent,
  careerTrackOptions,
  type AccountContent,
  type CareerTrack,
  type QuizQuestion,
} from '../../i18n/accountContent';
import {
  isSupabaseConfigured,
  requestChach,
  requestDocumentReview,
  saveUserProfile,
  storeSession,
  supabaseAuth,
  type ChachMessage,
  type ChachTextResult,
  type DocumentReviewResult,
} from '../../lib/supabase';
import { PRIVACY_POLICY_VERSION, storePrivacyConsent } from '../../config/privacy';
import { buildAdmissionsAiContext } from '../../utils/aiContext';
import { describeChachError } from '../../utils/chachError';
import { useModalAccessibility } from '../../hooks/useModalAccessibility';

type Account = {
  firstName: string;
  lastName: string;
  middleName: string;
  nickname: string;
  age: string;
  email: string;
};

type ChatUiMessage = ChachMessage & { sources?: ChachTextResult['sources']; isError?: boolean };

type Portfolio = {
  cvText: string;
  experience: string;
  skills: string;
  achievements: string;
  volunteering: string;
  hobbies: string;
  files: string[];
};

type PortfolioTextKey = Exclude<keyof Portfolio, 'files' | 'cvText'>;

const PORTFOLIO_TEXT_KEYS: readonly PortfolioTextKey[] = ['experience', 'skills', 'achievements', 'volunteering', 'hobbies'];
const PORTFOLIO_FIELD_LIMITS: Record<PortfolioTextKey, number> = {
  experience: 2_200,
  skills: 1_500,
  achievements: 2_200,
  volunteering: 1_600,
  hobbies: 1_000,
};
const CV_TEXT_LIMIT = 10_000;
const EMPTY_PORTFOLIO: Portfolio = {
  cvText: '', experience: '', skills: '', achievements: '', volunteering: '', hobbies: '', files: [],
};

type AccountView = 'auth' | 'login' | 'tour' | 'hub' | 'chat' | 'profile' | 'mbti' | 'career' | null;
type RegistrationErrorKey =
  | 'acceptPrivacyError'
  | 'publicDataError'
  | 'emailProviderError'
  | 'passwordMismatchError'
  | 'registerUnavailableError'
  | 'emailConfirmationError'
  | 'createAccountError';
type RegistrationError = { key: RegistrationErrorKey } | { message: string };

const ACCOUNT_KEY = 'tysu_account_v1';
const PORTFOLIO_KEY = 'tysu_portfolio_v1';
const MBTI_KEY = 'tysu_mbti_v1';
const CAREER_KEY = 'tysu_career_v1';
const LEGACY_ACCOUNT_KEY = 'tusu_account_v1';
const LEGACY_PORTFOLIO_KEY = 'tusu_portfolio_v1';
const LEGACY_MBTI_KEY = 'tusu_mbti_v1';
const LEGACY_CAREER_KEY = 'tusu_career_v1';

const aiPortfolioCopy = {
  ru: {
    reviewButton: 'Проверить CV с AI',
    reviewing: 'AI анализирует CV…',
    reviewTitle: 'AI-разбор CV',
    reviewHint: 'Chach проверит вставленный текст CV и заполненные поля. Содержимое выбранных файлов не читается и не отправляется.',
    emptyError: 'Вставьте текст CV или заполните хотя бы одно поле портфолио, чтобы начать AI-анализ.',
    failed: 'Не удалось проанализировать CV. Попробуйте ещё раз через несколько секунд.',
    sources: 'Источники для проверки',
    pasteLabel: 'Текст готового CV для AI-разбора',
    pastePlaceholder: 'Вставьте сюда текст CV. Перед отправкой удалите ИИН, адрес, номер документа, телефон и другие лишние персональные данные.',
    pasteHint: 'Текст отправится в Chach только после нажатия «Проверить CV с AI».',
    fileHint: 'Файлы здесь — только список приложений для PDF. Чтобы AI прочитал CV, вставьте его текст выше.',
    pastedSection: 'Вставленный текст CV', structuredSection: 'Структурированные поля портфолио',
    characterCount: (current: number, limit: number) => `${current}/${limit} символов`,
    trimmedNotice: 'В сохранённом портфолио есть текст сверх нового лимита поля. Он останется в браузере, но не будет отправлен на AI-разбор.',
  },
  kk: {
    reviewButton: 'CV-ді AI арқылы тексеру',
    reviewing: 'AI CV-ді талдап жатыр…',
    reviewTitle: 'CV бойынша AI талдауы',
    reviewHint: 'Chach енгізілген CV мәтінін және толтырылған өрістерді тексереді. Таңдалған файлдардың мазмұны оқылмайды және жіберілмейді.',
    emptyError: 'AI талдауын бастау үшін CV мәтінін енгізіңіз немесе портфолионың кемінде бір өрісін толтырыңыз.',
    failed: 'CV-ді талдау мүмкін болмады. Бірнеше секундтан кейін қайталап көріңіз.',
    sources: 'Тексеру дереккөздері',
    pasteLabel: 'AI талдауына арналған дайын CV мәтіні',
    pastePlaceholder: 'CV мәтінін осында енгізіңіз. Жіберер алдында ЖСН, мекенжай, құжат нөмірі, телефон және артық жеке деректерді өшіріңіз.',
    pasteHint: 'Мәтін Chach-қа тек «CV-ді AI арқылы тексеру» батырмасын басқаннан кейін жіберіледі.',
    fileHint: 'Мұндағы файлдар PDF-тегі қосымшалар тізіміне ғана арналған. AI CV-ді оқуы үшін мәтінді жоғарыға енгізіңіз.',
    pastedSection: 'Енгізілген CV мәтіні', structuredSection: 'Портфолионың құрылымдалған өрістері',
    characterCount: (current: number, limit: number) => `${current}/${limit} таңба`,
    trimmedNotice: 'Сақталған портфолиода өрістің жаңа шегінен асатын мәтін бар. Ол браузерде қалады, бірақ AI талдауына жіберілмейді.',
  },
  en: {
    reviewButton: 'Review CV with AI',
    reviewing: 'AI is reviewing your CV…',
    reviewTitle: 'AI CV review',
    reviewHint: 'Chach reviews the pasted CV text and completed fields. Selected file contents are not read or sent.',
    emptyError: 'Paste your CV text or complete at least one portfolio field to start the AI review.',
    failed: 'The CV could not be reviewed. Try again in a few seconds.',
    sources: 'Sources to verify',
    pasteLabel: 'Existing CV text for AI review',
    pastePlaceholder: 'Paste your CV text here. Remove national IDs, addresses, document numbers, phone numbers and unnecessary personal data first.',
    pasteHint: 'The text is sent to Chach only after you click “Review CV with AI”.',
    fileHint: 'Files here are only listed as PDF attachments. To let AI read a CV, paste its text above.',
    pastedSection: 'Pasted CV text', structuredSection: 'Structured portfolio fields',
    characterCount: (current: number, limit: number) => `${current}/${limit} characters`,
    trimmedNotice: 'Some saved portfolio text exceeds the new field limit. It stays in your browser but will not be sent for AI review.',
  },
} as const;

const fieldClass = 'w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none transition focus:border-zinc-500';
const passwordTests = [
  (password: string) => password.length >= 8,
  (password: string) => /[A-Z]/.test(password),
  (password: string) => /[a-z]/.test(password),
  (password: string) => /\d/.test(password),
  (password: string) => /[^A-Za-z0-9\s]/.test(password),
  (password: string) => !/\s/.test(password),
] as const;

const isKzPublicLaunchConfigured = import.meta.env.VITE_TYSU_PERSONAL_DATA_RESIDENCY === 'KZ'
  && Boolean(import.meta.env.VITE_TYSU_OPERATOR_NAME?.trim())
  && Boolean(import.meta.env.VITE_TYSU_OPERATOR_ID?.trim())
  && Boolean(import.meta.env.VITE_TYSU_OPERATOR_ADDRESS?.trim())
  && Boolean(import.meta.env.VITE_TYSU_PRIVACY_EMAIL?.trim());

const readStoredValue = (key: string, legacyKey: string) => localStorage.getItem(key) ?? localStorage.getItem(legacyKey);

const TRUSTED_EMAIL_DOMAINS = new Set([
  'gmail.com', 'googlemail.com', 'mail.ru', 'inbox.ru', 'list.ru', 'bk.ru',
  'yandex.ru', 'ya.ru', 'yandex.kz', 'outlook.com', 'hotmail.com', 'live.com',
  'icloud.com', 'me.com', 'proton.me', 'protonmail.com', 'zoho.com', 'mail.kz',
]);

const isTrustedEmail = (email: string) => {
  const normalized = email.trim().toLowerCase();
  const [local, domain, ...rest] = normalized.split('@');
  return rest.length === 0
    && /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{2,64}$/i.test(local || '')
    && TRUSTED_EMAIL_DOMAINS.has(domain || '');
};

const getPasswordError = (password: string, copy: AccountContent) => {
  const failedIndex = passwordTests.findIndex(test => !test(password));
  return failedIndex === -1 ? null : copy.passwordRules[failedIndex].error;
};

const readCareerTrack = (): CareerTrack | null => {
  const stored = readStoredValue(CAREER_KEY, LEGACY_CAREER_KEY);
  if (!stored) return null;
  const trackIds = Object.keys(accountContent.ru.careerTracks) as CareerTrack[];
  if (trackIds.includes(stored as CareerTrack)) return stored as CareerTrack;
  return trackIds.find(track => Object.values(accountContent).some(copy => copy.careerTracks[track] === stored)) ?? null;
};

function Modal({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  const { language } = useLanguage();
  const copy = accountContent[language];
  useModalAccessibility(true, onClose);
  return (
    <div role="dialog" aria-modal="true" className="mobile-modal-backdrop fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="mobile-modal-panel punch-modal-surface relative flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-zinc-700 bg-[#121215] p-4 shadow-2xl sm:p-7">
        <button type="button" onClick={onClose} aria-label={copy.close} title={copy.close} className="absolute right-2 top-2 z-10 flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-950/80 text-zinc-400 hover:text-white sm:right-4 sm:top-4">
          <X className="h-5 w-5" />
        </button>
        <div className="mb-4 flex shrink-0 justify-end pr-10">
          <LanguageSwitcher />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
      </div>
    </div>
  );
}

export const AccountHub: React.FC = () => {
  const { language } = useLanguage();
  const { profile, diagnostics, recommendations, roadmapTasks } = useApp();
  const copy = accountContent[language];
  const aiCopy = aiPortfolioCopy[language];
  const [account, setAccount] = useState<Account | null>(() => {
    try { return JSON.parse(readStoredValue(ACCOUNT_KEY, LEGACY_ACCOUNT_KEY) || 'null'); }
    catch { return null; }
  });
  const [view, setView] = useState<AccountView>(null);
  const [tourStep, setTourStep] = useState(0);
  const [mbti, setMbti] = useState<string | null>(() => readStoredValue(MBTI_KEY, LEGACY_MBTI_KEY));
  const [career, setCareer] = useState<CareerTrack | null>(readCareerTrack);
  const [portfolio, setPortfolio] = useState<Portfolio>(() => {
    try {
      const stored = JSON.parse(readStoredValue(PORTFOLIO_KEY, LEGACY_PORTFOLIO_KEY) || 'null');
      if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return { ...EMPTY_PORTFOLIO };
      return {
        cvText: typeof stored.cvText === 'string' ? stored.cvText : '',
        experience: typeof stored.experience === 'string' ? stored.experience : '',
        skills: typeof stored.skills === 'string' ? stored.skills : '',
        achievements: typeof stored.achievements === 'string' ? stored.achievements : '',
        volunteering: typeof stored.volunteering === 'string' ? stored.volunteering : '',
        hobbies: typeof stored.hobbies === 'string' ? stored.hobbies : '',
        files: Array.isArray(stored.files) ? stored.files.filter((item: unknown): item is string => typeof item === 'string').slice(0, 30) : [],
      };
    } catch {
      return { ...EMPTY_PORTFOLIO };
    }
  });
  const [messages, setMessages] = useState<ChatUiMessage[]>([]);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [cvReview, setCvReview] = useState<DocumentReviewResult | null>(null);
  const [cvReviewLoading, setCvReviewLoading] = useState(false);
  const [cvReviewError, setCvReviewError] = useState<string | null>(null);
  const [registrationError, setRegistrationError] = useState<RegistrationError | null>(null);
  const [passwordDraft, setPasswordDraft] = useState('');

  const admissionsAiContext = useMemo(
    () => buildAdmissionsAiContext(profile, diagnostics, recommendations, roadmapTasks, language, {
      mbti,
      career: career ? accountContent[language].careerTracks[career] : undefined,
    }),
    [profile, diagnostics, recommendations, roadmapTasks, language, mbti, career],
  );
  const chatSourcesLabel = language === 'kk' ? 'Тексеру дереккөздері' : language === 'en' ? 'Sources to verify' : 'Источники для проверки';
  const hasPortfolioOverflow = portfolio.cvText.length > CV_TEXT_LIMIT
    || PORTFOLIO_TEXT_KEYS.some(key => portfolio[key].length > PORTFOLIO_FIELD_LIMITS[key]);

  const passwordRequirements = copy.passwordRules.map((rule, index) => ({
    ...rule,
    isMet: passwordDraft.length > 0 && passwordTests[index](passwordDraft),
  }));

  const careerQuestions = useMemo<QuizQuestion[]>(() => copy.careerPrompts.map((prompt, index) => [
    prompt,
    careerTrackOptions[index].map(track => copy.careerTracks[track]),
  ]), [copy]);
  const visibleMessages: ChatUiMessage[] = messages.length > 0 ? messages : [{ role: 'assistant', text: copy.chatGreeting }];
  const registrationErrorText = registrationError
    ? ('key' in registrationError ? copy[registrationError.key] : registrationError.message)
    : null;

  useEffect(() => {
    if (view === 'chat') chatEndRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [view, messages, loading]);

  useEffect(() => {
    if (account) localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
  }, [account]);

  useEffect(() => {
    localStorage.setItem(PORTFOLIO_KEY, JSON.stringify(portfolio));
  }, [portfolio]);

  useEffect(() => {
    const openHub = () => { setPasswordDraft(''); setView(account ? 'hub' : 'auth'); };
    const openLogin = () => { setPasswordDraft(''); setView('login'); };
    const openChach = (event: Event) => {
      const prompt = (event as CustomEvent<{ prompt?: unknown }>).detail?.prompt;
      if (typeof prompt === 'string') setQuestion(prompt.trim().slice(0, 2000));
      setView('chat');
    };
    window.addEventListener('open-account-hub', openHub);
    window.addEventListener('open-login-hub', openLogin);
    window.addEventListener('open-chach', openChach);
    return () => {
      window.removeEventListener('open-account-hub', openHub);
      window.removeEventListener('open-login-hub', openLogin);
      window.removeEventListener('open-chach', openChach);
    };
  }, [account]);

  const register = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRegistrationError(null);
    const data = new FormData(event.currentTarget);
    const password = String(data.get('password') || '');
    const confirm = String(data.get('confirm') || '');
    if (data.get('privacyAccepted') !== 'on') {
      setRegistrationError({ key: 'acceptPrivacyError' });
      return;
    }
    if (import.meta.env.PROD && !isKzPublicLaunchConfigured) {
      setRegistrationError({ key: 'publicDataError' });
      return;
    }
    const email = String(data.get('email') || '').trim();
    if (!isTrustedEmail(email)) {
      setRegistrationError({ key: 'emailProviderError' });
      return;
    }
    const passwordError = getPasswordError(password, copy);
    if (passwordError) {
      setRegistrationError({ message: passwordError });
      return;
    }
    if (password !== confirm) {
      setRegistrationError({ key: 'passwordMismatchError' });
      return;
    }
    if (!isSupabaseConfigured) {
      setRegistrationError({ key: 'registerUnavailableError' });
      return;
    }

    const privacyAcceptedAt = new Date().toISOString();
    storePrivacyConsent(privacyAcceptedAt);
    const nextAccount = {
      firstName: String(data.get('firstName')),
      lastName: String(data.get('lastName')),
      middleName: String(data.get('middleName')),
      nickname: String(data.get('nickname')),
      age: String(data.get('age')),
      email,
    };

    try {
      const auth = await supabaseAuth.signUp(nextAccount.email, password, privacyAcceptedAt);
      if (!auth.access_token || !auth.user) {
        setRegistrationError({ key: 'emailConfirmationError' });
        return;
      }
      storeSession(auth);
      await saveUserProfile(auth, `${nextAccount.firstName} ${nextAccount.lastName}`.trim()).catch(() => undefined);
      setAccount(nextAccount);
      window.dispatchEvent(new Event('tysu-auth-changed'));
      setPasswordDraft('');
      setView('tour');
    } catch (error) {
      setRegistrationError(error instanceof Error && error.message
        ? { message: error.message }
        : { key: 'createAccountError' });
    }
  };

  const login = async (data: FormData) => {
    const email = String(data.get('email') || '');
    const password = String(data.get('password') || '');
    if (!isSupabaseConfigured) {
      alert(copy.databaseUnavailableError);
      return;
    }
    try {
      const auth = await supabaseAuth.signIn(email, password);
      storeSession(auth);
      setAccount({ firstName: email.split('@')[0], lastName: '', middleName: '', nickname: email.split('@')[0], age: '', email });
      window.dispatchEvent(new Event('tysu-auth-changed'));
      setView('hub');
    } catch (error) {
      alert(error instanceof Error && error.message ? error.message : copy.loginError);
    }
  };

  const askChach = async () => {
    const text = question.trim();
    if (!text || loading) return;
    setQuestion('');
    const nextMessages: ChatUiMessage[] = [...visibleMessages, { role: 'user', text }];
    setMessages(nextMessages);
    setLoading(true);
    try {
      const answer = await requestChach(
        nextMessages
          .filter(message => !message.isError)
          .map(({ role, text: messageText }) => ({ role, text: messageText })),
        language,
        undefined,
        admissionsAiContext,
      );
      setMessages([...nextMessages, { role: 'assistant', text: answer.text, sources: answer.sources }]);
    } catch (error) {
      setMessages([...nextMessages, {
        role: 'assistant',
        text: describeChachError(error, language).message,
        isError: true,
      }]);
    } finally {
      setLoading(false);
    }
  };

  const reviewCv = async () => {
    if (cvReviewLoading) return;
    const structuredText = PORTFOLIO_TEXT_KEYS
      .map(key => {
        const value = portfolio[key].trim().slice(0, PORTFOLIO_FIELD_LIMITS[key]);
        return value ? `${copy.portfolioFields[key]}:\n${value}` : '';
      })
      .filter(Boolean)
      .join('\n\n');
    const pastedText = portfolio.cvText.trim().slice(0, CV_TEXT_LIMIT);
    const text = [
      pastedText ? `${aiCopy.pastedSection}:\n${pastedText}` : '',
      structuredText ? `${aiCopy.structuredSection}:\n${structuredText}` : '',
    ].filter(Boolean).join('\n\n').slice(0, 12_000);

    if (!text) {
      setCvReview(null);
      setCvReviewError(aiCopy.emptyError);
      return;
    }

    setCvReviewLoading(true);
    setCvReviewError(null);
    setCvReview(null);
    try {
      const result = await requestDocumentReview({ type: 'cv', text }, language, admissionsAiContext);
      setCvReview(result);
    } catch (error) {
      setCvReviewError(describeChachError(error, language).message);
    } finally {
      setCvReviewLoading(false);
    }
  };

  const finishMbti = (answers: string[]) => {
    const firstOptionCount = (start: number) => answers.slice(start, start + 10).filter(answer => answer === '0').length;
    const type = `${firstOptionCount(0) >= 5 ? 'E' : 'I'}${firstOptionCount(10) >= 5 ? 'S' : 'N'}${firstOptionCount(20) >= 5 ? 'T' : 'F'}${firstOptionCount(30) >= 5 ? 'J' : 'P'}`;
    setMbti(type);
    localStorage.setItem(MBTI_KEY, type);
  };

  const finishCareer = (answers: string[]) => {
    const counts = new Map<CareerTrack, number>();
    answers.forEach((answer, index) => {
      const track = careerTrackOptions[index][Number(answer)];
      counts.set(track, (counts.get(track) ?? 0) + 1);
    });
    const result = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'it';
    setCareer(result);
    localStorage.setItem(CAREER_KEY, result);
  };

  const makePdf = async () => {
    if (!account) return;
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF();
    const lines = [
      `CV — ${account.lastName} ${account.firstName} ${account.middleName}`,
      `${copy.pdf.nickname}: ${account.nickname}`,
      `${copy.pdf.age}: ${account.age}`,
      `Email: ${account.email}`,
      '', copy.pdf.experience, portfolio.experience || copy.pdf.notSpecified,
      '', copy.pdf.skills, portfolio.skills || copy.pdf.notSpecified,
      '', copy.pdf.achievements, portfolio.achievements || copy.pdf.notSpecified,
      '', copy.pdf.volunteering, portfolio.volunteering || copy.pdf.notSpecified,
      '', copy.pdf.hobbies, portfolio.hobbies || copy.pdf.notSpecified,
      '', copy.pdf.attachments, portfolio.files.join(', ') || copy.pdf.noFiles,
    ];
    doc.setFontSize(12);
    let y = 18;
    lines.forEach(line => {
      const wrapped = doc.splitTextToSize(line, 170);
      doc.text(wrapped, 20, y);
      y += wrapped.length * 7;
      if (y > 275) {
        doc.addPage();
        y = 18;
      }
    });
    doc.save(`CV-${account.nickname || 'tysu'}.pdf`);
  };

  const mbtiDetails = mbti ? (copy.mbtiInfo[mbti] || copy.mbtiInfo.ENTP) : null;
  const mbtiResult = mbti && mbtiDetails
    ? `${mbti} — ${mbtiDetails.title}. ${copy.mbtiStrengths}: ${mbtiDetails.strengths}. ${copy.mbtiFields}: ${mbtiDetails.fields}.`
    : undefined;
  const careerResult = career
    ? `${copy.careerResult}: ${copy.careerTracks[career]}. ${copy.careerResultAdvice}`
    : undefined;

  return (
    <>
      {view === 'login' && (
        <Modal onClose={() => setView(null)}>
          <div className="mx-auto max-w-md py-8">
            <div className="text-xs font-mono uppercase tracking-widest text-emerald-400">TYSU.AI</div>
            <h2 className="mt-2 text-3xl font-bold">{copy.loginTitle}</h2>
            <p className="mt-2 text-sm text-zinc-400">{copy.loginDescription}</p>
            <form action={login} className="mt-7 space-y-3">
              <input required type="email" name="email" autoComplete="email" placeholder={copy.emailPlaceholder} className={fieldClass} />
              <input required type="password" name="password" autoComplete="current-password" placeholder={copy.password} className={fieldClass} />
              <button className="w-full rounded-xl bg-zinc-100 py-3 text-sm font-semibold text-zinc-950">{copy.signIn}</button>
            </form>
            <button type="button" onClick={() => setView('auth')} className="mt-4 text-sm text-emerald-400">{copy.noAccount}</button>
          </div>
        </Modal>
      )}

      {view === 'hub' && account && (
        <Modal onClose={() => setView(null)}>
          <div className="flex min-h-0 flex-col md:min-h-[680px] md:flex-row">
            <aside className="border-b border-zinc-800 bg-zinc-950/50 p-5 md:w-64 md:border-b-0 md:border-r">
              <div className="mb-8 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400 font-bold text-zinc-950">{account.firstName[0]}</div>
                <div>
                  <div className="font-semibold">{account.firstName} {account.lastName}</div>
                  <div className="text-xs text-zinc-500">@{account.nickname}</div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 md:block md:space-y-1">
                {[
                  [Compass, copy.overview, 'hub'],
                  [MessageCircle, 'Chach', 'chat'],
                  [Brain, copy.thinkingStyle, 'mbti'],
                  [ClipboardList, copy.careerGuidance, 'career'],
                  [BriefcaseBusiness, copy.portfolio, 'profile'],
                ].map(([Icon, label, destination]) => (
                  <button key={String(destination)} type="button" onClick={() => setView(destination as AccountView)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-zinc-400 hover:bg-zinc-900 hover:text-white">
                    <Icon className="h-4 w-4" />{String(label)}
                  </button>
                ))}
              </div>
            </aside>
            <section className="flex-1 p-6 sm:p-10">
              <div className="text-xs font-mono uppercase tracking-widest text-emerald-400">{copy.accountArea}</div>
              <h2 className="mt-2 text-3xl font-bold">{copy.workspaceTitle}</h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-zinc-400">{copy.workspaceDescription}</p>
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                <button type="button" onClick={() => setView('chat')} className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5 text-left hover:border-emerald-700">
                  <MessageCircle className="h-5 w-5 text-emerald-400" />
                  <div className="mt-4 font-semibold">{copy.askChach}</div>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">{copy.askChachDescription}</p>
                </button>
                <button type="button" onClick={() => setView('mbti')} className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5 text-left hover:border-emerald-700">
                  <Brain className="h-5 w-5 text-emerald-400" />
                  <div className="mt-4 font-semibold">{copy.thinkingStyle}</div>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">{mbti ? `${copy.resultPrefix}: ${mbti}` : copy.thinkingDescription}</p>
                </button>
                <button type="button" onClick={() => setView('career')} className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5 text-left hover:border-emerald-700">
                  <ClipboardList className="h-5 w-5 text-emerald-400" />
                  <div className="mt-4 font-semibold">{copy.careerGuidance}</div>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">{career ? copy.careerTracks[career] : copy.careerDescription}</p>
                </button>
                <button type="button" onClick={() => setView('profile')} className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5 text-left hover:border-emerald-700">
                  <BriefcaseBusiness className="h-5 w-5 text-emerald-400" />
                  <div className="mt-4 font-semibold">{copy.portfolio}</div>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">{copy.portfolioDescription}</p>
                </button>
              </div>
            </section>
          </div>
        </Modal>
      )}

      {view === 'auth' && (
        <Modal onClose={() => setView(null)}>
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-xl bg-zinc-100 p-2 text-zinc-950"><Sparkles className="h-5 w-5" /></div>
            <div>
              <h2 className="text-xl font-bold">{copy.createProfile}</h2>
              <p className="text-sm text-zinc-400">{copy.createProfileDescription}</p>
            </div>
          </div>
          <form onSubmit={register} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <input required name="lastName" autoComplete="family-name" placeholder={copy.lastName} className={fieldClass} />
              <input required name="firstName" autoComplete="given-name" placeholder={copy.firstName} className={fieldClass} />
              <input name="middleName" autoComplete="additional-name" placeholder={copy.middleName} className={fieldClass} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input required name="nickname" placeholder={copy.nickname} className={fieldClass} />
              <input required type="number" min="12" max="100" name="age" placeholder={copy.age} className={fieldClass} />
            </div>
            <input required type="email" name="email" autoComplete="email" placeholder={copy.emailExample} className={fieldClass} />
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                type="password"
                minLength={8}
                name="password"
                autoComplete="new-password"
                placeholder={copy.passwordPlaceholder}
                value={passwordDraft}
                onChange={event => setPasswordDraft(event.target.value)}
                aria-describedby="password-requirements"
                aria-invalid={passwordDraft.length > 0 && getPasswordError(passwordDraft, copy) !== null}
                className={fieldClass}
              />
              <input required type="password" minLength={8} name="confirm" autoComplete="new-password" placeholder={copy.confirmPassword} className={fieldClass} />
            </div>
            <div id="password-requirements" aria-live="polite" className="grid gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950/40 p-3 text-xs sm:grid-cols-2">
              <div className="mb-0.5 font-semibold text-zinc-300 sm:col-span-2">{copy.passwordRequirementsTitle}</div>
              {passwordRequirements.map(requirement => {
                const isMissing = passwordDraft.length > 0 && !requirement.isMet;
                return (
                  <div key={requirement.label} className={`flex items-center gap-2 ${requirement.isMet ? 'text-emerald-400' : isMissing ? 'text-rose-400' : 'text-zinc-500'}`}>
                    {requirement.isMet ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> : <X className="h-3.5 w-3.5 shrink-0" />}
                    <span>{requirement.label}</span>
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-zinc-500">{copy.passwordBrowserNote}</p>
            <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-zinc-800 bg-zinc-950/40 p-3 text-xs leading-relaxed text-zinc-400">
              <input required name="privacyAccepted" type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-400" />
              <span>
                {copy.privacyBefore}{' '}
                <button type="button" onClick={() => window.dispatchEvent(new Event('open-privacy-policy'))} className="text-emerald-400 underline decoration-emerald-700 underline-offset-2 hover:text-emerald-300">
                  {copy.privacyPolicy} v{PRIVACY_POLICY_VERSION}
                </button>. {copy.privacyAfter}
              </span>
            </label>
            {registrationErrorText && <p role="alert" className="rounded-xl border border-rose-900/70 bg-rose-950/40 px-3 py-2 text-sm text-rose-200">{registrationErrorText}</p>}
            <button className="w-full rounded-xl bg-zinc-100 py-3 text-sm font-semibold text-zinc-950 hover:bg-white">
              {copy.createProfileButton} <ChevronRight className="inline h-4 w-4" />
            </button>
          </form>
        </Modal>
      )}

      {view === 'tour' && (
        <Modal onClose={() => setView(null)}>
          <Bot className="mb-4 h-8 w-8 text-emerald-400" />
          <div className="mb-1 text-xs font-mono text-emerald-400">{copy.tourLabel} · {tourStep + 1}/3</div>
          <h2 className="text-2xl font-bold">{copy.tour[tourStep][0]}</h2>
          <p className="mt-3 text-zinc-300">{copy.tour[tourStep][1]}</p>
          <div className="mt-7 flex justify-between">
            <button type="button" onClick={() => setView(null)} className="text-sm text-zinc-400 hover:text-white">{copy.skipTour}</button>
            <button type="button" onClick={() => tourStep === 2 ? setView(null) : setTourStep(tourStep + 1)} className="rounded-xl bg-zinc-100 px-4 py-2 text-sm font-semibold text-zinc-950">
              {tourStep === 2 ? copy.start : copy.next} <ChevronRight className="inline h-4 w-4" />
            </button>
          </div>
        </Modal>
      )}

      {view === 'chat' && (
        <Modal onClose={() => setView(null)}>
          <div className="flex h-full min-h-0 flex-col">
          <div className="mb-5 flex shrink-0 items-center gap-2 pr-12">
            <Bot className="h-6 w-6 text-emerald-400" />
            <div><h2 className="font-bold">Chach</h2><p className="text-xs text-zinc-400">{copy.chatRole}</p></div>
          </div>
          <div className="mobile-chat-log h-80 space-y-3 overflow-y-auto overscroll-contain rounded-xl border border-zinc-800 bg-zinc-950/60 p-3">
            {visibleMessages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                role={message.isError ? 'alert' : undefined}
                className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${message.role === 'user' ? 'ml-auto bg-zinc-200 text-zinc-950' : message.isError ? 'border border-amber-800/60 bg-amber-950/30 text-amber-100' : 'bg-zinc-800 text-zinc-100'}`}
              >
                {message.role === 'assistant' ? <>
                  <AiRichText text={message.text} allowedUrls={(message.sources || []).map(source => source.url)} />
                  {message.sources && message.sources.length > 0 && <div className="mt-2 border-t border-zinc-700 pt-2"><div className="text-[9px] font-mono uppercase tracking-wider text-zinc-500">{chatSourcesLabel}</div><ul className="mt-1 space-y-1">{message.sources.map(source => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] text-emerald-400 hover:text-emerald-300">{source.title}<ExternalLink className="h-2.5 w-2.5" /></a></li>)}</ul></div>}
                </> : message.text}
              </div>
            ))}
            {loading && <div className="text-sm text-zinc-400">{copy.typing}</div>}
            <div ref={chatEndRef} aria-hidden="true" />
          </div>
          <div className="mobile-chat-composer mt-3 flex shrink-0 gap-2 pt-2">
            <input maxLength={2000} enterKeyHint="send" value={question} onChange={event => setQuestion(event.target.value)} onKeyDown={event => event.key === 'Enter' && !event.nativeEvent.isComposing && askChach()} className={fieldClass} placeholder={copy.chatPlaceholder} />
            <button type="button" onClick={askChach} aria-label={copy.askChach} className="min-w-11 rounded-xl bg-zinc-100 px-4 text-zinc-950">→</button>
          </div>
          </div>
        </Modal>
      )}

      {view === 'mbti' && (
        <Quiz
          title={copy.mbtiTitle}
          subtitle={copy.mbtiSubtitle}
          questions={copy.mbtiQuestions}
          onDone={finishMbti}
          onSkip={() => setView(null)}
          result={mbtiResult}
        />
      )}

      {view === 'career' && (
        <Quiz
          title={copy.careerTitle}
          subtitle={copy.careerSubtitle}
          questions={careerQuestions}
          onDone={finishCareer}
          onSkip={() => setView(null)}
          result={careerResult}
        />
      )}

      {view === 'profile' && account && (
        <Modal onClose={() => setView(null)}>
          <div className="mb-6 flex items-center gap-3">
            <BriefcaseBusiness className="h-6 w-6 text-emerald-400" />
            <div>
              <h2 className="text-xl font-bold">{copy.profilePortfolioTitle}</h2>
              <p className="text-sm text-zinc-400">{account.firstName} {account.lastName} · @{account.nickname}</p>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {PORTFOLIO_TEXT_KEYS.map(key => (
              <label key={key} className="text-sm text-zinc-300">
                {copy.portfolioFields[key]}
                <textarea
                  value={portfolio[key]}
                  maxLength={PORTFOLIO_FIELD_LIMITS[key]}
                  onChange={event => setPortfolio({ ...portfolio, [key]: event.target.value })}
                  className={`${fieldClass} mt-1 min-h-20`}
                />
                <span className={`mt-1 block text-right text-[10px] ${portfolio[key].length > PORTFOLIO_FIELD_LIMITS[key] ? 'text-amber-300' : 'text-zinc-500'}`}>
                  {aiCopy.characterCount(portfolio[key].length, PORTFOLIO_FIELD_LIMITS[key])}
                </span>
              </label>
            ))}
          </div>
          {hasPortfolioOverflow && <p role="status" className="mt-3 rounded-xl border border-amber-900/60 bg-amber-950/30 px-3 py-2 text-xs text-amber-200">{aiCopy.trimmedNotice}</p>}
          <label className="mt-5 block text-sm text-zinc-300">
            {aiCopy.pasteLabel}
            <textarea
              value={portfolio.cvText}
              maxLength={CV_TEXT_LIMIT}
              rows={8}
              onChange={event => setPortfolio({ ...portfolio, cvText: event.target.value })}
              placeholder={aiCopy.pastePlaceholder}
              className={`${fieldClass} mt-1 min-h-40 resize-y leading-relaxed`}
            />
            <span className="mt-1 flex flex-col gap-1 text-[10px] text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
              <span>{aiCopy.pasteHint}</span>
              <span>{aiCopy.characterCount(portfolio.cvText.length, CV_TEXT_LIMIT)}</span>
            </span>
          </label>
          <label className="mt-4 block rounded-xl border border-dashed border-zinc-700 p-4 text-sm text-zinc-300">
            <FileText className="mr-2 inline h-4 w-4" />{copy.addFiles}
            <input multiple type="file" className="mt-2 block text-xs" onChange={event => setPortfolio({ ...portfolio, files: [...portfolio.files, ...Array.from(event.target.files || []).map(file => file.name)] })} />
            <span className="mt-2 block text-[10px] leading-relaxed text-zinc-500">{aiCopy.fileHint}</span>
          </label>
          {portfolio.files.length > 0 && <p className="mt-2 text-xs text-zinc-400">{copy.files}: {portfolio.files.join(', ')}</p>}
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={makePdf} className="w-full rounded-xl bg-zinc-100 py-3 text-sm font-semibold text-zinc-950">{copy.generateCv}</button>
            <button
              type="button"
              onClick={reviewCv}
              disabled={cvReviewLoading}
              className="w-full rounded-xl border border-emerald-700 bg-emerald-950/30 py-3 text-sm font-semibold text-emerald-300 transition hover:border-emerald-500 hover:bg-emerald-950/50 disabled:cursor-wait disabled:opacity-60"
            >
              <Sparkles className="mr-2 inline h-4 w-4" />
              {cvReviewLoading ? aiCopy.reviewing : aiCopy.reviewButton}
            </button>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-zinc-500">{aiCopy.reviewHint}</p>
          {cvReviewError && (
            <p role="alert" className="mt-4 rounded-xl border border-rose-900/70 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">{cvReviewError}</p>
          )}
          {cvReview && (
            <section className="mt-5 rounded-2xl border border-emerald-900/70 bg-zinc-950/20 p-5" aria-live="polite">
              <div className="mb-3 flex items-center gap-2 font-semibold text-emerald-300">
                <Sparkles className="h-4 w-4" />{aiCopy.reviewTitle}
              </div>
              <AiRichText text={cvReview.text} allowedUrls={cvReview.sources.map(source => source.url)} className="text-sm leading-relaxed text-zinc-200" />
              {cvReview.sources.length > 0 && (
                <div className="mt-5 border-t border-emerald-900/60 pt-4">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-400">{aiCopy.sources}</div>
                  <ul className="space-y-1.5 text-sm">
                    {cvReview.sources.map(source => (
                      <li key={source.url}>
                        <a href={source.url} target="_blank" rel="noreferrer" className="text-emerald-400 underline decoration-emerald-700 underline-offset-2 hover:text-emerald-300">
                          {source.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}
        </Modal>
      )}
    </>
  );
};

function Quiz({ title, subtitle, questions, onDone, onSkip, result }: {
  title: string;
  subtitle: string;
  questions: QuizQuestion[];
  onDone: (answers: string[]) => void;
  onSkip: () => void;
  result?: string;
}) {
  const { language } = useLanguage();
  const copy = accountContent[language];
  const [answers, setAnswers] = useState<string[]>([]);
  const [done, setDone] = useState(Boolean(result));
  const [step, setStep] = useState(0);
  const [question, options] = questions[step];
  const isLast = step === questions.length - 1;

  if (done && result) {
    return (
      <Modal onClose={onSkip}>
        <div className="mx-auto max-w-xl py-8">
          <CheckCircle2 className="mb-3 h-8 w-8 text-emerald-400" />
          <div className="text-xs font-mono uppercase tracking-widest text-emerald-400">{copy.resultSaved}</div>
          <h2 className="mt-2 text-3xl font-bold">{copy.yourResult}</h2>
          <p className="mt-4 leading-relaxed text-zinc-300">{result}</p>
          <div className="mt-5 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 text-sm text-zinc-400">{copy.resultAdvice}</div>
          <button type="button" onClick={onSkip} className="mt-6 w-full rounded-xl bg-zinc-100 py-3 text-sm font-semibold text-zinc-950">{copy.returnToAccount}</button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal onClose={onSkip}>
      <div className="mx-auto max-w-xl py-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-mono uppercase tracking-widest text-emerald-400">{copy.questionProgress(step + 1, questions.length)}</div>
            <h2 className="mt-2 text-2xl font-bold">{title}</h2>
            <p className="mt-1 text-sm text-zinc-400">{subtitle}</p>
          </div>
        </div>
        <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-zinc-800">
          <div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${((step + 1) / questions.length) * 100}%` }} />
        </div>
        <div className="mt-7 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5">
          <p className="text-lg font-semibold leading-relaxed text-zinc-100">{question}</p>
          <div className="mt-6 grid gap-3">
            {options.map((option, index) => (
              <button
                key={option}
                type="button"
                onClick={() => setAnswers(current => {
                  const nextAnswers = [...current];
                  nextAnswers[step] = String(index);
                  return nextAnswers;
                })}
                className={`rounded-xl border p-4 text-left text-sm transition ${answers[step] === String(index) ? 'border-emerald-400 bg-emerald-950/40 text-white' : 'border-zinc-800 bg-zinc-900/50 text-zinc-300 hover:border-zinc-600'}`}
              >
                <span className="mr-3 inline-flex h-5 w-5 items-center justify-center rounded-full border border-current text-[10px]">{answers[step] === String(index) ? '✓' : ''}</span>
                {option}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-6 flex justify-between">
          <button type="button" disabled={step === 0} onClick={() => setStep(step - 1)} className="rounded-xl px-4 py-2 text-sm text-zinc-400 hover:text-white disabled:opacity-30">{copy.back}</button>
          <button
            type="button"
            disabled={answers[step] === undefined}
            onClick={() => isLast ? (onDone(answers), setDone(true)) : setStep(step + 1)}
            className="rounded-xl bg-zinc-100 px-5 py-2.5 text-sm font-semibold text-zinc-950 disabled:opacity-40"
          >
            {isLast ? copy.showResult : copy.nextQuestion}
          </button>
        </div>
      </div>
    </Modal>
  );
}
