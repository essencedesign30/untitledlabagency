(() => {
  const section = document.querySelector('.lab-orbit');
  if (!section) return;
  const stage = section.querySelector('.lab-stage');
  const nodes = [...stage.querySelectorAll('.lab-node')];
  const folder = stage.querySelector('.lab-folder');
  const folderTrigger = stage.querySelector('.folder-trigger');
  const paintTimes = nodes.map(() => -Infinity);
  const coarse = matchMedia('(pointer: coarse)');
  const description = section.querySelector('.lab-description');
  const copy = [
    'Разрабатываем визуальный язык бренда. Связываем знак, типографику и носители в систему, которая работает в каждой точке контакта.',
    'Находим идею бренда и переводим её в позиционирование, голос и дизайн. Помогаем говорить с аудиторией последовательно и узнаваемо.',
    'Показываем продукт до его производства. Создаём 3D-мокапы, подбираем материалы и свет для презентаций и цифровых витрин.',
    'Автоматизируем диалог с аудиторией. Проектируем ботов для заявок, поддержки и выбора услуг с понятным маршрутом до результата.'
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
    [122,157,255],
    [230,154,105],
    [179,188,202],
    [115,204,166]
  ];
  const contexts=nodes.map(n=>n.querySelector('canvas').getContext('2d'));
  const modelGlows = modelColors.map(c => 'drop-shadow(0 0 4px rgb('+c.join(' ')+' / 30%)) drop-shadow(0 0 13px rgb('+c.join(' ')+' / 12%))');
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
  const order=[1,0,2,3];
  const titles=nodes.map(node=>node.querySelector('span').textContent);
  const caption=stage.querySelector('.folder-caption');
  const title=caption.querySelector('h3');
  const counter=stage.querySelector('.lab-count');
  const topics=['identity','branding','mockups','bots'];
  let index=0,desired=0,active=order[0],direction=1;
  let phase='waiting',opened=false,reveal=0,from=0,phaseAt=0;
  let frame=0,visible=false,last=0,clock=0,layout=null;
  let gesture=null,suppressClick=false;
  const clamp=n=>Math.max(0,Math.min(1,n));
  const ease=n=>1-Math.pow(1-clamp(n),3);
  function activate(next) {
    index=next;active=order[index];
    nodes.forEach((node,i)=>{node.hidden=i!==active;node.setAttribute('aria-pressed',String(i===active));});
    title.textContent=titles[active];description.textContent=copy[active];
    counter.textContent=String(index+1).padStart(2,'0')+' / 04';
    folder.style.setProperty('--folder-rgb',modelColors[active].join(' '));
    folder.dataset.direction=topics[active];
    stage.dataset.direction=topics[active];
  }
  function enter() { phase='enter';phaseAt=performance.now();reveal=0;refresh(); }
  function exit() { from=reveal;phase='exit';phaseAt=performance.now();refresh(); }
  function choose(step) {
    direction=Math.sign(step)||1;desired=(desired+step+order.length)%order.length;
    if(!opened) {activate(desired);return;}
    if(phase!=='exit') exit();
  }
  function replay() {
    if(!opened) {opened=true;enter();return;}
    desired=index;if(phase!=='exit') exit();
  }
  function measure() {
    const r=stage.getBoundingClientRect();
    const size=parseFloat(getComputedStyle(nodes[active]).width)||120;
    const style=getComputedStyle(stage);
    layout={width:r.width,top:r.top+scrollY,size,
      center:parseFloat(style.getPropertyValue('--icon-center'))||195,
      mouth:parseFloat(style.getPropertyValue('--folder-mouth'))||270};
    const side=Math.ceil(size*Math.min(devicePixelRatio,1.5));
    for(const ctx of contexts) if(ctx && side && ctx.canvas.width!==side) ctx.canvas.width=ctx.canvas.height=side;
    paintTimes.fill(-Infinity);refresh();
  }
  function draw(now) {
    frame=0;
    if(!visible || document.hidden) return;
    if(!reduced.matches && now-last<1000/30) {frame=requestAnimationFrame(draw);return;}
    const dt=Math.min(60,Math.max(0,now-last));last=now;
    if(!reduced.matches) clock+=dt*.001;
    if(!layout) measure();
    if(phase==='exit') {
      reveal=reduced.matches?0:from*(1-ease((now-phaseAt)/460));
      if(reveal<.001) {activate(desired);phase='enter';phaseAt=now;reveal=0;}
    } else if(phase==='enter') {
      reveal=reduced.matches?1:ease((now-phaseAt)/1100);
      if(reveal>.9999) {reveal=1;phase='idle';}
    }
    stage.dataset.phase=phase;
    const arc=Math.sin(Math.PI*reveal);
    const x=layout.width*(550/1086)*(1-reveal)+layout.width*.5*reveal-direction*arc*layout.width*.12;
    const y=(layout.mouth+65)*(1-reveal)+layout.center*reveal-arc*Math.min(100,layout.size*.4);
    const node=nodes[active];
    node.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%) rotate('+((1-reveal)*direction*-48)+'deg) scale('+(.12+.88*reveal)+')';
    node.style.zIndex='20';node.style.opacity=clamp(reveal*4);
    const textOpacity=clamp((reveal-.65)/.35);
    caption.style.opacity=textOpacity;
    caption.style.transform='translate(-50%,'+((1-textOpacity)*12)+'px)';
    const screenY=layout.top+y-scrollY;
    const onScreen=screenY+layout.size/2>0 && screenY-layout.size/2<innerHeight;
    if(onScreen && (reduced.matches || now-paintTimes[active]>=(coarse.matches?50:33))) {
      drawModel(active,clock,1);paintTimes[active]=now;
    }
    if((!reduced.matches && onScreen) || (phase!=='idle' && phase!=='waiting')) frame=requestAnimationFrame(draw);
  }
  function refresh() {if(visible && !frame && !document.hidden) frame=requestAnimationFrame(draw);}
  stage.querySelectorAll('[data-step]').forEach(button=>button.addEventListener('click',()=>choose(Number(button.dataset.step))));
  nodes.forEach(node=>node.addEventListener('click',replay));
  folderTrigger.addEventListener('click',replay);
  stage.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();choose(event.key==='ArrowRight'?1:-1);
  });
  stage.addEventListener('pointerdown',event=>{
    if(!event.isPrimary || event.button!==0 || event.target.closest('.lab-controls')) return;
    gesture={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
  });
  stage.addEventListener('pointermove',event=>{
    if(!gesture || event.pointerId!==gesture.id) return;
    const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
    if(!gesture.moved && Math.abs(dx)>14 && Math.abs(dx)>Math.abs(dy)*1.4) {
      gesture.moved=true;stage.setPointerCapture(event.pointerId);
    }
    if(gesture.moved) event.preventDefault();
  });
  stage.addEventListener('pointerup',event=>{
    if(!gesture || event.pointerId!==gesture.id) return;
    const held=gesture;gesture=null;
    if(stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
    if(held.moved) {
      suppressClick=true;choose(event.clientX<held.x?1:-1);
      requestAnimationFrame(()=>suppressClick=false);
    }
  });
  stage.addEventListener('pointercancel',()=>gesture=null);
  stage.addEventListener('click',event=>{if(suppressClick){event.preventDefault();event.stopImmediatePropagation();}},true);
  activate(0);
  new ResizeObserver(measure).observe(stage);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(!opened && entry.intersectionRatio>=.2) {opened=true;enter();}
    refresh();
  },{threshold:[0,.2]}).observe(stage);
  addEventListener('scroll',refresh,{passive:true});
  addEventListener('resize',measure);
  reduced.addEventListener('change',refresh);document.addEventListener('visibilitychange',refresh);
  const botCanvas=document.querySelector('.bot-specimen canvas');
  botCanvas.style.filter=modelGlows[3];
  new ResizeObserver(()=>{
    const size=Math.round(botCanvas.clientWidth*Math.min(devicePixelRatio,1.5));
    if(size) {botCanvas.width=botCanvas.height=size;drawModel(3,.8,1,botCanvas.getContext('2d'));}
  }).observe(botCanvas);
})();
