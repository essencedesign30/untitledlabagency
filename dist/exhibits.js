// Studio objects are closed tubes swept along three different space curves.
const quietMotion = matchMedia('(prefers-reduced-motion: reduce)');
const tau = Math.PI * 2;
function normalize(v) {
  const length = Math.hypot(...v);
  return v.map(x => x / length);
}
function cross(a,b) {
  return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
}
function sculpture(kind, segments = 96, sides = 24, framingPoints) {
  const faces=[];
  const loops=kind==='links'?2:1;
  for(let loop=0;loop<loops;loop++){
    function curve(t){
      if(kind==='links')return loop
        ? [.45+.66*Math.cos(t),.22*Math.sin(t),.7*Math.sin(t)]
        : [-.45+.7*Math.cos(t),.66*Math.sin(t),.12*Math.sin(t)];
      if(kind==='ribbon')return [1.17*Math.sin(t),.58*Math.sin(2*t),.58*Math.cos(t)];
      if (kind === 'knot') {
        const radius = .72 + .26 * Math.cos(2*t);
        return [radius*Math.cos(3*t),radius*Math.sin(3*t),.42*Math.sin(2*t)];
      }
      const radius=.79+.24*Math.cos(3*t);
      return [radius*Math.cos(2*t),radius*Math.sin(2*t),.45*Math.sin(3*t)];
    }
    const rings=[];
    for(let i=0;i<segments;i++){
      const t=tau*i/segments, center=curve(t), next=curve(t+.001);
      const tangent=normalize(next.map((x,j)=>x-center[j]));
      const u=normalize(cross(tangent,[0,0,1])),v=cross(tangent,u);
      const radius=kind==='links'?.17:.16+.055*Math.sin(t*2+.8);
      rings.push(Array.from({length:sides},(_,j)=>{
        const a=tau*j/sides;
        return center.map((x,k)=>x+radius*(Math.cos(a)*u[k]+Math.sin(a)*v[k]));
      }));
      if (framingPoints && i % 4 === 0) {
        for (let j = 0; j < sides; j += 4) framingPoints.push(rings[i][j]);
      }
    }
    for(let i=0;i<segments;i++)for(let j=0;j<sides;j++){
      const a=rings[i], b=rings[(i+1)%segments], k=(j+1)%sides;
      faces.push([a[j],b[j],b[k],a[k]]);
    }
  }
  return faces;
}
function metalRenderer(canvas, mesh, gl) {
  if(!gl)return null;
  const program=gl.createProgram();
  const vertex=`attribute vec3 point, normal; uniform vec2 angles, scale;
    varying vec3 n, local;
    vec3 rotatePoint(vec3 p){
      vec2 c=cos(angles), s=sin(angles);
      vec3 q=vec3(c.x*p.x+s.x*p.z,p.y,c.x*p.z-s.x*p.x);
      return vec3(q.x,c.y*q.y-s.y*q.z,c.y*q.z+s.y*q.y);
    }
    void main(){vec3 p=rotatePoint(point); n=rotatePoint(normal); local=point;
      gl_Position=vec4(p.xy*scale,-p.z*.23,1.-p.z*.12);}`;
  const fragment=`precision highp float; varying vec3 n, local;
    uniform int material;
    vec3 studioLight(vec3 ray){
      float horizon = ray.y + .16 * ray.x;
      vec3 light = mix(vec3(.18,.22,.23), vec3(.84,.89,.88), smoothstep(-.64,.76,horizon));
      float flag = exp(-14. * abs(horizon+.26)) * smoothstep(-.65,.15,ray.z);
      light *= 1. - .65 * flag;
      float panel = (1. - smoothstep(.11,.19,abs(ray.x+.46))) * smoothstep(-.2,.23,horizon);
      float strip = 1. - smoothstep(.016,.075,abs(horizon-.21));
      return mix(light,vec3(.99,1.,.98),max(panel,strip*.90));
    }
    void main(){vec3 norm=normalize(n);vec3 r=reflect(vec3(0.,0.,-1.),norm);
      float h=r.y+.15*r.x;
      vec3 c=mix(vec3(.20,.22,.22),vec3(.77,.8,.8),smoothstep(-.7,.65,h));
      float strip=1.-smoothstep(.025,.19,abs(h+.31));
      float high=exp(-18.*(r.x+.52)*(r.x+.52))*smoothstep(-.28,.42,h);
      c=mix(c,vec3(.98,.98,.94),max(strip*.91,high));
      float facing=abs(norm.z);
      float fresnel=.045+.955*pow(1.-facing,4.);
      if(material==1){
        vec3 front = faceforward(norm, vec3(0.,0.,-1.), norm);
        vec3 ray = refract(vec3(0.,0.,-1.), front, 1./1.48);
        float thickness = .21 + .96 * pow(1.-facing,.75);
        vec3 absorption = exp(-vec3(.99,.28,.18) * thickness);
        vec3 through = normalize(vec3(2.7*ray.xy+.18*local.xy,ray.z));
        vec3 transmission = mix(vec3(.85,.95,.94),studioLight(through),.53) * absorption;
        float caustic = 1.-smoothstep(.015,.095,abs(2.6*ray.y+.55*ray.x+.16*local.y+.38));
        transmission = mix(transmission,vec3(.95,1.,.99),caustic*.76);
        c = mix(transmission,studioLight(r),fresnel);
        c = mix(c,vec3(1.),max(high*.64,strip*.48));
      }else if(material==2){
        vec3 front = faceforward(norm,vec3(0.,0.,-1.),norm);
        float flow = .5+.5*sin(7.*local.x+3.*local.z+2.*sin(4.*local.y+local.x));
        float backlight = smoothstep(-.74,.9,dot(front,normalize(vec3(-.83,.51,-.23))));
        float thickness = .35 + .95 * facing + .24 * flow;
        vec3 honey = vec3(1.,.87,.59) * exp(-vec3(.26,.91,2.) * thickness);
        c = mix(honey*.68,vec3(1.,.72,.29),backlight*.70);
        c = mix(c,studioLight(r),fresnel*.75);
        c = mix(c,vec3(1.,.94,.8),max(strip*.38,high*.6));
      }else if(material==3){
        vec3 front = faceforward(norm,vec3(0.,0.,-1.),norm);
        float diffuse = .38 + .62 * max(0.,dot(front,normalize(vec3(-.5,.75,1.))));
        c = vec3(.56,.47,.77) * diffuse;
        c += vec3(.22,.20,.29) * pow(1.-facing,2.);
        c = mix(c,vec3(.95,.91,1.),high*.22+strip*.14);
      }
      gl_FragColor=vec4(c,1.);}`;
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);gl.attachShader(program,shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
  const normals=new Map();
  for(const [a,b,c,d] of mesh){
    const face=cross(b.map((x,i)=>x-a[i]),d.map((x,i)=>x-a[i]));
    for(const p of [a,b,c,d]){
      const sum=normals.get(p)||[0,0,0];
      face.forEach((n,i)=>sum[i]+=n);normals.set(p,sum);
    }
  }
  const data=[];
  for(const [a,b,c,d] of mesh)for(const p of [a,b,c,a,c,d])data.push(...p,...normalize(normals.get(p)));
  gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
  for(const [name,offset] of [['point',0],['normal',12]]){
    const id=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,3,gl.FLOAT,false,24,offset);
  }
  const rotation=gl.getUniformLocation(program,'angles'),size=gl.getUniformLocation(program,'scale');
  const material=canvas.dataset.material;
  gl.uniform1i(gl.getUniformLocation(program,'material'),
    ({glass:1,resin:2,ceramic:3})[material] || 0);
  gl.enable(gl.DEPTH_TEST);
  return (yaw,pitch,scale)=>{
    gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(rotation,yaw,pitch);gl.uniform2f(size,2*scale/canvas.width,2*scale/canvas.height);
    gl.drawArrays(gl.TRIANGLES,0,data.length/6);
  };
}
function fitContactModel(points, width, height, yaw, pitch) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch);
  let extentX = 0, extentY = 0;
  for (const [x,y,z] of points) {
    const depth = z*cy - x*sy;
    const perspective = 1 / (1 - .12*(y*sx + depth*cx));
    extentX = Math.max(extentX, Math.abs((x*cy + z*sy)*perspective));
    extentY = Math.max(extentY, Math.abs((y*cx - depth*sx)*perspective));
  }
  return Math.min(width*.475/extentX, height*.47/extentY);
}
function mountSculpture(canvas){
  const material=canvas.dataset.material;
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true});
  const kind=canvas.dataset.sculpture;
  const framingPoints = [];
  const mesh = material ? sculpture(kind, gl ? 144 : 72, gl ? 36 : 16, framingPoints) : sculpture(kind);
  const metal=metalRenderer(canvas,mesh,gl);
  if(!metal && gl){
    const fallback=canvas.cloneNode(false);canvas.replaceWith(fallback);canvas=fallback;
  }
  const ctx=metal?null:canvas.getContext('2d');
  if(!metal&&!ctx)return;
  let visible=false,frame=0,last=0,spin=.1,pointer=0,tilt=0;
  function draw(now){
    frame=0;
    if(!visible||document.hidden)return;
    if(!quietMotion.matches && now-last<1000/30){frame=requestAnimationFrame(draw);return;}
    if(!quietMotion.matches)spin+=Math.min(now-last,70)*.00013;
    last=now;
    tilt+=(pointer-tilt)*.1;
    const w=canvas.width,h=canvas.height;
    const yaw = material ? .22 + .48 * Math.sin(spin) + tilt : .45 + spin + tilt;
    const pitch = -.38 + .18 * Math.sin(spin);
    const scale = material ? fitContactModel(framingPoints,w,h,yaw,pitch) : Math.min(w*.33,h*.36);
    if(metal){
      metal(yaw,pitch,scale);
      if(!quietMotion.matches)frame=requestAnimationFrame(draw);
      return;
    }
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch);
    const projected=new Map();
    function project(v){
      if(projected.has(v))return projected.get(v);
      const x=v[0]*cy+v[2]*sy, z=v[2]*cy-v[0]*sy;
      const point=[x,v[1]*cx-z*sx,v[1]*sx+z*cx];
      projected.set(v,point);return point;
    }
    const polygons=mesh.map(face=>{
      const p=face.map(project);
      return {p,z:p.reduce((s,v)=>s+v[2],0)};
    }).sort((a,b)=>a.z-b.z);
    ctx.clearRect(0,0,w,h);
    for(const {p} of polygons){
      const u=p[1].map((x,i)=>x-p[0][i]),v=p[3].map((x,i)=>x-p[0][i]);
      let [nx,ny,nz]=normalize(cross(u,v));
      if(nz<0){nx=-nx;ny=-ny;nz=-nz;}
      const ry=2*ny*nz,rx=2*nx*nz;
      const band=Math.exp(-((ry+.22+.27*rx)**2)/.014);
      const light=Math.max(0,Math.min(1,.5+.49*ry));
      const g=Math.round(49+130*light+55*band+18*(1-nz)**2);
      const rgb=material==='glass'?[g*.67+42,g*.84+47,g*.88+49]:
        material==='resin'?[g*.8+66,g*.69+12,g*.38+8]:
        material==='ceramic'?[g*.58+38,g*.46+32,g*.72+54]:[g,g+2,g+5];
      ctx.fillStyle=ctx.strokeStyle='rgb('+rgb.join(' ')+')';
      ctx.beginPath();
      p.forEach(([x,y,z],i)=>{
        const s=scale/(1-z*.12);
        if(i)ctx.lineTo(w/2+x*s,h/2-y*s);else ctx.moveTo(w/2+x*s,h/2-y*s);
      });
      ctx.closePath();ctx.fill();ctx.lineWidth=.8;ctx.stroke();
    }
    if(!quietMotion.matches)frame=requestAnimationFrame(draw);
  }
  function queue(){if(visible&&!frame&&!document.hidden)frame=requestAnimationFrame(draw);}
  new ResizeObserver(()=>{
    const dpr = Math.min(devicePixelRatio,1.5,1000/Math.max(1,canvas.clientWidth));
    canvas.width=Math.max(1,Math.round(canvas.clientWidth*dpr));
    canvas.height=Math.max(1,Math.round(canvas.clientHeight*dpr));queue();
  }).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;queue();}).observe(canvas);
  canvas.parentElement.addEventListener('pointermove',e=>{
    const rect=canvas.getBoundingClientRect();
    pointer=.65*((e.clientX-rect.left)/rect.width-.5);queue();
  });
  canvas.parentElement.addEventListener('pointerleave',()=>{pointer=0;queue();});
  document.addEventListener('visibilitychange',queue);
  quietMotion.addEventListener('change',queue);
}
const sculptureObserver=new IntersectionObserver((entries,observer)=>{
  for(const entry of entries)if(entry.isIntersecting){observer.unobserve(entry.target);mountSculpture(entry.target);}
},{rootMargin:'180px 0px'});
document.querySelectorAll('[data-sculpture]').forEach(canvas=>sculptureObserver.observe(canvas));
const directions = document.querySelector('.direction-section');
if (directions && !directions.hasAttribute('data-direction-deck') && 'IntersectionObserver' in window && !quietMotion.matches) {
  const reveal = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.replace('waiting','revealed');
      observer.unobserve(entry.target);
    }
  }, { threshold: .12 });
  for (const [index,card] of [...directions.querySelectorAll('article')].entries()) {
    card.style.setProperty('--arrival-delay',index * .1 + 's');
  }
  const arrivals = [...directions.querySelectorAll('h2, article, .direction-copy'),
    ...document.querySelectorAll('.brief-card')];
  for (const element of arrivals) {
    element.classList.add('waiting');
    reveal.observe(element);
  }
  const miniatures = [...directions.querySelectorAll('.direction-art')].map(element => ({
    element, position: 0, target: 0, visible: false
  }));
  let parallaxFrame = 0, measureMiniatures = true, lastParallax = 0;
  function moveMiniatures(now) {
    parallaxFrame = 0;
    if (document.hidden || quietMotion.matches) return;
    if (measureMiniatures) {
      for (const miniature of miniatures) {
        const rect = miniature.element.getBoundingClientRect();
        miniature.visible = rect.bottom > -50 && rect.top < innerHeight + 50;
        const progress = (innerHeight / 2 - rect.top - rect.height / 2) / innerHeight;
        const limit = Math.min(18,rect.height * .055);
        miniature.target = Math.max(-limit,Math.min(limit,progress * 48));
      }
      measureMiniatures = false;
    }
    const ease = 1 - Math.exp(-Math.min(50,now-lastParallax) / 110);
    lastParallax = now;
    let moving = false;
    for (const miniature of miniatures) {
      if (!miniature.visible) continue;
      miniature.position += (miniature.target-miniature.position) * ease;
      if (Math.abs(miniature.target-miniature.position) < .04) miniature.position = miniature.target;
      else moving = true;
      miniature.element.style.setProperty('--parallax-y',miniature.position.toFixed(2)+'px');
    }
    if (moving) parallaxFrame = requestAnimationFrame(moveMiniatures);
  }
  function queueParallax() {
    measureMiniatures = true;
    if (!parallaxFrame) parallaxFrame = requestAnimationFrame(moveMiniatures);
  }
  addEventListener('scroll',queueParallax,{passive:true});
  addEventListener('resize',queueParallax);
  document.addEventListener('visibilitychange',queueParallax);
  quietMotion.addEventListener('change',() => {
    if (quietMotion.matches) {
      reveal.disconnect();
      for (const element of arrivals) element.classList.replace('waiting','revealed');
    }
    queueParallax();
  });
  queueParallax();
}
document.querySelector('.services').addEventListener('click',event=>{
  if(event.target.closest('a')) openPanel(null);
});

