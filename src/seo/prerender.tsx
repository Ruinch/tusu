/* oxlint-disable react/only-export-components -- Server-only render and metadata entry, never a Fast Refresh module. */
import { renderToStaticMarkup } from 'react-dom/server';
import { UserRound } from 'lucide-react';
import { PublicLanding } from '../components/landing/PublicLanding';
import { PUBLIC_LANDING_YEAR, type PublicLandingLanguage } from '../components/landing/publicLandingCopy';
import { messages } from '../i18n/messages';
import { getCanonicalUrl, SEO_LANGUAGES } from '../config/seo';

export { SEO_BY_LANGUAGE, getCanonicalUrl, SEO_SITE_URL, SEO_LANGUAGES, getStructuredData } from '../config/seo';

type RenderOptions = { language: PublicLandingLanguage; heroImage: string; targetYear?: number };

const PUBLIC_COPY = {
  ru: { skip: 'Перейти к содержанию', languages: 'Язык сайта', licences: 'Лицензии', javascript: 'Для личного плана, входа, анкет и других интерактивных функций нужен JavaScript. Общая информация о TYSU доступна на этой странице.' },
  kk: { skip: 'Негізгі мазмұнға өту', languages: 'Сайт тілі', licences: 'Лицензиялар', javascript: 'Жеке жоспар, аккаунтқа кіру, сауалнамалар және басқа интерактивті функциялар үшін JavaScript қажет. TYSU туралы жалпы ақпарат осы бетте қолжетімді.' },
  en: { skip: 'Skip to content', languages: 'Site language', licences: 'Licences', javascript: 'Your personal plan, sign-in, questionnaires and other interactive features require JavaScript. General information about TYSU is available on this page.' },
};

/** Public defaults only. This entry never imports the application state or storage. */
export function renderPublicLanding({ language, heroImage, targetYear = PUBLIC_LANDING_YEAR }: RenderOptions) {
  const catalog = messages[language];
  const copy = PUBLIC_COPY[language];
  const home = new URL(getCanonicalUrl(language)).pathname;
  return renderToStaticMarkup(
    <div className="punch-shell product-shell theme-light min-h-screen font-sans">
      <a className="skip-link" href="#main-content">{copy.skip}</a>
      <div className="punch-terminal min-h-screen flex flex-col">
        <header className="punch-header product-header sticky top-0 z-40 w-full border-b border-zinc-800/80 backdrop-blur-md">
          <div className="product-header__inner max-w-7xl mx-auto min-h-[4rem] px-3 py-1 sm:min-h-[4.25rem] sm:px-6 sm:py-0 lg:px-8 flex items-center justify-between gap-2">
            <a href={home} aria-label="TYSU" className="group flex min-h-11 shrink-0 items-center gap-2 sm:gap-3">
              <div className="brand-lockup h-11 w-11 sm:h-12 sm:w-12"><img src="/brand/tysu-mark-transparent.png" alt="" aria-hidden="true" width="48" height="48" className="brand-lockup__image" /></div>
              <span className="brand-lockup__copy"><strong>TYSU</strong></span>
            </a>
            <nav className="flex items-center gap-2" aria-label={copy.languages}>
              {SEO_LANGUAGES.map(locale => <a key={locale} href={getCanonicalUrl(locale)} hrefLang={locale} lang={locale} aria-current={locale === language ? 'page' : undefined} className="product-header__control inline-flex min-h-11 items-center justify-center rounded-xl px-3 text-xs font-medium">{locale.toUpperCase()}</a>)}
              <a href="#account" className="product-header__control flex h-11 items-center justify-center gap-2 rounded-xl px-3 text-xs font-medium"><UserRound className="h-4 w-4" aria-hidden="true" /><span>{catalog.account}</span></a>
            </nav>
          </div>
        </header>
        <main id="main-content" tabIndex={-1} className="flex-1 w-full flex flex-col outline-none">
          <div className="stage-experience stage-experience--dashboard" data-experience="dashboard"><div className="stage-experience__content"><div className="stage-experience__scene">
            <PublicLanding language={language} heroImage={heroImage} targetYear={targetYear} />
          </div></div></div>
          <noscript><p id="account" className="mx-auto mb-8 max-w-3xl rounded-xl border border-zinc-700 px-5 py-4 text-sm leading-relaxed">{copy.javascript}</p></noscript>
        </main>
        <footer className="punch-footer w-full mt-auto bg-[#09090b] border-t border-zinc-800/80 py-5 px-4 sm:px-6 sm:py-6">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 text-xs text-zinc-400">
            <div className="flex flex-wrap items-center justify-center gap-3 text-center sm:justify-start sm:text-left"><span className="font-semibold text-zinc-300">TYSU</span><span aria-hidden="true">·</span><span>{catalog.footerTagline}</span></div>
            <div className="flex flex-wrap items-center justify-center gap-4"><a href="/THIRD_PARTY_NOTICES.md" className="inline-flex min-h-11 items-center underline underline-offset-4">{copy.licences}</a><a href="https://t.me/Chach_ruina" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center">{catalog.support}</a></div>
          </div>
        </footer>
      </div>
    </div>,
  );
}
