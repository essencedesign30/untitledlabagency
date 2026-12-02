import { readFile, writeFile } from 'node:fs/promises';

const art=new URL('../dist/art/',import.meta.url);
const png=await readFile(new URL('respawn-logo.png',art));
const logoData='data:image/png;base64,'+png.toString('base64');
const logo=(x,y,w)=>`<image href="${logoData}" x="${x}" y="${y}" width="${w}" height="${w*png.readUInt32BE(20)/png.readUInt32BE(16)}" preserveAspectRatio="xMidYMid meet"/>`;
const text=(x,y,value,size=24,color='#F5F5F5',extra='')=>`<text x="${x}" y="${y}" fill="${color}" font-family="Arial,sans-serif" font-size="${size}" ${extra}>${value}</text>`;
const mono=(x,y,value)=>`<text x="${x}" y="${y}" fill="#A6A7AD" font-family="monospace" font-size="15" letter-spacing="2">${value}</text>`;
const rect=(x,y,w,h,fill='#161719',r=20,stroke='#33343A')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`;
const frame=(title,body,w=1600,h=1100)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none"><title>${title}</title><rect width="${w}" height="${h}" fill="#080809"/>${body}</svg>`;
function question(x,y,wire=false) {
  const ink=wire?'#85868D':'#F5F5F5';
  let body=rect(0,0,460,730,'#050505',30);
  body+=wire?rect(181,30,98,52,'none',4,'#666'):logo(180,28,100);
  body+=text(30,136,'5 из 14',13,'#A6A7AD')+text(401,136,'36%',13,'#A6A7AD');
  body+=rect(30,150,400,5,'#292A2E',2,'none')+rect(30,150,144,5,wire?'#777':'#F5F5F5',2,'none');
  body+=text(30,201,'ПК И ДЕВАЙСЫ',14,'#A6A7AD','letter-spacing="3"');
  body+=text(30,246,'КАК РАБОТАЛИ ПК',28,ink,'font-weight="600"');
  body+=text(30,280,'И ДЕВАЙСЫ?',28,ink,'font-weight="600"');
  for(let i=0;i<5;i++)body+=rect(30+i*82,320,72,80,wire?'none':'#161719',18,wire?'#666':'#33343A')+text(58+i*82,371,String(i+1),26,ink,'font-weight="600"');
  body+=rect(30,436,400,52,wire?'none':'#161719',26,wire?'#666':'#33343A')+text(198,469,'← Назад',16,ink);
  if(wire) {
    for(const [a,b,c,d] of [[20,20,440,20],[20,20,20,710],[440,20,440,710],[20,710,440,710]])body+=`<path d="M${a} ${b}L${c} ${d}" stroke="#33343A" stroke-dasharray="4 7"/>`;
    body+=mono(30,676,'STRUCTURE / 05');
  } else body+=text(111,681,'Политика конфиденциальности',12,'#72737A');
  return `<g transform="translate(${x} ${y})">${body}</g>`;
}

// Keep the supplied artwork intact in every use, including the existing hero.
let hero=await readFile(new URL('respawn-reviews.svg',art),'utf8');
hero=hero.replace(/<g id="mark">[\s\S]*?<\/g>/,`<g id="mark">${logo(-65,-34,130)}</g>`)
  .replace(/<g color="#111112" transform="translate\(487 602\) scale\(4\.6\)">/, '<g opacity=".035" transform="translate(487 602) scale(4.6)">');
await writeFile(new URL('respawn-reviews.svg',art),hero);

let cover=text(72,286,'Respawn',164,'#F5F5F5','font-weight="500" letter-spacing="-12"');
cover+=text(230,434,'Reviews',164,'#F5F5F5','font-weight="500" letter-spacing="-12"');
cover+=logo(190,610,520);
await writeFile(new URL('respawn-cover.svg',art),frame('Respawn Reviews — логотип и название кейса',cover,900,1200));

let prototype=mono(70,64,'RESPAWN REVIEWS / INTERFACE STUDY');
prototype+=text(70,127,'От структуры к интерфейсу',52,'#F5F5F5','letter-spacing="-2"');
prototype+=mono(180,202,'01 / WIREFRAME')+mono(950,202,'02 / INTERFACE');
prototype+=question(160,244,true)+question(940,244);
prototype+=`<path d="M714 582H858m-18-18 18 18-18 18" stroke="#A6A7AD" stroke-width="2"/>`;
prototype+=text(70,1047,'Реконструкция прототипа по готовому экрану опроса.',20,'#A6A7AD');
await writeFile(new URL('respawn-prototype.svg',art),frame('RespawnReviews: схема и готовый экран',prototype));

let screens=mono(70,64,'RESPAWN REVIEWS / APP SCREENS');
screens+=text(70,127,'Визит в деталях',52,'#F5F5F5','letter-spacing="-2"');
screens+=question(180,218).replace('5 из 14','1 из 14').replace('36%','7%').replace('width="144"','width="28"')
  .replace('ПК И ДЕВАЙСЫ','ВИЗИТ').replace('КАК РАБОТАЛИ ПК','КАК ВАМ ВИЗИТ').replace('И ДЕВАЙСЫ?','В ЦЕЛОМ?');
