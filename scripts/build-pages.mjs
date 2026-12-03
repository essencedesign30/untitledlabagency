import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { caseKeys, renderPage } from '../pages.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = join(root, 'dist');
const output = join(root, '_site');
const base = (process.env.PAGES_BASE_PATH ?? '/untitledlabagency').replace(/\/$/, '');
if (base && !/^\/[A-Za-z0-9._-]+$/.test(base)) {
  throw new Error('PAGES_BASE_PATH must be empty or a single URL path segment.');
}

const home = await readFile(join(source, 'index.html'), 'utf8');
const brief = await readFile(join(source, 'brief.html'), 'utf8');
const header = home.match(/<header>[\s\S]*?<\/header>/)[0];
const routes = new Map([
  ['/', home],
  ['/brief', brief],
  ...['/studio', '/contacts', ...caseKeys.map(key => `/cases/${key}`)]
    .map(route => [route, renderPage(route, header)]),
]);

function pageUrl(path) {
  const [, pathname, suffix] = path.match(/^([^?#]*)(.*)$/);
  const slash = pathname !== '/' && routes.has(pathname) ? '/' : '';
  return base + pathname + slash + suffix;
}

function prepareHtml(html) {
  return html
    .replace(/(\b(?:href|src)=")(\/(?!\/)[^"]*)"/g, (_, attribute, path) => `${attribute}${pageUrl(path)}"`)
    .replace('"three":"/vendor/three.module.js"', `"three":"${base}/vendor/three.module.js"`)
    .replace('<form>', '<form hidden inert style="display:none">')
    .replace('<p class="form-status" role="status"></p>',
      '<p>Отправка заявок на этой версии сайта недоступна.</p><p class="form-status" role="status"></p>');
}

await rm(output, { recursive: true, force: true });
await cp(source, output, {
  recursive: true,
  filter: path => ![join(source, 'server'), join(source, 'index.html'), join(source, 'brief.html')].includes(path),
});
for (const [route, html] of routes) {
  const destination = join(output, route.slice(1), 'index.html');
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, prepareHtml(html));
}
console.log(`Built ${routes.size} static pages under ${base || '/'}.`);
