// Menú de distribución (botón del pie, fase 5): qué páginas ofrece cada MFD arriba y en qué orden.
// Se toca una página y luego el hueco. Desde la lista de abajo se COPIA (una página puede estar en las dos MFD);
// desde un hueco se MUEVE (intercambia con lo que haya). Las reglas están en layErr() (registro.js).
const LAYD=()=>({SA:lng('mapa','map'),RDR:'radar',HSI:lng('navegación','navigation'),WYPT:lng('destinos','waypoints'),ILS:lng('aterrizaje','landing'),ADI:lng('horizonte','horizon'),FCS:lng('tren · flaps','gear · flaps'),ENG:lng('motor','engine'),FUEL:lng('combustible','fuel')});
// lista de abajo: en el orden de fábrica y, al final, las que no estén en él
const LPAL=[...new Set([...LAY_DEF.L,...LAY_DEF.R,...Object.keys(PAGES)])].filter(Boolean);
let LSEL=null,LMSG='',LBAD=false,LRST=0; // elegida {p,id?,i?}, mensaje, ¿es error?, hora del primer toque en DE FÁBRICA
const LM=document.createElement('div');LM.id='lm';LM.hidden=true;document.body.appendChild(LM);
const laySide=id=>(id==='L')!==document.body.classList.contains('swap')?lng('IZQUIERDA','LEFT'):lng('DERECHA','RIGHT');
const mfdTx=id=>lng('MFD '+laySide(id),laySide(id)+' MFD'),mfdLow=id=>lng('la MFD '+laySide(id).toLowerCase(),'the '+laySide(id).toLowerCase()+' MFD'); // rótulo / dentro de una frase
function layRender(){
 const sel=(p,id,i)=>LSEL&&LSEL.p===p&&LSEL.id===id&&LSEL.i===i?' sel':'';
 const col=id=>`<div class="lcol"><h4>${mfdTx(id)}</h4><div class="lrow">${LAYOUT[id].map((p,i)=>`<button type="button" class="lb${p?'':' vac'}${sel(p,id,i)}" data-id="${id}" data-i="${i}" aria-label="${lng('Hueco','Slot')} ${i+1}: ${p||lng('vacío','empty')}">${p||'—'}</button>`).join('')}</div></div>`;
 const arm=performance.now()<LRST;
 LM.innerHTML=`<div class="lbox"><h3>${lng('PÁGINAS DE CADA MFD','PAGES ON EACH MFD')}</h3><div class="lcols">${col('L')}${col('R')}</div>
  <h4>${lng('TODAS LAS PÁGINAS','ALL PAGES')}</h4><div class="lrow lpal">${LPAL.map(p=>`<button type="button" class="lb${sel(p)}" data-p="${p}">${p}<small>${LAYD()[p]||''}</small></button>`).join('')}</div>
  <p class="${LBAD?'bad':''}">${LMSG||lng('Toca una página y luego el hueco donde la quieres.','Tap a page, then the slot where you want it.')}</p>
  <div class="lrow lact"><button type="button" class="lb" data-a="del"${LSEL&&LSEL.id?'':' disabled'}>${lng('QUITAR','REMOVE')}</button><button type="button" class="lb${arm?' arm':''}" data-a="def">${lng('DE FÁBRICA','DEFAULT')}</button><button type="button" class="lb" data-a="x">${lng('CERRAR','CLOSE')}</button></div></div>`}
const laySay=(t,bad)=>{LMSG=t;LBAD=!!bad;if(bad)setTimeout(()=>beep('bad'),60)};
// Prueba el cambio sobre una copia; solo se aplica si cumple las reglas
function layTry(fn,ok){const n={L:[...LAYOUT.L],R:[...LAYOUT.R]};fn(n);const e=layErr(n);if(e){laySay(e,1);return}
 laySet(n);laySay(ok);LSEL=null}
function layTap(b){
 const{id,p,a}=b.dataset,i=+b.dataset.i;
 if(a!=='def')LRST=0;
 if(a==='x'){layOpen(false);return}
 if(a==='def'){if(performance.now()<LRST){LRST=0;LSEL=null;laySet(LAY_DEF);laySay(lng('Distribución de fábrica.','Default layout.'))}
  else{LRST=performance.now()+2500;laySay(lng('Toca DE FÁBRICA otra vez para confirmar.','Tap DEFAULT again to confirm.'));setTimeout(()=>{if(LRST&&performance.now()>=LRST){LRST=0;laySay('');if(!LM.hidden)layRender()}},2600)}}
 else if(a==='del'){if(LSEL&&LSEL.id){const s=LSEL;layTry(n=>{n[s.id][s.i]=null},s.p+lng(' quitada de ',' removed from ')+mfdLow(s.id)+'.')}}
 else if(p){LSEL=LSEL&&LSEL.p===p&&!LSEL.id?null:{p};laySay(LSEL?p+lng(': toca el hueco donde la quieres.',': tap the slot where you want it.'):'')}
 else if(id){const cur=LAYOUT[id][i],s=LSEL,ot=cur&&s&&cur!==s.p?cur:'';
  if(!s){if(cur){LSEL={p:cur,id,i};laySay(cur+lng(': toca otro hueco para moverla, o QUITAR.',': tap another slot to move it, or REMOVE.'))}else laySay(lng('Hueco vacío: toca primero una página.','Empty slot: tap a page first.'))}
  else if(s.id===id&&s.i===i||cur===s.p&&!s.id){LSEL=null;laySay('')}
  else if(s.id)layTry(n=>{n[s.id][s.i]=cur;n[id][i]=s.p},s.p+lng(' movida a ',' moved to ')+mfdLow(id)+(ot?lng(', cambia de sitio con ',', swapped with ')+ot:'')+'.');
  else{const j=LAYOUT[id].indexOf(s.p); // de la lista: si ya está en esa MFD, se mueve dentro de ella
   layTry(n=>{if(j>=0)n[id][j]=cur;n[id][i]=s.p},s.p+lng(' puesta en ',' placed on ')+mfdLow(id)+(ot?j>=0?lng(', cambia de sitio con ',', swapped with ')+ot:lng(' en lugar de ',' instead of ')+ot:'')+'.')}}
 layRender()}
function layOpen(on){LM.hidden=!on;document.body.classList.toggle('lmon',on);LSEL=null;LRST=0;laySay('');ARM=null;if(on)layRender()}
LM.addEventListener('pointerdown',e=>{const b=e.target.closest('.lb');if(!b||b.disabled)return;e.preventDefault();buzz(12);layTap(b)});
LM.addEventListener('keydown',e=>{const b=e.target.closest('.lb');if(b&&(e.key==='Enter'||e.key===' ')){e.preventDefault();layTap(b)}else if(e.key==='Escape')layOpen(false)});
$('#lay').addEventListener('click',()=>{buzz(12);layOpen(LM.hidden)});
$('#sw').addEventListener('click',()=>{if(!LM.hidden)layRender()});
