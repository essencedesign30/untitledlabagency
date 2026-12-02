import * as THREE from './vendor/three.module.js';

// One silhouette is shared by the hero and the studio scene.
export function createLetterLGeometry({compact=false}={}) {
  const shape=new THREE.Shape();
  shape.moveTo(-1.25,1.7);
  shape.quadraticCurveTo(-1.25,1.8,-1.15,1.8);
  shape.lineTo(-.42,1.8);
  shape.quadraticCurveTo(-.32,1.8,-.32,1.7);
  shape.lineTo(-.32,-.76);
  shape.quadraticCurveTo(-.32,-.86,-.22,-.86);
  shape.lineTo(1.31,-.86);
  shape.quadraticCurveTo(1.42,-.86,1.42,-.97);
  shape.lineTo(1.42,-1.61);
  shape.quadraticCurveTo(1.42,-1.72,1.31,-1.72);
  shape.lineTo(-1.13,-1.72);
  shape.quadraticCurveTo(-1.25,-1.72,-1.25,-1.6);
  shape.closePath();
  const geometry=new THREE.ExtrudeGeometry(shape,{
    depth:.82,bevelEnabled:true,bevelThickness:.09,bevelSize:.09,
    bevelSegments:compact?4:10,curveSegments:compact?16:36,steps:1
  });
  geometry.center();
  return geometry;
}
