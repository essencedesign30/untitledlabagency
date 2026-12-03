import * as THREE from 'three';
import { SVGLoader } from './vendor/SVGLoader.js';
import { createLetterLGeometry } from './brand-model.js';
import { sculpturePlacement,heroRefractionBlend } from './sculpture-placement.js';
import { bindSculptureInput,convexHull } from './sculpture-input.js';

const control = document.querySelector('.reaction');
const canvas = control.querySelector('canvas');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width:700px), (pointer: coarse)');

function createSolid(svg, material,compact=false) {
  const group = new THREE.Group();
  const paths = new SVGLoader().parse(svg).paths;
  const geometries = paths.flatMap(path => SVGLoader.createShapes(path).map(shape =>
    new THREE.ExtrudeGeometry(shape, {
      depth: 38, bevelEnabled: true, bevelThickness: 8,
      bevelSize: 7, bevelSegments: compact?2:4, curveSegments: compact?12:18, steps: 1
    })
  ));
  const bounds = new THREE.Box3();
  for (const geometry of geometries) {
    geometry.computeBoundingBox();
    bounds.union(geometry.boundingBox);
  }
  const center = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  const scale = Math.min(4.3/size.x,2.3/size.y);
  for (const geometry of geometries) {
    geometry.translate(-center.x,-center.y,-center.z);
    geometry.scale(scale,-scale,scale);
    // Mirroring SVG's downward y-axis also reverses triangle winding.
    const positions = geometry.attributes.position;
    const normals = geometry.attributes.normal;
    for (let i = 0; i < positions.count; i += 3) {
      for (const attribute of [positions,normals]) {
        for (let axis = 0; axis < 3; axis++) {
          const a = (i+1)*3+axis, b = (i+2)*3+axis;
          [attribute.array[a],attribute.array[b]] = [attribute.array[b],attribute.array[a]];
        }
      }
    }
    geometry.computeBoundingBox();
    const letter = new THREE.Group();
    const pivot = geometry.boundingBox.getCenter(new THREE.Vector3());
    letter.position.copy(pivot);
    if(compact){
      geometry.translate(-pivot.x,-pivot.y,-pivot.z);
      const mesh=new THREE.Mesh(geometry,material);mesh.userData.origin=new THREE.Vector3();
      letter.add(mesh);group.add(letter);continue;
    }
    const cells = new Map();
    for (let i = 0; i < positions.count; i += 3) {
      const x = (positions.getX(i)+positions.getX(i+1)+positions.getX(i+2))/3;
      const y = (positions.getY(i)+positions.getY(i+1)+positions.getY(i+2))/3;
      const key = Math.floor(x/.55)+','+Math.floor(y/.55);
      if (!cells.has(key)) cells.set(key,{points:[],normals:[]});
      for (let vertex = 0; vertex < 3; vertex++) {
        cells.get(key).points.push(
          positions.getX(i+vertex)-pivot.x,
          positions.getY(i+vertex)-pivot.y,
          positions.getZ(i+vertex)-pivot.z
        );
        cells.get(key).normals.push(normals.getX(i+vertex),normals.getY(i+vertex),normals.getZ(i+vertex));
      }
    }
    for (const {points,normals} of cells.values()) {
      const fragment = new THREE.BufferGeometry();
      fragment.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
      fragment.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
      fragment.computeBoundingBox();
      const origin = fragment.boundingBox.getCenter(new THREE.Vector3());
      fragment.translate(-origin.x,-origin.y,-origin.z);
      const mesh = new THREE.Mesh(fragment,material);
      mesh.position.copy(origin);
      mesh.userData.origin = origin;
      letter.add(mesh);
    }
    group.add(letter);
    geometry.dispose();
  }
  return group;
}

