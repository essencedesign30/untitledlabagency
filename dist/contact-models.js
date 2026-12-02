import * as THREE from './vendor/three.module.js';

const vector=p=>new THREE.Vector3(...p);
function mesh(parent,geometry,material,position=[0,0,0],scale=[1,1,1]) {
  const object=new THREE.Mesh(geometry,material);
  object.position.set(...position);object.scale.set(...scale);parent.add(object);return object;
}
const sphere=new THREE.SphereGeometry(1,24,16);
function oval(parent,material,position,scale){return mesh(parent,sphere,material,position,scale);}
function roundedBox(w,h,d,r=.06) {
  const shape=new THREE.Shape(),x=-w/2,y=-h/2;
  shape.moveTo(x+r,y);shape.lineTo(x+w-r,y);shape.quadraticCurveTo(x+w,y,x+w,y+r);
  shape.lineTo(x+w,y+h-r);shape.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  shape.lineTo(x+r,y+h);shape.quadraticCurveTo(x,y+h,x,y+h-r);
  shape.lineTo(x,y+r);shape.quadraticCurveTo(x,y,x+r,y);
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:Math.max(.005,d-r),bevelEnabled:true,
    bevelSize:r*.45,bevelThickness:r*.5,bevelSegments:3,curveSegments:5,steps:1});
  geometry.translate(0,0,-(d-r)/2);return geometry;
}
function tube(parent,points,radius,material,segments=32,radial=10) {
  const path=new THREE.CatmullRomCurve3(points.map(vector));
  return mesh(parent,new THREE.TubeGeometry(path,segments,radius,radial,false),material);
}
// Rounded, tapered cross-sections give the fingers and wrists actual volume.
function organicTube(parent,points,radius,material,{segments=24,radial=12,flatten=1,tip=.5}={}) {
  const curve=new THREE.CatmullRomCurve3(points.map(vector));
  const frames=curve.computeFrenetFrames(segments,false),positions=[],indices=[];
  for(let i=0;i<=segments;i++) {
    const t=i/segments,p=curve.getPointAt(t);
    const end=t>.82?Math.sqrt(Math.max(.002,1-Math.pow((t-.82)/.18,2))):1;
    const r=radius*(1-(1-tip)*t)*end;
    for(let j=0;j<=radial;j++) {
      const a=j/radial*Math.PI*2;
      const v=p.clone().addScaledVector(frames.normals[i],Math.cos(a)*r)
        .addScaledVector(frames.binormals[i],Math.sin(a)*r*flatten);
      positions.push(v.x,v.y,v.z);
      if(i<segments && j<radial) {
        const k=i*(radial+1)+j;
        indices.push(k,k+1,k+radial+1,k+1,k+radial+2,k+radial+1);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  return mesh(parent,geometry,material);
}

export function createPhone() {
  const root=new THREE.Group();root.name='Vintage telephone with lips';
  const shell=new THREE.MeshPhysicalMaterial({color:0x404040,roughness:.33,clearcoat:.45,clearcoatRoughness:.23,envMapIntensity:.55});
  const panel=new THREE.MeshStandardMaterial({color:0x777777,roughness:.60});
  const rubber=new THREE.MeshStandardMaterial({color:0x242424,roughness:.60});
  const seam=new THREE.MeshStandardMaterial({color:0x262626,roughness:.65});
  const lip=new THREE.MeshPhysicalMaterial({color:0x787878,roughness:.34,clearcoat:.3});
  const pink=new THREE.MeshPhysicalMaterial({color:0x4a4a4a,roughness:.4,clearcoat:.18});
  const ivory=new THREE.MeshStandardMaterial({color:0xd0d0d0,roughness:.3});
  const inside=new THREE.MeshStandardMaterial({color:0x090909,roughness:.88});
  for(const material of [shell,panel]) {
    material.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <common>',
        '#include <common>\nvarying vec3 phoneWorldPosition;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\nphoneWorldPosition=(modelMatrix*vec4(transformed,1.0)).xyz;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',
        '#include <common>\nvarying vec3 phoneWorldPosition;')
        .replace('#include <color_fragment>',`#include <color_fragment>
          float phoneDepth=smoothstep(-1.0,1.0,phoneWorldPosition.y*.8-phoneWorldPosition.z*.32+phoneWorldPosition.x*.18);
          diffuseColor.rgb*=mix(vec3(.50),vec3(1.12),phoneDepth);
        `);
    };
    material.customProgramCacheKey=()=>'phone-depth-v2';
  }
  const side=new THREE.Shape();
  side.moveTo(-.87,-.64);side.lineTo(.69,-.64);side.lineTo(.66,.21);side.lineTo(-.78,-.24);side.closePath();
  const body=new THREE.ExtrudeGeometry(side,{depth:2.05,bevelEnabled:true,bevelSize:.12,
    bevelThickness:.12,bevelSegments:5,steps:1});
  body.translate(0,0,-1.025);body.rotateY(Math.PI/2);mesh(root,body,shell);
  mesh(root,roundedBox(2.1,.13,1.7,.07),seam,[0,-.66,.0]);
  for(const x of [-.78,.78])for(const z of [-.53,.53])oval(root,rubber,[x,-.76,z],[.14,.07,.13]);
  const keypad=new THREE.Group();keypad.position.set(.27,.12,.05);keypad.rotation.x=-1.27;root.add(keypad);
  mesh(keypad,roundedBox(1.34,1.25,.075,.06),panel);
  const keyGeometry=roundedBox(.245,.23,.105,.025);
  const atlas=document.createElement('canvas');atlas.width=384;atlas.height=512;
  const ctx=atlas.getContext('2d');
  const labels=['1','2','3','4','5','6','7','8','9','*','0','#'];
  const letters=['','ABC','DEF','GHI','JKL','MNO','PQRS','TUV','WXYZ','','OPER',''];
  ctx.fillStyle='#d4d4d4';ctx.textAlign='center';ctx.textBaseline='middle';
  labels.forEach((label,i)=>{
    const x=(i%3)*128+64,y=Math.floor(i/3)*128;
    ctx.font='46px Arial';ctx.fillText(label,x,y+53);
    ctx.font='18px Arial';ctx.fillText(letters[i],x,y+91);
  });
  const texture=new THREE.CanvasTexture(atlas);texture.colorSpace=THREE.SRGBColorSpace;
  const print=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false});
  for(let row=0;row<4;row++)for(let col=0;col<3;col++) {
    const x=(col-1)*.365,y=.445-row*.3;
    mesh(keypad,keyGeometry,rubber,[x,y,.08]);
    const label=new THREE.PlaneGeometry(.205,.205),uv=label.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,(col+uv.getX(i))/3,1-(row+1-uv.getY(i))/4);
    mesh(keypad,label,print,[x,y,.139]);
  }
  const receiver=new THREE.Group();root.add(receiver);
  organicTube(receiver,[[-1.03,-.22,.69],[-1.25,.18,.48],[-1.22,.64,.05],[-.97,1.04,-.37],[-.65,1.12,-.42]],.19,shell,{tip:1,segments:40,radial:16,flatten:1.05});
  oval(receiver,shell,[-1.03,-.23,.69],[.34,.31,.26]);
  oval(receiver,shell,[-1.03,-.20,.91],[.23,.22,.035]);
  for(let ring=0;ring<3;ring++) {
    const count=ring?ring*9:1,r=ring*.065;
    for(let j=0;j<count;j++) {
      const a=j/count*Math.PI*2;
      oval(receiver,rubber,[-1.03+Math.cos(a)*r,-.20+Math.sin(a)*r,.95],[.014,.014,.008]);
    }
  }
  oval(receiver,shell,[-.65,1.10,-.39],[.41,.39,.32]);
  for(const x of [-.94,-.40])mesh(root,roundedBox(.13,.32,.22,.035),shell,[x,.36,-.51]);
  const mouth=new THREE.Group();mouth.position.set(-.65,1.15,-.12);mouth.rotation.x=-.20;receiver.add(mouth);
  oval(mouth,inside,[0,0,.10],[.335,.275,.095]);
  const lipCurve=new THREE.CatmullRomCurve3(Array.from({length:32},(_,i)=>{
    const a=i/32*Math.PI*2;return new THREE.Vector3(.337*Math.cos(a),.273*Math.sin(a),.14+.028*Math.cos(2*a));
  }),true);
  mesh(mouth,new THREE.TubeGeometry(lipCurve,64,.062,12,true),lip);
  for(let i=0;i<7;i++) {
    const x=(i-3)*.071,y=.157+.04*(1-Math.abs(i-3)/3);
    const tooth=mesh(mouth,roundedBox(.066,.115,.065,.018),ivory,[x,y,.18]);tooth.rotation.z=-x*.4;
  }
  for(const x of [-.20,-.12,.12,.20])mesh(mouth,roundedBox(.062,.075,.06,.015),ivory,[x,-.17,.18]);
  const tongue=new THREE.Group();mouth.add(tongue);
  organicTube(tongue,[[0,-.015,.16],[0,-.13,.23],[.02,-.28,.34],[.04,-.39,.31]],.125,pink,
    {tip:.9,flatten:.48,segments:28,radial:14});
  tube(tongue,[[0,-.05,.24],[.004,-.15,.28],[.018,-.26,.385]],.006,lip,18,6);
  const cablePath=new THREE.CatmullRomCurve3([[-1.03,-.35,.80],[-1.24,-.67,.95],[-.94,-.85,1.02],[-.63,-.73,.91]].map(vector));
  const frames=cablePath.computeFrenetFrames(260,false);
  const coil=Array.from({length:261},(_,i)=>{
    const t=i/260,a=t*Math.PI*2*27;
    return cablePath.getPointAt(t).addScaledVector(frames.normals[i],Math.cos(a)*.066)
      .addScaledVector(frames.binormals[i],Math.sin(a)*.066);
  });
  mesh(root,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil),340,.024,7,false),shell);
  root.userData.update=(time,hover)=>{
    receiver.rotation.z=hover*.025*Math.sin(time*5);
    tongue.rotation.x=hover*.07*Math.sin(time*3.2);
  };
  return root;
}

