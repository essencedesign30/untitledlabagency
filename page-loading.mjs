import { readFileSync } from 'node:fs';
const home = readFileSync(new URL('./dist/index.html', import.meta.url), 'utf8');
const flaskDrawing = home.slice(home.indexOf('    function animateFlask(canvas) {'), home.indexOf('    animateFlask(intro.querySelector'));
export const pageLoadingHead = `<style>
.page-loader{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;overflow:hidden;background:#000;opacity:1;transition:opacity .55s ease;pointer-events:all}
.page-loader__card{display:grid;place-items:center;width:min(72vw,330px);height:clamp(240px,38vh,340px);border:1px solid #676a70;border-radius:26px;background:#111214;transition:width 1s cubic-bezier(.65,0,.2,1),height 1s cubic-bezier(.65,0,.2,1),border-radius 1s ease}
.page-loader__card canvas{display:block;width:auto;height:auto;max-width:82%;max-height:82%;aspect-ratio:8/9;object-fit:contain;justify-self:center;align-self:center;transition:opacity .45s ease}
.page-loader.is-opening{opacity:0;pointer-events:none;transition-delay:.7s}.page-loader.is-opening .page-loader__card{width:100%;height:100%;border-radius:0}.page-loader.is-opening canvas{opacity:0}
@keyframes page-loader-pulse{from{opacity:.55}to{opacity:1}}
@media(prefers-reduced-motion:reduce){.page-loader,.page-loader__card{transition:none}.page-loader__card img{animation:none}}
</style>`;
export const pageLoadingBody = `<script>(()=>{const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;if(reducedMotion)return;const enteredAt=performance.now(),overlay=document.createElement('div');overlay.className='page-loader';overlay.setAttribute('role','status');overlay.setAttribute('aria-label','Загрузка страницы');overlay.innerHTML='<div class="page-loader__card"><canvas aria-hidden="true"></canvas></div>';document.body.prepend(overlay);${flaskDrawing}animateFlask(overlay.querySelector('canvas'));let opened=false;function reveal(){if(opened)return;opened=true;overlay.classList.add('is-opening');setTimeout(()=>overlay.remove(),1350)}function ready(){setTimeout(reveal,Math.max(0,1500-(performance.now()-enteredAt)))}if(document.readyState==='complete')ready();else addEventListener('load',ready,{once:true});addEventListener('pageshow',e=>{if(e.persisted)reveal()});setTimeout(reveal,6000)})();</script>`;
