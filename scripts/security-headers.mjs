import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function securityHeadersForHtml(html) {
  // HTML parsing normalizes CRLF/CR to LF before inline-script hash matching.
  const normalized = html.replace(/\r\n?/g, '\n');
  const inlineScripts = [...normalized.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)]
    .filter(([, attributes, body]) => !/\bsrc\s*=/i.test(attributes) && body.trim())
    .map(([, , body]) => `'sha256-${createHash('sha256').update(body).digest('base64')}'`);
  const policy = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "frame-src 'none'",
    "form-action 'self'",
    `script-src 'self' ${[...new Set(inlineScripts)].join(' ')}`.trim(),
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    "img-src 'self' data: blob: https:",
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
    "media-src 'self' data: blob:",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    'upgrade-insecure-requests',
  ].join('; ');
  return {
    'Content-Security-Policy': policy,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'X-Frame-Options': 'DENY',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()',
    'Strict-Transport-Security': 'max-age=31536000',
    'X-DNS-Prefetch-Control': 'off',
  };
}

async function main() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const args = process.argv.slice(2);
  if ((!args.includes('--write') && !args.includes('--check')) || args.some(arg => !['--write', '--check', '--dist'].includes(arg)) || (args.includes('--write') && args.includes('--check'))) {
    throw new Error('Usage: node scripts/security-headers.mjs --write | --check [--dist]');
  }
  const html = await readFile(path.join(root, args.includes('--dist') ? 'dist/index.html' : 'index.html'), 'utf8');
  const headers = Object.entries(securityHeadersForHtml(html)).map(([key, value]) => ({ key, value }));
  const configPath = path.join(root, 'vercel.json');
  const config = JSON.parse(await readFile(configPath, 'utf8'));
  const expected = [{ source: '/(.*)', headers }];
  if (args.includes('--write')) {
    config.headers = expected;
    await writeFile(configPath, JSON.stringify(config, null, 2) + '\n');
    console.log('Updated production security headers and inline-script hashes; rewrite/function/cron configuration preserved.');
  } else if (JSON.stringify(config.headers) !== JSON.stringify(expected)) {
    throw new Error('Production security headers are stale. Run node scripts/security-headers.mjs --write after reviewing inline scripts.');
  } else {
    console.log(`Security headers match ${args.includes('--dist') ? 'built' : 'source'} HTML, including inline-script hashes.`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
