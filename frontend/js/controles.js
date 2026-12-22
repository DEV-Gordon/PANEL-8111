// Botones (OSB), perillas, gestos del mapa y registro del pie.
const N5=[null,null,null,null,null];
// Elegibles como destino con ◀ OBJ / OBJ ▶ (y tocando el mapa): pistas, objetivos enemigos, puntos de interés
// y bases de reaparición. Los objetivos aliados no.
const navable=o=>!!o&&(o.b||o.poi||o.rsp||o.mk||(o.obj&&!o.f));
const navKindOf=o=>o.b?'b':o.poi?'poi':o.rsp?'rsp':o.mk?'mk':'obj';
const BASES=()=>O.map((o,i)=>navable(o)?i:-1).filter(i=>i>=0);
// S.nav es un índice en O, pero en vivo O se reconstruye entero en cada actualización
// (parseObjs). Si el orden cambia (normal con muchas unidades dinámicas), el índice
// viejo puede apuntar a otra cosa. setNav guarda también la posición para que live()
// pueda re-encontrar el mismo objetivo aunque se corra de índice.
const setNav=i=>{if(i!==S.nav)CRS=null;S.nav=i;S.navOff=false;S.flip=false;const o=O[i];if(o){S.navX=o.x;S.navY=o.y;S.navKind=navKindOf(o)}};
const cycleBase=dlt=>{const b=BASES(),k=b.indexOf(S.nav);setNav(b[((k<0?0:k)+dlt+b.length)%b.length])};
// RTB: pista propia más cercana. Con el botón además muestra el HSI; el automático (destino perdido) no cambia de página.
const rtb=(show=true)=>{let best=-1,bd=1e9;O.forEach((o,i)=>{if(o.b&&o.f){const d=Math.hypot(o.x-S.x,o.y-S.y);if(d<bd){bd=d;best=i}}});if(best>=0){setNav(best);if(show)showPage('HSI')}};
// Sin destino (NAV OFF, o tocar otra vez el destino en el mapa). navOff evita que se vuelva a elegir solo.
function noNav(){if(S.navOff)return;S.nav=-1;S.navOff=true;CRS=null;S.tap=null;logLine(lng('sin destino','no waypoint'))}
const navOffBtn={lab:'NAV\nOFF',k:'—',local:1,get name(){return lng('Quitar el destino','Clear waypoint')},on:()=>!!S.navOff,fn:noNav};
// MARK: guarda la posición actual como punto propio y lo deja como destino. MK CLR borra todas.
function mark(){const m={mk:1,f:1,x:S.x,y:S.y,n:MARKS.length+1};MARKS.push(m);O.push(m);setNav(O.length-1);
 logLine(lng('MARCA','MARK')+` ${m.n} · ${gridRef(m.x,m.y)}  (${lng('destino','waypoint')})`)}
function clearMarks(){if(!MARKS.length)return;const was=O[S.nav]&&O[S.nav].mk;MARKS.length=0;
 for(let i=O.length-1;i>=0;i--)if(O[i].mk)O.splice(i,1);if(was)rtb(false);logLine(lng('marcas borradas','marks deleted'))}
const gridRef=(x,y)=>{const c=Math.floor((x-GRID.x0)/GRID.sx),r=Math.floor((y-GRID.y0)/GRID.sy);
 return c>=0&&r>=0&&c<GRID.nx&&r<GRID.ny?String.fromCharCode(65+r)+(c+1):lng('fuera de cuadrícula','off grid')};
