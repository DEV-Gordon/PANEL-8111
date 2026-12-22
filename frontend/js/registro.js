// Registro de páginas: cada una lleva su dibujo, sus botones y sus toques, sin depender de la MFD donde se muestre.
// Todo va en funciones: usan cosas de archivos que se cargan después (controles.js, paginas/*).
//  draw(x,W,H,u,id)  id = MFD donde se dibuja ('L' | 'R')
//  left / right / bot  5 botones o null (si falta, vacíos)
//  tap(e)  toque en la pantalla      map:1  lleva los gestos del mapa      et  muestra el cronómetro: 1 = arriba a la izquierda, 'c' = arriba al centro (páginas con cabecera)
// Qué páginas ofrece cada MFD arriba, y en qué orden, sale de LAYOUT. null = hueco vacío. LAY_DEF = la de fábrica;
// la que elige el usuario en el menú (menu.js) se guarda en la tablet (`panel-lay`).
const LAY_DEF={L:['SA','RDR','HSI','WYPT','ILS'],R:['ADI','FCS','ENG','FUEL',null]};
const LAYOUT={L:[...LAY_DEF.L],R:[...LAY_DEF.R]};
// --- filas compartidas por varias páginas ---
// SA, HSI y WYPT: escala, RTB y destinos
const botNav=()=>[
   {lab:'SCL ▲',k:'—',local:1,name:lng('Escala +','Scale +'),fn:()=>S.rng=ESC.find(r=>r>S.rng+.01)||80},
   {lab:'SCL ▼',k:'—',local:1,name:lng('Escala −','Scale −'),fn:()=>S.rng=[...ESC].reverse().find(r=>r<S.rng-.01)||5},
   {lab:'RTB',k:'—',local:1,name:'RTB',say:lng('RTB: navegación a la base aliada más cercana (solo en la tablet)','RTB: navigating to the nearest friendly base (tablet only)'),fn:()=>rtb()},
   {lab:'◀ WYPT',k:'—',local:1,name:lng('Destino anterior','Previous waypoint'),fn:()=>cycleBase(-1)},
   {lab:'WYPT ▶',k:'—',local:1,name:lng('Destino siguiente','Next waypoint'),fn:()=>cycleBase(1)}];
// ADI, ENG, FUEL y FCS: cronómetro (ET arranca/para, RST pone a cero)
const leftEt=()=>[null,null,null,
   {lab:'ET',k:'—',local:1,name:lng('Cronómetro (arrancar/parar)','Timer (start/stop)'),on:()=>CRONO.run,fn:()=>{const n=performance.now();if(CRONO.run){CRONO.acc+=n-CRONO.t0;CRONO.run=false}else{CRONO.t0=n;CRONO.run=true}}},
   {lab:'RST',k:'—',local:1,name:lng('Cronómetro a cero','Reset timer'),fn:()=>{CRONO.acc=0;CRONO.t0=performance.now()}}];
// Teclas de vuelo: solo en FCS (fase 3, 21 dic 2026). La fila de abajo de las demás páginas de la derecha es la de armas.
// confirm: hay que tocar dos veces (la primera arma el botón en ámbar) para no apagar el motor
// ni soltar los tanques por un toque accidental en la tablet.
const botFlt=()=>[
   {lab:'GEAR',name:lng('Tren de aterrizaje','Landing gear'),key:'gear',on:()=>S.gear,fn:()=>S.gear=!S.gear},
   {lab:'FLAP',name:lng('Flaps (siguiente posición)','Flaps (next position)'),key:'flaps',on:()=>S.flaps>0,fn:()=>S.flaps=(S.flaps+1)%4},
   {lab:'SPD\nBRK',name:lng('Aerofrenos','Speed brakes'),key:'airbrake',on:()=>S.ab,fn:()=>S.ab=!S.ab},
   {lab:'ENG',name:lng('Encender/apagar motor','Engine on/off'),key:'engine',confirm:1},
   {lab:'JETT',name:lng('Soltar tanques','Drop tanks'),key:'drop_tanks',confirm:1}];
