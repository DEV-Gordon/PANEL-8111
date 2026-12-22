// Panel 8111 · base: colores, estado S, objetos del mapa O, telemetría ST y utilidades.
// Los archivos js/ son scripts clásicos que comparten el ámbito global; el orden de carga está en panel.html (index.html es solo el marco).
const $=s=>document.querySelector(s);
// Esquemas de color de las pantallas (botón COLOR del panel inferior)
const SCH=[
 {n:'F-18',g:'#7dff4e',gm:'#4fb23a',gd:'#1d3f22',bk:'#070914',glow:'rgba(125,255,78,.35)',bg:'radial-gradient(ellipse at 45% 35%,#1c2140,#0d1024 55%,#05060e 92%)'},
 {n:'VERDE AGUA',e:'AQUA GREEN',g:'#c6f39a',gm:'#86b56f',gd:'#2e5236',bk:'#04140f',glow:'rgba(198,243,154,.35)',bg:'radial-gradient(ellipse at 50% 40%,#103a33,#06201c 55%,#031210 90%)'},
 {n:'FÓSFORO',e:'PHOSPHOR',g:'#4cf27c',gm:'#2a9e52',gd:'#124526',bk:'#020805',glow:'rgba(76,242,124,.35)',bg:'radial-gradient(ellipse at 50% 40%,#06170c,#020a05 70%)'},
 {n:'ÁMBAR',e:'AMBER',g:'#ffc266',gm:'#b8833a',gd:'#4a3518',bk:'#0c0703',glow:'rgba(255,194,102,.3)',bg:'radial-gradient(ellipse at 50% 40%,#1c1208,#0a0603 70%)'},
 {n:'BLANCO',e:'WHITE',g:'#e8ecef',gm:'#98a0a6',gd:'#3a4044',bk:'#08090a',glow:'rgba(232,236,239,.25)',bg:'radial-gradient(ellipse at 50% 40%,#1a1d20,#0a0b0c 70%)'},
 {n:'NOCHE',e:'NIGHT',g:'#ff6a5a',gm:'#a8443a',gd:'#45201c',bk:'#0a0303',glow:'rgba(255,106,90,.25)',bg:'radial-gradient(ellipse at 50% 40%,#160606,#070202 70%)'},
 {n:'CIAN',e:'CYAN',g:'#6fe8ff',gm:'#3a9fb4',gd:'#123a45',bk:'#02070c',glow:'rgba(111,232,255,.3)',bg:'radial-gradient(ellipse at 50% 40%,#0b2230,#04101a 60%,#02070c 92%)'},
 {n:'DÍA',e:'DAY',g:'#f4ff4a',gm:'#c0c838',gd:'#4a4d18',bk:'#060703',glow:'rgba(244,255,74,.3)',bg:'radial-gradient(ellipse at 50% 40%,#14160a,#060703 70%)'},
 {n:'GRIS CÁLIDO',e:'WARM GREY',g:'#ffe8c8',gm:'#b8a488',gd:'#4a4234',bk:'#0a0907',glow:'rgba(255,232,200,.25)',bg:'radial-gradient(ellipse at 50% 40%,#1c1812,#0a0907 70%)'}];
