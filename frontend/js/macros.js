// Botones libres (macros): cinco teclas que define cada usuario (grabar, capturas, OBS…). Un toque = una combinación, sin secuencias.
// Con la franja visible son una columna a la derecha de las MFD; con la franja oculta (o en vertical), un panel que sale del borde
// con la pestaña. Todo eso lo decide el CSS (.deck). Nombre, tecla y doble toque se ponen en el menú de teclas (teclas.js) y viven
// en config.json del PC. Tocar uno sin tecla abre su ajuste.
const MACN=['macro_1','macro_2','macro_3','macro_4','macro_5'];
let MACROS={}; // {macro_1:{name,confirm}}, lo manda el backend
const macName=a=>(MACROS[a]&&MACROS[a].name)||'M'+a.slice(-1);
const DK=document.createElement('aside');DK.className='deck';
DK.innerHTML='<button type="button" class="dtab"><svg viewBox="0 0 8 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2L2 7l4 5"/></svg></button><div class="dbody">'+MACN.map(a=>`<button type="button" class="osb" data-m="${a}"><span></span></button>`).join('')+'</div>';
document.body.appendChild(DK);
let DKT=0; // el panel desplegado se cierra solo a los 5 s sin tocarlo
const deckOpen=on=>{DK.classList.toggle('open',on);DKT=on?performance.now()+5000:0};
function deckTap(a){
 const bk='D'+a,now=performance.now(),d={key:a,name:macName(a)};DKT=now+5000;
 if(!KEYSET||!KEYSET.has(a)){ARM=null;deckOpen(false);hkOpen(true,a);return}
 if(MACROS[a]&&MACROS[a].confirm&&!(ARM&&ARM.k===bk&&now<ARM.t)){ARM={k:bk,t:now+2500};setTimeout(()=>beep('arm'),60);logLine(d.name+lng(': toca otra vez para confirmar',': tap again to confirm'));return}
 ARM=null;act(d,bk)}
// en cada cuadro: rótulo y luces (verde = el backend la pulsó, rojo = no, ámbar = espera el segundo toque)
function deckRender(){const now=performance.now();if(DKT&&now>DKT)deckOpen(false);
 for(const b of DK.querySelectorAll('.osb')){const a=b.dataset.m,has=!!KEYSET&&KEYSET.has(a),fl=FLASH['D'+a],t=(MACROS[a]&&MACROS[a].name)||(has?macName(a):'+');
  if(b.dataset.x!==t+LANG){b.dataset.x=t+LANG;b.firstChild.textContent=t;b.setAttribute('aria-label',t==='+'?lng('Botón libre sin definir','Free button, not set'):t)}
  b.classList.toggle('vac',!has);b.classList.toggle('gk',has);
  b.classList.toggle('ok',!!(fl&&fl.ok&&now-fl.t<900));b.classList.toggle('bad',!!(fl&&!fl.ok&&now-fl.t<1500));b.classList.toggle('arm',!!(ARM&&ARM.k==='D'+a&&now<ARM.t))}}
DK.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(!b)return;e.preventDefault();
 if(b.classList.contains('dtab')){buzz(12);deckOpen(!DK.classList.contains('open'));return}
 press(b);deckTap(b.dataset.m)});
DK.addEventListener('keydown',e=>{const b=e.target.closest('button');if(b&&(e.key==='Enter'||e.key===' ')){e.preventDefault();b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))}});
