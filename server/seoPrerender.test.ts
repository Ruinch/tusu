import assert from 'node:assert/strict';
import test from 'node:test';
import { injectPublicMarkup, loadPublicRenderer } from '../scripts/prerender-seo.mjs';

test('public prerender replaces only the root and remains idempotent', () => {
  const head = '<head><script>const untouched = "original";</script><title>TYSU</title></head>';
  const template = `<html>${head}<body><div id="root"></div><script type="module" src="/assets/app.js"></script></body></html>`;
  const markup = '<main><h1 id="youth-hero-title">Shared public content</h1></main>';
  const first = injectPublicMarkup(template, markup);
  const second = injectPublicMarkup(first, markup);
  assert.equal(first, second);
  assert.ok(first.includes(head));
  assert.ok(first.includes('<script type="module" src="/assets/app.js"></script>'));
  assert.equal(first.match(/id="youth-hero-title"/gu)?.length, 1);
  assert.throws(() => injectPublicMarkup('<div id="root">unreviewed private content</div>', markup), /empty build root/);
});

test('all public languages render real landing content without application state', async () => {
  const renderer = await loadPublicRenderer('seo-ssr-test');
  const expected: Record<string, string> = { ru: 'Поступай', kk: 'Жолыңды', en: 'Apply' };
  for (const language of renderer.SEO_LANGUAGES) {
    const html = renderer.renderPublicLanding({ language, heroImage: '/assets/tysu-campus-life-test.webp' });
    assert.ok(html.includes(expected[language]));
    assert.equal(html.match(/<h1\b/gu)?.length, 1);
    assert.ok(html.includes('id="youth-route-title"'));
    assert.ok(html.includes('id="youth-start-title"'));
    assert.ok(html.includes('href="#account"'));
    assert.ok(html.includes('<noscript>'));
    assert.ok(html.includes('/assets/tysu-campus-life-test.webp'));
    assert.doesNotMatch(html, /access_token|refresh_token|localStorage|tysu_account|type="password"|name="email"/u);
    assert.equal(renderer.getCanonicalUrl(language), `https://tysu.my/${language === 'ru' ? '' : `${language}/`}`);
  }
});
