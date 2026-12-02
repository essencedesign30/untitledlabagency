import * as THREE from './vendor/three.module.js';
import { createPhone,createChromeBook,createLinkedRings } from './contact-models.js';

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const coarse=matchMedia('(max-width:700px), (pointer: coarse)');
function mount(element) {
  const isPhone=element.dataset.referenceObject==='phone';
  const isBook=element.dataset.referenceObject==='book';
  const canvas=element.querySelector('canvas');
  let renderer;
  try {renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});}
  catch {element.classList.add('asset-error');return;}
  renderer.setClearColor(0,0);renderer.setPixelRatio(Math.min(devicePixelRatio,coarse.matches?1:1.35));
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=isPhone?.95:1.1;
  renderer.transmissionResolutionScale=coarse.matches?.25:.5;
  renderer.shadowMap.enabled=isPhone;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(32,1,.1,50);
  const studio=new THREE.Scene();studio.background=isPhone?new THREE.Color(.065,.065,.065):new THREE.Color(.09,.10,.13);
  const lightMaterial=new THREE.MeshBasicMaterial({color:new THREE.Color(6,6,6),side:THREE.DoubleSide});
  for(const [w,h,x,y,z] of [[2.3,6,-4,2,3],[1.4,5,4,0,3],[7,1,0,5,2],[5,1,0,-3,4]]) {
    const panel=new THREE.Mesh(new THREE.PlaneGeometry(w,h),lightMaterial);panel.position.set(x,y,z);panel.lookAt(0,0,0);studio.add(panel);
  }
  if(!isPhone) {
    const ceiling=new THREE.Mesh(new THREE.PlaneGeometry(6,4.5),lightMaterial);
    ceiling.position.set(-1,4,-3.5);ceiling.lookAt(0,0,0);studio.add(ceiling);
  }
  const pmrem=new THREE.PMREMGenerator(renderer),environment=pmrem.fromScene(studio,.035,.1,100,{size:coarse.matches?128:256});
  studio.children.forEach(p=>p.geometry.dispose());lightMaterial.dispose();pmrem.dispose();scene.environment=environment.texture;
  scene.environmentIntensity=isPhone?.7:1.1;
  scene.add(new THREE.HemisphereLight(isPhone?0xf4f4f4:0xf1f4ff,isPhone?0x171717:0x30251b,isPhone?.65:1.5));
  const key=new THREE.DirectionalLight(isPhone?0xffffff:0xffedcf,3.5);key.position.set(-3,5,6);scene.add(key);
  const fill=new THREE.DirectionalLight(isPhone?0xdddddd:0xb7d3ff,isPhone?.65:2);fill.position.set(4,1,2);scene.add(fill);
  if(isPhone) {
    key.castShadow=true;key.shadow.mapSize.set(coarse.matches?256:512,coarse.matches?256:512);
    Object.assign(key.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:.1,far:15});
    key.shadow.bias=-.0003;key.shadow.normalBias=.015;key.shadow.radius=3;
  }
  const rig=new THREE.Group();scene.add(rig);
  const model=isPhone?createPhone():isBook?createChromeBook():createLinkedRings();
  if(isPhone)model.traverse(object=>{if(object.isMesh){object.castShadow=!object.material.transparent;object.receiveShadow=true;}});
  const box=new THREE.Box3().setFromObject(model),center=box.getCenter(new THREE.Vector3());
  let radius=0;
  const vertex=new THREE.Vector3();
  // Fit the real vertices, so an empty box corner doesn't make the model tiny.
  model.traverse(object=>{
    const positions=object.geometry?.attributes.position;if(!positions)return;
    for(let i=0;i<positions.count;i++){
      vertex.fromBufferAttribute(positions,i).applyMatrix4(object.matrixWorld).sub(center);
      radius=Math.max(radius,vertex.length());
    }
  });
  model.position.sub(center);rig.add(model);
  const baseYaw=isPhone?-.42:-.34;
  let frame=0,last=0,clock=0,spinAngle=0,visible=false,w=0,h=0,drag=null,touch=null,blockClickUntil=0;
  let yaw=baseYaw,pitch=isPhone?.13:isBook?.62:-.12,targetYaw=yaw,targetPitch=pitch,hover=0,targetHover=0,parallax=0;
  function draw(now,force=false) {
    frame=0;if(!visible || document.hidden)return;
    if(!force && !reduced.matches && now-last<1000/(coarse.matches?24:30)){frame=requestAnimationFrame(draw);return;}
    const dt=Math.min(.06,Math.max(0,(now-last)/1000));last=now;
    if(!reduced.matches)clock+=dt;
    if(!isPhone && !reduced.matches && !drag && !touch?.horizontal)spinAngle=(spinAngle+dt*(isBook?.2:.1))%(Math.PI*2);
    const ease=reduced.matches?1:1-Math.exp(-dt*12);
    yaw+=(targetYaw-yaw)*ease;pitch+=(targetPitch-pitch)*ease;hover+=(targetHover-hover)*ease;
    rig.rotation.set(pitch,yaw+spinAngle+parallax*.09,0);
    rig.position.y=reduced.matches?0:.028*Math.sin(clock*.65);
    model.userData.update?.(reduced.matches?0:clock,hover);
    renderer.render(scene,camera);element.dataset.yaw=(yaw+spinAngle).toFixed(3);
    if(!reduced.matches || Math.abs(targetYaw-yaw)+Math.abs(targetPitch-pitch)>.001)frame=requestAnimationFrame(draw);
  }
  function refresh(){if(visible && !frame && !document.hidden){last=performance.now();frame=requestAnimationFrame(draw);}}
  function size(){
    const width=Math.max(1,Math.round(canvas.clientWidth)),height=Math.max(1,Math.round(canvas.clientHeight));
    if(width!==w || height!==h){
      w=width;h=height;renderer.setSize(w,h,false);camera.aspect=w/h;
      const half=THREE.MathUtils.degToRad(camera.fov/2),narrow=Math.min(half,Math.atan(Math.tan(half)*camera.aspect));
      camera.position.set(0,.1,radius/Math.sin(narrow)*1.08);camera.lookAt(0,0,0);camera.updateProjectionMatrix();
      cancelAnimationFrame(frame);frame=0;draw(performance.now(),true);
    }
  }
  const resize=new ResizeObserver(size);resize.observe(canvas);
  const visibility=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh();});visibility.observe(canvas);
  element.dataset.renderer='three';element.dataset.ready='true';
  element.addEventListener('pointerdown',event=>{
    if(event.pointerType==='touch' || !event.isPrimary || event.button!==0)return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,yaw:targetYaw,pitch:targetPitch,moved:false};
  });
  element.addEventListener('pointermove',event=>{
    if(event.pointerType==='touch')return;
    const rect=element.getBoundingClientRect();parallax=(event.clientX-rect.left)/rect.width*2-1;targetHover=1;
    if(drag && drag.id===event.pointerId){
      const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
      if(Math.hypot(dx,dy)>8){drag.moved=true;element.setPointerCapture(event.pointerId);blockClickUntil=performance.now()+650;}
      if(drag.moved){event.preventDefault();targetYaw=drag.yaw+dx/rect.width*Math.PI*2;targetPitch=THREE.MathUtils.clamp(drag.pitch+dy/rect.height*1.5,-.9,.9);}
    }
    refresh();
  });
  element.addEventListener('pointerup',event=>{
    if(drag?.moved)blockClickUntil=performance.now()+650;
    drag=null;if(element.hasPointerCapture(event.pointerId))element.releasePointerCapture(event.pointerId);
  });
  element.addEventListener('pointercancel',()=>drag=null);
  element.addEventListener('pointerleave',()=>{parallax=0;targetHover=0;refresh();});
  element.addEventListener('touchstart',event=>{
    if(event.touches.length!==1){touch=null;return;}
    const point=event.touches[0];touch={id:point.identifier,x:point.clientX,y:point.clientY,yaw:targetYaw,horizontal:false};
  },{passive:true});
  element.addEventListener('touchmove',event=>{
    if(!touch || event.touches.length!==1){touch=null;return;}
    const point=[...event.touches].find(p=>p.identifier===touch.id);if(!point)return;
    const dx=point.clientX-touch.x,dy=point.clientY-touch.y;
    if(Math.abs(dx)>12 && Math.abs(dx)>Math.abs(dy)*1.25)touch.horizontal=true;
    if(touch.horizontal){event.preventDefault();blockClickUntil=performance.now()+650;targetYaw=touch.yaw+dx/element.clientWidth*Math.PI*2;refresh();}
  },{passive:false});
  element.addEventListener('touchend',event=>{if(touch?.horizontal){event.preventDefault();blockClickUntil=performance.now()+650;}touch=null;},{passive:false});
  element.addEventListener('touchcancel',()=>touch=null,{passive:true});
  element.addEventListener('click',event=>{if(performance.now()<blockClickUntil){event.preventDefault();event.stopImmediatePropagation();}},true);
  document.addEventListener('visibilitychange',refresh);reduced.addEventListener('change',refresh);
  addEventListener('pagehide',event=>{
    if(event.persisted)return;
    cancelAnimationFrame(frame);resize.disconnect();visibility.disconnect();
    const geometries=new Set(),materials=new Set(),textures=new Set();
    scene.traverse(object=>{if(object.geometry)geometries.add(object.geometry);if(object.material)materials.add(object.material);});
    for(const material of materials){for(const value of Object.values(material))if(value?.isTexture)textures.add(value);material.dispose();}
    geometries.forEach(g=>g.dispose());textures.forEach(t=>t.dispose());environment.dispose();renderer.dispose();
  },{once:true});
}
const lazy=new IntersectionObserver((entries,observer)=>{
  for(const entry of entries)if(entry.isIntersecting){observer.unobserve(entry.target);mount(entry.target);}
},{rootMargin:'160px 0px'});
document.querySelectorAll('[data-reference-object]').forEach(element=>lazy.observe(element));
