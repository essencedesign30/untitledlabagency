import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { renderPage } from '../pages.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const home = await readFile(join(root, 'dist/index.html'), 'utf8');
const header = home.match(/<header>[\s\S]*?<\/header>/)[0];
const entries = [];
function add(path, bytes, type) {
  entries.push([path, { body: Buffer.from(bytes).toString('base64'), type }]);
}
add('/', home, 'text/html; charset=utf-8');
for (const path of ['/studio', '/contacts', '/cases/identity', '/cases/mercury']) {
  add(path, renderPage(path, header), 'text/html; charset=utf-8');
}
const types = { css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', png: 'image/png' };
for (const name of ['main.css', 'editorial.css', 'navigation.js', 'exhibits.js', 'lab-orbit.js',
  'wordmark.svg', 'un.svg', 'mail.svg', 'studio.png', 'mercury-study.png']) {
  add('/' + name, await readFile(join(root, 'dist', name)), types[name.split('.').at(-1)]);
}
const services = [...home.matchAll(/<li><a href="\/#direction-[^"]+">([^<]+)<\/a><\/li>/g)].map(match => match[1]);
const handler = await readFile(join(root, 'worker.mjs'), 'utf8');
await mkdir(join(root, 'dist/server'), { recursive: true });
await writeFile(join(root, 'dist/server/index.js'),
  'const assets = new Map(' + JSON.stringify(entries) + ');\nconst services = ' + JSON.stringify(services) + ';\n' + handler);
console.log('Built hosted site with ' + entries.length + ' routes and persistent request storage.');
