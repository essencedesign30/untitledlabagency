import { respawnCase } from './respawn-case.mjs';
import { readFileSync } from 'node:fs';
import { pageLoadingHead, pageLoadingBody } from './page-loading.mjs';
const inlineLanguage = `<script>${readFileSync(new URL('./dist/i18n.js', import.meta.url), 'utf8')}</script>`;

const cases = {
  identity: {
    title: 'Знак лаборатории', category: 'Айдентика', art: 'identity-art', image: 'un.svg',
    lead: 'Как мы превратили две буквы названия в самостоятельный знак.',
    task: 'Собрать собственный язык лаборатории. Полное название должно читаться в узкой шапке сайта, а самостоятельный знак — выдерживать увеличение до масштаба экрана.',
    solution: 'В словесной подписи соединены три веса шрифта. У монограммы другой ритм: прямые участки U и N сходятся через мягкие перешейки. Эти переходы сохраняют характер букв и в плоскости, и на объёмной отливке.',
    detail: 'Подпись в интерфейсе', note: 'Контурный символ стоит слева от названия. Прозрачный фон позволяет всей подписи работать поверх изображения и на чистом поле.',
    next: 'mercury'
  },
  mercury: {
    title: 'Жидкая форма', category: 'Интерактивный 3D', art: 'mercury-art', image: 'mercury-study.png',
    lead: 'Веб-эксперимент о том, как материал становится знаком.',
    task: 'Передать идею лаборатории действием. На первом экране посетитель сам меняет состояние материала и видит, как знакомая буква появляется из подвижных капель.',
    solution: 'Форма строится в браузере. Капли реагируют на указатель, расходятся и снова соединяются. Нажатие превращает жидкость в один из двух объёмных знаков; вращение открывает боковые грани и меняет отражения.',
    detail: 'Два состояния', note: 'Жидкость и твёрдая форма принадлежат одной системе. В обоих состояниях свет читается как серебро, а движение раскрывает устройство объекта.',
    next: 'obsidian'
  },
  obsidian: {
    title: 'Чёрная оптика', category: 'Материалы · арт-этюд', study: true,
    art: 'artwork-art', image: 'art/obsidian.jpg',
    lead: 'Исследование прозрачности, отражений и сложного узла.',
    task: 'Показать, как дымчатое стекло меняет восприятие переплетённой формы. Этот арт-этюд исследует материал и не представляет клиентский проект.',
    solution: 'Тёмный объём сохраняет прозрачность. Широкие белые отражения показывают изгибы и помогают отделить одну поверхность от другой.',
    detail: 'Свет как часть формы', note: 'Чёрное поле убирает лишний контекст. Внимание остаётся на пересечениях, толще материала и бликах.', next: 'respawn-reviews'
  },
  'respawn-reviews': {
    title: 'RespawnReviews', category: 'Telegram Mini App', kind: 'Цифровой продукт',
    art: 'respawn-art', image: 'art/respawn-reviews.svg',
    lead: 'Обратная связь о посещении — в привычном интерфейсе Telegram.',
    task: 'Собрать впечатления посетителя в последовательный опрос. Помочь оценить отдельные части опыта и сохранить понятный темп прохождения.',
    solution: 'Тёмный интерфейс фокусирует внимание на текущем вопросе. Опрос разделён на 14 шагов: например, работу ПК и девайсов можно оценить одним нажатием по шкале от 1 до 5.',
    detail: 'Понятный темп', note: 'Номер шага и индикатор прогресса показывают, какая часть опроса пройдена. Кнопка «Назад» позволяет вернуться к предыдущему экрану.', next: 'resin'
  },
  resin: {
    title: 'Прозрачная структура', category: 'Оптический материал · арт-этюд', study: true,
    art: 'artwork-art', image: 'art/resin.jpg',
    lead: 'Архитектурная форма из прозрачного оптического материала.',
    task: 'Соединить массивность скульптуры и лёгкость прозрачного материала. Исследовать, как свет раскрывает толщину и грани.',
    solution: 'Широкие складчатые поверхности соединяются в объёмный монолит. Преломления и мягкие фаски создают несколько планов внутри одной формы.',
    detail: 'Продолжение в интерактиве', note: 'Оптические свойства этого материала продолжаются в бесцветной стеклянной букве L на главной странице.', next: 'membrane'
  },
  membrane: {
    title: 'Мягкая геометрия', category: 'Фактура · арт-этюд', study: true,
    art: 'artwork-art', image: 'art/membrane.jpg',
    lead: 'Мягкие складки как самостоятельная пластическая система.',
    task: 'Передать ощущение тактильности через цифровой образ. Этот визуальный этюд посвящён фактуре и плавным переходам поверхности.',
    solution: 'Жемчужная оболочка сворачивается в цветок из широких складок. Свет подчёркивает поверхность, а слабый холодный оттенок раскрывает глубину.',
    detail: 'Фактура крупным планом', note: 'Тонкая зернистость помогает материалу оставаться осязаемым даже рядом с зеркальным металлом и стеклом.', next: 'silver'
  },
  silver: {
    title: 'Серебряная складка', category: 'Форма и свет · арт-этюд', study: true,
    art: 'artwork-art', image: 'art/silver.jpg',
    lead: 'Исследование металла, который выглядит податливым.',
    task: 'Соединить отражения твёрдого серебра с движением ткани. Визуальный эксперимент исследует противоположные свойства материала.',
    solution: 'Складчатая масса собирает длинные световые полосы. Тёмные углубления и яркие выпуклые поверхности делают объём читаемым.',
    detail: 'Ритм отражений', note: 'Белые блики направляют взгляд по всей скульптуре. Изображение остаётся выразительным и в маленьком окне, и на большом фоне.', next: 'identity'
  }
};
export const caseKeys = Object.keys(cases);