let G,GM,GD,BK,GLOW,GT; // GT = GM aclarado, solo para texto (T() y TB() lo ponen solos): los rótulos se leen mejor y las líneas siguen tenues
const mixHex=(a,b,f)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-f)+parseInt(b.slice(i,i+2),16)*f).toString(16).padStart(2,'0')).join('');
// Tamaños de letra de las pantallas, en u (1 % del ancho): nota y rótulo. Nada va por debajo de FN. Los datos van de 3 para arriba.
const FN=2.4,FL=2.6;
// flat = interruptor BKGD en OFF: fondo liso (color bk del esquema), sin brillo de trazos (main.js) ni cristal (CSS .flat)
const applySch=(i,cv,flat)=>{const c=SCH[i];G=c.g;GM=c.gm;GT=mixHex(c.gm,c.g,.35);GD=c.gd;BK=c.bk;GLOW=c.glow;const k=i+(flat?'f':'');if(cv&&cv.dataset.sch!==k){cv.style.background=flat?c.bk:c.bg;cv.dataset.sch=k}};
const FONT='"B612 Mono",ui-monospace,Menlo,monospace';
// Cuadrícula del mapa del juego, en coordenadas 0..1 del mapa. En vivo sale de map_info (grid_zero = esquina
// arriba-izquierda en metros, grid_steps = lado de cada cuadro, grid_size = extensión). Comprobado con grabaciones
// (19 dic 2026): las LETRAS son FILAS (de arriba a abajo) y los NÚMEROS son COLUMNAS, como en el juego.
// MAPA: filtros (botones laterales), orientación (TRK↑ = gira con el rumbo) y marcas propias (MARK).
// BINGO: combustible mínimo para volver, en kg (0 = apagado). Se guardan en la tablet (save()).
const MF={img:true,grid:true,terr:true,trail:true,hsiImg:true,fpm:true,hzn:false,hsiNup:false};
// Cronómetro (botones CRNO / RST del MFD derecho, en cualquier página)
const CRONO={run:false,t0:0,acc:0};
const cronoT=()=>CRONO.acc+(CRONO.run?performance.now()-CRONO.t0:0);
// HSI: curso elegido a mano (null = directo al destino). ILS: ángulo de la senda (grados).
let CRS=null,GS=3;let TRKUP=false,BINGO=0;
const MARKS=[];
let GRID={x0:0,y0:0,sx:1/8,sy:1/8,nx:8,ny:8};
let NM=70; // millas náuticas que mide el lado del mapa (en vivo sale de map_info)
const ESC=[5,10,20,40,80]; // escalas de ESC ▲/▼ (millas); pellizcando el mapa la escala es continua entre 5 y 80
const S={x:.40,y:.64,hdg:40,turn:0,turnT:0,tT:0,ias:478,alt:18400,vs:0,vsT:0,tV:0,g:1,aoa:4,thr:86,fuel:6120,fuel0:8280,rpm:12000,oil:108,thrust:9000,eff:97.5,ail:0,elv:0,rud:0,aos:0,imp:true,
 gear:false,flaps:0,ab:false,bank:0,bri:{L:2,R:2},con:{L:2,R:2},sch:{L:0,R:0},bg:{L:true,R:true},
 L:'SA',R:'ADI',nav:6,rng:40,flip:false};
let O=[
 {a:1,f:0,x:.66,y:.30,h:215,v:.0019},{a:1,f:0,x:.71,y:.35,h:205,v:.0018},{a:1,f:0,x:.30,y:.22,h:120,v:.0021},{a:1,f:0,x:.80,y:.60,h:280,v:.0017},
 {a:1,f:1,x:.47,y:.69,h:30,v:.0019},{a:1,f:1,x:.36,y:.58,h:60,v:.002},
 {b:1,f:1,x:.18,y:.82,h:60},{b:1,f:0,x:.83,y:.16,h:100},{b:1,f:1,x:.27,y:.41,h:150},
 {g:1,f:0,x:.58,y:.48},{g:1,f:0,x:.60,y:.50},{g:1,f:0,x:.57,y:.51},{g:1,f:0,x:.61,y:.47},
 {g:1,f:1,x:.42,y:.47},{g:1,f:1,x:.44,y:.45},{g:1,f:1,x:.43,y:.44},
 {g:1,f:0,x:.70,y:.72},{g:1,f:0,x:.72,y:.70},
 {poi:1,f:0,x:.52,y:.30},{rsp:1,f:1,x:.12,y:.92,kind:'C'},{rsp:1,f:0,x:.88,y:.08,kind:'C'}
];
let ST={};
const rad=d=>d*Math.PI/180,wrap=d=>(d%360+360)%360,rel=d=>((d%360)+540)%360-180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const brg=(x,y,tx,ty)=>wrap(Math.atan2(tx-x,y-ty)*180/Math.PI);
const pad=(n,l=3)=>String(Math.round(n)).padStart(l,'0');
const fmt=n=>Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g,' ');

const dirToHdg=(dx,dy)=>wrap(Math.atan2(dx,-dy)*180/Math.PI);
