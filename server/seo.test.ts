import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { SEO_SITE_URL, SEO_BY_LANGUAGE, getCanonicalUrl, getStructuredData, getLanguageFromPath, localizedPath } from '../src/config/seo.ts';
import { applyPublicSeo } from '../scripts/seo-html.mjs';

const languages = ['ru', 'kk', 'en'] as const;
const expectedUrls = ['https://tysu.my/', 'https://tysu.my/kk/', 'https://tysu.my/en/'];
const sourceHtml = readFileSync('index.html', 'utf8');
const unescapeAttribute = (value: string) => value.replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>');
const attribute = (tag: string, key: string) => {
  const value = tag.match(new RegExp(`\\b${key}=(["'])(.*?)\\1`, 'iu'))?.[2];
  return value === undefined ? undefined : unescapeAttribute(value);
};
const tags = (html: string, tag: string) => [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>`, 'giu'))].map(match => match[0]);
const meta = (html: string, name: string) => attribute(tags(html, 'meta').find(tag => attribute(tag, 'name') === name || attribute(tag, 'property') === name) || '', 'content');
const canonical = (html: string) => attribute(tags(html, 'link').find(tag => attribute(tag, 'rel') === 'canonical') || '', 'href');
const alternates = (html: string) => Object.fromEntries(tags(html, 'link')
  .filter(tag => attribute(tag, 'rel') === 'alternate' && attribute(tag, 'hreflang'))
  .map(tag => [attribute(tag, 'hreflang'), attribute(tag, 'href')]));

function assertPublicHead(html: string, language: typeof languages[number]) {
  const copy = SEO_BY_LANGUAGE[language];
  assert.equal(attribute(tags(html, 'html')[0] || '', 'lang'), language);
  assert.equal(unescapeAttribute(html.match(/<title>([^<]*)<\/title>/u)?.[1] || ''), copy.title);
  assert.equal(meta(html, 'description'), copy.description);
  assert.equal(canonical(html), getCanonicalUrl(language));
  assert.equal(tags(html, 'link').filter(tag => attribute(tag, 'rel') === 'canonical').length, 1);
  assert.equal(meta(html, 'og:url'), getCanonicalUrl(language));
  assert.equal(meta(html, 'og:title'), copy.title);
  assert.equal(meta(html, 'og:description'), copy.description);
  assert.equal(meta(html, 'og:locale'), copy.locale);
  assert.equal(meta(html, 'twitter:title'), copy.title);
  assert.equal(meta(html, 'twitter:description'), copy.description);
  assert.equal(meta(html, 'og:image'), `${SEO_SITE_URL}/og.png`);
  assert.equal(meta(html, 'twitter:image'), `${SEO_SITE_URL}/og.png`);
  assert.doesNotMatch(meta(html, 'robots') || '', /noindex/iu);
  assert.deepEqual(alternates(html), {
    ru: expectedUrls[0], kk: expectedUrls[1], en: expectedUrls[2], 'x-default': expectedUrls[0],
  });
  assert.doesNotMatch(html, /https:\/\/tysu\.kz(?:\/|["'])/iu);
}

test('public canonical URLs and language helpers use the owner-selected domain', () => {
  assert.equal(SEO_SITE_URL, 'https://tysu.my');
  assert.deepEqual(languages.map(getCanonicalUrl), expectedUrls);
  assert.equal(getLanguageFromPath('/'), 'ru');
  assert.equal(getLanguageFromPath('/index.html'), 'ru');
  assert.equal(getLanguageFromPath('/kk/'), 'kk');
  assert.equal(getLanguageFromPath('/en/'), 'en');
  assert.equal(getLanguageFromPath('/unknown'), null);
  assert.equal(localizedPath('kk', '/en/'), '/kk/');
  assert.equal(localizedPath('ru', '/kk/'), '/');
  assert.equal(localizedPath('en', '/'), '/en/');
  assert.equal(localizedPath('ru', '/index.html'), '/');
  assert.equal(localizedPath('kk', '//external.invalid/'), '/kk/');
  assert.equal(localizedPath('en', 'https://external.invalid/'), '/en/');
});

test('source homepage metadata is consistent and locale metadata does not change inline scripts', () => {
  assertPublicHead(sourceHtml, 'ru');
  const scripts = (html: string) => [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/giu)].map(match => match[1]);
  for (const language of languages) {
    const html = applyPublicSeo(sourceHtml, { language, ...SEO_BY_LANGUAGE[language], canonical: getCanonicalUrl(language) });
    assertPublicHead(html, language);
    assert.deepEqual(scripts(html), scripts(sourceHtml), 'metadata localization must preserve CSP-hashed script content');
  }
});

test('public JSON-LD describes the real product without invented reviews, prices or operator identity', () => {
  const structured = getStructuredData();
  assert.equal(structured['@context'], 'https://schema.org');
  const graph = structured['@graph'];
  const website = graph.find(item => item['@type'] === 'WebSite');
  assert.ok(website);
  assert.equal(website.name, 'TYSU');
  assert.equal(website.url, expectedUrls[0]);
  assert.deepEqual(website.inLanguage, [...languages]);
  assert.ok(graph.every(item => ['WebSite', 'WebApplication'].includes(item['@type'])));
  assert.doesNotMatch(JSON.stringify(structured), /FAQPage|Review|aggregateRating|ratingValue|reviewCount|Offer|priceCurrency|legalName|streetAddress|EducationalOrganization|CollegeOrUniversity|SearchAction/u);
  const script = [...sourceHtml.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/giu)];
  assert.equal(script.length, 1, 'source HTML must expose the same public structured data');
  assert.deepEqual(JSON.parse(script[0][1]), structured);
});

test('sitemap lists the three real public locale URLs and excludes private workspace states', () => {
  const sitemap = readFileSync('public/sitemap.xml', 'utf8');
  assert.match(sitemap, /xmlns=["']http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9["']/u);
  const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/gu)].map(match => match[1]);
  assert.deepEqual([...locations].sort(), [...expectedUrls].sort());
  assert.equal(new Set(locations).size, locations.length);
  assert.ok(locations.every(url => !/[?#]/u.test(url)));
  assert.doesNotMatch(sitemap, /\/api\/|#account|#essay|tysu\.kz/u);
});

test('robots exposes the canonical sitemap and preserves the AI-training crawler restrictions', () => {
  const robots = readFileSync('public/robots.txt', 'utf8');
  assert.match(robots, /^Sitemap:\s*https:\/\/tysu\.my\/sitemap\.xml\s*$/imu);
  const groups: Array<{ agents: string[]; disallow: string[] }> = [];
  let group = { agents: [] as string[], disallow: [] as string[] };
  let hadDirective = false;
  for (const raw of robots.split(/\r?\n/u)) {
    const line = raw.replace(/#.*/u, '').trim();
    const [key, ...rest] = line.split(':');
    const value = rest.join(':').trim();
    if (key.toLowerCase() === 'user-agent') {
      if (hadDirective) { groups.push(group); group = { agents: [], disallow: [] }; hadDirective = false; }
      group.agents.push(value.toLowerCase());
    } else if (key.toLowerCase() === 'disallow') {
      group.disallow.push(value); hadDirective = true;
    } else if (key.toLowerCase() === 'allow') hadDirective = true;
  }
  if (group.agents.length) groups.push(group);
  for (const agent of ['gptbot', 'ccbot', 'google-extended', 'claudebot']) {
    assert.ok(groups.some(item => item.agents.includes(agent) && item.disallow.includes('/')), agent);
  }
  for (const group of groups.filter(item => item.agents.includes('*') || item.agents.includes('googlebot'))) {
    assert.equal(group.disallow.includes('/'), false, 'public homepage must stay crawlable');
  }
});

test('built locale pages contain matching public metadata and readable HTML without JavaScript', { skip: process.env.TYSU_TEST_BUILT_SEO !== 'true' }, () => {
  for (const language of languages) {
    const path = language === 'ru' ? 'dist/index.html' : `dist/${language}/index.html`;
    const html = readFileSync(path, 'utf8');
    assertPublicHead(html, language);
    assert.match(html, /<h1\b[^>]*>[\s\S]*?<\/h1>/iu);
    assert.match(html, /<p\b[^>]*>[\s\S]*?<\/p>/iu);
    assert.match(html, /<a\b[^>]*href=["']\/(?:kk\/|en\/|["'])/iu);
    assert.doesNotMatch(html, /auth-gate-title|IDENTITY_NAME_SHOULD_NOT_TRAVEL|Bearer\s/iu);
  }
});