function casePage(key) {
  if(key==='respawn-reviews')return respawnCase();
  const c=cases[key];
  const detail=c.study || key==='respawn-reviews' ? '<a href="/#work" class="text-action">Вернуться в галерею</a>' : key==='identity'
    ? '<div class="signature-study"><img src="/wordmark.svg" alt="UNTITLED LAB"></div>'
    : '<a href="/#main" class="text-action">Попробовать ртуть на главной</a>';
  return `<section class="article-head ${c.art}-head"><a href="/#work" class="back-link">Все работы</a>
    <p class="overline">${c.kind || (c.study ? 'Визуальный эксперимент' : 'Собственный проект')} · ${c.category}</p><h1>${c.title}</h1><p class="article-lead">${c.lead}</p></section>
    <div class="case-plate case-art ${c.art}"><img src="/${c.image}" alt="${c.title}"></div>
    <section class="reading"><article><h2>Задача</h2><p>${c.task}</p></article>
    <article><h2>Решение</h2><p>${c.solution}</p></article><article><h2>${c.detail}</h2><p>${c.note}</p></article>${detail}</section>
    <a class="next-case" href="/cases/${c.next}"><small>Следующая работа</small><strong>${cases[c.next].title}</strong></a>`;
}

const studio = `<section class="studio-head"><canvas data-brand-model="L" aria-label="Стеклянная буква L — объект агентства"></canvas><div class="studio-hero-grid"><p class="overline">UNTITLED LAB</p>
  <h1>О студии</h1><p class="studio-manifesto"><span>Nothing is final.</span> <span>Everything is subject to experiment.</span></p><p class="article-lead">Мы — новая дизайн-лаборатория. Собираем стратегию, графику и код вокруг одной задачи.</p></div></section>
  <section class="reading studio-reading">
    <article><h2>Начинаем с любопытства</h2><p>Студия только начинает свой путь. Нам интересно, что получится, если перенести шрифт в объём, а привычную страницу превратить в эксперимент. Удачные находки проверяем на реальной задаче.</p></article>
    <article><h2>Смотрим на проект целиком</h2><p>Разбираемся, кто придёт к бренду и что ему понадобится. От первого сообщения до последней кнопки держим в поле зрения весь маршрут человека.</p></article>
    <article><h2>Работаем в диалоге</h2><p>Уважаем ограничения команды и спокойно относимся к вопросам. Обсуждаем бюджет, показываем промежуточные решения и вместе выбираем, чему уделить время в первую очередь.</p></article>
    <article><h2>Отвечаем за детали</h2><p>Проверяем читаемость знака в маленьком размере, поведение интерфейса на телефоне и качество материалов в 3D. Передаём результат вместе с понятными правилами использования.</p></article>
    <article><h2>Подбираем инструменты</h2><p>Для запуска бренда разрабатываем позиционирование и айдентику. Для диалога с аудиторией проектируем ботов. Для цифровых продуктов создаём веб-приложения и Telegram Mini Apps.</p></article>
  </section><a class="next-case" href="/contacts"><small>Начать разговор</small><strong>Контакты</strong></a>`;

