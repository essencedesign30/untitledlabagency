import * as THREE from './vendor/three.module.js';
import { createLetterLGeometry } from './brand-model.js';

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const coarse=matchMedia('(max-width:700px), (pointer: coarse)');
function mount(canvas) {
  let renderer;
  try { renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true}); }
  catch { canvas.hidden=true;return; }
  renderer.setClearColor(0,0);
  renderer.setPixelRatio(Math.min(devicePixelRatio,coarse.matches?1:1.25));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.transmissionResolutionScale=coarse.matches?.125:.25;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(35,1,.1,30);
  camera.position.z=9;
  const studio=new THREE.Scene();studio.background=new THREE.Color(.008,.008,.008);
  const lightMaterial=new THREE.MeshBasicMaterial({color:new THREE.Color(6,6,6),side:THREE.DoubleSide});
  for(const [w,h,x,y,z] of [[2,7,-4,1,3],[1,6,3,0,4],[7,.7,0,3,2.5]]) {
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(w,h),lightMaterial);
    plane.position.set(x,y,z);plane.lookAt(0,0,0);studio.add(plane);
  }
  const pmrem=new THREE.PMREMGenerator(renderer),environment=pmrem.fromScene(studio,.025,.1,100,{size:coarse.matches?128:256});
  scene.environment=environment.texture;
  studio.children.forEach(p=>p.geometry.dispose());lightMaterial.dispose();pmrem.dispose();
  const material=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.025,metalness:0,
    transmission:1,thickness:1.3,ior:1.52,dispersion:3,envMapIntensity:.85,clearcoat:.3});
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <transmission_pars_fragment>',
      THREE.ShaderChunk.transmission_pars_fragment
        .replace('vec4 transmittedLight;','vec4 transmittedLight = vec4(0.0);')
        .replace('return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );',`
          float axis=fragCoord.x+fragCoord.y*.52;
          float a=smoothstep(.2,.27,axis)*(1.0-smoothstep(.32,.38,axis));
          float b=smoothstep(.74,.79,axis)*(1.0-smoothstep(.82,.90,axis));
          return vec4(vec3(.018+.72*a+.52*b),1.0);
        `));
  };
  const geometry=createLetterLGeometry({compact:coarse.matches}),letter=new THREE.Mesh(geometry,material);scene.add(letter);
  const key=new THREE.DirectionalLight(0xffffff,2);key.position.set(-3,4,5);scene.add(key);
  const isStudio=!!canvas.closest('.studio-head');
  let frame=0,visible=false,last=0,pointer=0,w=0,h=0,studioOffsetX=0,studioScale=1,clock=0;
  function draw(now,force=false) {
    frame=0;if(!visible || document.hidden)return;
    if(!force && !reduced.matches && now-last<1000/(coarse.matches?24:30)) {frame=requestAnimationFrame(draw);return;}
    if(!reduced.matches)clock+=Math.min(.06,Math.max(0,(now-last)/1000));
    last=now;const t=clock*.35;
    letter.rotation.set(-.17+.035*Math.sin(t*.6),-.4+.14*Math.sin(t)+pointer*.2,-.15);
    letter.position.set(studioOffsetX,.12*Math.sin(t),0);
    letter.scale.setScalar(studioScale);
    renderer.render(scene,camera);
    if(!reduced.matches)frame=requestAnimationFrame(draw);
  }
  function refresh(){if(visible && !document.hidden && !frame){last=performance.now();frame=requestAnimationFrame(draw);}}
  function size(){
    const width=Math.max(1,Math.round(canvas.clientWidth)),height=Math.max(1,Math.round(canvas.clientHeight));
    if(width!==w || height!==h){
      w=width;h=height;renderer.setSize(w,h,false);camera.aspect=w/h;
      camera.position.z=w<h?10:8.3;camera.updateProjectionMatrix();
      if(isStudio) {
        const viewWidth=2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*camera.position.z*camera.aspect;
        studioOffsetX=viewWidth*(w<=700?.24:.31);
        studioScale=Math.min(.9,viewWidth*(w<=700?.48:.38)/3.3);
      }
      cancelAnimationFrame(frame);frame=0;draw(performance.now(),true);
    }
  }
  const resize=new ResizeObserver(size);resize.observe(canvas);
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;size();refresh();});observer.observe(canvas);
  canvas.parentElement.addEventListener('pointermove',event=>{
    if(event.pointerType==='touch')return;
    const r=canvas.getBoundingClientRect();pointer=Math.max(-1,Math.min(1,(event.clientX-r.left)/r.width*2-1));refresh();
  },{passive:true});
  canvas.parentElement.addEventListener('pointerleave',()=>{pointer=0;refresh();});
  document.addEventListener('visibilitychange',refresh);reduced.addEventListener('change',refresh);
  addEventListener('pagehide',event=>{
    if(event.persisted)return;
    cancelAnimationFrame(frame);resize.disconnect();observer.disconnect();
    geometry.dispose();material.dispose();environment.dispose();renderer.dispose();
  },{once:true});
}
const lazy=new IntersectionObserver((entries,observer)=>{
  for(const entry of entries)if(entry.isIntersecting){observer.unobserve(entry.target);mount(entry.target);}
},{rootMargin:'180px 0px'});
document.querySelectorAll('[data-brand-model="L"]').forEach(canvas=>lazy.observe(canvas));
