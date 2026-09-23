import React, { useEffect, useState } from 'react';
import { Bot, Brain, BriefcaseBusiness, CheckCircle2, ChevronRight, ClipboardList, Compass, FileText, MessageCircle, Sparkles, X } from 'lucide-react';
import { isSupabaseConfigured, saveUserProfile, storeSession, supabaseAuth } from '../../lib/supabase';

type Account = { firstName: string; lastName: string; middleName: string; nickname: string; age: string; email: string };
type Portfolio = { experience: string; skills: string; achievements: string; volunteering: string; hobbies: string; files: string[] };
type ChatMessage = { role: 'user' | 'assistant'; text: string };

const ACCOUNT_KEY = 'tysu_account_v1';
const PORTFOLIO_KEY = 'tysu_portfolio_v1';
const MBTI_KEY = 'tysu_mbti_v1';
const CAREER_KEY = 'tysu_career_v1';
const LEGACY_ACCOUNT_KEY = 'tusu_account_v1';
const LEGACY_PORTFOLIO_KEY = 'tusu_portfolio_v1';
const LEGACY_MBTI_KEY = 'tusu_mbti_v1';
const LEGACY_CAREER_KEY = 'tusu_career_v1';
const fieldClass = 'w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none transition focus:border-zinc-500';
const PASSWORD_RULES = [
  { label: 'Не менее 8 символов', test: (password: string) => password.length >= 8, error: 'Пароль должен содержать минимум 8 символов.' },
  { label: 'Заглавная латинская буква', test: (password: string) => /[A-Z]/.test(password), error: 'Добавьте в пароль заглавную латинскую букву.' },
  { label: 'Строчная латинская буква', test: (password: string) => /[a-z]/.test(password), error: 'Добавьте в пароль строчную латинскую букву.' },
  { label: 'Цифра', test: (password: string) => /\d/.test(password), error: 'Добавьте в пароль цифру.' },
  { label: 'Специальный символ (!, @, #…)', test: (password: string) => /[^A-Za-z0-9\s]/.test(password), error: 'Добавьте в пароль специальный символ, например !, @ или #.' },
  { label: 'Без пробелов', test: (password: string) => !/\s/.test(password), error: 'Пароль не должен содержать пробелы.' },
] as const;
const PRIVACY_CONSENT_KEY = 'tysu_privacy_consent_v1';
const isKzPublicLaunchConfigured = import.meta.env.VITE_TYSU_PERSONAL_DATA_RESIDENCY === 'KZ'
  && Boolean(import.meta.env.VITE_TYSU_OPERATOR_NAME?.trim())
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
const getPasswordError = (password: string) => {
  return PASSWORD_RULES.find(rule => !rule.test(password))?.error ?? null;
};

const mbtiQuestions: [string, string[]][] = [
  ['После сложного дня я восстанавливаюсь', ['в компании людей', 'в тишине']], ['На новом мероприятии я', ['легко знакомлюсь первым', 'сначала наблюдаю']], ['Мне легче', ['обсуждать мысли вслух', 'сначала обдумать мысли']], ['Меня заряжает', ['широкий круг общения', 'небольшой близкий круг']], ['В командной работе я', ['часто беру слово', 'подключаюсь по делу']], ['Свободный вечер я охотнее проведу', ['с друзьями', 'один']], ['Новостями я', ['быстро делюсь с окружающими', 'делюсь с немногими']], ['Новые люди', ['дают мне энергию', 'быстро утомляют меня']], ['В группе мне', ['комфортно быть заметным', 'комфортнее работать незаметно']], ['Я', ['думаю, чтобы говорить', 'говорю после того, как подумал']],
  ['Я больше доверяю', ['проверенным фактам', 'возможностям и предчувствию']], ['В задаче сначала вижу', ['детали', 'общую картину']], ['Мне интереснее', ['практический пример', 'новая идея']], ['Я предпочитаю', ['понятную инструкцию', 'искать свой способ']], ['Будущее представляю', ['через конкретный план', 'через варианты']], ['Мне легче запомнить', ['то, что видел', 'смысл и связи']], ['Я ценю', ['реалистичность', 'оригинальность']], ['Мне нравится', ['улучшать работающую систему', 'придумывать новую систему']], ['Я чаще опираюсь на', ['опыт', 'воображение']], ['Мне понятнее', ['конкретная польза', 'большая концепция']],
  ['Решение должно быть прежде всего', ['логичным', 'учитывающим людей']], ['В споре я ищу', ['объективную правду', 'взаимопонимание']], ['Обратную связь я даю', ['прямо', 'бережно']], ['Справедливость для меня — это', ['одинаковые правила', 'учёт ситуации каждого']], ['Меня убеждают', ['аргументы', 'ценности и намерения']], ['В работе я', ['отделяю чувства от решения', 'учитываю атмосферу команды']], ['Я чаще замечаю', ['слабые места идеи', 'сильные стороны людей']], ['Мне', ['комфортно критиковать проект', 'важно не задеть человека']], ['Я выбираю', ['эффективность', 'гармонию']], ['В сложном разговоре я', ['остаюсь рациональным', 'сопереживаю']],
  ['Мне спокойнее', ['с чётким планом', 'с возможностью менять план']], ['Я люблю', ['закрывать задачи заранее', 'работать в последнем рывке']], ['На столе мне помогает', ['порядок', 'творческий беспорядок']], ['Отпуск лучше', ['заранее распланировать', 'решать по ходу']], ['Я', ['быстро принимаю окончательные решения', 'оставляю варианты открытыми']], ['Меня мотивирует', ['список дел', 'свобода от списка дел']], ['Я предпочитаю', ['дедлайны и структуру', 'гибкий ритм']], ['Я', ['сначала завершаю одно дело', 'легко переключаюсь между делами']], ['Неопределённость меня', ['напрягает', 'вдохновляет']], ['Мне нравится', ['предсказуемый график', 'спонтанность']],
];