const mapF=(lab,k,name)=>({lab,k:'—',local:1,name,on:()=>MF[k],fn:()=>{MF[k]=!MF[k];save()}});
// Combustible: paso del BINGO = 100 kg (o 200 lb en imperial)
const bingoStep=d=>{const st=S.imp?200/2.2046:100;BINGO=Math.max(0,Math.round((BINGO+d*st)/st)*st);save()};
// HSI: curso a mano de 5 en 5° (parte del rumbo directo actual); RWY lo alinea con la pista; DCT vuelve a directo.
const crsStep=d=>{const nb=O[S.nav];if(!nb)return;const base=CRS??brg(S.x,S.y,nb.x,nb.y);CRS=wrap(Math.round((base+d*5)/5)*5)};
const crsRwy=()=>{const o=landRwy();if(!o)return;if(O[S.nav]!==o)setNav(O.indexOf(o));CRS=Math.round(approach(o).hdg);logLine(lng(`Curso ${pad(CRS)}° alineado con la pista ${rwyNum(CRS)}`,`Course ${pad(CRS)}° aligned with runway ${rwyNum(CRS)}`))};
// ILS: recorrer las pistas propias (por distancia), invertir, senda y elevación a mano
const ownRwys=()=>O.map((o,i)=>[o,i]).filter(([o])=>o.b&&o.f).sort((a,b)=>Math.hypot(a[0].x-S.x,a[0].y-S.y)-Math.hypot(b[0].x-S.x,b[0].y-S.y));
const rwyStep=d=>{const l=ownRwys();if(!l.length)return;const k=l.findIndex(([,i])=>i===S.nav);setNav(l[((k<0?(d>0?-1:0):k)+d+l.length)%l.length][1])};
const flipRwy=()=>{S.flip=!S.flip;logLine(lng('ILS: se invierte el sentido de la pista (solo en la tablet)','ILS: runway direction reversed (tablet only)'))};
const elevStep=d=>{const o=landRwy();if(!o)return;const k=elevKey(o),st=S.imp?50/3.2808:10;ELEV[k]=Math.round(((ELEV[k]??0)+d*st)/st)*st;try{localStorage.setItem('panel-elev',JSON.stringify(ELEV))}catch(e){}};
// Teclas de radar (config.json -> keys -> radar_*). Si la clave está vacía el botón sale tenue y no manda nada.
const rk=(lab,key,name,o={})=>({lab,key,name,...o});
let KEYSET=null; // acciones con tecla asignada (GET /api/keys); null = no se sabe (DEMO): no se atenúa nada
const keyOk=k=>!KEYSET||KEYSET.has(k);
const loadKeys=()=>fetch('/api/keys').then(r=>r.json()).then(j=>{KEYSET=new Set(j.actions||[]);MACROS=j.macros||{}}).catch(()=>{});
let ARM=null;
// ?L=ILS&R=ENG abre esas páginas (los nombres viejos ATERR, MAPA, LIST, VUELO, MOTOR, COMB, SIST siguen sirviendo) (útil como marcador en la tablet)
{const q=new URLSearchParams(location.search);{const OLD={ATERR:'ILS',MAPA:'SA',LIST:'WYPT',VUELO:'ADI',MOTOR:'ENG',COMB:'FUEL',SIST:'FCS'},l=OLD[q.get('L')]||q.get('L'),r=OLD[q.get('R')]||q.get('R');
 if(Object.hasOwn(PAGES,l))S.L=l;if(Object.hasOwn(PAGES,r))S.R=r}}
const save=()=>{try{localStorage.setItem('panel-mfd',JSON.stringify({imp:S.imp,sch:S.sch,bg:S.bg,bri:S.bri,con:S.con,mf:MF,trkup:TRKUP,bingo:BINGO,gs:GS}))}catch(e){}};
try{const v=JSON.parse(localStorage.getItem('panel-mfd')||'{}');if(typeof v.imp==='boolean')S.imp=v.imp;if(SCH[v.sch])S.sch={L:v.sch,R:v.sch};else if(v.sch&&SCH[v.sch.L]&&SCH[v.sch.R])S.sch=v.sch;if(v.bg&&typeof v.bg.L==='boolean'&&typeof v.bg.R==='boolean')S.bg=v.bg;for(const k of['bri','con'])if(v[k]&&v[k].L>=0&&v[k].L<5&&v[k].R>=0&&v[k].R<5)S[k]=v[k];
 if(v.mf)for(const k in MF)if(typeof v.mf[k]==='boolean')MF[k]=v.mf[k];if(typeof v.trkup==='boolean')TRKUP=v.trkup;if(v.bingo>=0&&v.bingo<1e5)BINGO=v.bingo;if([2.5,3,3.5].includes(v.gs))GS=v.gs}catch(e){}
