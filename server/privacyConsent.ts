export type PrivacyConsentEnvironment = Readonly<Record<string, string | undefined>>;

const RESPONSE_HEADERS = {
  'Cache-Control': 'private, no-store, max-age=0, must-revalidate',
  'CDN-Cache-Control': 'no-store',
  'Vercel-CDN-Cache-Control': 'no-store',
  'Content-Type': 'application/json; charset=utf-8',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow, noarchive, nosnippet',
} as const;

function jsonResponse(
  status: number,
  body: Record<string, unknown>,
  extraHeaders: Record<string, string> = {},
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...RESPONSE_HEADERS, ...extraHeaders },
  });
}

function parsedOrigin(value: string) {
  try {
    return new URL(value).origin;
  } catch {
    return '';
  }
}

function isCrossOriginBrowserRequest(request: Request) {
  const requestOrigin = new URL(request.url).origin;
  const origin = request.headers.get('origin');
  const referer = request.headers.get('referer');

  if (origin && parsedOrigin(origin) !== requestOrigin) return true;
  if (referer && parsedOrigin(referer) !== requestOrigin) return true;
  return request.headers.get('sec-fetch-site')?.toLowerCase() === 'cross-site';
}

function readIdentity(environment: PrivacyConsentEnvironment) {
  // The VITE fallbacks keep one deployment backwards-compatible while the
  // Vercel variables are renamed. No client module references those old names.
  const name = (environment.TYSU_OPERATOR_NAME ?? environment.VITE_TYSU_OPERATOR_NAME)?.trim() ?? '';
  const id = (environment.TYSU_OPERATOR_ID ?? environment.VITE_TYSU_OPERATOR_ID)?.trim() ?? '';
  const hasControlCharacter = Array.from(name).some(character => {
    const codePoint = character.codePointAt(0) ?? 0;
    return codePoint <= 31 || codePoint === 127;
  });
  const safeName = name.length >= 2
    && name.length <= 200
    && !hasControlCharacter;
  const safeId = /^\d{12}$/u.test(id);

  return safeName && safeId ? { name, id } : null;
}

export function handlePrivacyConsentRequest(
  request: Request,
  environment: PrivacyConsentEnvironment,
) {
  if (request.method !== 'POST') {
    return jsonResponse(405, { code: 'method_not_allowed' }, { Allow: 'POST' });
  }

  if (isCrossOriginBrowserRequest(request)) {
    return jsonResponse(403, { code: 'forbidden' });
  }

  const operator = readIdentity(environment);
  if (!operator) {
    return jsonResponse(503, {
      code: 'service_not_configured',
      retryable: false,
    });
  }

  return jsonResponse(200, { version: 1, operator });
}