let details=rect(0,0,460,730,'#050505',30)+logo(180,28,100)+text(30,136,'2 из 14',13,'#A6A7AD')+text(401,136,'14%',13,'#A6A7AD');
details+=rect(30,150,400,5,'#292A2E',2,'none')+rect(30,150,56,5,'#F5F5F5',2,'none');
details+=text(30,201,'ВИЗИТ',14,'#A6A7AD','letter-spacing="3"')+text(30,246,'ЧТО ПОНРАВИЛОСЬ',28,'#F5F5F5','font-weight="600"')+text(30,280,'БОЛЬШЕ ВСЕГО?',28,'#F5F5F5','font-weight="600"');
['Мощные ПК','Атмосфера','Администраторы','Чистота','Цены','Удобные кресла'].forEach((label,i)=>{const x=30+(i%2)*205,y=316+Math.floor(i/2)*48;details+=rect(x,y,195,39,'#161719',19)+text(x+15,y+25,label,15);});
details+=rect(30,474,400,100,'#080809',15)+text(46,505,'Необязательно',14,'#777981')+text(370,562,'0 / 1000',11,'#777981');
details+=rect(30,603,190,51,'#161719',25)+text(91,635,'← Назад',15)+rect(234,603,196,51,'#161719',25)+text(304,635,'Далее',15);
screens+=`<g transform="translate(950 218)">${details}</g>`;
screens+=text(70,1045,'Примеры восстановлены по просмотренным экранам действующего Mini App.',20,'#A6A7AD');
await writeFile(new URL('respawn-screens.svg',art),frame('RespawnReviews: примеры экранов приложения',screens));

let kit=mono(70,64,'RESPAWN REVIEWS / COMPONENTS');
kit+=text(70,127,'Одна система. Понятные состояния.',50,'#F5F5F5','letter-spacing="-2"');
kit+=rect(70,190,1460,302,'#050505',28);
kit+=mono(106,239,'01 / RATING');
kit+=text(106,287,'Один жест для оценки',29);
for(let i=0;i<5;i++)kit+=rect(686+i*157,245,130,138,i===3?'#292A2E':'#161719',27,i===3?'#F5F5F5':'#33343A')+text(738+i*157,332,String(i+1),43,'#F5F5F5','font-weight="600"');
kit+=text(106,442,'Число, крупная зона нажатия и отчётливая граница.',19,'#A6A7AD');
kit+=rect(70,520,710,315,'#050505',28)+mono(106,570,'02 / PROGRESS');
kit+=text(106,626,'5 из 14',21,'#A6A7AD')+text(676,626,'36%',21,'#A6A7AD');
kit+=rect(106,652,638,8,'#292A2E',4,'none')+rect(106,652,230,8,'#F5F5F5',4,'none');
kit+=text(106,766,'Текущий шаг всегда перед глазами.',21,'#A6A7AD');
kit+=rect(808,520,722,315,'#050505',28)+mono(846,570,'03 / NAVIGATION');
kit+=rect(846,621,646,70,'#161719',35)+text(1115,665,'← Назад',23);
kit+=text(846,766,'Возврат без визуального шума.',21,'#A6A7AD');
kit+=text(70,922,'Состояния выбора предложены для прототипа на основе существующего интерфейса.',20,'#A6A7AD');
await writeFile(new URL('respawn-components.svg',art),frame('RespawnReviews: элементы интерфейса',kit,1600,980));

const palette=[['#050505','ФОН'],['#161719','ПОВЕРХНОСТЬ'],['#33343A','ГРАНИЦЫ'],['#A6A7AD','ПОДПИСИ'],['#F5F5F5','АКЦЕНТ']];
let brand=mono(70,64,'RESPAWN REVIEWS / VISUAL GUIDELINES');
brand+=text(70,127,'Знак. Тон. Ритм.',58,'#F5F5F5','letter-spacing="-2"');
brand+=rect(70,185,1460,470,'#050505',28);
brand+=`<rect x="425" y="233" width="750" height="374" rx="0" stroke="#33343A" stroke-dasharray="6 8"/>`;
brand+=logo(510,263,580);
brand+=mono(106,235,'01 / ORIGINAL MARK')+mono(106,615,'KEEP PROPORTIONS');
for(let i=0;i<palette.length;i++) {
  const [color,label]=palette[i],x=70+i*297;
  brand+=rect(x,701,272,150,color,18,color==='#050505'?'#33343A':color);
  brand+=mono(x,887,color)+text(x,919,label,16,'#A6A7AD','letter-spacing="1"');
}
brand+=text(70,1000,'RespawnReviews',67,'#F5F5F5','font-weight="600" letter-spacing="-3"');
brand+=text(70,1050,'Лаконичный гротеск · Контрастные вопросы · Спокойные подписи',23,'#A6A7AD');
brand+=text(70,1131,'Визуальный лист восстановлен по интерфейсу и предоставленному оригиналу логотипа.',19,'#A6A7AD');
await writeFile(new URL('respawn-brandbook.svg',art),frame('RespawnReviews: мини-брендбук и палитра',brand,1600,1180));
console.log('Updated Respawn Reviews cover, original logo and three case illustrations.');