const LV=[.55,.75,1,1.15,1.3];
const LOG=[];
const logLine=txt=>{const t=new Date(),h=[t.getHours(),t.getMinutes(),t.getSeconds()].map(n=>String(n).padStart(2,'0')).join(':'),e=String(txt).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
 LOG.unshift(`<span title="${h} ${e}"><b>${h}</b>${e}</span>`);LOG.length=Math.min(LOG.length,3);$('#log').innerHTML=LOG.join('')};
// Teclas: el botón destella verde cuando el backend confirma que la pulsó con el juego al frente,
// rojo si no se pudo (juego no al frente, sin respuesta en 1,5 s...). El motivo queda en el pie.
let KSEQ=0;const PEND={},FLASH={};
function act(d,bk){
 d.fn&&d.fn();
 const sent=d.key?sendKey(d.key,bk,d.name):false;
 if(!d.local&&!sent)logLine(d.name+(d.key?lng('  → demo, sin enviar','  → demo, not sent'):''));
 else if(d.say)logLine(d.say);
}
// Vibración (si la tablet tiene motor): toque corto al pulsar; doble largo si el juego rechazó la tecla.
// Sonido (Web Audio, sirve también por http), estilo cabina: clics mecánicos y tonos graves y apagados (elegidos el 20 dic 2026
// en sonidos.html): OSB = pulsador que baja y vuelve; perilla = muesca; interruptor = clac; página = tic; tecla confirmada = relé
// + tono bajito; rechazada = zumbido grave doble; armado = dos avisos; avisos y conexión, ver voz.js.
// El navegador exige un toque antes de sonar: el primer toque lo desbloquea. Se silencia con el altavoz del pie.
let ACX=null,SND=true;try{SND=localStorage.getItem('panel-snd')!=='0'}catch(e){}
function tone(f,t,d,v,type='sine',lp=2500,f2){const a=ACX,o=a.createOscillator(),g=a.createGain(),fl=a.createBiquadFilter();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
 fl.type='lowpass';fl.frequency.value=lp;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(fl);fl.connect(g);g.connect(a.destination);o.start(t);o.stop(t+d+.02)}
// ráfaga de ruido filtrado = clic mecánico
function noise(t,d,v,f=2500,q=1.2){const a=ACX,n=Math.ceil(a.sampleRate*d),b=a.createBuffer(1,n,a.sampleRate),c=b.getChannelData(0);for(let i=0;i<n;i++)c[i]=(Math.random()*2-1)*Math.pow(1-i/n,3);
 const s=a.createBufferSource(),fl=a.createBiquadFilter(),g=a.createGain();s.buffer=b;fl.type='bandpass';fl.frequency.value=f;fl.Q.value=q;g.gain.value=v;s.connect(fl);fl.connect(g);g.connect(a.destination);s.start(t)}
const SFX={
 tap:t=>{noise(t,.012,.45,2200,2);noise(t+.035,.01,.25,2600,2)},
 knob:t=>noise(t,.008,.35,4200,3),
 toggle:t=>{noise(t,.02,.7,1800,1);tone(90,t,.05,.25,'sine',400)},
 page:t=>noise(t,.006,.18,5000,4),
 ok:t=>{noise(t,.015,.5,1500,1);tone(110,t,.04,.2,'sine',500);tone(600,t+.03,.08,.08,'sine',1500)},
 bad:t=>{tone(170,t,.16,.2,'sawtooth',700);tone(170,t+.2,.16,.2,'sawtooth',700)},
 arm:t=>{tone(440,t,.08,.12,'triangle',1500);tone(440,t+.14,.08,.12,'triangle',1500)},
 caution:t=>{tone(700,t,.18,.14,'triangle',1800);tone(560,t+.2,.26,.14,'triangle',1800)},
 warning:t=>{for(let i=0;i<6;i++)tone(i%2?420:560,t+i*.13,.12,.15,'square',1400)},
 lost:t=>tone(520,t,.45,.12,'sine',1500,260),
 back:t=>tone(300,t,.35,.12,'sine',1500,600)};
