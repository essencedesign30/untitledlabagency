import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { renderPage, caseKeys } from '../pages.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const home = await readFile(join(root, 'dist/index.html'), 'utf8');
const header = home.match(/<header>[\s\S]*?<\/header>/)[0];
const entries = [];
function add(path, bytes, type) {
  entries.push([path, { body: Buffer.from(bytes).toString('base64'), type }]);
}
add('/', home, 'text/html; charset=utf-8');
add('/brief', await readFile(join(root, 'dist/brief.html')), 'text/html; charset=utf-8');
for (const path of ['/studio', '/contacts', ...caseKeys.map(key=>'/cases/'+key)]) {
  add(path, renderPage(path, header), 'text/html; charset=utf-8');
}
const types = { css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', wav: 'audio/wav', ogg: 'audio/ogg', woff2: 'font/woff2' };
for (const name of ['main.css', 'editorial.css', 'navigation.js', 'exhibits.js', 'lab-orbit.js',
  'wordmark.svg', 'un.svg', 'mail.svg', 'studio.png', 'mercury-study.png', 'social-preview-untitled.jpg',
  'black.css', 'mercury-three.js', 'symbol.svg', 'work-gallery.js',
  'fonts/cormorant-cyrillic.woff2', 'fonts/cormorant-latin.woff2',
  'fonts/ibm-plex-mono-regular.woff2',
  'art/obsidian.jpg', 'art/silhouette.jpg', 'art/resin.jpg', 'art/membrane.jpg', 'art/silver.jpg',
  'art/expertise-artifact.png', 'art/zerno-coffee-cover.webp', 'art/sneaker-explode-cover.webp',
  'art/zerno-expanded-v2.webp', 'art/orbit-expanded.webp', 'art/orbit-square.webp',
  'art/respawn-reviews.svg',
  'art/respawn-cover.svg',
  'art/respawn-screens.svg', 'content-deck.js', 'process.css',
  'brief.css', 'i18n.js', 'brief-assets/config.js', 'brief-assets/pricing.js', 'brief-assets/send-lead.js',
  'brief-assets/fonts.css', 'brief-assets/styles.css',
  'brief-assets/fonts/montserrat-cyrillic.woff2',
  'brief-assets/fonts/montserrat-latin-ext.woff2',
  'brief-assets/fonts/montserrat-latin.woff2',
  'art/respawn-logo.png', 'respawn-case.css',
  'art/respawn-prototype.svg', 'art/respawn-components.svg', 'art/respawn-brandbook.svg',
  'reference-objects.js', 'contact-models.js', 'brand-model.js', 'brand-scene.js', 'sculpture-placement.js', 'sculpture-input.js',
  'audio/bios-intro.wav', 'audio/soft-current.ogg', 'ambient.js',
  'vendor/three.module.js', 'vendor/three.core.js', 'vendor/MarchingCubes.js',
  'vendor/SVGLoader.js', 'vendor/RoomEnvironment.js']) {
  add('/' + name, await readFile(join(root, 'dist', name)), types[name.split('.').at(-1)]);
}
const services = [...home.matchAll(/<li><a href="\/#direction-[^"]+">([^<]+)<\/a><\/li>/g)].map(match => match[1]);
const handler = await readFile(join(root, 'worker.mjs'), 'utf8');
await mkdir(join(root, 'dist/server'), { recursive: true });
await writeFile(join(root, 'dist/server/index.js'),
  'const assets = new Map(' + JSON.stringify(entries) + ');\nconst services = ' + JSON.stringify(services) + ';\n' + handler);
console.log('Built hosted site with ' + entries.length + ' routes and persistent request storage.');
