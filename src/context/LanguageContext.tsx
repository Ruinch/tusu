import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';

export type AppLanguage = 'ru' | 'kk' | 'en';
type Dictionary = Record<string, string>;

const dictionaries: Record<AppLanguage, Dictionary> = {
  ru: {
    language: 'Язык', step: 'Шаг', russian: 'Русский', kazakh: 'Қазақша', english: 'English',
    login: 'Вход', profile: 'Профиль', diagnostics: 'Диагностика', recommendations: 'Рекомендации', comparison: 'Сравнение', roadmap: 'Roadmap', nextStep: 'Следующий шаг',
    service: 'О сервисе', form: 'Анкета', audit: 'Аудит', universities: 'Вузы', matrix: 'Матрица', plan: 'План', focus: 'Фокус',
    essayAdvisor: 'Советник по эссе', calendar: 'Календарь', startOver: 'Начать заново', account: 'Кабинет', progress: 'Прогресс',
    buildRoute: 'Построить маршрут', routeLead: 'Перестань гуглить,', routeAccent: 'начни действовать', routeDescription: 'Твой понятный маршрут поступления в одном месте',
    profileTitle: 'Параметры абитуриента и академические цели', profileDescription: 'Изменение каждого параметра напрямую влияет на матрицу соответствия и пошаговый роадмап.',
    whereApply: 'Где вы планируете поступать?', kazakhstan: 'Казахстан', abroad: 'Зарубеж', both: 'Казахстан + зарубеж',
    financial: 'Финансовые рамки и география', budget: 'Комфортный бюджет на обучение в год:', countries: 'Приоритетные страны:',
    back: 'Назад', continue: 'Продолжить', compare: 'Сравнить', details: 'Детали', selected: 'Выбрано', all: 'Все', allRegions: 'Все регионы',
    recommendedPrograms: 'Рекомендованные университеты и программы', recommendedDescription: 'Каждая программа сопоставлена с вашим GPA, экзаменами и условиями финансирования.',
    personalRoadmap: 'Пошаговый график поступления', roadmapDescription: 'План подготовки: экзамены, документы, дедлайны стипендий и визы.',
    currentStatus: 'Текущий статус и сроки', applicantName: 'Имя абитуриента', currentGrade: 'Текущий класс / Статус', startYear: 'Год начала учебы в вузе',
    scopeDescription: 'Этот выбор разделяет логику: Казахстан использует ЕНТ и конкурс грантов, а зарубежные заявки — язык, академический профиль и правила конкретного вуза.',
    scopeKz: 'ЕНТ, группы программ, государственный грант, контракт и внутренние экзамены вузов', scopeAbroad: 'IELTS / TOEFL, SAT только при необходимости, документы, виза и правила каждой страны', scopeBoth: 'Два независимых набора задач: ЕНТ для РК и международная заявка для выбранных стран',
    entTitle: 'Выберите комбинацию профильных предметов ЕНТ', entDescription: 'Подаваться можно только на группы программ с той же комбинацией, что указана в сертификате ЕНТ',
    academic: 'Академическая успеваемость и экзамены', subjects: 'Приоритетные специальности', multiSelect: 'Мультивыбор', notTaken: 'Не сдан', optional: 'необязательно',
    grade9: '9 класс (ранняя подготовка)', grade10: '10 класс (активный трек)', grade11: '11 класс (выпускной)', graduate: 'Выпускник школы', gapYear: 'Gap Year (повторное поступление)', autumn: 'Осень',
  },
  kk: {
    language: 'Тіл', step: 'Қадам', russian: 'Орысша', kazakh: 'Қазақша', english: 'English',
    login: 'Кіру', profile: 'Профиль', diagnostics: 'Диагностика', recommendations: 'Ұсынымдар', comparison: 'Салыстыру', roadmap: 'Жоспар', nextStep: 'Келесі қадам',
    service: 'Сервис туралы', form: 'Сауалнама', audit: 'Талдау', universities: 'Университеттер', matrix: 'Матрица', plan: 'Жоспар', focus: 'Фокус',
    essayAdvisor: 'Эссе кеңесшісі', calendar: 'Күнтізбе', startOver: 'Қайта бастау', account: 'Кабинет', progress: 'Прогресс',
    buildRoute: 'Маршрут құру', routeLead: 'Іздеуді тоқтат,', routeAccent: 'әрекет ет', routeDescription: 'Оқуға түсу жолыңыз бір жерде',
    profileTitle: 'Талапкер параметрлері және академиялық мақсаттар', profileDescription: 'Әр параметр сәйкестік матрицасына және жеке жол картасына әсер етеді.',
    whereApply: 'Қайда оқуға түсуді жоспарлайсыз?', kazakhstan: 'Қазақстан', abroad: 'Шетел', both: 'Қазақстан + шетел',
    financial: 'Қаржылық шеңбер және география', budget: 'Жылдық оқу бюджеті:', countries: 'Басым елдер:',
    back: 'Артқа', continue: 'Жалғастыру', compare: 'Салыстыру', details: 'Толығырақ', selected: 'Таңдалды', all: 'Барлығы', allRegions: 'Барлық өңірлер',
    recommendedPrograms: 'Ұсынылған университеттер мен бағдарламалар', recommendedDescription: 'Әр бағдарлама GPA, емтихандар және қаржыландыру шарттарымен салыстырылды.',
    personalRoadmap: 'Оқуға түсу кестесі', roadmapDescription: 'Дайындық жоспары: емтихандар, құжаттар, грант мерзімдері және виза.',
    currentStatus: 'Қазіргі мәртебе және мерзімдер', applicantName: 'Талапкердің аты', currentGrade: 'Қазіргі сынып / Мәртебе', startYear: 'Университеттегі оқу басталатын жыл',
    scopeDescription: 'Бұл таңдау логиканы бөледі: Қазақстанда ЕНТ мен грант конкурсы, ал шетелде тіл, академиялық профиль және нақты университет ережелері қолданылады.',
    scopeKz: 'ЕНТ, бағдарламалар топтары, мемлекеттік грант, келісімшарт және университет ішкі емтихандары', scopeAbroad: 'IELTS / TOEFL, қажет болса SAT, құжаттар, виза және әр елдің талаптары', scopeBoth: 'Екі бөлек міндеттер жинағы: Қазақстанға ЕНТ және таңдалған елдерге халықаралық өтінім',
    entTitle: 'ЕНТ бейіндік пәндерінің комбинациясын таңдаңыз', entDescription: 'Сертификаттағы комбинацияға сәйкес келетін бағдарлама топтарына ғана өтініш бере аласыз',
    academic: 'Академиялық үлгерім және емтихандар', subjects: 'Басым мамандықтар', multiSelect: 'Бірнеше таңдау', notTaken: 'Тапсырылмаған', optional: 'міндетті емес',
    grade9: '9-сынып (ерте дайындық)', grade10: '10-сынып (белсенді бағыт)', grade11: '11-сынып (бітіруші)', graduate: 'Мектеп түлегі', gapYear: 'Gap Year (қайта түсу)', autumn: 'Күз',
  },
  en: {
    language: 'Language', step: 'Step', russian: 'Русский', kazakh: 'Қазақша', english: 'English',
    login: 'Welcome', profile: 'Profile', diagnostics: 'Diagnostics', recommendations: 'Recommendations', comparison: 'Compare', roadmap: 'Roadmap', nextStep: 'Next step',
    service: 'About', form: 'Form', audit: 'Audit', universities: 'Universities', matrix: 'Matrix', plan: 'Plan', focus: 'Focus',
    essayAdvisor: 'Essay advisor', calendar: 'Calendar', startOver: 'Start over', account: 'Account', progress: 'Progress',
    buildRoute: 'Build my route', routeLead: 'Stop googling,', routeAccent: 'start acting', routeDescription: 'Your clear admission route in one place',
    profileTitle: 'Applicant profile and academic goals', profileDescription: 'Every parameter directly affects your fit matrix and admission roadmap.',
    whereApply: 'Where are you planning to apply?', kazakhstan: 'Kazakhstan', abroad: 'Abroad', both: 'Kazakhstan + abroad',
    financial: 'Financial framework and geography', budget: 'Comfortable annual tuition budget:', countries: 'Priority countries:',
    back: 'Back', continue: 'Continue', compare: 'Compare', details: 'Details', selected: 'Selected', all: 'All', allRegions: 'All regions',
    recommendedPrograms: 'Recommended universities and programmes', recommendedDescription: 'Each programme is matched against your GPA, exams and funding conditions.',
    personalRoadmap: 'Step-by-step admission timeline', roadmapDescription: 'Preparation plan: exams, documents, scholarship deadlines and visas.',
    currentStatus: 'Current status and timeline', applicantName: 'Applicant name', currentGrade: 'Current grade / status', startYear: 'University start year',
    scopeDescription: 'This choice separates the logic: Kazakhstan uses the UNT and state-grant competition, while international applications rely on language, academic profile and each university’s rules.',
    scopeKz: 'UNT, programme groups, state grants, tuition and internal university exams', scopeAbroad: 'IELTS / TOEFL, SAT only when needed, documents, visa and country-specific requirements', scopeBoth: 'Two independent task sets: UNT for Kazakhstan and international applications for selected countries',
    entTitle: 'Choose your UNT subject combination', entDescription: 'You can apply only to programme groups matching the combination shown on your UNT certificate',
    academic: 'Academic performance and exams', subjects: 'Priority study fields', multiSelect: 'Multiple choice', notTaken: 'Not taken', optional: 'optional',
    grade9: 'Grade 9 (early preparation)', grade10: 'Grade 10 (active track)', grade11: 'Grade 11 (graduating)', graduate: 'School graduate', gapYear: 'Gap year (reapplying)', autumn: 'Autumn',
  },
};

