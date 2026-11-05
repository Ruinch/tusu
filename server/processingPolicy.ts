export type ProcessingEnvironment = Readonly<Record<string, string | undefined>>;

// An operator attestation after provider-account/contract review, not a provider
// setting, DPA signature or a promise of zero data retention.
export function isAIProcessingAllowed(environment: ProcessingEnvironment) {
  const production = [environment.NODE_ENV, environment.VERCEL_ENV]
    .some(value => value?.trim().toLowerCase() === 'production');
  return !production || environment.TYSU_AI_NO_TRAINING_CONFIRMED?.trim().toLowerCase() === 'true';
}

export function isCrossOriginRequest(request: Request) {
  const ownOrigin = new URL(request.url).origin;
  for (const header of ['origin', 'referer']) {
    const value = request.headers.get(header);
    if (!value) continue;
    try {
      if (new URL(value).origin !== ownOrigin) return true;
    } catch {
      return true;
    }
  }
  // Same-site includes sibling subdomains, which are not the API's own origin.
  const site = request.headers.get('sec-fetch-site')?.trim().toLowerCase();
  return site === 'cross-site' || site === 'same-site';
}

export class RequestBodyTooLarge extends Error {
  constructor() { super('Request body exceeds the allowed byte limit'); }
}

export async function readBoundedRequestBody(request: Request, maximumBytes: number) {
  if (!request.body) return '';
  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0;
  let result = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) return result + decoder.decode();
      bytes += value.byteLength;
      if (bytes > maximumBytes) {
        await reader.cancel().catch(() => undefined);
        throw new RequestBodyTooLarge();
      }
      result += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}
