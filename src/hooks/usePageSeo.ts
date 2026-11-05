import { useEffect } from 'react';
import { useApp, isEducationRouteComplete } from '../context/AppContext';
import { useLanguage } from '../context/LanguageContext';
import { getCanonicalUrl, getStructuredData, SEO_BY_LANGUAGE, SEO_SITE_URL } from '../config/seo';
import { isPublicLanding } from '../utils/publicLanding';

/** Metadata never contains names, drafts, institutions selected by a person or account IDs. */
export function usePageSeo() {
  const { language } = useLanguage();
  const { workspacePage, currentStage, profile, isCampusExplorerOpen, isDiscoveryLabOpen } = useApp();
  const publicLanding = isPublicLanding({
    workspacePage, currentStage, isCampusExplorerOpen, isDiscoveryLabOpen,
    hasCompletedRoute: isEducationRouteComplete(profile),
  });
  useEffect(() => {
    const copy = SEO_BY_LANGUAGE[language];
    const title = publicLanding ? copy.title : copy.privateTitle;
    const description = publicLanding ? copy.description : copy.privateDescription;
    document.title = title;
    const meta = (selector: string, content: string) => document.querySelector<HTMLMetaElement>(selector)?.setAttribute('content', content);
    meta('meta[name="description"]', description);
    meta('meta[name="robots"]', publicLanding ? 'index, follow, max-image-preview:large' : 'noindex, nofollow, nosnippet');
    meta('meta[property="og:title"]', title);
    meta('meta[property="og:description"]', description);
    meta('meta[property="og:url"]', getCanonicalUrl(language));
    meta('meta[property="og:locale"]', copy.locale);
    meta('meta[property="og:image"]', `${SEO_SITE_URL}/og.png`);
    meta('meta[name="twitter:title"]', title);
    meta('meta[name="twitter:description"]', description);
    document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.setAttribute('href', getCanonicalUrl(language));
    const structured = document.getElementById('site-structured-data');
    if (structured) structured.textContent = publicLanding ? JSON.stringify(getStructuredData()) : '';
  }, [language, publicLanding]);
}