type LanguageContextValue = { language: AppLanguage; setLanguage: (language: AppLanguage) => void; t: (key: keyof typeof dictionaries.ru) => string };
const LanguageContext = createContext<LanguageContextValue | null>(null);
const STORAGE_KEY = 'tysu_language_v1';
const TRANSLATION_CACHE_KEY = 'tysu_block_translations_v1';
type TranslationCache = Partial<Record<AppLanguage, Record<string, string>>>;
type TextTranslation = { source: string; language: AppLanguage };
type AttributeTranslation = { source: string; language: AppLanguage };

const textTranslations = new WeakMap<Text, TextTranslation>();
const attributeTranslations = new WeakMap<Element, Record<string, AttributeTranslation>>();
const BLOCKED_TRANSLATION_SELECTOR = '[data-no-auto-translate], script, style, svg, code, pre, [contenteditable="true"]';

const readTranslationCache = (): TranslationCache => {
  try { return JSON.parse(localStorage.getItem(TRANSLATION_CACHE_KEY) || '{}') as TranslationCache; }
  catch { return {}; }
};

export const LanguageProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [language, setLanguage] = useState<AppLanguage>(() => (localStorage.getItem(STORAGE_KEY) as AppLanguage) || 'ru');
  const pageTranslationRun = useRef(0);
  useEffect(() => { localStorage.setItem(STORAGE_KEY, language); document.documentElement.lang = language === 'kk' ? 'kk' : language; }, [language]);
  useEffect(() => {
    const run = ++pageTranslationRun.current;
    const restoreOriginal = () => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let current: Node | null;
      while ((current = walker.nextNode())) {
        const saved = textTranslations.get(current as Text);
        if (saved) (current as Text).data = saved.source;
      }
      document.querySelectorAll<HTMLElement>('[data-tysu-translated-attributes]').forEach(element => {
        const saved = attributeTranslations.get(element);
        Object.entries(saved || {}).forEach(([attribute, value]) => element.setAttribute(attribute, value.source));
      });
    };
    if (language === 'ru') { restoreOriginal(); return; }

    const requestTranslations = async (items: { value: string; apply: (translated: string) => void }[]) => {
      try {
        const response = await fetch('/api/translate', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ language, texts: items.map(item => item.value) }),
        });
        const data = await response.json() as { translations?: string[] };
        if (run !== pageTranslationRun.current || !response.ok || !Array.isArray(data.translations)) return;
        items.forEach((item, index) => {
          const translated = data.translations?.[index];
          if (typeof translated === 'string' && translated.trim()) item.apply(translated);
        });
      } catch { /* The original interface remains usable if translation is unavailable. */ }
    };
    const collectAndTranslate = () => {
      if (run !== pageTranslationRun.current) return;
      const items: { value: string; apply: (translated: string) => void }[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const text = node.textContent?.trim() || '';
          const parent = node.parentElement;
          if (!text || !parent || parent.closest(BLOCKED_TRANSLATION_SELECTOR)) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        },
      });
      let current: Node | null;
      while ((current = walker.nextNode())) {
        const node = current as Text;
        const previous = textTranslations.get(node);
        const source = previous?.source || node.data;
        if (previous?.language === language && node.data !== source) continue;
        items.push({
          value: source,
          apply: translated => { node.data = translated; textTranslations.set(node, { source, language }); },
        });
      }
      document.querySelectorAll<HTMLElement>('[placeholder], [title], [aria-label]').forEach(element => {
        if (element.closest(BLOCKED_TRANSLATION_SELECTOR)) return;
        (['placeholder', 'title', 'aria-label'] as const).forEach(attribute => {
          const value = element.getAttribute(attribute);
          if (!value?.trim()) return;
          const existing = attributeTranslations.get(element)?.[attribute];
          const source = existing?.source || value;
          if (existing?.language === language && value !== source) return;
          items.push({
            value: source,
            apply: translated => {
              element.setAttribute(attribute, translated);
              element.dataset.tysuTranslatedAttributes = 'true';
              attributeTranslations.set(element, { ...(attributeTranslations.get(element) || {}), [attribute]: { source, language } });
            },
          });
        });
      });
      for (let index = 0; index < items.length; index += 80) void requestTranslations(items.slice(index, index + 80));
    };
    const observer = new MutationObserver(() => window.setTimeout(collectAndTranslate, 0));
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label'] });
    collectAndTranslate();
    return () => observer.disconnect();
  }, [language]);
  const value = useMemo(() => ({ language, setLanguage, t: (key: keyof typeof dictionaries.ru) => dictionaries[language][key] || dictionaries.ru[key] }), [language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used inside LanguageProvider');
  return context;
};

/** Translates complete semantic strings (report paragraphs, recommendations, lists),
 * never individual DOM words. The original Russian remains visible while the request runs. */
export const useTranslatedBlocks = (blocks: readonly string[]) => {
  const { language } = useLanguage();
  const [cache, setCache] = useState<TranslationCache>(readTranslationCache);
  const sourceKey = blocks.join('\u0001');
  const sourceBlocks = sourceKey ? sourceKey.split('\u0001') : [];

  useEffect(() => {
    if (language === 'ru') return;
    const blocksToTranslate = sourceKey ? sourceKey.split('\u0001') : [];
    const missing = blocksToTranslate.filter(block => block.trim() && !cache[language]?.[block]);
    if (!missing.length) return;
    let cancelled = false;
    const translate = async () => {
      try {
        const response = await fetch('/api/translate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ language, texts: missing }) });
        const data = await response.json() as { translations?: string[] };
        if (cancelled || !response.ok || !Array.isArray(data.translations)) return;
        setCache(current => {
          const nextLanguageCache = { ...(current[language] || {}) };
          missing.forEach((source, index) => { if (data.translations?.[index]) nextLanguageCache[source] = data.translations[index]; });
          const next = { ...current, [language]: nextLanguageCache };
          localStorage.setItem(TRANSLATION_CACHE_KEY, JSON.stringify(next));
          return next;
        });
      } catch { /* Static UI stays usable when optional translation is unavailable. */ }
    };
    void translate();
    return () => { cancelled = true; };
  }, [cache, language, sourceKey]);

  const translatedBlocks = sourceBlocks.map(block => language === 'ru' ? block : cache[language]?.[block] || block);
  const isTranslating = language !== 'ru' && sourceBlocks.some(block => block.trim() && !cache[language]?.[block]);
  return { blocks: translatedBlocks, isTranslating };
};
