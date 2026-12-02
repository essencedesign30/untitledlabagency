import { readFile, writeFile, copyFile, mkdir } from 'node:fs/promises';
import { pageLoadingHead, pageLoadingBody } from '../page-loading.mjs';

const source = new URL('../.untitled-lab-brief/brief-main/', import.meta.url);
const target = new URL('../dist/', import.meta.url);
await mkdir(new URL('brief-assets/fonts/', target), { recursive: true });
for (const name of ['config.js', 'pricing.js', 'send-lead.js', 'fonts.css', 'styles.css']) {
  await copyFile(new URL(name, source), new URL('brief-assets/' + name, target));
}
for (const name of ['montserrat-cyrillic.woff2', 'montserrat-latin-ext.woff2', 'montserrat-latin.woff2']) {
  await copyFile(new URL('fonts/' + name, source), new URL('brief-assets/fonts/' + name, target));
}
let html = await readFile(new URL('index.html', source), 'utf8');
const i18n = await readFile(new URL('../dist/i18n.js', import.meta.url), 'utf8');
html = html.replace('<title>Бриф проекта — UNTITLED LAB</title>', '<title>Бриф и расчёт — UNTITLED LAB</title>');
html = html.replace(/<link rel="icon"[^>]+>/, '');
html = html.replace(/<link rel="preload"[^>]+>/, '');
html = html.replace('href="fonts.css"', 'href="/brief-assets/fonts.css"');
html = html.replace('href="styles.css"', 'href="/brief-assets/styles.css"');
html = html.replace('</head>', '<link rel="stylesheet" href="/brief.css">' + pageLoadingHead + '</head>');
html = html.replace(/(<body\b[^>]*>)/, '$1' + pageLoadingBody);
html = html.replace(/<header class="top">[\s\S]*?<\/header>/,
  '<header class="top"><div class="wrap top__inner"><a class="logo" href="/" aria-label="UNTITLED LAB — главная"><img src="/wordmark.svg" alt="UNTITLED LAB"></a><a class="link-arrow" href="/">← Вернуться на сайт</a></div></header>');
html = html.replace(/<footer class="footer">[\s\S]*?<\/footer>/,
  '<footer class="footer"><div class="wrap footer__inner"><a href="/">UNTITLED LAB®</a><a href="/contacts">Контакты</a></div></footer>');
html = html.replace('<div class="track" aria-hidden="true"><div class="fill" id="fill"></div></div>',
  '<div class="track" hidden aria-hidden="true"><div class="fill" id="fill"></div></div><p class="side__eyebrow">ПРЕДВАРИТЕЛЬНЫЙ РАСЧЁТ</p>');
html = html.replace('<p class="side__sum" id="side-total"',
  '<p class="side__caption">Стоимость проекта</p><p class="side__sum" id="side-total"');
html = html.replace("'Заполнено ' + done + ' из ' + total", "'Ответов в брифе: ' + done + ' из ' + total");
html = html.replace('dst.textContent = src.textContent;',
  "dst.textContent = src.textContent === '—' ? 'Выберите услуги' : src.textContent;");
html = html.replace("document.getElementById('year').textContent = new Date().getFullYear();", '');
html = html.replaceAll('src="config.js"', 'src="/brief-assets/config.js"')
  .replaceAll('src="pricing.js"', 'src="/brief-assets/pricing.js"')
  .replaceAll('src="send-lead.js"', 'src="/brief-assets/send-lead.js"');
html = html.replace('</body>', '<script>' + i18n + '</script></body>');
await writeFile(new URL('brief.html', target), html);
