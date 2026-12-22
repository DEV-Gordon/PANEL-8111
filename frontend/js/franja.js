// Franja de abajo: OBJETIVOS DE MISIÓN (izquierda) y MENSAJES DEL HUD (derecha).
// Datos reales (muestras/mission_2026-12-19.json, hudmsg_2026-12-19.json):
//   mission = {status:"running", objectives:[{primary, status, text}]}; estados vistos: "in_progress", "undefined".
//   hud = {events:[...], damage:[...]}, cada mensaje {id, msg, sender, enemy, mode, time} (time = s de partida).
// No se vieron todavía estados de objetivo cumplido/fallido: se reconocen por el nombre y, si llega otro, se muestra tal cual.
const HUDMSG=[];let MISSION=null,FR_DIRTY=true;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const mmss=t=>typeof t==='number'?Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'):'';
// claves de texto que el juego deja sin traducir (vistas en partida)
const hudText=m=>String(m||'').replace(/\s*kd\?NET_PLAYER_DISCONNECT_FROM_GAME/g,' se desconectó');
// Compacta el texto (formatos vistos en muestras/hudmsg_2026-12-19.json): quita etiquetas de clan ([CLAN], =CLAN=, CLAN^)
// y símbolos que la fuente no tiene (⋇ ◄), y acorta el verbo. Devuelve [quién, verbo, a quién] para pintar el verbo aparte.
// Los verbos se reconocen con el juego en español y en inglés (los del inglés, POR VERIFICAR en partida).
const HUD_VERB=[[/ ha derribado a | shot down /,'derribó','shot down'],[/ ha destruido a | destroyed /,'destruyó','destroyed'],[/ ha incendiado a | set afire /,'incendió','set on fire'],
 [/ críticamente dañado | critically damaged /,'dañó (crít.)','damaged (crit.)'],[/ gravemente dañado | severely damaged /,'dañó (grave)','damaged (sev.)'],[/ ha realizado el ataque inicial!?| has delivered the first strike!?/,'primer ataque','first strike'],
 [/ ha asestado el golpe final!?| has delivered the final blow!?/,'golpe final','final blow'],[/ has conseguido | has achieved /,'logro','achievement'],[/ se ha desconectado del juego\.?| se desconectó| has disconnected from the game\.?/,'desconectado','disconnected'],
 [/ se ha estrellado\.?| has crashed\.?/,'se estrelló','crashed']];
// Textos que el juego manda en español (vistos en grabaciones), para el panel en inglés. Lo que no esté aquí sale como llega.
const EN_TX=[[/^Aceite sobrecalentado$/,'Oil overheated'],[/^Sobrecalentamiento del motor$/,'Engine overheated'],[/^Extensión de flaps asimétrica$/,'Asymmetric flap extension'],
 // objetivos de misión
 [/^Apoya a las fuerzas de tierra$/,'Support the ground forces'],[/^Destruye a los atacantes enemigos y cubre a los aliados$/,'Destroy the enemy attackers and cover the allies'],
 [/^Protege el avión de reconocimiento/,'Protect the recon aircraft'],[/^Destruye el avión de reconocimiento/,'Destroy the recon aircraft'],[/^Cubre a los bombarderos/,'Cover the bombers'],
 [/^Destruye los bombarderos enemigos/,'Destroy the enemy bombers'],[/^Protege el convoy/,'Protect the convoy'],[/^Destruye el convoy/,'Destroy the convoy'],
 [/^No dejar que el enemigo capture el puente$/,'Do not let the enemy capture the bridge'],[/^Ayudar a las fuerzas terrestres a capturar el puente$/,'Help the ground forces capture the bridge'],
 [/^Destruye los objetivos marcados$/,'Destroy the marked targets'],[/^Protege a los atacantes aliados/,'Protect the allied attackers'],[/^Destruye los atacantes enemigos/,'Destroy the enemy attackers'],
 [/^Caza a Ciegas$/,'Blind Hunt'],[/ en\s+([A-Z]\d+)$/,' in $1'],
 // logros
 [/^"¡Doble ataque!"$/,'"Double strike!"'],[/^"¡Triple ataque!"$/,'"Triple strike!"'],[/^"¡Ataque múltiple: (x\d+)!"$/,'"Multi strike: $1!"'],[/^"¡Racha de golpes sombríos: (x\d+)!"$/,'"Shadow strike streak: $1!"'],
 [/^"Vengador"$/,'"Avenger"'],[/^"Rescatador de Cazas"$/,'"Fighter rescuer"'],[/^"Rescatador de Fuerzas Terrestres"$/,'"Ground force rescuer"'],[/^"Anti mecanizado"$/,'"Anti-mechanized"'],
 [/^"Terror del Cielo"$/,'"Terror of the sky"'],[/^"El Mejor Escuadrón"$/,'"The best squad"'],[/^"Héroe del Cielo"$/,'"Hero of the sky"'],[/^"Superviviente"$/,'"Survivor"'],[/^"Ojo por Ojo"$/,'"Eye for an eye"'],
 [/^"A prueba de balas"$/,'"Bulletproof"'],[/^"Trabajo en Equipo: (x\d+)"$/,'"Teamwork: $1"'],[/^"Profesional: (x\d+)"$/,'"Professional: $1"'],[/^"El rango no importa"$/,'"Rank does not matter"'],
 // blancos
 [/^Obús$/,'Howitzer'],[/^Fortín ligero$/,'Light pillbox'],[/^Fortín$/,'Pillbox'],[/^Tanque mediano$/,'Medium tank'],[/^Objeto (\d+)$/,'Object $1']];
