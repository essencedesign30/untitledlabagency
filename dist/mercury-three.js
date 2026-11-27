import * as THREE from 'three';
import { SVGLoader } from './vendor/SVGLoader.js';

const control = document.querySelector('.reaction');
const canvas = control.querySelector('canvas');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(pointer: coarse)');

function createSolid(svg, material) {
  const group = new THREE.Group();
  const paths = new SVGLoader().parse(svg).paths;
  const geometries = paths.flatMap(path => SVGLoader.createShapes(path).map(shape =>
    new THREE.ExtrudeGeometry(shape, {
      depth: 38, bevelEnabled: true, bevelThickness: 8,
      bevelSize: 7, bevelSegments: 4, curveSegments: 18, steps: 1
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
  const sources = await Promise.all(['/un.svg','/symbol.svg'].map(async url => {
    const response = await fetch(url);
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
  renderer.transmissionResolutionScale = .25;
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
  const environment = pmrem.fromScene(studio,.025);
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
  const opticalTexture = new THREE.CanvasTexture(opticalCanvas);
  opticalTexture.colorSpace = THREE.SRGBColorSpace;
  opticalTexture.minFilter = THREE.LinearFilter;
  opticalTexture.generateMipmaps = false;
  const opticalSize = new THREE.Vector2(1,1);
  let opticsDirty = true, opticalAnimationUntil = 0, lastOpticalFrame = 0;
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
    shader.uniforms.labTransmissionMap = {value:opticalTexture};
    shader.uniforms.labTransmissionSize = {value:opticalSize};
    shader.fragmentShader = shader.fragmentShader.replace('#include <transmission_pars_fragment>',
      THREE.ShaderChunk.transmission_pars_fragment
        .replace('vec4 transmittedLight;','vec4 transmittedLight = vec4(0.0);')
        .replaceAll('transmissionSamplerMap','labTransmissionMap')
        .replaceAll('transmissionSamplerSize','labTransmissionSize')
        .replace('return textureBicubic( labTransmissionMap, fragCoord.xy, lod );','return texture2D( labTransmissionMap, fragCoord.xy );'));
  };
  // A closed L with broad faces, real thickness and softly rounded glass edges.
  const glass = new THREE.Group();
  const fold = new THREE.Shape();
  fold.moveTo(-1.25,1.7);
  fold.quadraticCurveTo(-1.25,1.8,-1.15,1.8);
  fold.lineTo(-.42,1.8);
  fold.quadraticCurveTo(-.32,1.8,-.32,1.7);
  fold.lineTo(-.32,-.76);
  fold.quadraticCurveTo(-.32,-.86,-.22,-.86);
  fold.lineTo(1.31,-.86);
  fold.quadraticCurveTo(1.42,-.86,1.42,-.97);
  fold.lineTo(1.42,-1.61);
  fold.quadraticCurveTo(1.42,-1.72,1.31,-1.72);
  fold.lineTo(-1.13,-1.72);
  fold.quadraticCurveTo(-1.25,-1.72,-1.25,-1.6);
  fold.closePath();
  const volume = new THREE.ExtrudeGeometry(fold,{
    depth: .82, bevelEnabled: true, bevelThickness: .09,
    bevelSize: .09, bevelSegments: 10, curveSegments: 36, steps: 1
  });
  volume.center();
  glass.add(new THREE.Mesh(volume,glassMaterial));
  sculpture.add(glass);
  let solids = [], chosen = null, solid = false, solidity = 0, objectIndex = 0;
  const pointer = new THREE.Vector2(100,100);
  const raycaster = new THREE.Raycaster();
  let hover = false, pressed = null, visible = false, frame = 0, last = 0;
  let width = 1, height = 1, unit = 1, originY = .65, compositionScale = 1, dragLetter = null;
  let bufferWidth = 0, bufferHeight = 0, pixelRatio = 0;
  let heroOpticsVisible = true;
  const fragmentTarget = new THREE.Vector3();

  function hit(event) {
    const rect = control.getBoundingClientRect();
    pointer.set((event.clientX-rect.left-width/2)/unit,
      (rect.top+height*originY-event.clientY)/unit);
    raycaster.setFromCamera(new THREE.Vector2(
      (event.clientX-rect.left)/width*2-1,
      1-(event.clientY-rect.top)/height*2
    ),camera);
    return raycaster.intersectObject(solid && chosen ? chosen : glass,true)[0];
  }
  function draw(now,force=false) {
    frame = 0;
    if (!visible || document.hidden) return;
    if (!force && !reduced.matches && now-last<1000/(mobile.matches?24:30)) {
      frame=requestAnimationFrame(draw); return;
    }
    const dt = Math.min((now-last)/1000,.06);
    last = now;
    const time = reduced.matches ? 0 : now*.00065;
    const solidTarget = Number(solid && chosen !== null);
    solidity = THREE.MathUtils.damp(solidity,solidTarget,7,reduced.matches ? 1 : dt);
    if (Math.abs(solidity-solidTarget) < .002) solidity = solidTarget;
    glass.visible = solidity < 1;
    if (glass.visible && (opticsDirty || now<opticalAnimationUntil) && now-lastOpticalFrame>30) captureOptics(now);
    glassMaterial.opacity = 1-solidity;
    glass.scale.setScalar((mobile.matches ? .95 : 1.06)*compositionScale*(1-.15*solidity));
    glass.position.y = .35+.06*Math.sin(time*1.1);
    glass.rotation.x = -.15+.04*Math.sin(time*.6);
    glass.rotation.z = -.12;
    glass.rotation.y = THREE.MathUtils.damp(glass.rotation.y,
      -.45+.12*Math.sin(time)+(hover ? THREE.MathUtils.clamp(pointer.x,-2,2)*.12 : 0),6,dt);
    for (const object of solids) {
      object.visible = object === chosen && solidity > .001;
      if (!object.visible) continue;
      object.scale.setScalar(.82+.18*solidity);
      object.position.y = .08*Math.sin(time*2);
      object.rotation.x = -.08;
      object.rotation.y = .12+.08*Math.sin(time*.7);
      solidMaterial.opacity = solidity;
      for (const letter of object.children) {
        if (letter !== dragLetter) {
          letter.rotation.y = THREE.MathUtils.damp(letter.rotation.y,
            (letter.userData.angle || 0)+.12*Math.sin(time),8,reduced.matches ? 1 : dt);
        }
        for (const mesh of letter.children) {
          const local = mesh.userData.origin;
          const dx = local.x+letter.position.x-pointer.x;
          const dy = local.y+letter.position.y-pointer.y;
          const spread = hover ? Math.max(0,1-Math.hypot(dx,dy)/1.35) : 0;
          fragmentTarget.set(local.x+dx*.3*spread,local.y+dy*.3*spread,local.z+.35*spread);
          mesh.position.lerp(fragmentTarget,reduced.matches ? 1 : 1-Math.exp(-dt*9));
          mesh.rotation.z = spread*.12*Math.sin(local.x*4+local.y*3);
        }
      }
    }
    sculpture.position.y = height*(.5-originY)/unit;
    renderer.render(scene,camera);
    if (!reduced.matches || solidity !== solidTarget) frame = requestAnimationFrame(draw);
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
    const shortScreenScale=THREE.MathUtils.clamp(.8+(innerHeight-720)/1400,.8,1);
    compositionScale=THREE.MathUtils.lerp(1,shortScreenScale,THREE.MathUtils.clamp((width-600)/300,0,1));
    unit = Math.min(width/7,height/5.5);
    const nextRatio=Math.min(devicePixelRatio,1.25);
    const nextWidth=Math.max(64,Math.ceil(width/64)*64),nextHeight=Math.max(64,Math.ceil(height/64)*64);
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
  const smooth = value => { const t = THREE.MathUtils.clamp(value,0,1); return t*t*(3-2*t); };
  const hero = document.querySelector('.hero');
  const dock = document.querySelector('.mercury-dock');
  const heading = document.querySelector('#lab-heading');
  function captureOptics(now) {
    if (!opticalContext) return;
    const rect = control.getBoundingClientRect();
    const scale = Math.min(1,896/Math.max(1,rect.width),896/Math.max(1,rect.height));
    const w = Math.max(1,Math.round(rect.width*scale)), h = Math.max(1,Math.round(rect.height*scale));
    if (opticalCanvas.width!==w || opticalCanvas.height!==h) {
      opticalCanvas.width=w; opticalCanvas.height=h;
      opticalSize.set(w,h);
    }
    const ctx=opticalContext;
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.fillStyle='#000'; ctx.fillRect(0,0,rect.width,rect.height);
    if (!heroOpticsVisible) {
      // Soft studio light cards remain refractable after the headline leaves
      // the viewport, keeping the docked glass and its spectral edges visible.
      const light=ctx.createLinearGradient(0,0,rect.width,rect.height);
      light.addColorStop(0,'#08090d');light.addColorStop(.23,'#181c23');
      light.addColorStop(.30,'#e4e7eb');light.addColorStop(.35,'#181c23');
      light.addColorStop(.64,'#101216');light.addColorStop(.72,'#d8dce4');
      light.addColorStop(.79,'#111419');light.addColorStop(1,'#07080b');
      ctx.fillStyle=light;ctx.fillRect(0,0,rect.width,rect.height);
    }
    if (heroOpticsVisible && !document.documentElement.classList.contains('intro-active')) {
      const title=hero.querySelector('h1'), style=getComputedStyle(title);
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
    opticsDirty=false; lastOpticalFrame=now;
  }
  new MutationObserver(() => {
    opticsDirty=true; opticalAnimationUntil=performance.now()+1900; refresh();
  }).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  document.fonts.ready.then(() => { opticsDirty=true; refresh(); });
  let placementFrame = 0;
  function place() {
    placementFrame = 0;
    const start = hero.getBoundingClientRect(), end = dock.getBoundingClientRect();
    const title = heading.getBoundingClientRect();
    const stop = Math.max(1,scrollY+title.top+title.height/2-innerHeight*.5);
    const progress = THREE.MathUtils.clamp(scrollY/stop,0,1);
    const shrink = smooth(progress/.87), land = smooth((progress-.65)/.35);
    const w = THREE.MathUtils.lerp(start.width,end.width,shrink);
    const h = THREE.MathUtils.lerp(start.height,end.height,shrink);
    originY = .5;
    heroOpticsVisible = start.bottom>0;
    control.style.setProperty('--sculpture-origin',originY*100+'%');
    const landingY = scrollY+end.top+end.height/2-stop;
    const x = THREE.MathUtils.lerp(start.left+start.width/2,end.left+end.width/2,land);
    const y = progress < 1 ? THREE.MathUtils.lerp(start.height*.5,landingY,smooth(progress)) : end.top+end.height/2;
    control.style.width = w+'px';
    control.style.height = h+'px';
    control.style.transform = 'translate3d('+(x-w/2)+'px,'+(y-h*originY)+'px,0)';
    opticsDirty=true;
    opticalAnimationUntil=Math.max(opticalAnimationUntil,performance.now()+150);
    refresh();
  }
  function queuePlacement() {
    if (!placementFrame) placementFrame = requestAnimationFrame(place);
  }
  new ResizeObserver(size).observe(control);
  new ResizeObserver(queuePlacement).observe(dock.parentElement);
  new ResizeObserver(queuePlacement).observe(document.querySelector('main'));
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; refresh(); }).observe(control);
  addEventListener('scroll',queuePlacement,{passive:true});
  addEventListener('resize',queuePlacement);
  addEventListener('pageshow',queuePlacement);
  document.addEventListener('visibilitychange',refresh);
  reduced.addEventListener('change',refresh);
  place();
  size();
  control.addEventListener('pointermove',event => {
    const intersection = hit(event);
    hover = true;
    if (pressed && dragLetter) {
      const dx = event.clientX-pressed.x;
      dragLetter.rotation.y = pressed.angle+dx/unit*1.7;
      if (Math.abs(dx) > 6) pressed.moved = true;
    }
    control.style.cursor = intersection ? 'pointer' : 'default';
    refresh();
  });
  function endDrag() {
    if (dragLetter) dragLetter.userData.angle = dragLetter.rotation.y;
    dragLetter = null;
    refresh();
  }
  function release() { hover = false; endDrag(); }
  control.addEventListener('pointerleave',release);
  control.addEventListener('pointercancel',() => { pressed = null; release(); });
  control.addEventListener('pointerup',endDrag);
  control.addEventListener('pointerdown',event => {
    if (event.button !== 0 || !event.isPrimary) return;
    const intersection = hit(event);
    pressed = intersection ? {x:event.clientX,angle:0,moved:false} : null;
    if (solid && intersection) {
      dragLetter = intersection.object.parent;
      pressed.angle = dragLetter.rotation.y;
      control.setPointerCapture(event.pointerId);
    }
  });
  control.addEventListener('click',event => {
    if (event.detail && (!pressed || pressed.moved)) return;
    pressed = null;
    dragLetter = null;
    selectObject(objectIndex+1);
  });
  const objectControls=document.querySelector('.object-controls');
  const objectLabel=objectControls.querySelector('.object-current');
  const objectHelp=objectControls.querySelector('.object-help');
  function selectObject(index) {
    objectIndex=((index%3)+3)%3;
    solid=objectIndex!==0;
    if (solid && !solids.length) {
      solids=sources.map(svg=>createSolid(svg,solidMaterial));
      solids.forEach(object=>{object.visible=false;sculpture.add(object);});
    }
    if (solid) chosen=solids[objectIndex-1];
    control.setAttribute('aria-pressed',String(solid));
    control.dataset.object=['L','UN','symbol'][objectIndex];
    objectLabel.textContent=['L','UN','Знак'][objectIndex]+' · 0'+(objectIndex+1)+'/03';
    objectHelp.textContent=solid?'Ведите — вращение · клик — смена':mobile.matches?'Тап — смена · стрелки — выбор':'Курсор — наклон · клик — смена';
    refresh();
  }
  objectControls.querySelectorAll('[data-object-step]').forEach(button=>button.addEventListener('click',()=>selectObject(objectIndex+Number(button.dataset.objectStep))));
  new IntersectionObserver(([entry])=>{objectControls.hidden=entry.intersectionRatio<.65;},{threshold:[0,.65]}).observe(hero);
  selectObject(0);
  refresh();
  addEventListener('pagehide',event => {
    if (event.persisted) return;
    cancelAnimationFrame(frame);
    scene.traverse(object => object.geometry?.dispose());
    solidMaterial.dispose();
    glassMaterial.dispose();
    opticalTexture.dispose();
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
