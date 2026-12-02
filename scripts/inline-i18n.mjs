import { readFile, writeFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const script = await readFile(new URL('dist/i18n.js', root), 'utf8');
for (const path of ['dist/index.html', 'dist/brief.html']) {
  let html = await readFile(new URL(path, root), 'utf8');
  html = html.replace(/<script[^>]*src="\/i18n\.js"[^>]*><\/script>/g, '');
  html = html.replace(/<script>(?:(?!<\/script>)[\s\S])*?const en = \{[\s\S]*?<\/script>/g, '');
  html = html.replace('</body>', '<script>' + script + '</script></body>');
  await writeFile(new URL(path, root), html);
}
