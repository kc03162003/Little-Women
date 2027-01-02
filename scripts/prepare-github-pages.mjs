import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('dist/client');
const pagePrefix = '/Little-Women/';
const textExtensions = new Set(['.html', '.js', '.css', '.json', '.map', '.txt', '.svg']);

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

for (const file of walk(root)) {
  if (!textExtensions.has(path.extname(file))) continue;
  const original = fs.readFileSync(file, 'utf8');
  const updated = original
    .replaceAll('"/_next/', `"${pagePrefix}_next/`)
    .replaceAll("'/_next/", `'${pagePrefix}_next/`)
    .replaceAll('`/_next/', `\`${pagePrefix}_next/`)
    .replaceAll('url(/_next/', `url(${pagePrefix}_next/`)
    .replaceAll('"/assets/', `"${pagePrefix}assets/`)
    .replaceAll("'/assets/", `'${pagePrefix}assets/`)
    .replaceAll('`/assets/', `\`${pagePrefix}assets/`)
    .replaceAll('url(/assets/', `url(${pagePrefix}assets/`)
    .replaceAll('"/sound/', `"${pagePrefix}sound/`)
    .replaceAll("'/sound/", `'${pagePrefix}sound/`)
    .replaceAll('`/sound/', `\`${pagePrefix}sound/`)
    .replaceAll('url(/sound/', `url(${pagePrefix}sound/`)
    .replaceAll('"/favicon.svg', `"${pagePrefix}favicon.svg`)
    .replaceAll("'/favicon.svg", `'${pagePrefix}favicon.svg`)
    .replaceAll('`/favicon.svg', `\`${pagePrefix}favicon.svg`);
  if (updated !== original) fs.writeFileSync(file, updated);
}

const index = path.join(root, 'index.html');
if (fs.existsSync(index)) fs.copyFileSync(index, path.join(root, '404.html'));
fs.writeFileSync(path.join(root, '.nojekyll'), '');
