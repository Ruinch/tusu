import { readFile, writeFile, mkdir, realpath, lstat, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import { applyPublicSeo } from './seo-html.mjs';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicStart = '<!--tysu-public-start-->';
const publicEnd = '<!--tysu-public-end-->';

export function injectPublicMarkup(html, markup) {
  if (typeof markup !== 'string' || !markup.includes('id="youth-hero-title"')) throw new Error('Public landing markup is missing');
  if (html.includes(publicStart) && html.includes(publicEnd)) {
    const start = html.indexOf(publicStart);
    const end = html.indexOf(publicEnd, start);
    return `${html.slice(0, start)}${publicStart}${markup}${html.slice(end)}`;
  }
  const emptyRoot = /<div\b(?=[^>]*\bid=["']root["'])[^>]*>\s*<\/div>/u;
  if (!emptyRoot.test(html)) throw new Error('Expected an empty build root or an existing public prerender');
  return html.replace(emptyRoot, () => `<div id="root">${publicStart}${markup}${publicEnd}</div>`);
}

async function safeDirectory(relativePath) {
  const directory = path.resolve(projectRoot, relativePath);
  if (!directory.startsWith(`${projectRoot}${path.sep}`)) throw new Error('Output path escapes the workspace');
  await mkdir(directory, { recursive: true });
  if ((await lstat(directory)).isSymbolicLink()) throw new Error('Output directory must not be a symbolic link');
  const [resolvedRoot, resolvedDirectory] = await Promise.all([realpath(projectRoot), realpath(directory)]);
  if (!resolvedDirectory.startsWith(`${resolvedRoot}${path.sep}`)) throw new Error('Resolved output path escapes the workspace');
  return directory;
}

export async function loadPublicRenderer(cacheName = 'seo-ssr') {
  if (!/^seo-ssr(?:-test)?$/u.test(cacheName)) throw new Error('Invalid SSR cache name');
  // Vite empties only this verified, dedicated cache directory.
  const outDir = await safeDirectory(`node_modules/.cache/${cacheName}`);
  await build({
    root: projectRoot, configFile: false, envDir: false, publicDir: false,
    plugins: [react()], logLevel: 'warn',
    build: {
      ssr: path.join(projectRoot, 'src/seo/prerender.tsx'),
      outDir, emptyOutDir: true, minify: false,
      rollupOptions: { output: { entryFileNames: 'prerender.mjs' } },
    },
  });
  return import(`${pathToFileURL(path.join(outDir, 'prerender.mjs')).href}?build=${Date.now()}`);
}

function heroFromManifest(manifest) {
  const entry = Object.entries(manifest).find(([key]) => key.replaceAll('\\', '/').endsWith('/tysu-campus-life.webp'))?.[1];
  const file = entry?.file;
  if (typeof file !== 'string' || !/^assets\/tysu-campus-life-[a-zA-Z\d_-]+\.webp$/u.test(file)) throw new Error('Built hero image was not found in the Vite manifest');
  return file;
}

function executableScripts(html) {
  return html.match(/<script\b[^>]*>[\s\S]*?<\/script>/gu) ?? [];
}

export async function prerenderPublicPages() {
  const dist = await safeDirectory('dist');
  const [template, manifest] = await Promise.all([
    readFile(path.join(dist, 'index.html'), 'utf8'),
    readFile(path.join(dist, '.vite/manifest.json'), 'utf8').then(JSON.parse),
  ]);
  const heroFile = heroFromManifest(manifest);
  await stat(path.join(dist, heroFile));
  const renderer = await loadPublicRenderer();
  const scripts = executableScripts(template);
  for (const language of renderer.SEO_LANGUAGES) {
    const copy = renderer.SEO_BY_LANGUAGE[language];
    const markup = renderer.renderPublicLanding({ language, heroImage: `/${heroFile}` });
    const html = applyPublicSeo(injectPublicMarkup(template, markup), {
      language, title: copy.title, description: copy.description,
      canonical: renderer.getCanonicalUrl(language), locale: copy.locale,
    });
    if (JSON.stringify(executableScripts(html)) !== JSON.stringify(scripts)) throw new Error('Prerender changed a script in the build template');
    const directory = language === 'ru' ? dist : await safeDirectory(`dist/${language}`);
    await writeFile(path.join(directory, 'index.html'), html, 'utf8');
  }
  console.log(`Prerendered ${renderer.SEO_LANGUAGES.length} public language pages using the shared landing component.`);
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  prerenderPublicPages().catch(error => { console.error(error.message); process.exitCode = 1; });
}
