const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const compact=matchMedia('(max-width:700px), (pointer:coarse)');
for(const root of document.querySelectorAll('[data-content-deck]')){
  const tabs=[...root.querySelectorAll('[data-deck-tab]')],panels=[...root.querySelectorAll('[data-deck-panel]')];
  if(!panels.length)continue;
  const pane=root.querySelector('[data-deck-pane]');
  let active=0,desired=0,running=false,gesture=null,blockClickUntil=0;
  function show(index){
    panels.forEach((panel,i)=>{panel.classList.toggle('deck-active',i===index);panel.inert=i!==index;panel.setAttribute('aria-hidden',String(i!==index));});
    tabs.forEach((tab,i)=>{tab.setAttribute('aria-selected',String(i===index));tab.tabIndex=i===index?0:-1;});
    root.querySelectorAll('[data-deck-count]').forEach(el=>el.textContent=String(index+1).padStart(2,'0')+' / '+String(panels.length).padStart(2,'0'));
    root.dataset.active=String(index);
  }
  async function change(){
    if(running || desired===active)return;
    running=true;root.dataset.switching='true';
    while(desired!==active){
      if(!reduced.matches)await panels[active].animate([{opacity:1,transform:'translateX(0)'},{opacity:0,transform:'translateX(-12px)'}],{duration:compact.matches?110:170,easing:'ease-out'}).finished;
      active=desired;show(active);
      if(!reduced.matches)await panels[active].animate([{opacity:0,transform:'translateX(16px)'},{opacity:1,transform:'translateX(0)'}],{duration:compact.matches?180:280,easing:'cubic-bezier(.2,.65,.2,1)'}).finished;
    }
    running=false;root.dataset.switching='false';
  }
  function choose(index){desired=(index+panels.length)%panels.length;change();}
  tabs.forEach((tab,i)=>tab.addEventListener('click',()=>choose(i)));
  root.querySelectorAll('[data-deck-step]').forEach(button=>button.addEventListener('click',()=>choose(desired+Number(button.dataset.deckStep))));
  root.addEventListener('keydown',event=>{
    const tablist=event.target.closest('[role="tablist"]');
    if(!tablist)return;
    const vertical=tablist.getAttribute('aria-orientation')==='vertical';
    const previous=vertical?'ArrowUp':'ArrowLeft',next=vertical?'ArrowDown':'ArrowRight';
    if(![previous,next,'Home','End'].includes(event.key))return;
    event.preventDefault();choose(event.key==='Home'?0:event.key==='End'?panels.length-1:desired+(event.key===next?1:-1));tabs[desired]?.focus();
  });
  pane.addEventListener('pointerdown',event=>{
    if(!event.isPrimary || event.button!==0 || event.target.closest('button,input,select,textarea'))return;
    gesture={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
  });
  pane.addEventListener('pointermove',event=>{
    if(!gesture || event.pointerId!==gesture.id)return;
    const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
    if(!gesture.moved && Math.abs(dy)>Math.abs(dx)*1.25 && Math.abs(dy)>12){gesture=null;return;}
    if(Math.abs(dx)>14 && Math.abs(dx)>Math.abs(dy)*1.25){gesture.moved=true;pane.setPointerCapture(event.pointerId);}
    if(gesture.moved)event.preventDefault();
  });
  pane.addEventListener('pointerup',event=>{
    if(!gesture || event.pointerId!==gesture.id)return;
    const held=gesture;gesture=null;
    if(pane.hasPointerCapture(event.pointerId))pane.releasePointerCapture(event.pointerId);
    if(held.moved){blockClickUntil=performance.now()+600;if(Math.abs(event.clientX-held.x)>36)choose(desired+(event.clientX<held.x?1:-1));}
  });
  pane.addEventListener('pointercancel',()=>gesture=null);
  pane.addEventListener('click',event=>{if(performance.now()<blockClickUntil){event.preventDefault();event.stopImmediatePropagation();}},true);
  root.querySelectorAll('[data-service]').forEach(button=>button.addEventListener('click',()=>{document.querySelector('#request form').elements.service.value=button.dataset.service;}));
  function matchHash(){const index=panels.findIndex(p=>'#'+p.id===location.hash);if(index>=0)choose(index);}
  show(0);root.classList.add('deck-ready');matchHash();addEventListener('hashchange',matchHash);
}