const careerPrompts = ['Мне нравится разбираться, как устроена техника', 'Я люблю объяснять и поддерживать людей', 'Мне интересно придумывать визуальный стиль', 'Мне нравится считать бюджет и искать выгоду', 'Я люблю организовывать людей и процессы', 'Мне нравится анализировать данные', 'Мне важно видеть пользу своей работы для общества', 'Я люблю писать, снимать или создавать контент', 'Мне интересно, как развивается бизнес', 'Я готов брать ответственность за команду', 'Я предпочитаю точные задачи с понятным результатом', 'Мне нравится слушать людей и находить решение вместе', 'Я получаю удовольствие от творческих экспериментов', 'Мне важна финансовая независимость', 'Мне подходит активная и быстро меняющаяся среда', 'Я хочу создавать цифровые продукты', 'Мне близки обучение, медицина или социальные проекты', 'Мне интересно рассказывать истории и убеждать аудиторию', 'Я хочу понимать рынки и инвестиции', 'Мне нравится вести проект от идеи до результата', 'Мне нравится работать с логикой и системами', 'Я хочу делать жизнь людей удобнее', 'Мне важна возможность выражать себя', 'Я ценю стабильность и карьерный рост', 'Мне нравится договариваться и распределять задачи', 'Я легко осваиваю новые программы', 'Мне важно быть полезным другим', 'Я замечаю красоту, стиль и детали', 'Я хочу принимать взвешенные решения о деньгах', 'Я люблю запускать инициативы', 'Моя сильная сторона — внимательность к деталям', 'Моя сильная сторона — эмпатия', 'Моя сильная сторона — воображение', 'Моя сильная сторона — аналитика', 'Моя сильная сторона — лидерство'];
const careerOptions = [['IT и аналитика', 'Социальная сфера', 'Креативные индустрии'], ['Финансы и бизнес', 'Управление и предпринимательство', 'IT и аналитика'], ['Социальная сфера', 'Креативные индустрии', 'Финансы и бизнес'], ['Управление и предпринимательство', 'IT и аналитика', 'Социальная сфера']];
const careerQuestions: [string, string[]][] = careerPrompts.map((prompt, index) => [prompt, careerOptions[index % careerOptions.length]]);
const mbtiInfo: Record<string, { title: string; strengths: string; fields: string }> = {
  ENTP: { title: 'Новатор', strengths: 'любознательность, аргументация, гибкость', fields: 'предпринимательство, product management, IT' },
  INFJ: { title: 'Советник', strengths: 'эмпатия, системное мышление, смысл', fields: 'психология, образование, международные отношения' },
  ISTJ: { title: 'Организатор', strengths: 'надёжность, внимание к деталям, дисциплина', fields: 'инженерия, финансы, право' },
  ESFP: { title: 'Энтузиаст', strengths: 'коммуникация, энергия, практичность', fields: 'медиа, маркетинг, ивенты' },
  INTJ: { title: 'Стратег', strengths: 'анализ, самостоятельность, системное мышление', fields: 'инженерия, аналитика, research, IT' },
  ENFP: { title: 'Вдохновитель', strengths: 'креативность, коммуникация, эмпатия', fields: 'маркетинг, образование, HR, медиа' },
  ESTJ: { title: 'Организатор', strengths: 'дисциплина, управление, ответственность', fields: 'менеджмент, финансы, право, логистика' },
  ISFJ: { title: 'Хранитель', strengths: 'внимательность, поддержка, надёжность', fields: 'медицина, образование, HR' },
  INFP: { title: 'Медиатор', strengths: 'ценности, воображение, эмпатия', fields: 'психология, дизайн, литература' },
  ENFJ: { title: 'Наставник', strengths: 'лидерство, эмпатия, коммуникация', fields: 'образование, HR, международные отношения' },
  ENTJ: { title: 'Командир', strengths: 'стратегия, решения, организация', fields: 'предпринимательство, консалтинг, управление' },
  ISTP: { title: 'Мастер', strengths: 'практичность, спокойствие, диагностика', fields: 'инженерия, разработка, технологии' },
  ISFP: { title: 'Художник', strengths: 'эстетика, гибкость, наблюдательность', fields: 'дизайн, медиа, социальные проекты' },
  INTP: { title: 'Исследователь', strengths: 'логика, любознательность, концепции', fields: 'наука, программирование, аналитика' },
  ESTP: { title: 'Деятель', strengths: 'адаптивность, смелость, переговоры', fields: 'продажи, стартапы, ивенты' },
  ESFJ: { title: 'Дипломат', strengths: 'забота, координация, коммуникация', fields: 'HR, образование, сервис' },
};

