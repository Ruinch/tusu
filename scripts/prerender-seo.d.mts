type PublicLanguage = 'ru' | 'kk' | 'en';
type PublicRenderer = Pick<typeof import('../src/config/seo.ts'), 'SEO_BY_LANGUAGE' | 'getCanonicalUrl' | 'SEO_SITE_URL' | 'SEO_LANGUAGES' | 'getStructuredData'> & {
  renderPublicLanding(options: { language: PublicLanguage; heroImage: string; targetYear?: number }): string;
};

export function injectPublicMarkup(html: string, markup: string): string;
export function loadPublicRenderer(cacheName?: 'seo-ssr' | 'seo-ssr-test'): Promise<PublicRenderer>;
export function prerenderPublicPages(): Promise<void>;
