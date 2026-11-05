import { readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// Offline: reads the lockfile and installed package notices, never executes package code.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const lock = JSON.parse(await readFile(path.join(root, 'package-lock.json'), 'utf8'));
const args = new Set(process.argv.slice(2));
if (args.size !== 1 || (!args.has('--write') && !args.has('--check'))) {
  console.error('Usage: node scripts/audit-licenses.mjs --write | --check');
  process.exit(1);
}

const runtime = Object.entries(lock.packages)
  .filter(([location, entry]) => location && !entry.dev && !entry.link)
  .sort(([a], [b]) => a.localeCompare(b, 'en'));
const packages = [];
const problems = [];

for (const [location, entry] of runtime) {
  const directory = path.resolve(root, location);
  if (!directory.startsWith(root + path.sep)) throw new Error('Unexpected package path');
  try {
    const installed = JSON.parse(await readFile(path.join(directory, 'package.json'), 'utf8'));
    if (installed.version !== entry.version) {
      problems.push(`${location}: installed version ${installed.version} differs from lock ${entry.version}`);
    }
    const files = (await readdir(directory))
      .filter(name => /^(licen[cs]e|copying|notice|feel.free)(\b|[._-])/i.test(name))
      .sort((a, b) => a.localeCompare(b, 'en'));
    const notices = [];
    for (const filename of files) {
      const filenamePath = path.join(directory, filename);
      if ((await stat(filenamePath)).isFile()) {
        notices.push({ filename, text: (await readFile(filenamePath, 'utf8')).trim() });
      }
    }
    // These distributions link the Standard License from their source header.
    if (!notices.length && ['gsap', '@gsap/react'].includes(installed.name)) {
      const filename = installed.name === 'gsap' ? 'gsap-core.js' : 'src/index.js';
      const source = await readFile(path.join(directory, filename), 'utf8');
      const header = source.match(/\/\*![\s\S]*?\*\//)?.[0];
      if (header?.includes('https://gsap.com/standard-license')) {
        notices.push({ filename: `${filename} (copyright and licence reference)`, text: header });
      }
    }
    if (installed.name === 'pako') {
      const filename = 'dist/pako.esm.mjs';
      const source = await readFile(path.join(directory, filename), 'utf8');
      const header = source.split('/* eslint-disable')[0].trim();
      if (!header.includes('This notice may not be removed')) problems.push(`${location}: embedded zlib notice not found`);
      notices.push({ filename: `${filename} (embedded zlib notice)`, text: header });
    }
    if (installed.name === 'jspdf') {
      const filename = 'dist/jspdf.es.min.js';
      const source = await readFile(path.join(directory, filename), 'utf8');
      const comments = [...source.matchAll(/\/\*[\s\S]*?\*\//g)]
        .map(match => match[0]).filter(comment => /@license|copyright/i.test(comment));
      if (!comments.length) problems.push(`${location}: embedded component notices not found`);
      notices.push({ filename: `${filename} (embedded component notices)`, text: [...new Set(comments)].join('\n\n') });
    }
    if (!entry.license) problems.push(`${location}: no lockfile licence declaration`);
    if (!notices.length) problems.push(`${location}: no installed licence/notice text`);
    packages.push({ name: installed.name, version: entry.version, license: entry.license || 'UNDECLARED', location, notices });
  } catch (error) {
    problems.push(`${location}: ${error.code || error.message}`);
  }
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}

const text = [
  '# Third-party notices',
  '',
  'Generated offline by `node scripts/audit-licenses.mjs --write` from package-lock.json and installed package licence files. Keep this file with distributed application copies. It covers direct and transitive non-development npm entries, including optional PDF/export dependencies. A lockfile entry does not prove that every file is included in the browser bundle.',
  '',
  '## Licence decisions and limits',
  '',
  '- Interface design adapted from [Unslop by Damir Sokolovsky (@heydamir)](https://github.com/heydamir/unslop), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). TYSU changes include layout, typography, spacing, color and interface copy. Attribution does not imply endorsement.',
  '- MIT, ISC and BSD notices are reproduced below. Lucide also includes notices for icons derived from Feather.',
  '- DOMPurify declares `(MPL-2.0 OR Apache-2.0)`. The Apache-2.0 option is used for this distribution; both supplied texts are retained below for provenance. Preserve upstream notices and record any future modifications.',
  '- pako declares `(MIT AND Zlib)`. Its supplied licence notice is reproduced below; preserve embedded zlib notices when distributing its source.',
  '- GSAP and @gsap/react use the [GSAP Standard License](https://gsap.com/community/standard-license/), a custom licence with use restrictions, not an OSI open-source licence. Installed source copyright/terms references are retained below. The current educational planning interface does not expose a visual animation builder. Re-review the licence if product scope changes; this file does not grant additional rights.',
  '- This file does not license TYSU-owned code, trademarks, user uploads, generated artwork, fonts supplied by a user’s operating system, or remote Atlas images. Their evidence and unresolved rights are recorded in [the audit](docs/third-party-audit.md). Python/build-tool licensing needs separate deployment review.',
  '',
  '## Runtime inventory',
  '',
  '| Package | Locked version | Declared licence |',
  '| --- | --- | --- |',
  ...packages.map(pkg => `| ${pkg.name} | ${pkg.version} | ${pkg.license.replaceAll('|', '\\|')} |`),
  '',
  '## Upstream notices',
  '',
  ...packages.flatMap(pkg => [
    `### ${pkg.name} ${pkg.version}`,
    '',
    `Source: \`${pkg.location}\`. Declared licence: \`${pkg.license}\`.`,
    '',
    ...pkg.notices.flatMap(notice => [`File: \`${notice.filename}\``, '', '~~~~text', notice.text, '~~~~', '']),
  ]),
].join('\n');
const destination = path.join(root, 'THIRD_PARTY_NOTICES.md');
if (args.has('--write')) {
  await writeFile(destination, text, 'utf8');
  console.log(`Wrote THIRD_PARTY_NOTICES.md with ${packages.length} runtime entries and ${packages.reduce((sum, pkg) => sum + pkg.notices.length, 0)} supplied notices.`);
} else {
  const existing = await readFile(destination, 'utf8').catch(() => '');
  if (existing !== text) {
    console.error('Third-party notices are missing or stale. Run node scripts/audit-licenses.mjs --write and review the changes.');
    process.exit(1);
  }
  console.log(`Verified ${packages.length} locked runtime package entries and their retained notices.`);
}