function Modal({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"><div className="punch-modal-surface relative max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-zinc-700 bg-[#121215] p-5 shadow-2xl sm:p-7"><button onClick={onClose} className="absolute right-4 top-4 text-zinc-400 hover:text-white"><X className="h-5 w-5" /></button>{children}</div></div>;
}

export const AccountHub: React.FC = () => {
  const [account, setAccount] = useState<Account | null>(() => { try { return JSON.parse(readStoredValue(ACCOUNT_KEY, LEGACY_ACCOUNT_KEY) || 'null'); } catch { return null; } });
  const [view, setView] = useState<'auth' | 'login' | 'tour' | 'hub' | 'chat' | 'profile' | 'mbti' | 'career' | null>(() => null);
  const [tourStep, setTourStep] = useState(0);
  const [mbti, setMbti] = useState<string | null>(() => readStoredValue(MBTI_KEY, LEGACY_MBTI_KEY));
  const [career, setCareer] = useState<string | null>(() => readStoredValue(CAREER_KEY, LEGACY_CAREER_KEY));
  const [portfolio, setPortfolio] = useState<Portfolio>(() => { try { return JSON.parse(readStoredValue(PORTFOLIO_KEY, LEGACY_PORTFOLIO_KEY) || '') || { experience: '', skills: '', achievements: '', volunteering: '', hobbies: '', files: [] }; } catch { return { experience: '', skills: '', achievements: '', volunteering: '', hobbies: '', files: [] }; } });
  const [messages, setMessages] = useState<ChatMessage[]>([{ role: 'assistant', text: 'Привет! Я Chach — помогу разобраться с учёбой, университетами и поступлением. С чего начнём?' }]);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [registrationError, setRegistrationError] = useState<string | null>(null);
  const [passwordDraft, setPasswordDraft] = useState('');
  const passwordRequirements = PASSWORD_RULES.map(rule => ({ ...rule, isMet: passwordDraft.length > 0 && rule.test(passwordDraft) }));
  useEffect(() => { if (account) localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account)); }, [account]);
  useEffect(() => { localStorage.setItem(PORTFOLIO_KEY, JSON.stringify(portfolio)); }, [portfolio]);
  useEffect(() => {
    const openHub = () => { setPasswordDraft(''); setView(account ? 'hub' : 'auth'); };
    const openLogin = () => { setPasswordDraft(''); setView('login'); };
    window.addEventListener('open-account-hub', openHub);
    window.addEventListener('open-login-hub', openLogin);
    return () => { window.removeEventListener('open-account-hub', openHub); window.removeEventListener('open-login-hub', openLogin); };
  }, [account]);

  const register = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRegistrationError(null);
    const data = new FormData(event.currentTarget);
    const password = String(data.get('password') || ''); const confirm = String(data.get('confirm') || '');
    if (data.get('privacyAccepted') !== 'on') { setRegistrationError('Нужно принять Политику конфиденциальности, чтобы создать аккаунт.'); return; }
    if (import.meta.env.PROD && !isKzPublicLaunchConfigured) { setRegistrationError('Публичная обработка персональных данных ещё не настроена для Казахстана. Обратитесь к оператору сервиса.'); return; }
    const email = String(data.get('email') || '').trim();
    if (!isTrustedEmail(email)) { setRegistrationError('Укажите почту поддерживаемого провайдера: Gmail, Mail.ru, Yandex, Outlook, iCloud, Proton или Zoho.'); return; }
    const passwordError = getPasswordError(password);
    if (passwordError) { setRegistrationError(passwordError); return; }
    if (password !== confirm) { setRegistrationError('Пароли не совпадают.'); return; }
    if (!isSupabaseConfigured) { setRegistrationError('Регистрация временно недоступна: подключение к защищённой базе данных ещё не настроено.'); return; }
    const privacyAcceptedAt = new Date().toISOString();
    localStorage.setItem(PRIVACY_CONSENT_KEY, JSON.stringify({ version: '1.0', acceptedAt: privacyAcceptedAt }));
    const next = { firstName: String(data.get('firstName')), lastName: String(data.get('lastName')), middleName: String(data.get('middleName')), nickname: String(data.get('nickname')), age: String(data.get('age')), email };
    try {
      const auth = await supabaseAuth.signUp(next.email, password, privacyAcceptedAt);
      if (!auth.access_token || !auth.user) {
        setRegistrationError('Регистрация ожидает подтверждения email в настройках Supabase. Отключите Confirm Email, чтобы вход выполнялся сразу.');
        return;
      }
      storeSession(auth);
      await saveUserProfile(auth, `${next.firstName} ${next.lastName}`.trim()).catch(() => undefined);
      setAccount(next);
      window.dispatchEvent(new Event('tysu-auth-changed'));
      setPasswordDraft('');
      setView('tour');
    } catch (error) { setRegistrationError(error instanceof Error ? error.message : 'Не удалось создать аккаунт'); }
  };
  const login = async (data: FormData) => {
    const email = String(data.get('email') || ''); const password = String(data.get('password') || '');
    if (!isSupabaseConfigured) { alert('Подключение к базе данных ещё не настроено.'); return; }
    try { const auth = await supabaseAuth.signIn(email, password); storeSession(auth); setAccount({ firstName: email.split('@')[0], lastName: '', middleName: '', nickname: email.split('@')[0], age: '', email }); window.dispatchEvent(new Event('tysu-auth-changed')); setView('hub'); }
    catch (error) { alert(error instanceof Error ? error.message : 'Не удалось войти'); }
  };
  const askChach = async () => {
    const text = question.trim(); if (!text || loading) return; setQuestion('');
    const next = [...messages, { role: 'user' as const, text }]; setMessages(next);
    setLoading(true);
    try { const response = await fetch('/api/chach', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: next }) }); const data = await response.json(); if (!response.ok) throw new Error(data.error); setMessages([...next, { role: 'assistant', text: data.text }]); }
    catch (error) {
      const reason = error instanceof Error && error.message ? error.message : 'Не удалось связаться с сервером';
      const isBusy = /high demand|temporar|503|429|unavailable/i.test(reason);
      setMessages([...next, { role: 'assistant', text: isBusy ? 'Gemini временно недоступен — повторите вопрос через несколько секунд.' : `Chach пока не ответил: ${reason}. Проверьте GEMINI_API_KEY и логи Vercel.` }]);
    }
    finally { setLoading(false); }
  };
  const finishMbti = (answers: string[]) => {
    const firstOptionCount = (start: number) => answers.slice(start, start + 10).filter(answer => answer === '0').length;
    const type = `${firstOptionCount(0) >= 5 ? 'E' : 'I'}${firstOptionCount(10) >= 5 ? 'S' : 'N'}${firstOptionCount(20) >= 5 ? 'T' : 'F'}${firstOptionCount(30) >= 5 ? 'J' : 'P'}`;
    setMbti(type); localStorage.setItem(MBTI_KEY, type);
  };
  const finishCareer = (answers: string[]) => {
    const counts = new Map<string, number>();
    answers.forEach((answer, index) => {
      const track = careerQuestions[index][1][Number(answer)];
      counts.set(track, (counts.get(track) ?? 0) + 1);
    });
    const result = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Исследование направлений';
    setCareer(result); localStorage.setItem(CAREER_KEY, result);
  };
  const makePdf = async () => { if (!account) return; const { jsPDF } = await import('jspdf'); const doc = new jsPDF(); const lines = [`CV — ${account.lastName} ${account.firstName} ${account.middleName}`, `Никнейм: ${account.nickname}`, `Возраст: ${account.age}`, `Email: ${account.email}`, '', 'ОПЫТ', portfolio.experience || 'Не указан', '', 'НАВЫКИ', portfolio.skills || 'Не указаны', '', 'ДОСТИЖЕНИЯ', portfolio.achievements || 'Не указаны', '', 'ВОЛОНТЁРСТВО', portfolio.volunteering || 'Не указано', '', 'ХОББИ', portfolio.hobbies || 'Не указаны', '', 'ПРИЛОЖЕНИЯ', portfolio.files.join(', ') || 'Нет файлов']; doc.setFontSize(12); let y = 18; lines.forEach(line => { const wrapped = doc.splitTextToSize(line, 170); doc.text(wrapped, 20, y); y += wrapped.length * 7; if (y > 275) { doc.addPage(); y = 18; } }); doc.save(`CV-${account.nickname || 'tysu'}.pdf`); };

  const tour = [['Добро пожаловать в TYSU.AI', 'Я Chach. Здесь мы превратим цели поступления в понятный маршрут.'], ['Анкета и рекомендации', 'Заполните профиль — сервис рассчитает подходящие университеты и стипендии.'], ['Ваш личный кабинет', 'Пройдите тесты, добавьте достижения и спросите меня об учёбе в любой момент.']];
  return <>
    {view === 'login' && <Modal onClose={() => setView(null)}><div className="mx-auto max-w-md py-8"><div className="text-xs font-mono uppercase tracking-widest text-emerald-400">TYSU.AI</div><h2 className="mt-2 text-3xl font-bold">Войти в кабинет</h2><p className="mt-2 text-sm text-zinc-400">Продолжите работу со своим маршрутом с любого устройства.</p><form action={login} className="mt-7 space-y-3"><input required type="email" name="email" placeholder="Email" className={fieldClass}/><input required type="password" name="password" placeholder="Пароль" className={fieldClass}/><button className="w-full rounded-xl bg-zinc-100 py-3 text-sm font-semibold text-zinc-950">Войти</button></form><button onClick={() => setView('auth')} className="mt-4 text-sm text-emerald-400">Нет аккаунта? Создать</button></div></Modal>}
    {view === 'hub' && account && <Modal onClose={() => setView(null)}><div className="flex min-h-[680px] flex-col md:flex-row"><aside className="border-b border-zinc-800 bg-zinc-950/50 p-5 md:w-64 md:border-b-0 md:border-r"><div className="mb-8 flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400 font-bold text-zinc-950">{account.firstName[0]}</div><div><div className="font-semibold">{account.firstName} {account.lastName}</div><div className="text-xs text-zinc-500">@{account.nickname}</div></div></div><div className="grid grid-cols-2 gap-2 md:block md:space-y-1">{[[Compass, 'Обзор', 'hub'], [MessageCircle, 'Chach', 'chat'], [Brain, 'Стиль мышления', 'mbti'], [ClipboardList, 'Профориентация', 'career'], [BriefcaseBusiness, 'Портфолио', 'profile']].map(([Icon, label, destination]) => <button key={String(destination)} onClick={() => setView(destination as typeof view)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-zinc-400 hover:bg-zinc-900 hover:text-white"><Icon className="h-4 w-4" />{String(label)}</button>)}</div></aside><section className="flex-1 p-6 sm:p-10"><div className="text-xs font-mono uppercase tracking-widest text-emerald-400">Личный кабинет</div><h2 className="mt-2 text-3xl font-bold">Твоя рабочая зона</h2><p className="mt-2 max-w-xl text-sm leading-relaxed text-zinc-400">Здесь собраны помощник Chach, расширенные тесты и портфолио для поступления — без мелких плавающих кнопок поверх страницы.</p><div className="mt-8 grid gap-4 sm:grid-cols-2"><button onClick={() => setView('chat')} className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5 text-left hover:border-emerald-700"><MessageCircle className="h-5 w-5 text-emerald-400"/><div className="mt-4 font-semibold">Спросить Chach</div><p className="mt-1 text-xs leading-relaxed text-zinc-400">Разобрать требования вузов, экзамены или стратегию поступления.</p></button><button onClick={() => setView('mbti')} className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5 text-left hover:border-emerald-700"><Brain className="h-5 w-5 text-emerald-400"/><div className="mt-4 font-semibold">Стиль мышления</div><p className="mt-1 text-xs leading-relaxed text-zinc-400">{mbti ? `Результат: ${mbti}` : '8 вопросов о том, как ты учишься и работаешь в команде.'}</p></button><button onClick={() => setView('career')} className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5 text-left hover:border-emerald-700"><ClipboardList className="h-5 w-5 text-emerald-400"/><div className="mt-4 font-semibold">Профориентация</div><p className="mt-1 text-xs leading-relaxed text-zinc-400">{career || '8 вопросов об интересах, задачах и рабочей среде.'}</p></button><button onClick={() => setView('profile')} className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5 text-left hover:border-emerald-700"><BriefcaseBusiness className="h-5 w-5 text-emerald-400"/><div className="mt-4 font-semibold">Портфолио</div><p className="mt-1 text-xs leading-relaxed text-zinc-400">Собери достижения, проекты и черновик CV.</p></button></div></section></div></Modal>}
    {view === 'auth' && <Modal onClose={() => setView(null)}><div className="mb-6 flex items-center gap-3"><div className="rounded-xl bg-zinc-100 p-2 text-zinc-950"><Sparkles className="h-5 w-5" /></div><div><h2 className="text-xl font-bold">Создать профиль TYSU.AI</h2><p className="text-sm text-zinc-400">Начните свой маршрут поступления.</p></div></div><form onSubmit={register} className="space-y-3"><div className="grid gap-3 sm:grid-cols-3"><input required name="lastName" placeholder="Фамилия" className={fieldClass}/><input required name="firstName" placeholder="Имя" className={fieldClass}/><input name="middleName" placeholder="Отчество" className={fieldClass}/></div><div className="grid gap-3 sm:grid-cols-2"><input required name="nickname" placeholder="Никнейм" className={fieldClass}/><input required type="number" min="12" max="100" name="age" placeholder="Возраст" className={fieldClass}/></div><input required type="email" name="email" autoComplete="email" placeholder="Email (например, name@gmail.com)" className={fieldClass}/><div className="grid gap-3 sm:grid-cols-2"><input required type="password" minLength={8} name="password" autoComplete="new-password" placeholder="Пароль: 8+ символов" value={passwordDraft} onChange={event => setPasswordDraft(event.target.value)} aria-describedby="password-requirements" aria-invalid={passwordDraft.length > 0 && getPasswordError(passwordDraft) !== null} className={fieldClass}/><input required type="password" minLength={8} name="confirm" autoComplete="new-password" placeholder="Подтвердите пароль" className={fieldClass}/></div><div id="password-requirements" aria-live="polite" className="grid gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950/40 p-3 text-xs sm:grid-cols-2"><div className="mb-0.5 font-semibold text-zinc-300 sm:col-span-2">В пароле должно быть:</div>{passwordRequirements.map(requirement => { const isMissing = passwordDraft.length > 0 && !requirement.isMet; return <div key={requirement.label} className={`flex items-center gap-2 ${requirement.isMet ? 'text-emerald-400' : isMissing ? 'text-rose-400' : 'text-zinc-500'}`}>{requirement.isMet ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> : <X className="h-3.5 w-3.5 shrink-0" />}<span>{requirement.label}</span></div>; })}</div><p className="text-xs text-zinc-500">Вход выполняется сразу после регистрации; пароль не сохраняется в браузере.</p><label className="flex cursor-pointer items-start gap-2 rounded-xl border border-zinc-800 bg-zinc-950/40 p-3 text-xs leading-relaxed text-zinc-400"><input required name="privacyAccepted" type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-400"/><span>Я прочитал(а) и принимаю <button type="button" onClick={() => window.dispatchEvent(new Event('open-privacy-policy'))} className="text-emerald-400 underline decoration-emerald-700 underline-offset-2 hover:text-emerald-300">Политику конфиденциальности</button>. Согласие фиксируется с версией документа и временем принятия.</span></label>{registrationError && <p role="alert" className="rounded-xl border border-rose-900/70 bg-rose-950/40 px-3 py-2 text-sm text-rose-200">{registrationError}</p>}<button className="w-full rounded-xl bg-zinc-100 py-3 text-sm font-semibold text-zinc-950 hover:bg-white">Создать профиль <ChevronRight className="inline h-4 w-4" /></button></form></Modal>}
    {view === 'tour' && <Modal onClose={() => setView(null)}><Bot className="mb-4 h-8 w-8 text-emerald-400"/><div className="mb-1 text-xs font-mono text-emerald-400">ЗНАКОМСТВО С CHACH · {tourStep + 1}/3</div><h2 className="text-2xl font-bold">{tour[tourStep][0]}</h2><p className="mt-3 text-zinc-300">{tour[tourStep][1]}</p><div className="mt-7 flex justify-between"><button onClick={() => setView(null)} className="text-sm text-zinc-400 hover:text-white">Пропустить тур</button><button onClick={() => tourStep === 2 ? setView(null) : setTourStep(tourStep + 1)} className="rounded-xl bg-zinc-100 px-4 py-2 text-sm font-semibold text-zinc-950">{tourStep === 2 ? 'Начать' : 'Далее'} <ChevronRight className="inline h-4 w-4"/></button></div></Modal>}
    {view === 'chat' && <Modal onClose={() => setView(null)}><div className="mb-5 flex items-center gap-2"><Bot className="h-6 w-6 text-emerald-400"/><div><h2 className="font-bold">Chach</h2><p className="text-xs text-zinc-400">Образовательный советник</p></div></div><div className="h-80 space-y-3 overflow-y-auto rounded-xl border border-zinc-800 bg-zinc-950/60 p-3" data-no-auto-translate>{messages.map((m, i) => <div key={i} className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${m.role === 'user' ? 'ml-auto bg-zinc-200 text-zinc-950' : 'bg-zinc-800 text-zinc-100'}`}>{m.text}</div>)}{loading && <div className="text-sm text-zinc-400">Chach печатает…</div>}</div><div className="mt-3 flex gap-2"><input value={question} onChange={e => setQuestion(e.target.value)} onKeyDown={e => e.key === 'Enter' && askChach()} className={fieldClass} placeholder="Спросите об учёбе или поступлении"/><button onClick={askChach} className="rounded-xl bg-zinc-100 px-4 text-zinc-950">→</button></div></Modal>}
    {view === 'mbti' && <Quiz title="Тест психотипа MBTI" subtitle="40 вопросов по четырём шкалам. Это профориентационный ориентир, а не психологическая диагностика." questions={mbtiQuestions} onDone={finishMbti} onSkip={() => setView(null)} result={mbti ? `${mbti} — ${(mbtiInfo[mbti] || mbtiInfo.ENTP).title}. Сильные стороны: ${(mbtiInfo[mbti] || mbtiInfo.ENTP).strengths}. Подходящие сферы: ${(mbtiInfo[mbti] || mbtiInfo.ENTP).fields}.` : undefined}/>} 
    {view === 'career' && <Quiz title="Тест профориентации" subtitle="35 вопросов об интересах, ценностях и стиле работы. Ответы собираются в несколько карьерных треков." questions={careerQuestions} onDone={finishCareer} onSkip={() => setView(null)} result={career ? `Ваш ведущий ориентир: ${career}. Изучите программы в этой сфере, поговорите с практиками и соберите 2–3 проекта для портфолио.` : undefined}/>} 
    {view === 'profile' && account && <Modal onClose={() => setView(null)}><div className="mb-6 flex items-center gap-3"><BriefcaseBusiness className="h-6 w-6 text-emerald-400"/><div><h2 className="text-xl font-bold">Профиль и портфолио</h2><p className="text-sm text-zinc-400">{account.firstName} {account.lastName} · @{account.nickname}</p></div></div><div className="grid gap-3 sm:grid-cols-2">{(['experience','skills','achievements','volunteering','hobbies'] as const).map(key => <label key={key} className="text-sm text-zinc-300">{{experience:'Опыт',skills:'Навыки',achievements:'Достижения',volunteering:'Волонтёрство',hobbies:'Хобби'}[key]}<textarea value={portfolio[key]} onChange={e => setPortfolio({...portfolio, [key]: e.target.value})} className={`${fieldClass} mt-1 min-h-20`} /></label>)}</div><label className="mt-4 block rounded-xl border border-dashed border-zinc-700 p-4 text-sm text-zinc-300"><FileText className="mr-2 inline h-4 w-4"/>Добавить дипломы, сертификаты, грамоты или проекты<input multiple type="file" className="mt-2 block text-xs" onChange={e => setPortfolio({...portfolio, files: [...portfolio.files, ...Array.from(e.target.files || []).map(f => f.name)]})}/></label>{portfolio.files.length > 0 && <p className="mt-2 text-xs text-zinc-400">Файлы: {portfolio.files.join(', ')}</p>}<button onClick={makePdf} className="mt-5 w-full rounded-xl bg-zinc-100 py-3 text-sm font-semibold text-zinc-950">Сгенерировать и скачать CV (PDF)</button></Modal>}
  </>;
};

function Quiz({ title, subtitle, questions, onDone, onSkip, result }: { title: string; subtitle: string; questions: [string, string[]][]; onDone: (a: string[]) => void; onSkip: () => void; result?: string }) {
  const [answers, setAnswers] = useState<string[]>([]); const [done, setDone] = useState(Boolean(result)); const [step, setStep] = useState(0);
  const [question, options] = questions[step]; const isLast = step === questions.length - 1;
  if (done && result) return <Modal onClose={onSkip}><div className="mx-auto max-w-xl py-8"><CheckCircle2 className="mb-3 h-8 w-8 text-emerald-400"/><div className="text-xs font-mono uppercase tracking-widest text-emerald-400">Результат сохранён</div><h2 className="mt-2 text-3xl font-bold">Ваш результат</h2><p className="mt-4 leading-relaxed text-zinc-300">{result}</p><div className="mt-5 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 text-sm text-zinc-400">Используйте результат как ориентир для развития и выбора проектов, а не как ограничение для профессии.</div><button onClick={onSkip} className="mt-6 w-full rounded-xl bg-zinc-100 py-3 text-sm font-semibold text-zinc-950">Вернуться в кабинет</button></div></Modal>;
  return <Modal onClose={onSkip}><div className="mx-auto max-w-xl py-6"><div className="flex items-start justify-between gap-4"><div><div className="text-xs font-mono uppercase tracking-widest text-emerald-400">Вопрос {step + 1} из {questions.length}</div><h2 className="mt-2 text-2xl font-bold">{title}</h2><p className="mt-1 text-sm text-zinc-400">{subtitle}</p></div></div><div className="mt-6 h-1.5 overflow-hidden rounded-full bg-zinc-800"><div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${((step + 1) / questions.length) * 100}%` }}/></div><div className="mt-7 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5"><p className="text-lg font-semibold leading-relaxed text-zinc-100">{question}</p><div className="mt-6 grid gap-3">{options.map((option, index) => <button key={option} onClick={() => setAnswers(current => { const next = [...current]; next[step] = String(index); return next; })} className={`rounded-xl border p-4 text-left text-sm transition ${answers[step] === String(index) ? 'border-emerald-400 bg-emerald-950/40 text-white' : 'border-zinc-800 bg-zinc-900/50 text-zinc-300 hover:border-zinc-600'}`}><span className="mr-3 inline-flex h-5 w-5 items-center justify-center rounded-full border border-current text-[10px]">{answers[step] === String(index) ? '✓' : ''}</span>{option}</button>)}</div></div><div className="mt-6 flex justify-between"><button disabled={step === 0} onClick={() => setStep(step - 1)} className="rounded-xl px-4 py-2 text-sm text-zinc-400 hover:text-white disabled:opacity-30">Назад</button><button disabled={!answers[step]} onClick={() => isLast ? (onDone(answers), setDone(true)) : setStep(step + 1)} className="rounded-xl bg-zinc-100 px-5 py-2.5 text-sm font-semibold text-zinc-950 disabled:opacity-40">{isLast ? 'Посмотреть результат' : 'Дальше'}</button></div></div></Modal>;
}
