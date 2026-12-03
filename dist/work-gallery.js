(() => {
  const section = document.querySelector('#work');
  if (!section) return;
  const track = section.querySelector('.work-carousel');
  const cards = [...track.querySelectorAll('.work-card')];
  const backgrounds = [...section.querySelectorAll('.work-backdrops img')];
  const heading = section.querySelector('.work-current h3');
  const category = section.querySelector('.work-current p');
  const count = section.querySelector('.work-count');
  const status = section.querySelector('.work-status');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  cards.forEach(card => card.style.setProperty('--art-image','url("'+card.querySelector('img').getAttribute('src')+'")'));
  let selected = 3, backgroundLayer = 0, frame = 0, drag = null, wheelTarget = 0;

  const center = index => cards[index].offsetLeft+(cards[index].offsetWidth-track.clientWidth)/2;
  function select(index) {
    if (index === selected) return;
    selected = index;
    cards.forEach((card,i) => {
      card.classList.toggle('is-active',i === index);
      card.querySelector('button.work-select')?.setAttribute('aria-pressed',String(i === index));
    });
    const card = cards[index];
    const next = backgrounds[1-backgroundLayer];
    next.style.setProperty('--art-filter',card.dataset.filter || 'brightness(1)');
    next.src = card.querySelector('img').src;
    backgrounds[backgroundLayer].classList.remove('is-active');
    next.classList.add('is-active');
    backgroundLayer = 1-backgroundLayer;
    heading.textContent = card.dataset.title;
    category.textContent = card.dataset.category;
    status.textContent = card.dataset.title;
    count.textContent = String(index+1).padStart(2,'0')+' / 07';
  }
  function nearest() {
    const middle = track.scrollLeft+track.clientWidth/2;
    const distances = cards.map(card => Math.abs(card.offsetLeft+card.offsetWidth/2-middle));
    select(distances.indexOf(Math.min(...distances)));
    section.style.setProperty('--art-drift',(track.scrollLeft/Math.max(1,track.scrollWidth-track.clientWidth)-.5)*8+'px');
  }
  function stopWheel() { cancelAnimationFrame(frame); frame=0; }
  function choose(index) {
    stopWheel();
    index = Math.max(0,Math.min(cards.length-1,index));
    const left = center(index);
    track.scrollTo({left,behavior:reduced.matches?'instant':'smooth'});
  }
  function layout() {
    stopWheel();
    track.scrollLeft = center(selected);
    nearest();
  }
  function animateWheel() {
    const remaining=wheelTarget-track.scrollLeft;
    if (Math.abs(remaining)<.7) { track.scrollLeft=wheelTarget; frame=0; return; }
    const previous=track.scrollLeft;
    track.scrollLeft+=remaining*.22;
    // Browser zoom can round fractional scroll positions to a physical pixel.
    if (Math.abs(track.scrollLeft-previous)<.05) { track.scrollLeft=wheelTarget; frame=0; return; }
    frame=requestAnimationFrame(animateWheel);
  }
  cards.forEach((card,index) => card.querySelector('button.work-select')?.addEventListener('click',() => {
    if (drag?.moved) return;
    choose(index);
  }));
  section.querySelectorAll('[data-work-step]').forEach(button => button.addEventListener('click',() => choose(selected+Number(button.dataset.workStep))));
  track.addEventListener('scroll',nearest,{passive:true});
  track.addEventListener('keydown',event => {
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    choose(event.key==='Home'?0:event.key==='End'?cards.length-1:selected+(event.key==='ArrowRight'?1:-1));
  });
  track.addEventListener('wheel',event => {
    if (event.ctrlKey || drag) return;
    const horizontal=Math.abs(event.deltaX)>Math.abs(event.deltaY);
    const unit=event.deltaMode===1?16:event.deltaMode===2?innerHeight:1;
    if (!event.target.closest('.work-card')) {
      // Empty space around a tile belongs to the page, not the gallery.
      if (horizontal) { event.preventDefault(); scrollBy({top:event.deltaX*unit,behavior:'instant'}); }
      return;
    }
    const base=frame?wheelTarget:track.scrollLeft;
    // A downward wheel moves the former centre image to the right.
    const movement=(horizontal?event.deltaX:-event.deltaY)*unit;
    const next=Math.max(0,Math.min(track.scrollWidth-track.clientWidth,base+movement));
    if (Math.abs(next-base)<.5) return;
    event.preventDefault();
    wheelTarget=next;
    if (reduced.matches) track.scrollLeft=next;
    else if (!frame) frame=requestAnimationFrame(animateWheel);
  },{passive:false});
  track.addEventListener('pointerdown',event => {
    if (event.pointerType!=='mouse' || event.button!==0 || event.target.closest('a')) return;
    stopWheel();
    drag={id:event.pointerId,x:event.clientX,left:track.scrollLeft,moved:false};
  });
  track.addEventListener('pointermove',event => {
    if (!drag && !event.target.closest('.work-card')) stopWheel();
    if (!drag || event.pointerId!==drag.id) return;
    const dx=event.clientX-drag.x;
    if (!drag.moved && Math.abs(dx)<6) return;
    drag.moved=true;
    track.setPointerCapture(event.pointerId);
    track.classList.add('is-dragging');
    track.scrollLeft=drag.left-dx;
  });
  track.addEventListener('click',event => {
    if (drag?.moved) { event.preventDefault(); event.stopImmediatePropagation(); }
  },true);
  function finish() {
    if (!drag) return;
    const held = drag;
    if (track.hasPointerCapture(held.id)) track.releasePointerCapture(held.id);
    track.classList.remove('is-dragging');
    setTimeout(() => { if (drag===held) drag=null; },0);
  }
  track.addEventListener('pointerup',finish);
  track.addEventListener('pointercancel',finish);
  track.addEventListener('pointerleave',() => { stopWheel(); if (drag && !drag.moved) finish(); });
  addEventListener('resize',layout);
  new ResizeObserver(layout).observe(section);
  document.fonts.ready.then(layout);
  layout();
})();
