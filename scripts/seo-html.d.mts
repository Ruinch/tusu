export type PublicSeoMetadata = { language: string; title: string; description: string; canonical: string; locale: string };
export function applyPublicSeo(html: string, metadata: PublicSeoMetadata): string;