async function start() {
  const sources = await Promise.all(['un.svg','symbol.svg'].map(async url => {
    const response = await fetch(new URL(url, import.meta.url));
    if (!response.ok) throw new Error('Unable to load sculpture silhouette');
    return response.text();
  }));
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setClearColor(0x000000,0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  // The glass samples our optical buffer, so Three's unused transmission
  // prepass can stay small instead of allocating another full-size target.
  renderer.transmissionResolutionScale = mobile.matches?.125:.25;
  control.dataset.renderer = 'three';
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35,1,.1,40);
  camera.position.z = 12;
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(.008,.008,.008);
  const panelMaterial = new THREE.MeshBasicMaterial({color:new THREE.Color(8,8,8),side:THREE.DoubleSide});
  for (const [w,h,x,y,z] of [[2.5,7,-4,1,3],[1.3,6,3,0,4],[7,.7,0,3,2.5],[5,.3,0,-3,3]]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w,h),panelMaterial);
    panel.position.set(x,y,z);
    panel.lookAt(0,0,0);
    studio.add(panel);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(studio,.025,.1,100,{size:mobile.matches?128:256});
  scene.environment = environment.texture;
  studio.children.forEach(panel => panel.geometry.dispose());
  panelMaterial.dispose();
  pmrem.dispose();
  const key = new THREE.DirectionalLight(0xffffff,1.5);
  key.position.set(-3,4,5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xd6e1f5,1);
  rim.position.set(4,-2,3);
  scene.add(rim);
  const solidMaterial = new THREE.MeshStandardMaterial({
    color: 0xbcc1cb, metalness: .95, roughness: .25, envMapIntensity: 1.4,
    transparent: true
  });
  const sculpture = new THREE.Group();
  scene.add(sculpture);
  // A small optical buffer mirrors the live DOM headline into the refraction
  // pass. The actual heading stays in the DOM; the glass can bend its light.
  const opticalCanvas = document.createElement('canvas');
  const opticalContext = opticalCanvas.getContext('2d');
  let opticalTexture=null;
  const opticalSampler={value:null};
  const opticalSize = new THREE.Vector2(1,1);
  const heroRefraction = {value:0};
  let opticsDirty = true, opticalAnimationUntil = 0, lastOpticalFrame = 0;
  function resizeOpticalBuffer(side) {
    const pixels=Math.max(1,Math.min(896,Math.round(side)));
    if(opticalTexture && opticalCanvas.width===pixels)return;
    // WebGL texture storage is immutable after first use. Recreate it only
    // on a viewport resize; keep its dimensions fixed for the whole scroll.
    opticalTexture?.dispose();
    opticalCanvas.width=opticalCanvas.height=pixels;
    opticalContext.fillStyle='#000';opticalContext.fillRect(0,0,pixels,pixels);
    opticalTexture=new THREE.CanvasTexture(opticalCanvas);
    opticalTexture.colorSpace=THREE.SRGBColorSpace;
    opticalTexture.minFilter=THREE.LinearFilter;opticalTexture.generateMipmaps=false;
    opticalSampler.value=opticalTexture;opticalSize.set(pixels,pixels);opticsDirty=true;
  }
  const glassMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: .012, transmission: 1,
    thickness: 1.35, ior: 1.52, dispersion: 3,
    clearcoat: .35, clearcoatRoughness: .015,
    attenuationColor: 0xffffff, attenuationDistance: Infinity,
    emissive: 0x000000, emissiveIntensity: 0,
    envMap: environment.texture, envMapIntensity: .7, specularIntensity: 1,
    transparent: true, depthWrite: false
  });
  glassMaterial.onBeforeCompile = shader => {
    shader.uniforms.labTransmissionMap = opticalSampler;
    shader.uniforms.labTransmissionSize = {value:opticalSize};
    shader.uniforms.labHeroRefraction = heroRefraction;
    shader.fragmentShader = shader.fragmentShader.replace('#include <transmission_pars_fragment>',
      'uniform float labHeroRefraction;\n'+THREE.ShaderChunk.transmission_pars_fragment
        .replace('vec4 transmittedLight;','vec4 transmittedLight = vec4(0.0);')
        .replace('vec3 transmittance;','vec3 transmittance = vec3(1.0);')
        .replace('return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );','return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 );')
        .replaceAll('transmissionSamplerMap','labTransmissionMap')
        .replaceAll('transmissionSamplerSize','labTransmissionSize')
        .replace('return textureBicubic( labTransmissionMap, fragCoord.xy, lod );',`
          float lightAxis = fragCoord.x + fragCoord.y * .52;
          float stripA = smoothstep(.20,.27,lightAxis) * (1.0-smoothstep(.32,.38,lightAxis));
          float stripB = smoothstep(.74,.79,lightAxis) * (1.0-smoothstep(.82,.90,lightAxis));
          vec4 studioLight = vec4(vec3(.008 + .36*stripA + .22*stripB),1.0);
          if (labHeroRefraction < .001 || any(lessThan(fragCoord.xy,vec2(0.0))) || any(greaterThan(fragCoord.xy,vec2(1.0)))) return studioLight;
          return mix(studioLight,texture2D(labTransmissionMap,fragCoord.xy),labHeroRefraction);
        `));
  };
  // A closed L with broad faces, real thickness and softly rounded glass edges.
  const glass = new THREE.Group();
  const volume = createLetterLGeometry({compact:mobile.matches});
  glass.add(new THREE.Mesh(volume,glassMaterial));
  sculpture.add(glass);
  volume.computeBoundingBox();
  const bounds=volume.boundingBox,extent=bounds.getSize(new THREE.Vector3());
  glass.userData.hitBoxes=[
    new THREE.Box3(bounds.min.clone(),new THREE.Vector3(bounds.min.x+extent.x*.39,bounds.max.y,bounds.max.z)),
    new THREE.Box3(bounds.min.clone(),new THREE.Vector3(bounds.max.x,bounds.min.y+extent.y*.30,bounds.max.z))
  ];
  let solids = [], chosen = null, solid = false, objectIndex = 0, requestedIndex=0;
  let transition='idle',objectOpacity=1,clock=0,yaw=0,pitch=0,targetYaw=0,targetPitch=0;
  let dragStartYaw=0,dragStartPitch=0,dragStartAngle=0;
  const pointer = new THREE.Vector2(100,100);
  const raycaster = new THREE.Raycaster();
  let hover = false, visible = false, frame = 0, last = 0,dragging=false;
  let width = 1, height = 1, unit = 1, originY = .5, compositionScale = 1, dragLetter = null;
  let bufferWidth = 0, bufferHeight = 0, pixelRatio = 0;
  const fragmentTarget = new THREE.Vector3();

  function hit(event,tolerance=0) {
    const rect = control.getBoundingClientRect();
    const screenUnit=unit*rect.width/width;
    pointer.set((event.clientX-rect.left-rect.width/2)/screenUnit,
      (rect.top+rect.height*originY-event.clientY)/screenUnit);
    const object=solid && chosen?chosen:glass;
    scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
    const samples=[[0,0]];
    if(tolerance)for(let i=0;i<8;i++){const a=i*Math.PI/4;samples.push([Math.cos(a)*tolerance,Math.sin(a)*tolerance]);}
    for(const [dx,dy] of samples){
      raycaster.setFromCamera(new THREE.Vector2((event.clientX+dx-rect.left)/rect.width*2-1,
        1-(event.clientY+dy-rect.top)/rect.height*2),camera);
      const intersection=raycaster.intersectObject(object,true)[0];if(intersection)return intersection;
    }
    return null;
  }
  const projected=new THREE.Vector3();
  let lastHitPath='';
  function updateHitArea(){
    const object=solid?chosen:glass;if(!object)return;
    camera.updateMatrixWorld(true);
    object.updateWorldMatrix(true,true);
    const pad=mobile.matches?15:5;
    const path=(object.userData.hitBoxes||[]).map(box=>{
      const points=[];
      for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
        projected.set(x,y,z).applyMatrix4(object.matrixWorld).project(camera);
        const px=(projected.x+1)*width/2,py=(1-projected.y)*height/2;
        for(const dx of [-pad,pad])for(const dy of [-pad,pad])points.push([px+dx,py+dy]);
      }
      return convexHull(points).map(([x,y],i)=>(i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)).join(' ')+'Z';
    }).join(' ');
    if(path!==lastHitPath){control.style.clipPath='path("'+path+'")';lastHitPath=path;}
  }
  function draw(now,force=false) {
    frame = 0;
    if (!visible || document.hidden || document.documentElement.classList.contains('intro-active')) return;
    if (!force && !reduced.matches && now-last<1000/(mobile.matches && !dragging && transition==='idle'?24:30)) {
      frame=requestAnimationFrame(draw); return;
    }
    const dt = Math.min((now-last)/1000,.06);
    last = now;
    if(!reduced.matches)clock+=dt;
    const time = clock*.65;
    if(transition!=='idle'){
      objectOpacity=THREE.MathUtils.damp(objectOpacity,transition==='out'?0:1,mobile.matches?19:13,reduced.matches?1:dt);
      if(transition==='out' && objectOpacity<.025){
        objectOpacity=0;objectIndex=requestedIndex;solid=objectIndex!==0;chosen=solid?solids[objectIndex-1]:null;
        control.dataset.object=['L','UN','symbol'][objectIndex];control.setAttribute('aria-pressed',String(solid));
        transition='in';opticsDirty=true;lastOpticalFrame=-Infinity;
      }else if(transition==='in' && objectOpacity>.995){
        objectOpacity=1;transition=requestedIndex===objectIndex?'idle':'out';
      }
    }
    control.dataset.transition=transition;
    glass.visible = !solid;
    if (glass.visible && (opticsDirty || now<opticalAnimationUntil) && now-lastOpticalFrame>(mobile.matches?50:30)) captureOptics(now);
    glassMaterial.opacity = objectOpacity;
    glass.scale.setScalar((mobile.matches ? .95 : 1.06)*compositionScale*(.97+.03*objectOpacity));
    glass.position.y = 0;
    glass.rotation.x = -.15+.04*Math.sin(time*.6);
    glass.rotation.z = -.12;
    glass.rotation.y = THREE.MathUtils.damp(glass.rotation.y,
      -.45+.12*Math.sin(time)+(hover ? THREE.MathUtils.clamp(pointer.x,-2,2)*.12 : 0),6,dt);
    for (const object of solids) {
      object.visible = solid && object === chosen;
      if (!object.visible) continue;
      object.scale.setScalar(.97+.03*objectOpacity);
      object.position.y = .08*Math.sin(time*2);
      object.rotation.x = -.08;
      object.rotation.y = .12+.08*Math.sin(time*.7);
      solidMaterial.opacity = objectOpacity;
      for (const letter of object.children) {
        if (letter !== dragLetter) {
          letter.rotation.y = THREE.MathUtils.damp(letter.rotation.y,
            (letter.userData.angle || 0)+.12*Math.sin(time),8,reduced.matches ? 1 : dt);
        }
        for (const mesh of letter.children) {
          const local = mesh.userData.origin;
          const dx = local.x+letter.position.x-pointer.x;
          const dy = local.y+letter.position.y-pointer.y;
          const spread = hover && !mobile.matches ? Math.max(0,1-Math.hypot(dx,dy)/1.35) : 0;
          fragmentTarget.set(local.x+dx*.3*spread,local.y+dy*.3*spread,local.z+.35*spread);
          mesh.position.lerp(fragmentTarget,reduced.matches ? 1 : 1-Math.exp(-dt*9));
          mesh.rotation.z = spread*.12*Math.sin(local.x*4+local.y*3);
        }
      }
    }
    sculpture.position.y = height*(.5-originY)/unit;
    yaw=THREE.MathUtils.damp(yaw,targetYaw,16,reduced.matches?1:dt);
    pitch=THREE.MathUtils.damp(pitch,targetPitch,16,reduced.matches?1:dt);
    sculpture.rotation.set(pitch,yaw,0);
    control.dataset.yaw=yaw.toFixed(3);
    updateHitArea();
    renderer.render(scene,camera);
    if (!reduced.matches || transition!=='idle' || Math.abs(yaw-targetYaw)+Math.abs(pitch-targetPitch)>.001) frame = requestAnimationFrame(draw);
  }
  function refresh() {
    if (visible && !frame && !document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(draw);
    }
  }
  function size() {
    width = Math.max(1,control.clientWidth);
    height = Math.max(1,control.clientHeight);
    resizeOpticalBuffer(width);
    const shortScreenScale=THREE.MathUtils.clamp(.8+(innerHeight-720)/1400,.8,1);
    compositionScale=THREE.MathUtils.lerp(1,shortScreenScale,THREE.MathUtils.clamp(((placement?.heroWidth||width)-600)/300,0,1));
    unit = width/5.5;
    const nextRatio=Math.min(devicePixelRatio,mobile.matches?1:1.25);
    const renderSide=control.dataset.placement==='docked'?192:width;
    const nextWidth=Math.max(64,Math.ceil(renderSide/64)*64),nextHeight=Math.max(64,Math.ceil(renderSide/64)*64);
    const resized=nextWidth!==bufferWidth || nextHeight!==bufferHeight || nextRatio!==pixelRatio;
    // setPixelRatio and setSize both clear the drawing buffer, even when the
    // dimensions did not change. Never leave that blank buffer for a later frame.
    if (nextRatio!==pixelRatio) { pixelRatio=nextRatio; renderer.setPixelRatio(pixelRatio); }
    if (resized) { bufferWidth=nextWidth;bufferHeight=nextHeight;renderer.setSize(bufferWidth,bufferHeight,false); }
    camera.aspect = width/height;
    camera.position.z = height/(2*unit*Math.tan(THREE.MathUtils.degToRad(camera.fov/2)));
    camera.updateProjectionMatrix();
    opticsDirty = true;
    if (resized && visible && !document.hidden) {
      cancelAnimationFrame(frame); frame=0;
      draw(performance.now(),true);
    } else refresh();
  }
  const hero = document.querySelector('.hero');
  const headline = hero.querySelector('h1');
  const dock = document.querySelector('.mercury-dock');
  const homeParent=control.parentNode,homeNext=control.nextSibling;
  function captureOptics(now) {
    if (!opticalContext) return;
    const rect = control.getBoundingClientRect();
    const blend=document.documentElement.classList.contains('intro-active')?0:
      heroRefractionBlend(rect,headline.getBoundingClientRect(),hero.getBoundingClientRect(),innerHeight);
    if(blend===0){heroRefraction.value=0;opticsDirty=false;lastOpticalFrame=now;return;}
    // Keep one optical texture allocation during scrolling. Only its current
    // screen-space contents change, including on the first frame of the return.
    const scale=opticalCanvas.width/Math.max(1,rect.width);
    const ctx=opticalContext;
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.fillStyle='#000'; ctx.fillRect(0,0,rect.width,rect.height);
    {
      const title=headline, style=getComputedStyle(title);
      const fontSize=parseFloat(style.fontSize), lineHeight=parseFloat(style.lineHeight);
      ctx.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
      if ('letterSpacing' in ctx) ctx.letterSpacing=style.letterSpacing;
      ctx.fillStyle=style.color; ctx.textAlign='center'; ctx.textBaseline='alphabetic';
      const metrics=ctx.measureText('Hg');
      const ascent=metrics.fontBoundingBoxAscent||fontSize*.9;
      const descent=metrics.fontBoundingBoxDescent||fontSize*.2;
      for (const line of title.querySelectorAll('.headline-line')) {
        const clip=line.getBoundingClientRect(), text=line.firstElementChild;
        const box=text.getBoundingClientRect();
        ctx.save(); ctx.beginPath();
        ctx.rect(clip.left-rect.left,clip.top-rect.top,clip.width,clip.height); ctx.clip();
        ctx.fillText(text.textContent,(box.left+box.width/2)-rect.left,
          box.top-rect.top+(lineHeight-ascent-descent)/2+ascent);
        ctx.restore();
      }
    }
    opticalTexture.needsUpdate=true;
    heroRefraction.value=blend;
    opticsDirty=false; lastOpticalFrame=now;
  }
  new MutationObserver(() => {
    opticsDirty=true; opticalAnimationUntil=performance.now()+1900; refresh();
  }).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  document.fonts.ready.then(() => { opticsDirty=true; refresh(); });
  let placementFrame = 0, placement = null;
  function measurePlacement() {
    const start=hero.getBoundingClientRect(),end=dock.getBoundingClientRect();
    const side=Math.max(1,Math.round(Math.min(start.width/7,start.height/5.5)*5.5));
    placement={side,heroWidth:start.width,heroHeight:start.height,heroX:start.left+start.width/2,
      heroY:start.height/2,dockX:end.left+end.width/2,dockY:scrollY+end.top+end.height/2,
      dockSize:Math.min(end.width,end.height)};
    // Only a viewport/layout change resizes the render target. Scrolling uses
    // a uniform compositor scale, so projection and drawing buffer stay stable.
    if(control.style.width!==side+'px')control.style.width=control.style.height=side+'px';
    place();size();
  }
  function place() {
    placementFrame = 0;
    if(!placement)return;
    const position=sculpturePlacement(placement,scrollY);
    const docked=position.progress>=1;
    const modeChanged=(control.dataset.placement==='docked')!==docked;
    if(docked) {
      // After arrival, let native document scrolling carry the object with its
      // dock. Updating a fixed layer from scroll events trails the compositor.
      if(control.parentNode!==dock)dock.append(control);
      control.dataset.placement='docked';
      control.style.transform='scale('+position.scale+')';
    } else {
      if(control.parentNode!==homeParent)homeParent.insertBefore(control,homeNext);
      control.dataset.placement='traveling';
      control.style.transform='translate3d('+position.left+'px,'+position.top+'px,0) scale('+position.scale+')';
    }
    if(modeChanged)size();
    opticsDirty=true;
    opticalAnimationUntil=Math.max(opticalAnimationUntil,performance.now()+150);
    refresh();
  }
  function queuePlacement() {
    if (!placementFrame) placementFrame = requestAnimationFrame(place);
  }
  new ResizeObserver(size).observe(control);
  new ResizeObserver(measurePlacement).observe(dock.parentElement);
  new ResizeObserver(measurePlacement).observe(document.querySelector('main'));
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; refresh(); }).observe(control);
  addEventListener('scroll',queuePlacement,{passive:true});
  addEventListener('resize',measurePlacement);
  addEventListener('pageshow',measurePlacement);
  document.fonts.ready.then(measurePlacement);
  document.addEventListener('visibilitychange',()=>{opticsDirty=true;refresh();});
  reduced.addEventListener('change',refresh);
  measurePlacement();
  bindSculptureInput(control,{
    hit,tap:()=>selectObject(requestedIndex+1),
    hover:active=>{hover=active;control.style.cursor=active?'grab':'default';refresh();},
    startDrag:gesture=>{
      dragging=true;hover=false;dragStartYaw=targetYaw;dragStartPitch=targetPitch;
      dragLetter=solid && gesture.type!=='touch'?gesture.hit.object.parent:null;
      dragStartAngle=dragLetter?.rotation.y||0;
    },
    drag:(dx,dy)=>{
      const span=Math.max(100,control.getBoundingClientRect().width);
      if(dragLetter)dragLetter.rotation.y=dragStartAngle+dx/span*5.5;
      else{targetYaw=dragStartYaw+dx/span*4;targetPitch=THREE.MathUtils.clamp(dragStartPitch+dy/span, -.5,.5);}
      refresh();
    },
    endDrag:()=>{if(dragLetter)dragLetter.userData.angle=dragLetter.rotation.y;dragLetter=null;dragging=false;refresh();}
  });
  const objectControls=document.querySelector('.object-controls');
  const objectLabel=objectControls.querySelector('.object-current');
  const objectHelp=objectControls.querySelector('.object-help');
  function selectObject(index) {
    requestedIndex=((index%3)+3)%3;
    if (requestedIndex!==0 && !solids.length) {
      solids=sources.map(svg=>createSolid(svg,solidMaterial,mobile.matches));
      solids.forEach(object=>{object.userData.hitBoxes=[new THREE.Box3().setFromObject(object)];object.visible=false;sculpture.add(object);});
    }
    if(transition==='idle' && requestedIndex!==objectIndex)transition='out';
    if(reduced.matches){objectIndex=requestedIndex;solid=objectIndex!==0;chosen=solid?solids[objectIndex-1]:null;transition='idle';objectOpacity=1;opticsDirty=true;}
    control.dataset.object=['L','UN','symbol'][objectIndex];control.setAttribute('aria-pressed',String(solid));
    control.dataset.requested=['L','UN','symbol'][requestedIndex];
    objectLabel.textContent=['L','UN','Знак'][requestedIndex]+' · 0'+(requestedIndex+1)+'/03';
    objectHelp.textContent=mobile.matches?'Ведите ↔ — поворот · тап — смена':'Ведите — вращение · клик — смена';
    refresh();
  }
  objectControls.querySelectorAll('[data-object-step]').forEach(button=>button.addEventListener('click',()=>selectObject(requestedIndex+Number(button.dataset.objectStep))));
  new IntersectionObserver(([entry])=>{objectControls.hidden=entry.intersectionRatio<.65;},{threshold:[0,.65]}).observe(hero);
  selectObject(0);
  refresh();
  addEventListener('pagehide',event => {
    if (event.persisted) return;
    cancelAnimationFrame(frame);
    scene.traverse(object => object.geometry?.dispose());
    solidMaterial.dispose();
    glassMaterial.dispose();
    opticalTexture?.dispose();
    environment.dispose();
    renderer.dispose();
  });
}

start().catch(error => {
  control.dataset.renderer = 'fallback';
  const letter = document.createElement('span');
  letter.className = 'fallback-letter';
  letter.textContent = 'L';
  letter.setAttribute('aria-hidden','true');
  canvas.replaceWith(letter);
  document.querySelector('.object-controls').hidden=true;
  console.warn('Three.js sculpture fallback',error);
});