function metalPageGeometry(side,width,depth,thickness=.014) {
  const columns=32,rows=20,positions=[],uv=[],indices=[];
  const stride=columns+1,layer=(rows+1)*stride;
  for(let face=0;face<2;face++)for(let row=0;row<=rows;row++)for(let col=0;col<=columns;col++) {
    const u=col/columns,v=row/rows;
    const curl=.13*Math.sin(Math.PI*u)+.045*u+.055*Math.sin(Math.PI*v)*u*u;
    positions.push(side*u*width,curl+(face===0?thickness/2:-thickness/2),(v-.5)*depth);
    uv.push(u,v);
  }
  function quad(a,b,c,d,flip=false){
    if(flip)indices.push(a,c,b,b,c,d);else indices.push(a,b,c,b,d,c);
  }
  for(let row=0;row<rows;row++)for(let col=0;col<columns;col++) {
    const k=row*stride+col;
    quad(k,k+stride,k+1,k+stride+1,side<0);
    quad(layer+k,layer+k+stride,layer+k+1,layer+k+stride+1,side>0);
  }
  for(let col=0;col<columns;col++) {
    quad(col,col+1,layer+col,layer+col+1,side<0);
    const k=rows*stride+col;quad(k,k+1,layer+k,layer+k+1,side>0);
  }
  for(let row=0;row<rows;row++) {
    const k=row*stride;quad(k,k+stride,layer+k,layer+k+stride,side>0);
    const edge=k+columns;quad(edge,edge+stride,layer+edge,layer+edge+stride,side<0);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}

export function createChromeBook() {
  const root=new THREE.Group();root.name='Open chrome book';
  const silver=new THREE.MeshPhysicalMaterial({color:0xe0e3e9,metalness:1,roughness:.13,
    clearcoat:.36,clearcoatRoughness:.13,envMapIntensity:1.5});
  const darkSilver=new THREE.MeshPhysicalMaterial({color:0x525b69,metalness:1,roughness:.27,clearcoat:.3});
  const covers=roundedBox(1.43,.055,2.06,.025);
  for(const side of [-1,1]) {
    const cover=mesh(root,covers,darkSilver,[side*.72,-.065,0]);cover.rotation.z=side*.025;
  }
  const spine=mesh(root,new THREE.CylinderGeometry(.065,.065,2.06,24),darkSilver,[0,-.025,0]);spine.rotation.x=Math.PI/2;
  const pages=[];
  for(const side of [-1,1]) {
    const angles=side<0?[.025,.08,.15,.27,.48,.80,1.18]:[.025,.07,.13,.23,.38,.59,.83];
    angles.forEach((angle,i)=>{
      const page=mesh(root,metalPageGeometry(side,1.32-i*.012,1.94-i*.009),silver,[0,i*.019,0]);
      page.rotation.z=side*angle;pages.push({page,side,angle,index:i});
    });
  }
  root.userData.update=(time,hover)=>{
    for(const {page,side,angle,index} of pages) {
      page.rotation.z=side*(angle+.009*Math.sin(time*.65+index*.45)+hover*.018*Math.sin(index*.8));
    }
  };
  return root;
}

export function createLinkedRings() {
  const rings = new THREE.Group();
  rings.name = 'Interlocking silver and glass rings';
  const geometry = new THREE.TorusGeometry(.72, .155, 14, 64);
  const silver = new THREE.MeshPhysicalMaterial({color: 0xcfd4dc, metalness: 1, roughness: .12, clearcoat: .4});
  const glass = new THREE.MeshPhysicalMaterial({color: 0xbacbd4, transmission: 1, thickness: .24, ior: 1.48, roughness: .035, clearcoat: .55, transparent: true, opacity: .48, depthWrite: false});
  const left = mesh(rings, geometry, silver, [-.43, 0, 0]);
  const right = mesh(rings, geometry, glass, [.43, 0, 0]);
  left.rotation.x = .63;
  right.rotation.x = -.80;
  rings.rotation.z = .32;
  return rings;
}

