import test from 'node:test';
import assert from 'node:assert/strict';
import {bindSculptureInput} from '../dist/sculpture-input.js';
import {createLetterLGeometry} from '../dist/brand-model.js';

function fixture(hit=()=>({object:{}})) {
  const handlers={},captured=new Set(),classes=new Set(),calls=[];
  const element={classList:{add:c=>classes.add(c),remove:c=>classes.delete(c)},
    addEventListener:(type,fn)=>handlers[type]=fn,
    setPointerCapture:id=>captured.add(id),hasPointerCapture:id=>captured.has(id),releasePointerCapture:id=>captured.delete(id)};
  bindSculptureInput(element,{hit,tap:()=>calls.push('tap'),startDrag:()=>calls.push('start'),
    drag:(x,y)=>calls.push([x,y]),endDrag:cancelled=>calls.push(cancelled?'cancel':'end')});
  function send(type,changes={}) {
    const event={pointerId:1,isPrimary:true,button:0,pointerType:'touch',clientX:100,clientY:100,
      detail:1,preventDefault(){this.prevented=true;},...changes};
    handlers[type](event);return event;
  }
  return {send,calls,captured,classes};
}
test('a quick finger tap activates exactly once, including its compatibility click',()=>{
  const f=fixture();f.send('pointerdown');assert.ok(f.captured.has(1));
  f.send('pointerup');f.send('click');assert.deepEqual(f.calls,['tap']);assert.equal(f.captured.size,0);
});
test('a touch outside the visible model does not activate or capture',()=>{
  const f=fixture(()=>null);f.send('pointerdown');f.send('pointerup');f.send('click');
  assert.deepEqual(f.calls,[]);assert.equal(f.captured.size,0);
});
test('horizontal finger movement rotates and never becomes a tap on release',()=>{
  const f=fixture();f.send('pointerdown');const move=f.send('pointermove',{clientX:140,clientY:108});
  assert.ok(move.prevented);f.send('pointerup',{clientX:140,clientY:108});f.send('click');
  assert.deepEqual(f.calls,['start',[40,8],'end']);assert.equal(f.classes.size,0);
});
test('vertical movement remains a native page scroll',()=>{
  const f=fixture();f.send('pointerdown');const move=f.send('pointermove',{clientX:104,clientY:140});
  assert.ok(!move.prevented);f.send('pointerup',{clientY:140});f.send('click');
  assert.deepEqual(f.calls,[]);assert.equal(f.captured.size,0);
});
test('a cancelled drag releases capture without switching shapes',()=>{
  const f=fixture();f.send('pointerdown');f.send('pointermove',{clientX:120});f.send('pointercancel');
  f.send('lostpointercapture');f.send('pointerup');assert.deepEqual(f.calls,['start',[20,0],'cancel']);
  assert.equal(f.captured.size,0);
});
test('pinching with a second finger cannot turn into an accidental tap',()=>{
  const f=fixture();f.send('pointerdown');f.send('pointerdown',{pointerId:2,isPrimary:false});f.send('pointerup');
  assert.deepEqual(f.calls,[]);assert.equal(f.captured.size,0);
});
test('keyboard activation remains available without a pointer gesture',()=>{
  const f=fixture();f.send('click',{detail:0,pointerType:''});assert.deepEqual(f.calls,['tap']);
});
test('mobile L keeps its silhouette bounds with a smaller geometry budget',()=>{
  const full=createLetterLGeometry(),compact=createLetterLGeometry({compact:true});
  full.computeBoundingBox();compact.computeBoundingBox();
  assert.ok(compact.attributes.position.count<full.attributes.position.count*.6);
  assert.ok(full.boundingBox.min.distanceTo(compact.boundingBox.min)<.001);
  assert.ok(full.boundingBox.max.distanceTo(compact.boundingBox.max)<.001);
  full.dispose();compact.dispose();
});