const gameTx=t=>{if(LANG==='en')for(const[re,v]of EN_TX)t=t.replace(re,v);return t};
function hudParts(t){
 t=t.replace(/[\u2190-\u2BFF\u2600-\u27BF]/g,'').replace(/(^|\s)(\[[^\]\s]{1,10}\]|=[^=\s]{1,10}=|\S{1,10}\^|\^\S{1,10}\^)(?=\s)/g,'$1')
  .replace(/td!(?=\s|$)/g,'').replace(/\s{2,}/g,' ').trim();
 // nombre interno de arma como objetivo (us_aim9l_sidewinder_default → AIM9L SIDEWINDER); solo si es todo el texto
 const arma=w=>/^(weapons\/)?[a-z0-9]+(_[a-z0-9]+)+(\/short)?$/.test(w)?w.replace(/^weapons\/|\/short$/g,'').replace(/^(us|ussr|germ|uk|jp|cn|it|fr|sw|il)_/,'').replace(/_default$/,'').replace(/_ejection$/,'').replace(/_/g,' ').toUpperCase():w;
 for(const[re,v,ve]of HUD_VERB){const m=t.match(re);if(m)return[t.slice(0,m.index).trim(),lng(v,ve),gameTx(arma(t.slice(m.index+m[0].length).trim()))]}
 return[gameTx(t),'',''];
}
function hudAdd(d){
 for(const[k,tag]of[['events','E'],['damage','D']])for(const m of d[k]||[]){
  if(!m||typeof m.id!=='number')continue;const key=tag+m.id;
  if(HUDMSG.some(h=>h.key===key))continue;HUDMSG.push({key,id:m.id,time:m.time,msg:hudText(m.msg),enemy:!!m.enemy})}
 HUDMSG.sort((a,b)=>(b.time??0)-(a.time??0)||b.id-a.id);HUDMSG.length=Math.min(HUDMSG.length,30);FR_DIRTY=true;
}
function missionSet(m){MISSION=m&&typeof m==='object'?m:null;FR_DIRTY=true}
function franjaReset(){HUDMSG.length=0;MISSION=null;FR_DIRTY=true}
const OBJ_ST=s=>{s=String(s||'');
 if(s==='in_progress')return[lng('EN CURSO','ACTIVE'),'ok',0];
 if(/succ|complete|done|win/i.test(s))return[lng('CUMPLIDO','DONE'),'al',1];
 if(/fail|lost/i.test(s))return[lng('FALLIDO','FAILED'),'no',2];
 if(s==='undefined'||!s)return['—','na',3];
 return[s.toUpperCase(),'ok',1]};
const MIS_ST=s=>s==='running'?lng('EN CURSO','RUNNING'):s?String(s).toUpperCase():'';
function renderFranja(){
 if(!FR_DIRTY)return;FR_DIRTY=false;
 const live=LIVE.ws&&LIVE.ws.readyState===1;
 // misión: primero los objetivos en curso, después cumplidos/fallidos, al final los inactivos ("undefined")
 const mis=$('#MIS ul'),obs=(MISSION&&Array.isArray(MISSION.objectives)?MISSION.objectives:[]).map((o,i)=>({o,i,st:OBJ_ST(o.status)}));
 obs.sort((a,b)=>a.st[2]-b.st[2]||a.i-b.i);
 $('#MIS h3 span').textContent=MISSION?(MIS_ST(MISSION.status)+(obs.length?` · ${obs.filter(x=>x.st[2]===0).length}/${obs.length}`:'')):'';
 document.querySelector('.franja').classList.toggle('nomis',!obs.length);
 mis.innerHTML=obs.length?obs.map(({o,st})=>`<li class="${st[1]==='na'?'na':''}"><b class="${st[1]}">${esc(st[0].padEnd(8,' '))}</b><span>${esc(gameTx(String(o.text||'').trim()))}${o.primary===false?lng(' (secundario)',' (secondary)'):''}</span></li>`).join('')
  :`<li class="vacio">${MISSION?lng('sin objetivos','no objectives'):live?lng('esperando datos de la misión','waiting for mission data'):lng('sin backend (DEMO)','no backend (DEMO)')}</li>`;
 const hud=$('#HUD ul');
 $('#HUD h3 span').textContent=HUDMSG.length?String(HUDMSG.length):'';
 hud.innerHTML=HUDMSG.length?HUDMSG.slice(0,6).map(h=>{const[a,v,b]=hudParts(h.msg),own=!v&&!/\(/.test(a);return`<li title="${esc(h.msg)}"><b>${esc(mmss(h.time).padStart(5,' '))}</b><span class="${h.enemy?'en':own?'am':''}">${esc(a)}${v?` <i>${esc(v)}</i> `:''}${esc(b)}</span></li>`}).join('')
  :`<li class="vacio">${live?lng('sin mensajes todavía','no messages yet'):lng('sin backend (DEMO)','no backend (DEMO)')}</li>`;
}
setInterval(()=>{FR_DIRTY=true},2000); // refresca el estado "esperando / DEMO" aunque no lleguen datos