function beep(kind){if(!SND)return;try{ACX=ACX||new (window.AudioContext||window.webkitAudioContext)();if(ACX.state==='suspended')ACX.resume();
 (SFX[kind]||SFX.tap)(ACX.currentTime+.005)}catch(e){}}
// Desbloqueo: en pantallas táctiles Chrome solo cuenta como gesto el pointerup/touchend/click (no el pointerdown).
function audioUnlock(){if(!SND)return;try{ACX=ACX||new (window.AudioContext||window.webkitAudioContext)();
 const go=()=>{const b=ACX.createBuffer(1,1,22050),s=ACX.createBufferSource();s.buffer=b;s.connect(ACX.destination);s.start(0);
  if(ACX.state==='running'&&!audioUnlock.ok){audioUnlock.ok=true;logLine(lng('sonido activo','sound on'))}};
 ACX.state==='suspended'?ACX.resume().then(go,()=>{}):go()}catch(e){logLine(lng('sonido: no disponible (','sound: not available (')+e.name+')')}}
for(const ev of['pointerup','touchend','click','keydown'])addEventListener(ev,audioUnlock,{capture:true,passive:true});
// pulso de vibración (si hay motor) + sonido equivalente
const vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
const buzz=p=>{vib(p);beep(Array.isArray(p)?'bad':p>=25?'ok':'tap')};
const sideTx=id=>id==='L'?lng('izq','left'):lng('der','right'),onlyTab=()=>lng(' (solo en la tablet)',' (tablet only)');
const press=el=>{buzz(12);el.classList.add('hit');setTimeout(()=>el.classList.remove('hit'),160)};

