// Bucle principal: cada cuadro elige datos (en vivo o DEMO), dibuja las dos pantallas y los botones.
let last=performance.now(),FDT=0,WARN_NOW=[];
function frame(){
 let WARN=[];if(!FROZEN)try{WARN=warnings()}catch(e){}
 WARN_NOW=WARN; // lo usa el MAPA para no poner el rumbo/distancia debajo de la banda de avisos
 for(const id of['L','R']){
  const{c,x,W,H}=scr[id];if(!W)continue;const u=W/100;
  applySch(S.sch[id],c,!S.bg[id]);x.clearRect(0,0,W,H);c.style.filter=`brightness(${LV[S.bri[id]]}) contrast(${LV[S.con[id]]})`;x.shadowColor=GLOW;x.shadowBlur=S.bg[id]?u*.5:0;
  const p=S[id];
  try{
   PAGES[p].draw(x,W,H,u,id);
  }catch(e){if(!frame.err){frame.err=1;console.error('dibujo '+p,e)}}
  try{drawWarn(x,W,H,u,WARN)}catch(e){console.error('avisos',e)}
  // cronómetro en las páginas que lo llevan (si corre o quedó con tiempo)
  if(PAGES[p].et&&(CRONO.run||CRONO.acc>0)){const c=Math.floor(cronoT()/1000),h=Math.floor(c/3600),t=(h?h+':':'')+String(Math.floor(c/60)%60).padStart(h?2:1,'0')+':'+String(c%60).padStart(2,'0');
   // ENG, FUEL y FCS llevan el título en esa esquina: ahí va arriba al centro, en una línea
   if(PAGES[p].et==='c')TB(x,'ET '+t,W/2,u*4.5,u*3,'center',CRONO.run?G:GM);
   else{T(x,'ET',u*3,u*3.6,u*FN,'left',GM);TB(x,t,u*3,u*7.4,u*3,'left',CRONO.run?G:GM)}}
  if(FROZEN)drawFrozen(x,W,H,u,FROZEN);
 }
 renderOSB();deckRender();
 renderFranja();
}
connect();
// Datos: DEMO (simulados) solo si nunca hubo backend. Con backend, si no llegan datos se congela lo último y
// se avisa en las dos pantallas (antes se pasaba a datos simulados, que parecían reales).
const STALE_MS=1000;
function frozenMsg(n){
 if(!LIVE.tried)return null;
 if(!LIVE.wsEver)return lng('CONECTANDO CON EL PC','CONNECTING TO PC');
 if(!LIVE.ws)return lng('SIN CONEXIÓN CON EL PC','NO LINK TO PC');
 if(LIVE.on&&LIVE.last&&n-LIVE.last>STALE_MS)return`NO DATA · ${Math.floor((n-LIVE.last)/1000)} s`;
 if(!LIVE.on)return'STBY';
 return null;
}
let FROZEN=null;
function loop(n){const dt=Math.min(.1,(n-last)/1000);last=n;FDT=dt;noteStatus(n);
 FROZEN=frozenMsg(n);
 if(!LIVE.tried)sim(dt,n/1000);
 else if(!FROZEN&&LIVE.data)live();
 else if(ST.Ny==null)ST=Object.assign({},ST_DEF);
 track();trackMax();frame();try{alertTick(WARN_NOW,FROZEN)}catch(e){}requestAnimationFrame(loop)}
langInit();enShow();
requestAnimationFrame(loop);
// redibuja cuando llega la fuente (solo si ya hay datos: el primer cuadro todavía no los tiene)
if(document.fonts)document.fonts.load('700 16px "B612 Mono"').then(()=>{if(ST.Ny!=null)frame()}).catch(()=>{});
