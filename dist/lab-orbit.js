(() => {
  const section = document.querySelector('.lab-orbit');
  if (!section) return;
  const stage = section.querySelector('.lab-stage');
  const panel = section.querySelector('.lab-orbit-panel');
  const features = section.querySelector('.lab-features');
  const nodes = [...stage.querySelectorAll('.lab-node')];
  const labels = nodes.map(node => node.querySelector('span'));
  const paintTimes = nodes.map(() => -Infinity);
  const coarse = matchMedia('(pointer: coarse)');
  const description = section.querySelector('.lab-description');
  const copy = [
    description.textContent,
    'Собираем позиционирование, голос и систему носителей вокруг одной идеи. Так бренд остаётся собой и на упаковке, и в цифровой среде.',
    'Исследуем объём через материал, свет и движение. Один и тот же силуэт превращается в стекло, металл или полимер.',
    'Проектируем диалог от первого вопроса до результата. Бот помогает выбрать услугу, оставить заявку или связаться с человеком.'
  ];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const twoPi = Math.PI * 2;
  const curve = (fn, count = 88) => Array.from({length: count + 1}, (_, i) => fn(i / count * twoPi));
  const circle = (rx, ry, z = 0) => curve(t => [rx*Math.cos(t), ry*Math.sin(t), z]);
  function roundedPlate(w,h,r,z) {
    const points=[];
    for(let i=0;i<4;i++){
      const x=[1,-1,-1,1][i]*(w-r), y=[1,1,-1,-1][i]*(h-r);
      for(let j=0;j<=8;j++){
        const a=(i+j/8)*Math.PI/2;
        points.push([x+r*Math.cos(a),y+r*Math.sin(a),z]);
      }
    }
    return [...points,points[0]];
  }
  // Orbiting ribbons, identity sheets, a turned vessel, and a terminal with a face.
  const identity=Array.from({length:3},(_,i)=>curve(t=>{
    const a=i*1.05, x=Math.cos(t), z=.18*Math.sin(2*t);
    return [x*Math.cos(a)+z*Math.sin(a),.90*Math.sin(t),-x*Math.sin(a)+z*Math.cos(a)];
  }));
  const branding=[];
  for(const z of [-.5,0,.5]){
    branding.push(roundedPlate(.77,.88,.12,z));
    branding.push([[-.55,.55,z],[.3,.55,z]],[[-.55,.40,z],[-.15,.40,z]]);
    branding.push(circle(.25,.25,z).map(([x,y,d])=>[x+.17,y-.28,d]));
  }
  function vessel(y){return .40+.36*Math.cos((y+.8)*2.8)+.17*Math.sin((y+.91)*5.4);}
  const object=[];
  for(let i=0;i<=12;i++){
    const y=-.90+i*.15,r=vessel(y);
    object.push(curve(t=>[r*Math.cos(t),y,r*Math.sin(t)]));
  }
  for(let i=0;i<8;i++){
    const a=twoPi*i/8;
    object.push(Array.from({length:49},(_,j)=>{
      const y=-.9+1.8*j/48;return [vessel(y)*Math.cos(a),y,vessel(y)*Math.sin(a)];
    }));
  }
  const bot=[roundedPlate(.86,.57,.24,.34),roundedPlate(.86,.57,.24,-.34)];
  for(const x of [-.61,.61])for(const y of [-.57,.57])bot.push([[x,y,-.34],[x,y,.34]]);
  for(const x of [-.31,.31])bot.push(circle(.095,.135,.35).map(([u,v,z])=>[u+x,v+.09,z]));
  bot.push([[-.23,-.22,.35],[.23,-.22,.35]],[[0,.57,0],[0,.86,0]],circle(.105,.105).map(([x,y,z])=>[x,.96+y,z]));
  const models=[identity,branding,object,bot];
  const modelColors = [
    [49,79,173],
    [162,75,43],
    [36,38,36],
    [32,108,82]
  ];
  const contexts=nodes.map(n=>n.querySelector('canvas').getContext('2d'));
  const modelGlows = modelColors.map((color,i) => i === 2 ? 'none' :
    'drop-shadow(0 0 3px rgba('+color.join(',')+',.32))');
  contexts.forEach((ctx,i) => { if (ctx) ctx.canvas.style.filter = modelGlows[i]; });
  function drawModel(i,time,scale,ctx=contexts[i]){
    if(!ctx)return;
    const side=ctx.canvas.width, px=side*.37;
    const yaw=[.34,-.55,.52,-.24][i]+.28*Math.sin(time*.6+i);
    const pitch=[-.23,-.3,-.25,-.14][i]+.08*Math.sin(time*.47);
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch);
    ctx.clearRect(0,0,side,side);
    ctx.lineWidth=Math.max(1,side/137);ctx.lineCap='round';ctx.lineJoin='round';
    for(const line of models[i]){
      let depth=0;
      ctx.beginPath();
      line.forEach(([x,y,z],j)=>{
        const xx=cy*x+sy*z, zz=cy*z-sy*x, yy=cx*y-sx*zz, d=sx*y+cx*zz;
        const k=px/(1-.13*d); depth+=d;
        if(j)ctx.lineTo(side/2+xx*k,side/2-yy*k);else ctx.moveTo(side/2+xx*k,side/2-yy*k);
      });
      ctx.strokeStyle='rgba('+modelColors[i].join(',')+','+Math.min(1,.77+depth/line.length*.24+scale*.09)+')';
      ctx.stroke();
    }
  }
  let position = 0, target = 0;
  let visible = false, frame = 0, last = 0, clock = 0;
  const count = nodes.length;
  const counter = section.querySelector('.lab-count');
  const controls = section.querySelector('.lab-controls');
  const track = stage.querySelector('.lab-track');
  const wrap = value => ((value % count) + count) % count;
  const topics = ['identity','branding','mockups','bots'];
  const captions = [
    'Знак, шрифт и цвет работают вместе. По ним бренд узнают на экране, в печати и в движении.',
    'Находим идею бренда и переводим её в название, голос и оформление носителей.',
    'Ставим свет и подбираем материал, чтобы показать форму и фактуру предмета с нужного ракурса.',
    'Строим короткие диалоги, в которых можно выбрать услугу, задать вопрос и оставить заявку.'
  ];
  const slots = [-1,0,1].map(offset => {
    const article = document.createElement('article');
    article.className = 'lab-feature';
    article.innerHTML = '<a><span class="lab-seat" aria-hidden="true"></span><h3></h3></a><p></p>';
    features.append(article);
    return {offset, seat:article.querySelector('.lab-seat'), link:article.querySelector('a'),
      title:article.querySelector('h3'), caption:article.querySelector('p')};
  });
  function setFeatures() {
    for (const slot of slots) {
      const i = wrap(target + slot.offset);
      slot.index = i;
      slot.title.textContent = nodes[i].querySelector('span').textContent;
      slot.caption.textContent = captions[i];
      slot.link.href = '#direction-' + topics[i];
    }
  }
  setFeatures();
  let layout, layoutDirty = true, lastTravel = -1, lastPosition = -1;
  const clamp = n => Math.max(0,Math.min(1,n));
  const mix = (from,to,t) => from + (to-from)*t;
  function measure() {
    layoutDirty = true;
    const orbit = stage.getBoundingClientRect();
    layout = {width:orbit.width, height:orbit.height, size:nodes[0].offsetWidth,
      top: orbit.top + scrollY, centeringStart:orbit.top + scrollY + orbit.height/2,
      featureCenter: Infinity};
    for (const slot of slots) {
      const r = slot.seat.getBoundingClientRect();
      slot.x = r.left-orbit.left + r.width/2;
      slot.y = r.top-orbit.top + r.height/2;
      slot.size = r.width;
      const article = slot.seat.closest('.lab-feature').getBoundingClientRect();
      layout.featureCenter = Math.min(layout.featureCenter, scrollY + article.top + article.height/2);
    }
  }

  function select(next) {
    target = next;
    const selected = wrap(next);
    nodes.forEach((node, i) => node.setAttribute('aria-pressed', String(i === selected)));
    description.textContent = copy[selected];
    counter.textContent = String(selected + 1).padStart(2, '0') + ' / ' + String(count).padStart(2, '0');
    setFeatures();
    measure();
    refresh();
  }

  function draw(now) {
    frame = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min(60, now - last);
    last = now;
    if (!reduced.matches) clock += dt * .001;
    position += reduced.matches ? target - position : (target - position) * (1 - Math.exp(-dt / 130));
    if (Math.abs(target - position) < .001) position = target;

    if (!layout) measure();
    const transitionStart = layout.centeringStart - innerHeight*.42;
    const transitionEnd = Math.max(transitionStart + 180,layout.featureCenter - innerHeight*.64);
    const progress = clamp((scrollY-transitionStart) / (transitionEnd-transitionStart));
    const travel = reduced.matches ? Number(progress >= .5) : progress*progress*(3-2*progress);
    const orbitOpacity = 1-clamp(travel*2.5);
    const updateLayout = layoutDirty || travel !== lastTravel || position !== lastPosition;
    if (updateLayout) {
      track.style.opacity = orbitOpacity;
      controls.style.opacity = orbitOpacity;
      controls.inert = orbitOpacity < .05;
      features.style.setProperty('--caption', clamp((travel-.46)/.46));
    }
    nodes.forEach((node, i) => {
      const angle = (i - position) * twoPi / count;
      const depth = (Math.cos(angle) + 1) / 2;
      const slot = slots.find(s => s.index === i);
      let scale = .62 + .38 * depth;
      let x = (.5+.5*Math.sin(angle))*layout.width, y = depth*layout.height;
      if (slot) {
        x = mix(x,slot.x,travel);
        y = mix(y,slot.y,travel);
        scale = mix(scale,slot.size/layout.size,travel);
      }
      if (updateLayout) {
        node.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%, -50%) scale(' + scale + ')';
        node.style.zIndex = String(1 + Math.round(depth * 100));
        node.style.opacity = slot ? mix(.76+.24*depth,1,travel) : orbitOpacity*(.76+.24*depth);
        labels[i].style.opacity = orbitOpacity;
        node.inert = travel > .45;
        node.style.setProperty('--label-scale', 1.2 - .2 * depth);
      }
      const screenY = layout.top + y - scrollY;
      const half = layout.size * scale / 2;
      if ((slot || orbitOpacity > .01) && screenY + half > 0 && screenY - half < innerHeight &&
          (reduced.matches || now - paintTimes[i] >= (coarse.matches ? 50 : 33))) {
        drawModel(i, clock, scale);
        paintTimes[i] = now;
      }
    });
    layoutDirty = false;
    lastTravel = travel;
    lastPosition = position;
    if (!reduced.matches || position !== target) frame = requestAnimationFrame(draw);
  }
  function refresh() {
    if (visible && !frame && !document.hidden) frame = requestAnimationFrame(draw);
  }
  section.querySelectorAll('[data-step]').forEach(button => {
    button.addEventListener('click', () => select(target + Number(button.dataset.step)));
  });
  nodes.forEach((node, i) => node.addEventListener('click', () => {
    const nearest = Math.round(position);
    const offset = wrap(i - nearest + count / 2) - count / 2;
    select(nearest + offset);
  }));
  const resize = new ResizeObserver(()=>{
    measure();
    for(const ctx of contexts){
      if(!ctx)continue;
      const s=Math.ceil(Math.max(ctx.canvas.clientWidth,...slots.map(slot=>slot.size))*Math.min(devicePixelRatio,2));
      if(s && ctx.canvas.width!==s){ctx.canvas.width=s;ctx.canvas.height=s;}
    }
    paintTimes.fill(-Infinity);
    refresh();
  });
  [stage,panel,features,...slots.map(s=>s.seat)].forEach(el=>resize.observe(el));
  addEventListener('scroll',refresh,{passive:true});
  const botCanvas = document.querySelector('.bot-specimen canvas');
  botCanvas.style.filter = modelGlows[3];
  new ResizeObserver(() => {
    const size = Math.round(botCanvas.clientWidth*Math.min(devicePixelRatio,2));
    if (size) {
      botCanvas.width = botCanvas.height = size;
      drawModel(3,.8,1,botCanvas.getContext('2d'));
    }
  }).observe(botCanvas);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;refresh();}).observe(section);
  reduced.addEventListener('change',refresh);document.addEventListener('visibilitychange',refresh);
})();
