const escapeAttribute = value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/** Change existing public metadata, preserving executable scripts byte-for-byte. */
export function applyPublicSeo(html, { language, title, description, canonical, locale }) {
  const attribute = escapeAttribute;
  const meta = (source, selector, value) => source.replace(
    new RegExp(`(<meta\\s+(?:name|property)="${selector}"\\s+content=")[^"]*("[^>]*>)`, 'u'),
    (_, before, after) => `${before}${attribute(value)}${after}`,
  );
  let output = html.replace(/(<html\b[^>]*\blang=")[^"]*(")/u, `$1${language}$2`)
    .replace(/<title>[^<]*<\/title>/u, `<title>${attribute(title)}</title>`)
    .replace(/(<link\s+rel="canonical"\s+href=")[^"]*("[^>]*>)/u, (_, before, after) => `${before}${attribute(canonical)}${after}`);
  for (const key of ['description', 'og:description', 'twitter:description']) output = meta(output, key, description);
  for (const key of ['og:title', 'twitter:title']) output = meta(output, key, title);
  output = meta(output, 'og:url', canonical);
  output = meta(output, 'og:locale', locale);
  return output;
}