// ADI, ENG y FUEL: armas (fase 4, 21 dic 2026). Un toque = una tecla de config.json (wpn_*), BAY pide dos; ninguna dispara ni suelta nada.
// Sin luz de encendido: el 8111 no publica si la bahía está abierta, el láser encendido ni qué arma está elegida.
const botWpn=()=>[
   {lab:'CCRP',name:lng('Armas: CCRP','Weapons: CCRP'),key:'wpn_ccrp'},
   {lab:'BAY',name:lng('Armas: bahía de bombas','Weapons: bomb bay'),key:'wpn_bay',confirm:1},
   {lab:'LASR',name:lng('Armas: láser','Weapons: laser'),key:'wpn_laser'},
   {lab:'◀ WPN ▶',name:lng('Armas: cambiar arma','Weapons: next weapon'),key:'wpn_next'},null];
const PAGES={
 SA:{draw:(...a)=>drawMap(...a),map:1,
  left:()=>[
   {lab:'MK',k:'—',local:1,name:lng('Marcar posición actual','Mark current position'),fn:mark},
   {lab:'MK\nDEL',k:'—',local:1,name:lng('Borrar marcas','Delete marks'),fn:clearMarks},navOffBtn,null,null],
  // NUP/TUP en el último lateral der. de SA y de HSI (mismo sitio en las dos, por memoria muscular)
  right:()=>[mapF('MAP','img',lng('Imagen del mapa','Map image')),mapF('GRID','grid',lng('Cuadrícula','Grid')),mapF('GND','terr',lng('Unidades terrestres','Ground units')),mapF('TRL','trail',lng('Estela','Trail')),
   {lab:()=>TRKUP?'TUP':'NUP',k:'—',local:1,name:lng('Norte arriba / rumbo arriba','North up / track up'),on:()=>TRKUP,fn:()=>{TRKUP=!TRKUP;if(TRKUP)S.mapC=null;save()}}],
  bot:botNav},
 HSI:{draw:(...a)=>drawHSI(...a),
  left:()=>[
   {lab:'CRS\n◀',k:'—',local:1,name:lng('Curso −5°','Course −5°'),on:()=>CRS!=null,fn:()=>crsStep(-1)},
   {lab:'CRS\n▶',k:'—',local:1,name:lng('Curso +5°','Course +5°'),on:()=>CRS!=null,fn:()=>crsStep(1)},
   {lab:'RWY',k:'—',local:1,name:lng('Curso alineado con la pista','Course aligned with the runway'),fn:crsRwy},
   {lab:'DIR',k:'—',local:1,name:lng('Directo al destino','Direct to waypoint'),on:()=>CRS==null&&!S.navOff,fn:()=>{CRS=null}},navOffBtn],
  right:()=>[mapF('MAP','hsiImg',lng('Mapa de fondo del HSI','HSI background map')),null,null,null,
   {lab:()=>MF.hsiNup?'NUP':'TUP',k:'—',local:1,name:lng('HSI: norte arriba / rumbo arriba','HSI: north up / track up'),on:()=>MF.hsiNup,fn:()=>{MF.hsiNup=!MF.hsiNup;save()}}],
  bot:botNav},
 WYPT:{draw:(...a)=>drawList(...a),tap:e=>listTap(e),
  left:()=>[{lab:'▲',k:'—',local:1,name:lng('Página anterior de la lista','Previous list page'),fn:()=>{LIST.off=Math.max(0,LIST.off-1)}},
   {lab:'▼',k:'—',local:1,name:lng('Página siguiente de la lista','Next list page'),fn:()=>{LIST.off++}},null,null,navOffBtn],
  bot:botNav},
 ILS:{draw:(...a)=>drawLand(...a),tap:()=>flipRwy(),
  right:()=>[{lab:()=>'GS\n'+GS.toFixed(1)+'°',k:'—',local:1,name:lng('Ángulo de la senda','Glideslope angle'),fn:()=>{GS=GS>=3.5?2.5:GS+.5;save()}},null,null,null,null],
  bot:()=>[
   {lab:'◀ RWY',k:'—',local:1,name:lng('Pista anterior','Previous runway'),fn:()=>rwyStep(-1)},
   {lab:'RWY ▶',k:'—',local:1,name:lng('Pista siguiente','Next runway'),fn:()=>rwyStep(1)},
   {lab:'RECIP',k:'—',local:1,name:lng('Invertir sentido de la pista','Reverse runway direction'),on:()=>S.flip,fn:flipRwy},
   {lab:'ELEV ▲',k:'—',local:1,name:lng('Elevación de pista +','Runway elevation +'),fn:()=>elevStep(1)},
   {lab:'ELEV ▼',k:'—',local:1,name:lng('Elevación de pista −','Runway elevation −'),fn:()=>elevStep(-1)}]},
 RDR:{draw:(...a)=>drawRadar(...a),
  left:()=>[rk('SRCH','radar_power',lng('Radar: activar/desactivar búsqueda','Radar: search on/off'),{on:()=>RDR.pwr,fn:()=>{RDR.pwr=!RDR.pwr}}),rk('MODE','radar_mode',lng('Radar: cambiar modo','Radar: change mode')),
   rk('IRST','radar_sensor',lng('Radar: alternar entre radar e IRST','Radar: switch between radar and IRST')),rk('RNG','radar_range',lng('Radar: cambiar alcance (en el juego)','Radar: change range (in game)')),rk('SCAN','radar_scan',lng('Radar: cambiar barrido','Radar: change scan'))],
  right:()=>[rk('ACM','radar_acm',lng('Radar: dentro / más allá del alcance visual','Radar: within / beyond visual range')),rk('EL\n▲','radar_el_up',lng('Radar: inclinación arriba','Radar: tilt up')),
   rk('EL\n▼','radar_el_down',lng('Radar: inclinación abajo','Radar: tilt down')),rk('ESM','radar_esm',lng('Radar: cambiar radar / conjunto ESM','Radar: switch radar / ESM set')),rk('IFF','radar_iff',lng('Radar: siguiente filtro IFF','Radar: next IFF filter'))],
  bot:()=>[
   {lab:'SCL ▲',k:'—',local:1,name:lng('Escala del scope +','Scope scale +'),fn:()=>rdrRng(1)},
   {lab:'SCL ▼',k:'—',local:1,name:lng('Escala del scope −','Scope scale −'),fn:()=>rdrRng(-1)},
   {lab:()=>RDR.ppi?'PPI':'B',k:'—',local:1,name:lng('Vista B / PPI','B / PPI view'),on:()=>RDR.ppi,fn:()=>{RDR.ppi=!RDR.ppi;rdrSave()}},
   rk('LOCK','radar_lock',lng('Radar: fijar blanco','Radar: lock target')),rk('TGT ▶','radar_next',lng('Radar: siguiente blanco','Radar: next target'))]},
 ADI:{draw:(...a)=>drawFlight(...a),et:1,
  // SAS (sobre ET): manda la tecla `sas`; sin luz de encendido porque el 8111 no publica en qué modo está
  left:()=>{const l=leftEt();l[2]={lab:'SAS',name:lng('SAS (alternar)','SAS (toggle)'),key:'sas'};return l},bot:botWpn,
  right:()=>[
   {lab:'ALGN',k:'—',local:1,name:lng('Nivelar el estimador de alabeo (en vuelo recto)','Level the bank estimate (in straight flight)'),fn:()=>{ATT.bank=0;S.bankD=0;logLine(lng('alabeo estimado puesto a 0 (vuelo recto)','bank estimate set to 0 (straight flight)'))}},
   {lab:'VV',k:'—',local:1,name:lng('Vector de vuelo','Velocity vector'),on:()=>MF.fpm,fn:()=>{MF.fpm=!MF.fpm;save()}},
   {lab:'HZN',k:'—',local:1,name:lng('Horizonte con color (cielo azul, tierra naranja)','Coloured horizon (blue sky, orange ground)'),on:()=>!!MF.hzn,fn:()=>{MF.hzn=!MF.hzn;save()}},
   {lab:'UNIT',k:'—',local:1,name:lng('Unidades','Units'),fn:()=>{S.imp=!S.imp;save()}},null]},
 ENG:{draw:(...a)=>drawEngine(...a),et:'c',left:leftEt,bot:botWpn,
  right:()=>[{lab:'MAX\nRST',k:'—',local:1,name:lng('Máximos de G y AOA a cero','Reset G and AOA maximums'),fn:maxReset},null,null,null,null]},
 FUEL:{draw:(...a)=>drawFuel(...a),et:'c',left:leftEt,bot:botWpn,
  right:()=>[{lab:'BINGO\n▲',k:'—',local:1,name:'Bingo +',fn:()=>bingoStep(1)},{lab:'BINGO\n▼',k:'—',local:1,name:'Bingo −',fn:()=>bingoStep(-1)},null,null,null]},
 FCS:{draw:(...a)=>drawSys(...a),et:'c',left:leftEt,bot:botFlt}
};
// Botón de la fila de arriba: página o hueco vacío
const topBtn=(id,p)=>PAGES[p]?{lab:p,on:()=>S[id]===p,name:lng('Página ','Page ')+p,k:'—',local:1,fn:()=>{if(S[id]!==p)setTimeout(()=>beep('page'),70);S[id]=p}}:null;
// Los 20 botones de una MFD según la página que muestra
function defs(id){const p=PAGES[S[id]],f=k=>p[k]?p[k]():N5;
 return{top:LAYOUT[id].map(q=>topBtn(id,q)),left:f('left'),right:f('right'),bot:f('bot')}}
