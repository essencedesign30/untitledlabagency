const requestPanel = document.querySelector('#request');
    const ring = document.querySelector('.cursor-ring');
    document.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') { ring.hidden = true; return; }
      ring.hidden = false;
      ring.style.transform = 'translate3d(' + event.clientX + 'px,' + event.clientY + 'px,0)';
      ring.classList.toggle('over-control', Boolean(event.target.closest('a,button')));
    }, { passive: true });
    document.addEventListener('pointerout', event => { if (!event.relatedTarget) ring.hidden = true; });
    window.addEventListener('blur', () => { ring.hidden = true; });
    const header = document.querySelector('header');
    const fixedDarkSurface=Boolean(document.querySelector('link[href$="/black.css"], link[href*="/black.css?"]'));
    const studioIntro = document.querySelector('.studio-intro');
    if (studioIntro && document.documentElement.classList.contains('studio-enter')) {
      const box = studioIntro.querySelector('.studio-opening-content').getBoundingClientRect();
      const opening = [box.top,studioIntro.clientWidth-box.right,studioIntro.clientHeight-box.bottom,box.left];
      studioIntro.style.setProperty('--opening-inset',opening.map(v=>v+'px').join(' '));
      studioIntro.classList.add('ready');
      const finish = () => {
        document.documentElement.classList.remove('studio-enter');
        studioIntro.remove();
      };
      studioIntro.addEventListener('animationend',e=>{if(e.animationName==='studio-open')finish();});
      setTimeout(finish,2000);
    }
    for (const control of header.querySelectorAll('.pill, .contact, .menu-toggle, .menu-links a')) {
      const ink = document.createElement('span');
      ink.className = 'nav-sweep';
      ink.setAttribute('aria-hidden','true');
      ink.append(...Array.from(control.childNodes, node => node.cloneNode(true)));
      control.append(ink);
    }
    function matchHeaderSurface() {
      if(fixedDarkSurface){
        header.dataset.surface='dark';
        const glass=Math.min(1,Math.max(0,scrollY/96)).toFixed(2);
        if(header.style.getPropertyValue('--scroll-glass')!==glass)header.style.setProperty('--scroll-glass',glass);
        return;
      }
      const bounds = header.getBoundingClientRect();
      const layers = document.elementsFromPoint(innerWidth / 2, bounds.top + bounds.height / 2);
      let theme = 'light';
      for (const layer of layers) {
        const surface=layer.closest('[data-header-surface]');
        if(surface){theme=surface.dataset.headerSurface;break;}
        if (header.contains(layer) || !layer.matches('section, main, .studio-cover, body')) continue;
        const background = getComputedStyle(layer);
        const photo = getComputedStyle(layer, '::before').backgroundImage;
        if (photo !== 'none' || background.backgroundImage !== 'none') {
          theme = 'photo';
          break;
        }
        const rgb = background.backgroundColor.match(/[\d.]+/g)?.map(Number);
        if (!rgb || rgb[3] === 0) continue;
        const linear = rgb.slice(0, 3).map(channel => ((channel / 255 + .055) / 1.055) ** 2.4);
        theme = .2126 * linear[0] + .7152 * linear[1] + .0722 * linear[2] < .18 ? 'dark' : 'light';
        break;
      }
      header.dataset.surface = theme;
      header.style.setProperty('--scroll-glass', Math.min(1, Math.max(0, scrollY / 96)).toFixed(3));
    }
    let headerFrame = 0;
    function scheduleHeaderUpdate() {
      if (headerFrame) return;
      headerFrame = requestAnimationFrame(() => {
        headerFrame = 0;
        matchHeaderSurface();
      });
    }
    addEventListener('scroll', scheduleHeaderUpdate, { passive: true });
    addEventListener('resize', scheduleHeaderUpdate);
    addEventListener('pageshow', scheduleHeaderUpdate);
    matchHeaderSurface();
    // Hold a touch response long enough to complete even after a very quick tap.
    for(const control of document.querySelectorAll('header .pill,header .contact,header .menu-toggle,header .menu-links a,.object-controls button,.lab-controls button,.work-navigation button')){
      let began=0,timer=0;
      control.addEventListener('pointerdown',event=>{
        if(event.pointerType!=='touch')return;
        clearTimeout(timer);began=performance.now();control.classList.add('touch-pressed');
      },{passive:true});
      const finish=()=>{timer=setTimeout(()=>control.classList.remove('touch-pressed'),Math.max(0,180-(performance.now()-began)));};
      control.addEventListener('pointerup',finish,{passive:true});
      control.addEventListener('pointercancel',()=>{clearTimeout(timer);control.classList.remove('touch-pressed');},{passive:true});
    }
    if (document.documentElement.classList.contains('intro-active')) document.getElementById('main').inert = true;
    const form = requestPanel.querySelector('form');
    const status = requestPanel.querySelector('.form-status');
    for (const item of document.querySelectorAll('#service-list li')) {
      form.elements.service.add(new Option(item.textContent, item.textContent));
    }
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (form.hidden) return;
      const send = form.querySelector('button');
      if (send.disabled) return;
      send.disabled = true;
      status.textContent = 'Отправляем…';
      try {
        const response = await fetch('/api/requests', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(Object.fromEntries(new FormData(form)))
        });
        if (response.status === 400) throw new Error('Проверьте введённые данные.');
        if (!response.ok) throw new Error('Не удалось отправить заявку. Попробуйте ещё раз.');
        form.reset();
        status.textContent = 'Заявка принята.';
      } catch (error) {
        status.textContent = error instanceof TypeError ? 'Нет связи с сервером. Попробуйте ещё раз.' : error.message;
      } finally {
        send.disabled = false;
      }
    });
    const toggles = header.querySelectorAll('button[aria-controls]');
    const serviceToggle = document.querySelector('.services button');
    function openPanel(active) {
      for (const button of toggles) {
        const open = button === active;
        button.setAttribute('aria-expanded', String(open));
        document.getElementById(button.getAttribute('aria-controls')).inert = !open;
      }
    }
    for (const button of toggles) {
      button.addEventListener('click', () => {
        if (button.classList.contains('contact') && location.protocol === 'file:') {
          location.href = 'http://127.0.0.1:4178/#open-request';
          return;
        }
        openPanel(button.getAttribute('aria-expanded') === 'false' ? button : null);
      });
    }
    document.querySelector('#site-menu').addEventListener('click', event => {
      const link = event.target.closest('a');
      if (!link) return;
      if (!link.hash || link.pathname !== location.pathname) { openPanel(null); return; }
      const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
      openPanel(target?.closest('#service-list') ? serviceToggle : null);
      target?.focus();
    });
    document.addEventListener('click', event => {
      if (!event.target.closest('.navigation, .services, .contact-group, [data-inquiry]')) openPanel(null);
    });
    document.addEventListener('keydown', event => {
      const active = document.querySelector('button[aria-expanded="true"]');
      if (event.key === 'Escape' && active) {
        openPanel(null);
        active.focus();
      }
    });
    if (location.hash === '#open-request' || location.hash === '#request') {
      const navigationType = performance.getEntriesByType('navigation')[0]?.type;
      const fromContactButton = location.hash === '#open-request' && navigationType === 'navigate';
      history.replaceState(null, '', location.pathname + location.search);
      if (fromContactButton) openPanel(document.querySelector('.contact'));
    }
