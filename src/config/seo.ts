export const SEO_SITE_URL = 'https://tysu.my';
export const SEO_LANGUAGES = ['ru', 'kk', 'en'] as const;
export type SeoLanguage = (typeof SEO_LANGUAGES)[number];

export const SEO_BY_LANGUAGE = {
  ru: {
    title: 'TYSU - поступление в вузы и колледжи Казахстана',
    description: 'Выбери профессию, сравни вузы и колледжи Казахстана и зарубежья. TYSU помогает учесть ЕНТ, экзамены, бюджет и собрать персональный план поступления.',
    locale: 'ru_RU',
    privateTitle: 'Личное пространство | TYSU',
    privateDescription: 'Ваш профиль, портфолио и план поступления в TYSU. Для доступа к личным данным требуется вход.',
  },
  kk: {
    title: 'TYSU - Қазақстан университеттері мен колледждеріне түсу',
    description: 'Мамандық таңда, Қазақстан мен шетелдегі университеттерді және колледждерді салыстыр. ҰБТ, емтихандар мен бюджетті ескеріп, оқуға түсу жоспарын құр.',
    locale: 'kk_KZ',
    privateTitle: 'Жеке кеңістік | TYSU',
    privateDescription: 'TYSU профиліңіз, портфолиоңыз және оқуға түсу жоспарыңыз. Жеке деректерге қол жеткізу үшін аккаунтқа кіріңіз.',
  },
  en: {
    title: 'TYSU - University and college admission in Kazakhstan',
    description: 'Explore careers, compare universities and colleges in Kazakhstan and abroad, and build an admission plan around your exams, interests and budget.',
    locale: 'en_GB',
    privateTitle: 'Personal workspace | TYSU',
    privateDescription: 'Your TYSU profile, portfolio and admission plan. Sign in to access your personal data.',
  },
} as const;

export function getCanonicalUrl(language: SeoLanguage) {
  return `${SEO_SITE_URL}${language === 'ru' ? '/' : `/${language}/`}`;
}

/** Explicit public URLs win over a device preference, for visitors and crawlers alike. */
export function getLanguageFromPath(pathname: string): SeoLanguage | null {
  if (pathname === '/' || pathname === '/index.html') return 'ru';
  if (/^\/kk(?:\/|$)/u.test(pathname)) return 'kk';
  if (/^\/en(?:\/|$)/u.test(pathname)) return 'en';
  return null;
}

export function localizedPath(language: SeoLanguage, pathname = '/') {
  const safePath = pathname.startsWith('/') && !pathname.startsWith('//') ? pathname : '/';
  const withoutLocale = safePath.replace(/^\/(?:kk|en)(?=\/|$)/u, '') || '/';
  const suffix = withoutLocale === '/index.html' ? '/' : withoutLocale;
  return language === 'ru' ? suffix : `/${language}${suffix === '/' ? '/' : suffix}`;
}

/** Public product identity only: no invented company, ratings, prices or search endpoint. */
export function getStructuredData() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite', '@id': `${SEO_SITE_URL}/#website`,
        name: 'TYSU', url: `${SEO_SITE_URL}/`, inLanguage: [...SEO_LANGUAGES],
      },
      {
        '@type': 'WebApplication', '@id': `${SEO_SITE_URL}/#application`,
        name: 'TYSU', url: `${SEO_SITE_URL}/`, applicationCategory: 'EducationalApplication',
        operatingSystem: 'Web', inLanguage: [...SEO_LANGUAGES],
        image: `${SEO_SITE_URL}/og.png`, isPartOf: { '@id': `${SEO_SITE_URL}/#website` },
      },
    ],
  };
}
