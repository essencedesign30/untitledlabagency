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
    next: 'identity'
  }
};

function casePage(key) {
  const c=cases[key];
  const detail=key==='identity'
    ? '<div class="signature-study"><img src="/wordmark.svg" alt="UNTITLED LAB"></div>'
    : '<a href="/#main" class="text-action">Попробовать ртуть на главной</a>';
  return `<section class="article-head"><a href="/#work" class="back-link">Все работы</a>
    <p class="overline">Собственный проект · ${c.category}</p><h1>${c.title}</h1><p class="article-lead">${c.lead}</p></section>
    <div class="case-plate case-art ${c.art}"><img src="/${c.image}" alt="${c.title}"></div>
    <section class="reading"><article><h2>Задача</h2><p>${c.task}</p></article>
    <article><h2>Решение</h2><p>${c.solution}</p></article><article><h2>${c.detail}</h2><p>${c.note}</p></article>${detail}</section>
    <a class="next-case" href="/cases/${c.next}"><small>Следующая работа</small><strong>${cases[c.next].title}</strong></a>`;
}

const studio = `<section class="studio-head"><img src="/studio.png" alt=""><div><p class="overline">UNTITLED LAB</p>
  <h1>О студии</h1><p class="article-lead">Мы — новая дизайн-лаборатория. Собираем стратегию, графику и код вокруг одной задачи.</p></div></section>
  <section class="reading studio-reading">
    <article><h2>Начинаем с любопытства</h2><p>Студия только начинает свой путь. Нам интересно, что получится, если перенести шрифт в объём, а привычную страницу превратить в эксперимент. Удачные находки проверяем на реальной задаче.</p></article>
    <div class="studio-object"><canvas data-sculpture="ribbon" aria-label="Вращающаяся серебряная лента"></canvas></div>
    <article><h2>Смотрим на проект целиком</h2><p>Разбираемся, кто придёт к бренду и что ему понадобится. От первого сообщения до последней кнопки держим в поле зрения весь маршрут человека.</p></article>
    <article><h2>Работаем в диалоге</h2><p>Уважаем ограничения команды и спокойно относимся к вопросам. Обсуждаем бюджет, показываем промежуточные решения и вместе выбираем, чему уделить время в первую очередь.</p></article>
    <div class="studio-object dark-object"><canvas data-sculpture="links" aria-label="Два сцепленных металлических кольца"></canvas></div>
    <article><h2>Отвечаем за детали</h2><p>Проверяем читаемость знака в маленьком размере, поведение интерфейса на телефоне и качество материалов в 3D. Передаём результат вместе с понятными правилами использования.</p></article>
    <article><h2>Подбираем инструменты</h2><p>Для запуска бренда разрабатываем позиционирование и айдентику. Для диалога с аудиторией проектируем ботов. Для презентации продукта строим 3D-мокапы.</p></article>
  </section><a class="next-case" href="/contacts"><small>Начать разговор</small><strong>Контакты</strong></a>`;

const contacts = `<section class="contact-scenes" aria-labelledby="contacts-title">
    <h1 id="contacts-title">Контакты</h1>
    <button type="button" class="inquiry-card project-inquiry" data-inquiry="Проект"><canvas data-sculpture="ribbon" data-material="glass" aria-hidden="true"></canvas>
      <span><strong>Обсудить проект</strong><small>Задача, сроки и направление работы</small></span></button>
    <button type="button" class="inquiry-card collab-inquiry" data-inquiry="Сотрудничество"><canvas data-sculpture="links" data-material="resin" aria-hidden="true"></canvas>
      <span><strong>Сотрудничество</strong><small>Совместные идеи и эксперименты</small></span></button>
    <a class="inquiry-card brief-inquiry" href="/#brief"><canvas data-sculpture="knot" data-material="ceramic" aria-hidden="true"></canvas>
      <span><strong>Бриф и расчёт</strong><small>Бриф и калькулятор услуг · скоро</small></span></a>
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
    <title>${title} — UNTITLED LAB</title>${entrance}<link rel="stylesheet" href="/main.css"><link rel="stylesheet" href="/editorial.css"></head>
    <body class="subpage">${opening}<div class="cursor-ring" aria-hidden="true" hidden></div><main id="main">${header}
    ${content}</main><footer class="page-foot"><a href="/">UNTITLED LAB®</a><a href="/#work">Лучшие работы</a><a href="/studio">О студии</a><a href="/contacts">Контакты</a></footer>
    <script src="/navigation.js"></script><script src="/exhibits.js" defer></script></body></html>`;
}

