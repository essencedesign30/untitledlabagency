// One gesture owns a tap or a drag. Native vertical panning keeps page scrolling.
export function bindSculptureInput(element,{hit,tap,startDrag,drag,endDrag,hover}) {
  let held=null;
  const release=(cancelled=false)=>{
    const gesture=held;held=null;
    if(!gesture)return;
    if(element.hasPointerCapture?.(gesture.id))element.releasePointerCapture(gesture.id);
    if(gesture.dragging)endDrag?.(cancelled);
    element.classList.remove('is-dragging');
  };
  const down=event=>{
    if(held && event.pointerType==='touch' && event.pointerId!==held.id){release(true);return;}
    if(!event.isPrimary || event.button!==0)return;
    if(held){release(true);return;}
    const intersection=hit(event,event.pointerType==='touch'?14:0);
    hover?.(false);
    if(!intersection)return;
    held={id:event.pointerId,x:event.clientX,y:event.clientY,hit:intersection,
      type:event.pointerType,dragging:false,maxDistance:0};
    element.setPointerCapture(event.pointerId);
  };
  const move=event=>{
    if(!held){if(event.pointerType==='mouse')hover?.(Boolean(hit(event,0)));return;}
    if(event.pointerId!==held.id)return;
    const dx=event.clientX-held.x,dy=event.clientY-held.y;
    held.maxDistance=Math.max(held.maxDistance,Math.hypot(dx,dy));
    const touch=held.type==='touch',threshold=touch?8:4;
    if(!held.dragging && held.maxDistance>threshold){
      if(touch && Math.abs(dy)>Math.abs(dx)*1.15){release(true);return;}
      held.dragging=true;element.classList.add('is-dragging');
      if(!element.hasPointerCapture(event.pointerId))element.setPointerCapture(event.pointerId);startDrag?.(held);
    }
    if(held?.dragging){event.preventDefault();drag?.(dx,dy,held);}
  };
  const up=event=>{
    if(!held || held.id!==event.pointerId)return;
    const activate=!held.dragging && held.maxDistance<=8 && Math.hypot(event.clientX-held.x,event.clientY-held.y)<=8;
    release();
    if(activate)tap();
  };
  const cancel=()=>{release(true);hover?.(false);};
  const leave=()=>{if(!held)hover?.(false);};
  const click=event=>{
    // Pointer activation was already handled by pointerup; keyboard/AT clicks
    // still activate the accessible button without requiring a mesh hit.
    if(event.detail===0 && !event.pointerType)tap();
    else event.preventDefault();
  };
  for(const [name,handler] of Object.entries({pointerdown:down,pointermove:move,pointerup:up,
    pointercancel:cancel,lostpointercapture:cancel,pointerleave:leave,click}))element.addEventListener(name,handler);
  return {cancel};
}

export function convexHull(points) {
  const sorted=points.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const half=items=>{const out=[];for(const p of items){while(out.length>1 && cross(out.at(-2),out.at(-1),p)<=0)out.pop();out.push(p);}out.pop();return out;};
  return [...half(sorted),...half(sorted.slice().reverse())];
}
