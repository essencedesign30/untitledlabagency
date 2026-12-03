(() => {
  const preferenceKey = 'untitled-lab-ambient';
  const positionKey = 'untitled-lab-ambient-time';
  let enabled = false;
  try { enabled = localStorage.getItem(preferenceKey) === 'on'; } catch {}
  const audio = document.createElement('audio');
  audio.className = 'site-ambient';
  audio.src = new URL('audio/soft-current.ogg', document.currentScript.src).href;
  audio.preload = 'none';
  audio.loop = true;
  audio.volume = 0;
  audio.setAttribute('aria-hidden','true');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'ambient-toggle';
  document.body.append(audio,button);
  let starting = false, version = 0, fadeFrame = 0, savedAt = 0, resumePosition = 0;
  try { resumePosition = Math.max(0,Number(sessionStorage.getItem(positionKey)) || 0); } catch {}
  const loading = () => Boolean(document.querySelector('.intro,.studio-intro'));
  function paint() {
    const playing = enabled && !audio.paused;
    button.textContent = playing ? 'Эмбиент вкл.' : 'Включить эмбиент';
    button.setAttribute('aria-pressed',String(playing));
    button.setAttribute('aria-label',playing ? 'Выключить фоновый эмбиент' : 'Включить фоновый эмбиент');
  }
  function savePosition() {
    if (resumePosition>0) return;
    try { sessionStorage.setItem(positionKey,String(audio.currentTime)); } catch {}
  }
  function fadeTo(target,duration,done) {
    cancelAnimationFrame(fadeFrame);
    const begin = performance.now(), initial = audio.volume;
    function step(now) {
      const t = Math.max(0,Math.min(1,(now-begin)/duration));
      audio.volume = initial+(target-initial)*t;
      if (t<1) fadeFrame=requestAnimationFrame(step);
      else { fadeFrame=0; done?.(); }
    }
    fadeFrame=requestAnimationFrame(step);
  }
  async function start() {
    if (!enabled || document.hidden || loading() || starting || !audio.paused) return;
    const token = ++version;
    starting = true;
    audio.volume = 0;
    try {
      await audio.play();
      if (token!==version) return;
      starting=false;
      if (!enabled || document.hidden) { audio.pause(); return; }
      fadeTo(.18,1600);
      paint();
    } catch {
      if (token===version) { starting=false; paint(); }
    }
  }
  function setEnabled(value) {
    enabled=value;
    try { localStorage.setItem(preferenceKey,value?'on':'off'); } catch {}
    if (value) start();
    else {
      version++; starting=false;
      savePosition();
      fadeTo(0,300,() => audio.pause());
    }
    paint();
  }
  button.addEventListener('click',() => setEnabled(!(enabled && (!audio.paused || starting))));
  const unlock = event => {
    if (!event.target.closest?.('.ambient-toggle,.intro-sound')) start();
  };
  document.addEventListener('pointerdown',unlock,{passive:true});
  document.addEventListener('keydown',unlock);
  function restorePosition() {
    if (!(resumePosition>0) || !Number.isFinite(audio.duration) || audio.duration<=0) return;
    try { audio.currentTime=resumePosition%audio.duration; resumePosition=0; } catch {}
  }
  // Ogg duration can remain unknown until more than its metadata has loaded.
  for (const event of ['loadedmetadata','durationchange','canplay']) audio.addEventListener(event,restorePosition);
  audio.addEventListener('timeupdate',() => {
    if (performance.now()-savedAt>2000) { savedAt=performance.now(); savePosition(); }
  });
  audio.addEventListener('pause',paint);
  audio.addEventListener('playing',paint);
  audio.addEventListener('error',() => {
    starting=false;
    button.textContent='Звук недоступен';
    button.disabled=true;
  });
  document.addEventListener('visibilitychange',() => {
    if (document.hidden) {
      version++; starting=false;
      cancelAnimationFrame(fadeFrame);
      savePosition(); audio.pause(); audio.volume=0;
    } else start();
  });
  addEventListener('pagehide',() => {
    version++; starting=false;
    cancelAnimationFrame(fadeFrame);
    savePosition(); audio.pause();
  });
  addEventListener('pageshow',start);
  addEventListener('storage',event => {
    if (event.key===preferenceKey) {
      enabled=event.newValue==='on';
      if (enabled) start();
      else { version++; starting=false; cancelAnimationFrame(fadeFrame); audio.pause(); audio.volume=0; }
      paint();
    }
  });
  const openingObserver = new MutationObserver(() => {
    if (!loading()) { openingObserver.disconnect(); start(); }
  });
  if (loading()) openingObserver.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  paint(); start();
})();