for(const id of['L','R']){
 const el=$('#'+id);
 el.innerHTML=['top','left','right','bot'].map(s=>`<div class="strip ${s}">${[0,1,2,3,4].map(i=>`<button type="button" class="osb" data-s="${s}" data-i="${i}"></button>`).join('')}</div>`).join('')+'<canvas></canvas><div class="glass"></div><button type="button" class="kn l" data-k="bri" aria-label="Brillo"></button><button type="button" class="kn r" data-k="con" aria-label="Contraste"></button><button type="button" class="kn l t" data-k="sch" aria-label="Color"></button><span class="kt l t">COLOR</span><span class="kt l">BRT</span><span class="kt r">CONT</span><button type="button" class="tg" data-k="bg" aria-label="Fondo iluminado"><i></i></button><span class="kt r t">BKGD</span>';
 el.addEventListener('pointerdown',e=>{
  const kn=e.target.closest('.kn');
  const tg=e.target.closest('.tg');
  if(tg){e.preventDefault();vib(8);beep('toggle');S.bg[id]=!S.bg[id];save();renderKnobs();logLine(lng('Fondo ','Background ')+sideTx(id)+(S.bg[id]?lng(' iluminado',' lit'):lng(' liso',' flat'))+onlyTab());return}
  if(kn){e.preventDefault();vib(8);beep('knob');const k=kn.dataset.k,n=k==='sch'?SCH.length:LV.length;S[k][id]=(S[k][id]+1)%n;save();renderKnobs();logLine(lng(...LKNOB[k])+' '+sideTx(id)+' '+(k==='sch'?lng(SCH[S[k][id]].n,SCH[S[k][id]].e||SCH[S[k][id]].n):(S[k][id]+1)+'/5')+onlyTab());return}
  const b=e.target.closest('.osb');
  if(!b){const pg=PAGES[S[id]];if(e.target.tagName==='CANVAS'&&pg.tap)pg.tap(e);return}
  e.preventDefault();press(b);
  const s=b.dataset.s,i=+b.dataset.i,d=defs(id)[s][i],key=id+s+i,now=performance.now();
  if(!d)return;
  if(d.key&&!keyOk(d.key)){logLine(d.name+lng(': sin tecla (se pone en el botón de teclado del pie)',': no key set (use the keyboard button in the bottom bar)'));return}
  if(d.confirm&&!(ARM&&ARM.k===key&&now<ARM.t)){ARM={k:key,t:now+2500};setTimeout(()=>beep('arm'),60);act({local:1,say:d.name+lng(': toca otra vez para confirmar',': tap again to confirm')});return}
  ARM=null;act(d,key);
 });
 mapGestures(el.querySelector('canvas'),id);
 el.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('osb')){e.preventDefault();e.target.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))}});
}
// Gestos en el MAPA (solo en la tablet): arrastrar mueve la vista, pellizcar cambia la escala,
// un toque elige la pista más cercana como destino y dos toques vuelven a centrar en el avión.
function mapGestures(c,id){
 const P=new Map();let start=null,c0=null,d0=0,r0=40,moved=false,lastTap=0;
 const dist=()=>{const[a,b]=[...P.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
 const begin=p=>{const m=scr[id].m;start=p;c0=[m.cx,m.cy]};
 c.addEventListener('pointerdown',e=>{if(!PAGES[S[id]].map||!scr[id].m)return;e.preventDefault();c.setPointerCapture(e.pointerId);
  P.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(P.size===1){moved=false;begin({x:e.clientX,y:e.clientY})}else if(P.size===2){moved=true;d0=Math.max(dist(),1);r0=S.rng}});
 c.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;P.set(e.pointerId,{x:e.clientX,y:e.clientY});const m=scr[id].m;if(!m)return;
  if(P.size===1&&start){const dx=e.clientX-start.x,dy=e.clientY-start.y;if(Math.hypot(dx,dy)>8)moved=true;
   if(moved){const k=m.side*m.z,h=.5/m.z,co=Math.cos(m.rot||0),si=Math.sin(m.rot||0),ux=dx*co+dy*si,uy=-dx*si+dy*co;S.mapC=[clamp(c0[0]-ux/k,h,1-h),clamp(c0[1]-uy/k,h,1-h)]}}
  else if(P.size===2){S.rng=clamp(r0*d0/Math.max(dist(),1),5,80)}});
 const end=e=>{if(!P.has(e.pointerId))return;P.delete(e.pointerId);
  if(P.size===1){begin([...P.values()][0]);return}
  if(P.size)return;
  if(!moved&&e.type==='pointerup'){const n=performance.now();
   if(n-lastTap<320){S.mapC=null;lastTap=0;return}
   lastTap=n;mapTap(e,id)}};
 c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end);
}
function mapTap(e,id){const r=e.target.getBoundingClientRect(),m=scr[id].m,sx=(e.clientX-r.left-m.ox)/m.side-.5,sy=(e.clientY-r.top-m.oy)/m.side-.5,co=Math.cos(m.rot||0),si=Math.sin(m.rot||0),mx=sx*co+sy*si+.5,my=-sx*si+sy*co+.5;let best=-1,bd=.08;O.forEach((o,i)=>{if(!navable(o))return;const d=Math.hypot((o.x-m.cx)*m.z+.5-mx,(o.y-m.cy)*m.z+.5-my);if(d<bd){bd=d;best=i}});if(best>=0&&best===S.nav&&!S.navOff){noNav();return}if(best>=0){setNav(best);if(O[best].b)S.tap={o:{...O[best]},t:performance.now()};logLine(lng('Navegar a ','Navigate to ')+navName(O[best])+onlyTab())}}
function renderKnobs(){document.querySelectorAll('.mfd').forEach(m=>{const on=S.bg[m.id];m.classList.toggle('flat',!on);const t=m.querySelector('.tg');if(t){t.classList.toggle('on',on);t.setAttribute('aria-pressed',on)}});document.querySelectorAll('.mfd').forEach(m=>m.querySelectorAll('.kn').forEach(k=>k.style.transform=`rotate(${(S[k.dataset.k][m.id]-2)*(k.dataset.k==='sch'?32:55)}deg)`))}
renderKnobs();
// Intercambiar de lado las MFD (se guarda en la tablet)
const setSwap=on=>{document.body.classList.toggle('swap',on);try{localStorage.setItem('panel-swap',on?'1':'0')}catch(e){}};
try{setSwap(localStorage.getItem('panel-swap')==='1')}catch(e){}
const setSnd=on=>{SND=on;document.body.classList.toggle('mute',!on);try{localStorage.setItem('panel-snd',on?'1':'0')}catch(e){}};
setSnd(SND);$('#snd').addEventListener('click',()=>{setSnd(!SND);buzz(12)});
// Ocultar la franja de abajo (MSN / HUD MSG) para agrandar las MFD; se guarda en la tablet
const setFr=on=>{document.body.classList.toggle('nofr',!on);try{localStorage.setItem('panel-fr',on?'1':'0')}catch(e){}};
try{setFr(localStorage.getItem('panel-fr')!=='0')}catch(e){}
// enemigos en el RDR: activarlos pide dos toques (el primero avisa); ocultarlos, uno
let ENT=0;const enShow=()=>$('#en').classList.toggle('off',!ENE);
$('#en').addEventListener('click',()=>{buzz(12);const now=performance.now();
 if(!ENE&&now>ENT){ENT=now+6000;logLine(lng('Enemigos en RDR: puede ir contra las normas de Gaijin. Toca otra vez para activarlo','Enemies on RDR: may break Gaijin rules. Tap again to turn on'));return}
 ENT=0;ENE=!ENE;try{localStorage.setItem('panel-ene',ENE?'1':'0')}catch(e){}enShow();logLine(ENE?lng('Enemigos en RDR: visibles','Enemies on RDR: shown'):lng('Enemigos en RDR: ocultos','Enemies on RDR: hidden'))});