// Reglas de la distribución: 5 huecos por MFD, al menos una página en cada una, sin repetir dentro de la misma MFD
// (en las dos sí se puede) y FCS siempre en alguna (ahí están tren, flaps y aerofrenos). Devuelve el motivo o null si vale.
function layErr(l){
 for(const id of['L','R']){const a=l&&l[id];if(!Array.isArray(a)||a.length!==5||a.some(p=>p!==null&&!Object.hasOwn(PAGES,p)))return lng('Distribución no válida.','Invalid layout.');
  const q=a.filter(Boolean),d=q.find((p,i)=>q.indexOf(p)!==i);if(d)return d+lng(' ya está en esa MFD.',' is already on that MFD.')}
 if(!l.L.includes('FCS')&&!l.R.includes('FCS'))return lng('FCS no se puede quitar, solo mover: lleva tren, flaps y aerofrenos.','FCS cannot be removed, only moved: it has gear, flaps and speed brakes.');
 if(!l.L.some(Boolean)||!l.R.some(Boolean))return lng('Cada MFD tiene que conservar al menos una página.','Each MFD must keep at least one page.');
 return null}
// Aplica una distribución; si una MFD mostraba una página que ya no tiene, pasa a la primera que le quede
function layApply(l){for(const id of['L','R']){LAYOUT[id]=[...l[id]];if(!LAYOUT[id].includes(S[id]))S[id]=LAYOUT[id].find(Boolean)}}
// La de fábrica no se guarda: así la tablet sigue la de fábrica si algún día cambia
function laySet(l){layApply(l);try{const j=JSON.stringify({L:LAYOUT.L,R:LAYOUT.R});j===JSON.stringify(LAY_DEF)?localStorage.removeItem('panel-lay'):localStorage.setItem('panel-lay',j)}catch(e){}}
try{const v=JSON.parse(localStorage.getItem('panel-lay')||'null');if(v&&!layErr(v))layApply(v)}catch(e){}
// Mostrar una página donde le toca según LAYOUT (nada si ya está a la vista en alguna de las dos)
function showPage(p){if(S.L===p||S.R===p)return;const id=['L','R'].find(i=>LAYOUT[i].includes(p));if(id)S[id]=p}