const contacts = `<section class="contact-scenes" aria-labelledby="contacts-title">
    <h1 id="contacts-title">Контакты</h1>
    <button type="button" class="inquiry-card project-inquiry" data-inquiry="Проект"><div class="reference-object" data-reference-object="phone"><canvas role="img" aria-label="Винтажный телефон с губами, вращение перетаскиванием"></canvas><small class="object-gesture">Потяните, чтобы повернуть ↔</small></div>
      <span><strong>Обсудить проект</strong><small>Задача, сроки и направление работы</small></span></button>
    <button type="button" class="inquiry-card collab-inquiry" data-inquiry="Сотрудничество"><div class="reference-object" data-reference-object="rings"><canvas role="img" aria-label="Два сцепленных кольца из серебра и стекла"></canvas><small class="object-gesture">Потяните, чтобы повернуть ↔</small></div>
      <span><strong>Сотрудничество</strong><small>Совместные идеи и эксперименты</small></span></button>
    <a class="inquiry-card brief-inquiry" href="/brief"><div class="reference-object" data-reference-object="book"><canvas role="img" aria-label="Раскрытая хромированная книга, вращение перетаскиванием"></canvas><small class="object-gesture">Потяните, чтобы повернуть ↔</small></div>
      <span><strong>Бриф и расчёт</strong><small>Задача, состав работ и бюджет</small></span></a>
  </section>`;

export function renderPage(path, header) {
  const key=path.split('/')[2];
  let title, content;
  if (path==='/contacts') { title='Контакты'; content=contacts; }
  else if (path==='/studio') { title='О студии'; content=studio; }
  else if (path==='/cases/'+key && Object.hasOwn(cases,key)) { title=cases[key].title; content=casePage(key); }
  else return null;
  const studioPage = path === '/studio';
  const entrance = studioPage ? `<script>if(!matchMedia('(prefers-reduced-motion: reduce)').matches && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward')document.documentElement.classList.add('studio-enter');</script>` : '';
  const opening = studioPage ? `<div class="studio-intro" aria-hidden="true"><div class="studio-window"></div><div class="studio-opening-content"><img class="studio-opening-logo" src="/wordmark.svg" alt=""><div class="studio-title-mask"><span>О студии</span></div></div></div>` : '';
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${title} — UNTITLED LAB</title>${entrance}${studioPage?'':pageLoadingHead}<link rel="stylesheet" href="/main.css"><link rel="stylesheet" href="/editorial.css"><link rel="stylesheet" href="/black.css">${path==='/cases/respawn-reviews'?'<link rel="stylesheet" href="/respawn-case.css">':''}</head>
    <body class="subpage">${studioPage?'':pageLoadingBody}${opening}<div class="cursor-ring" aria-hidden="true" hidden></div><main id="main">${header}
    ${content}</main><footer class="page-foot"><a href="/">UNTITLED LAB®</a><a href="/#work">Лучшие работы</a><a href="/studio">О студии</a><a href="/contacts">Контакты</a></footer>
    <script src="/navigation.js"></script><script src="/exhibits.js" defer></script><script src="/ambient.js" defer></script>
    ${studioPage?'<script type="module" src="/brand-scene.js"></script>':''}${path==='/contacts'?'<script type="module" src="/reference-objects.js"></script>':''}${path==='/cases/respawn-reviews'?'<script type="module" src="/content-deck.js"></script>':''}${inlineLanguage}</body></html>`;
}