$('#frb').addEventListener('click',()=>{buzz(12);setFr(document.body.classList.contains('nofr'))});
$('#sw').addEventListener('click',()=>{buzz(12);setSwap(!document.body.classList.contains('swap'))});
// Pantalla completa del marco (index.html) si el panel va dentro de él; si se abrió panel.html suelto, de la página.
const topDoc=()=>{try{return window.top!==window&&window.top.document?window.top.document:document}catch(e){return document}};
$('#fs').addEventListener('click',()=>{try{const d=topDoc(),r=d.fullscreenElement?d.exitFullscreen():d.documentElement.requestFullscreen();r&&r.catch&&r.catch(()=>{})}catch(e){}});
// ↻ recarga solo el panel (dentro del marco no sale de pantalla completa) y vuelve a las mismas páginas
$('#rl').addEventListener('click',()=>{buzz(12);location.replace('panel.html?L='+encodeURIComponent(S.L)+'&R='+encodeURIComponent(S.R))});
// Pantalla siempre encendida. Wake Lock solo existe en https (o con la IP marcada como segura en chrome://flags);
// si no está, se reproduce en bucle un vídeo invisible de 1×1 hecho con un lienzo, que también impide que se apague.
// Se activa con el primer toque (el navegador exige un gesto) y se renueva al volver a la página.
const AWAKE={lock:null,vid:null,how:''};
async function stayAwake(){
 if(document.visibilityState!=='visible')return;
 try{if('wakeLock' in navigator&&window.isSecureContext){if(!AWAKE.lock){AWAKE.lock=await navigator.wakeLock.request('screen');AWAKE.lock.addEventListener('release',()=>{AWAKE.lock=null});
  if(AWAKE.how!=='wl'){AWAKE.how='wl';logLine(lng('pantalla siempre encendida (wake lock)','screen kept on (wake lock)'))}}return}}catch(e){}
 try{if(!AWAKE.vid){const c=document.createElement('canvas');c.width=c.height=2;const g=c.getContext('2d');
   const v=document.createElement('video');v.muted=true;v.loop=true;v.playsInline=true;v.setAttribute('playsinline','');
   v.style.cssText='position:fixed;left:0;bottom:0;width:1px;height:1px;opacity:.01;pointer-events:none';
   v.srcObject=c.captureStream(1);setInterval(()=>{g.fillStyle=Math.random()<.5?'#000':'#010101';g.fillRect(0,0,2,2)},1000);
   document.body.appendChild(v);AWAKE.vid=v}
  await AWAKE.vid.play();if(AWAKE.how!=='v'){AWAKE.how='v';logLine(lng('pantalla siempre encendida (vídeo)','screen kept on (video)'))}}catch(e){}
}
addEventListener('pointerdown',stayAwake,{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')stayAwake()});