for(const button of document.querySelectorAll('[data-inquiry]')){
  button.addEventListener('click',()=>{
    const form=document.querySelector('#request form');
    document.querySelector('.form-status').textContent='';
    form.elements.topic.value=button.dataset.inquiry;
    document.querySelector('#request-title').textContent=button.dataset.inquiry==='Сотрудничество'?'Сотрудничество':'Обсудить проект';
    openPanel(document.querySelector('.contact'));
    form.elements.name.focus({preventScroll:true});
  });
}

const gate=document.querySelector('.studio-gate');
if(gate){
  const studioUrl = new URL('studio/', document.currentScript.src);
  const timer=gate.querySelector('.gate-timer'), output=timer.querySelector('span');
  let remaining=12000, last=0, frame=0, visible=false, holding=false, leaving=false;
  function tick(now){
    frame=0;
    if(!visible||document.hidden||leaving)return;
    if(last)remaining-=Math.min(now-last,200)*(holding?7:1);
    last=now;
    output.textContent='00:'+String(Math.ceil(Math.max(0,remaining)/1000)).padStart(2,'0');
    timer.style.setProperty('--progress',(1-Math.max(0,remaining)/12000)*360+'deg');
    if(remaining<=0){
      leaving=true;
      const rect=timer.getBoundingClientRect();
      const cover=document.createElement('div');
      cover.className='studio-curtain';
      document.body.append(cover);
      const animation=cover.animate([
        {clipPath:'inset('+rect.top+'px '+(innerWidth-rect.right)+'px '+(innerHeight-rect.bottom)+'px '+rect.left+'px round 40px)'},
        {clipPath:'inset(0 round 0px)'}
      ],{duration:quietMotion.matches?0:620,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'});
      animation.finished.then(()=>location.assign(studioUrl));
    }else frame=requestAnimationFrame(tick);
  }
  function resume(){last=0;if(visible&&!frame&&!document.hidden&&!leaving)frame=requestAnimationFrame(tick);}
  function release(){holding=false;timer.classList.remove('held');}
  function hold(){holding=true;timer.classList.add('held');}
  new IntersectionObserver(([entry])=>{
    visible=entry.intersectionRatio>=.55;
    if(!visible)release();resume();
  },{threshold:[0,.55]}).observe(gate);
  timer.addEventListener('pointerdown',e=>{if(e.button===0){timer.setPointerCapture(e.pointerId);hold();}});
  timer.addEventListener('keydown',e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();hold();}});
  for(const event of ['keyup','pointerup','pointercancel','lostpointercapture','blur'])timer.addEventListener(event,release);
  document.addEventListener('visibilitychange',()=>{release();resume();});
  window.addEventListener('pageshow',e=>{
    if(e.persisted){document.querySelector('.studio-curtain')?.remove();leaving=false;remaining=12000;release();resume();}
  });
}
