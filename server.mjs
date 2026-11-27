import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderPage } from './pages.mjs';

const dist = fileURLToPath(new URL('./dist/', import.meta.url));
const inbox = process.env.REQUEST_DIRECTORY || fileURLToPath(new URL('./requests/', import.meta.url));
const assets = new Map([
  ['index.html', 'text/html; charset=utf-8'], ['main.css', 'text/css'],
  ['mail.svg', 'image/svg+xml'], ['wordmark.svg', 'image/svg+xml'], ['studio.png', 'image/png'],
  ['mercury-study.png','image/png'], ['un.svg','image/svg+xml'], ['editorial.css','text/css'],
  ['exhibits.js','text/javascript'], ['navigation.js','text/javascript'], ['lab-orbit.js','text/javascript'],
  ['black.css','text/css'], ['mercury-three.js','text/javascript'], ['symbol.svg','image/svg+xml'],
  ['work-gallery.js','text/javascript'],
  ['art/expertise-folder.png','image/png'],
  ['audio/bios-intro.wav','audio/wav'],
  ['audio/soft-current.ogg','audio/ogg'], ['ambient.js','text/javascript'],
  ...['obsidian','silhouette','resin','membrane','silver'].map(name => ['art/'+name+'.jpg','image/jpeg']),
  ['fonts/cormorant-cyrillic.woff2','font/woff2'], ['fonts/cormorant-latin.woff2','font/woff2'],
  ['fonts/ibm-plex-mono-regular.woff2','font/woff2'],
  ...['three.module.js','three.core.js','MarchingCubes.js','SVGLoader.js','RoomEnvironment.js']
    .map(name => ['vendor/'+name,'text/javascript'])
]);
const services = Array.from((await readFile(join(dist, 'index.html'), 'utf8'))
  .matchAll(/<li><a href="\/#direction-[^"]+">([^<]+)<\/a><\/li>/g), match => match[1]);

async function acceptRequest(req, res) {
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') return res.writeHead(415).end();
  const chunks = [];
  let bytes = 0;
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > 8192) return res.writeHead(413).end();
    chunks.push(chunk);
  }
  let fields;
  try { fields = JSON.parse(Buffer.concat(chunks).toString()); }
  catch { return res.writeHead(400).end(); }
  const data = {};
  for (const [key, limit] of Object.entries({ name: 120, phone: 40, email: 254, telegram: 64, service: 80 })) {
    const value = fields?.[key];
    if (typeof value !== 'string' || value.length > limit || (!value.trim() && key !== 'telegram')) {
      return res.writeHead(400).end();
    }
    data[key] = value.trim();
  }
  if (!services.includes(data.service) || !/^[^\s@]+@[^\s@]+$/.test(data.email) || !/\d/.test(data.phone)) {
    return res.writeHead(400).end();
  }
  if (fields.message !== undefined && (typeof fields.message!=='string' || fields.message.length>1800)) return res.writeHead(400).end();
  data.message=(fields.message||'').trim();
  data.topic=fields.topic==='Сотрудничество'?'Сотрудничество':'Проект';
  await mkdir(inbox, { recursive: true });
  await writeFile(join(inbox, randomUUID() + '.json'), JSON.stringify({ ...data, createdAt: new Date() }, null, 2), {flag:'wx'});
  res.writeHead(201).end();
}

createServer(async (req, res) => {
  try {
    if (req.method === 'POST' && req.url === '/api/requests') return await acceptRequest(req, res);
    const path=new URL(req.url,'http://localhost').pathname.replace(/\/$/,'');
    if(req.method==='GET' && (path==='/studio' || path==='/contacts' || path.startsWith('/cases/'))){
      const home=await readFile(join(dist,'index.html'),'utf8');
      const page=renderPage(path,home.match(/<header>[\s\S]*?<\/header>/)[0]);
      if(!page)return res.writeHead(404).end();
      return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'}).end(page);
    }
    const name = path ? path.slice(1) : 'index.html';
    if (req.method !== 'GET' || !assets.has(name)) return res.writeHead(404).end();
    const contents = await readFile(join(dist, name));
    const headers = { 'Content-Type': assets.get(name), 'Cache-Control': 'no-cache', 'Content-Length': contents.length };
    if (assets.get(name).startsWith('audio/')) {
      headers['Accept-Ranges']='bytes';
      if (req.headers.range) {
        const match=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
        let start=0,end=contents.length-1;
        if (!match || !(match[1] || match[2])) return res.writeHead(416,{'Content-Range':'bytes */'+contents.length}).end();
        if (match[1]) { start=Number(match[1]); if (match[2]) end=Math.min(end,Number(match[2])); }
        else start=Math.max(0,contents.length-Number(match[2]));
        if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start>end) return res.writeHead(416,{'Content-Range':'bytes */'+contents.length}).end();
        headers['Content-Range']=`bytes ${start}-${end}/${contents.length}`;
        headers['Content-Length']=end-start+1;
        return res.writeHead(206,headers).end(contents.subarray(start,end+1));
      }
    }
    res.writeHead(200,headers).end(contents);
  } catch { res.writeHead(500).end(); }
}).listen(Number(process.env.PORT || 4178), '127.0.0.1');
