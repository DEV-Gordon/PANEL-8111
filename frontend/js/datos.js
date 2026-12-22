// ===================== DATOS EN VIVO =====================
// Con el backend corriendo (python -m backend), la página se conecta a /ws y usa los datos del 8111.
// Sin backend (o abriendo el HTML suelto) corre en modo DEMO con los datos simulados de sim().
const LIVE={on:false,ws:null,data:null,last:0,fuelPrev:null,tPrev:0,mapGen:null};
const ST_DEF={'aileron, %':0,'elevator, %':0,'rudder, %':0,'flaps, %':0,'gear, %':0,'airbrake, %':0,'H, m':0,'TAS, km/h':0,'IAS, km/h':0,'M':0,'AoA, deg':0,'AoS, deg':0,'Ny':1,'Vy, m/s':0,'Wx, deg/s':0,'Mfuel, kg':0,'Mfuel0, kg':1,'throttle 1, %':0,'RPM 1':0,'oil temp 1, C':0,'thrust 1, kgs':0,'efficiency 1, %':0};
function connect(){
 if(!/^https?:$/.test(location.protocol)||/claude\.(ai|site)$/.test(location.hostname))return;
 let ws;try{ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws')}catch(e){return}
 LIVE.ws=ws;LIVE.tried=true;ws.onopen=()=>{LIVE.wsEver=true;loadKeys();pinHello()};
 ws.onmessage=e=>{let d;try{d=JSON.parse(e.data)}catch(_){return}
  if(d.type==='key_ack'){const p=PEND[d.id];if(!p)return;delete PEND[d.id];FLASH[p.bk]={ok:!!d.sent,t:performance.now()};buzz(d.sent?25:[60,50,60]);logLine(p.name+(d.sent?lng('  → recibida por el juego','  → received by the game'):lng('  → NO enviada: ','  → NOT sent: ')+txErr(d.error||'error')));if(d.error==='falta el PIN')pinOpen(true);return}
  if(d.type==='auth'){pinReply(d);return}
  if(d.type==='keys'||d.type==='keys_err'){hkReply(d);return}
  if(d.type==='hud'){hudAdd(d);return}
  if(d.type==='mission'){missionSet(d.mission);return}
  if(d.type==='st'){ // solo /state, entre paquetes completos
   if(!LIVE.data||!d.state)return;
   LIVE.data.state=d.state;LIVE.last=performance.now();LIVE.on=!!(d.online&&d.state.valid!==false);
   if(LIVE.on)attState(d.state,d.t);return}
  LIVE.data=d;LIVE.last=performance.now();LIVE.on=!!(d.online&&d.state&&d.state.valid!==false);
  if(LIVE.on&&typeof d.t==='number'){attMap(d.map_obj,d.t);attState(d.state,d.t);attInd(d.indicators,d.state)}
  if(d.map_gen!=null&&d.map_gen!==LIVE.mapGen){if(LIVE.mapGen!=null){franjaReset();MARKS.length=0}LIVE.mapGen=d.map_gen;TRK.length=0;const im=new Image();im.onload=()=>{MAPIMG=im};im.src='/map.img?g='+encodeURIComponent(d.map_gen)}};
 ws.onclose=()=>{LIVE.on=false;LIVE.ws=null;setTimeout(connect,2000)};
}
const sendKey=(action,bk,name)=>{if(LIVE.ws&&LIVE.ws.readyState===1){const id=++KSEQ;PEND[id]={bk,name:name||action,t:performance.now()};LIVE.ws.send(JSON.stringify({type:'key',action,id}));return true}return false};
// Color del objeto en map_obj: azul = aliado, rojo = enemigo (POR VERIFICAR en partida)
// colores del juego (medidos en grabaciones): aliado azul (#174DFF, #043FFF), escuadrón verde (#39D921), enemigo rojo (#fa0C00, #f00C00)
function objRGB(o){let c=o['color[]'];if(!Array.isArray(c)&&typeof o.color==='string'&&/^#[0-9a-f]{6}$/i.test(o.color)){const n=parseInt(o.color.slice(1),16);c=[n>>16,(n>>8)&255,n&255]}return Array.isArray(c)?c:null}
function squad(o){const c=objRGB(o);return!!c&&c[1]>c[0]&&c[1]>c[2]}
function friendly(o){const c=objRGB(o);return c?c[2]>c[0]||squad(o):true}
// Convierte /map_obj.json al formato interno O[] (POR VERIFICAR: nombres de tipos y campos)
function parseObjs(objs){const out=[];for(const o of objs){if(!o||o.icon==='Player')continue;const f=friendly(o)?1:0,n0=out.length;
 if(o.type==='airfield'&&o.sx!=null)out.push({b:1,f,x:(o.sx+o.ex)/2,y:(o.sy+o.ey)/2,h:dirToHdg(o.ex-o.sx,o.ey-o.sy),sx:o.sx,sy:o.sy,ex:o.ex,ey:o.ey});
 else if(o.type==='aircraft'&&o.x!=null)out.push({a:1,f,x:o.x,y:o.y,h:(o.dx||o.dy)?dirToHdg(o.dx,o.dy):0,v:0});
 else if(o.type==='ground_model'&&o.x!=null)out.push({g:1,f,x:o.x,y:o.y});
 else if((o.type==='bombing_point'||o.type==='defending_point')&&o.x!=null)out.push({obj:1,f,x:o.x,y:o.y})
 else if(o.type==='point_of_interest'&&o.x!=null)out.push({poi:1,f,x:o.x,y:o.y})
 else if((o.type==='respawn_base_fighter'||o.type==='respawn_base_bomber')&&o.x!=null)out.push({rsp:1,f,x:o.x,y:o.y,kind:o.type==='respawn_base_bomber'?'B':'C'})
 if(out.length>n0&&squad(o))out[out.length-1].sq=1}return out}
function live(){
 const d=LIVE.data;ST=Object.assign({},ST_DEF,d.state||{});
 const mi=d.map_info||{};if(Array.isArray(mi.map_min)&&Array.isArray(mi.map_max)){const w=Math.abs(mi.map_max[0]-mi.map_min[0]),h=Math.abs(mi.map_max[1]-mi.map_min[1]);if(w>0)NM=w/1852;
  const gz=mi.grid_zero,gs=mi.grid_steps,gn=mi.grid_size;
  if(w>0&&h>0&&Array.isArray(gz)&&Array.isArray(gs)&&Array.isArray(gn)&&gs[0]>0&&gs[1]>0)
   GRID={x0:(gz[0]-mi.map_min[0])/w,y0:(mi.map_max[1]-gz[1])/h,sx:gs[0]/w,sy:gs[1]/h,nx:Math.max(1,Math.ceil(gn[0]/gs[0]-.1)),ny:Math.max(1,Math.ceil(gn[1]/gs[1]-.1))}}
 const objs=Array.isArray(d.map_obj)?d.map_obj:[],me=objs.find(o=>o&&o.icon==='Player');
 if(me){S.x=me.x;S.y=me.y;if(me.dx||me.dy)S.hdg=dirToHdg(me.dx,me.dy)}
 const ind=d.indicators||{};S.hdgSrc=typeof ind.compass==='number'&&ind.valid!==false&&ATT.real?'MAG':'MAP';if(S.hdgSrc==='MAG')S.hdg=wrap(ind.compass);
 O=parseObjs(objs).concat(MARKS);
 if(S.navOff){}
 else if(navable(O[S.nav])&&navKindOf(O[S.nav])===S.navKind){S.navX=O[S.nav].x;S.navY=O[S.nav].y}
 else{
  // el índice se corrió (O se reconstruyó con otro orden): buscar el mismo objetivo por posición
  let best=-1,bd=.004;
  if(S.navX!=null)O.forEach((o,i)=>{if(navable(o)&&navKindOf(o)===S.navKind){const d=Math.hypot(o.x-S.navX,o.y-S.navY);if(d<bd){bd=d;best=i}}});
  if(best>=0)S.nav=best;else rtb(false);
 }
 S.gear=ST['gear, %']>50;S.ab=ST['airbrake, %']>50;learnElev();
 const FP=[0,20,50,100],fp=ST['flaps, %'];S.flaps=FP.reduce((b,v,i)=>Math.abs(v-fp)<Math.abs(FP[b]-fp)?i:b,0);
 S.ias=ST['IAS, km/h']/1.852;S.alt=ST['H, m']/.3048;
 // consumo: se estima con la caída de Mfuel cada segundo
 const now=performance.now()/1000,f=ST['Mfuel, kg'];
 if(LIVE.fuelPrev==null){LIVE.fuelPrev=f;LIVE.tPrev=now}
 else if(now-LIVE.tPrev>=1){const b=(LIVE.fuelPrev-f)/(now-LIVE.tPrev);if(b>=0&&b<30)S.burn=S.burn?S.burn*.8+b*.2:b;LIVE.fuelPrev=f;LIVE.tPrev=now}
}
let lastNote=0;
function noteStatus(n){if(n-lastNote<500)return;lastNote=n;const el=document.querySelector('footer .note');if(!el)return;
 const rep=LIVE.on&&LIVE.data&&LIVE.data.replay,
  fz=typeof FROZEN==='string'?FROZEN:null,
  [cls,word,full]=fz?['wait',fz.startsWith('NO DATA')?'NO DATA':fz.startsWith('SIN CONEX')||fz.startsWith('NO LINK')?lng('SIN CONEXIÓN','NO LINK'):'STBY',fz]:rep?['rep','REPLAY',lng('REPRODUCCIÓN · ','REPLAY · ')+LIVE.data.replay+lng(' · no se mandan teclas',' · keys are not sent')]:LIVE.on?['live','LIVE',lng('EN VIVO · datos del 8111','LIVE · data from port 8111')]:LIVE.ws?['wait','STBY',lng('Backend conectado · esperando partida','Backend connected · waiting for a match')]:['','DEMO',lng('DEMO · datos simulados (sin backend)','DEMO · simulated data (no backend)')];
 if(el.title!==full){el.className='note '+cls;el.title=full;el.firstChild.textContent=word}}
