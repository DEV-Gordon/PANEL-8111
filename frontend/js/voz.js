// Avisos sonoros y voz (20 dic 2026). Lo llama main.js en cada cuadro con los avisos de pantalla y el estado de datos.
// - Aviso ámbar nuevo: tono de precaución (o voz/caution.*) + su voz, UNA vez.
// - Aviso rojo: tono de peligro (o voz/warning.*) + su voz al aparecer y cada 5 s mientras dure.
// - Se cortan los datos en vuelo (NO DATA / SIN CONEXIÓN): tono que baja; vuelven: tono que sube.
// Voz: archivos propios en frontend/voz/ (ver voz/LEEME.txt); si falta uno, voz sintética de la tablet en inglés.
// Solo con datos en vivo o reproducción (en DEMO no suena). Altavoz del pie = todo mudo; botón de voz del pie = sin voces.
const VOZ_F={'PULL UP':'pull_up','OVER G':'over_g','STALL':'stall','ALTITUDE':'altitude','WHEELS':'wheels','FUEL LO':'fuel_low','BINGO':'bingo','FUEL RNG':'fuel_range'};
const VOZ_T={'PULL UP':'Pull up, pull up','OVER G':'Over G','STALL':'Stall','ALTITUDE':'Altitude, altitude','WHEELS':'Wheels','FUEL LO':'Fuel low','BINGO':'Bingo, bingo','FUEL RNG':'Fuel range'};
let VOZ=true;try{VOZ=localStorage.getItem('panel-voz')!=='0'}catch(e){}
// qué archivos hay: se pregunta una vez al cargar (mp3, ogg o wav); null = preguntando, false = no está
const VFILE={};
// otros nombres aceptados por clave (así no hay que renombrar los archivos que ya tengo)
// deedle_deedle = tono de master caution del F/A-18 (va antes de los avisos ámbar)
const VALT={bingo:['Bingo!'],altitude:['Altitude!'],fuel_low:['Fuel Low!'],pull_up:['Pull up! Pull up!'],caution:['deedle_deedle']};
async function vozProbe(n){VFILE[n]=null;for(const b of[n,...(VALT[n]||[])])for(const ext of['mp3','ogg','wav']){const src='voz/'+encodeURIComponent(b)+'.'+ext;try{const r=await fetch(src,{method:'HEAD',cache:'no-store'});if(r.ok){VFILE[n]=src;return}}catch(e){}}VFILE[n]=false}
if(LIVE)for(const n of[...Object.values(VOZ_F),'caution','warning'])vozProbe(n);
// cola: un aviso detrás de otro, sin pisarse; un aviso rojo pasa delante y corta al ámbar que esté sonando
const VQ=[];let VBUSY=false,VNOW=null; // VNOW = lo que suena: {lvl, stop()}
// archivo: true si sonó, false si no se pudo (entonces va la voz sintética)
const vozPlayFile=(src,cur)=>new Promise(res=>{try{const a=new Audio(src);cur.stop=()=>{try{a.pause()}catch(e){}res(true)};a.onended=()=>res(true);a.onerror=()=>res(false);a.play().catch(()=>res(false))}catch(e){res(false)}});
// voz de la tablet. Si no arranca (sin voz en inglés instalada, bloqueada…) lo dice una vez en el pie
let VSYN_U=null,VSYN_MAL=false; // VSYN_U: Chrome pierde onend si nadie guarda la frase
const vozMal=()=>{if(!VSYN_MAL){VSYN_MAL=true;logLine(lng('voz sintética: esta tablet no la reproduce (revisa Texto a voz en sus ajustes)','synthetic voice: this tablet cannot play it (check Text-to-speech in its settings)'))}};
const vozSay=(txt,cur)=>new Promise(res=>{try{if(!window.speechSynthesis){vozMal();return res()}
 const u=VSYN_U=new SpeechSynthesisUtterance(txt),vs=speechSynthesis.getVoices();u.lang='en-US';u.rate=.95;u.pitch=.9;let on=false;
 const v=vs.find(v=>/en[-_]US/i.test(v.lang)&&/female|zira|samantha|google us/i.test(v.name))||vs.find(v=>/^en/i.test(v.lang));if(v)u.voice=v;
 cur.stop=()=>{on=true;try{speechSynthesis.cancel()}catch(e){}res()};
 u.onstart=()=>{on=true};u.onend=()=>{on=true;res()};u.onerror=()=>{if(!on)vozMal();on=true;res()};
 if(speechSynthesis.speaking||speechSynthesis.pending)speechSynthesis.cancel();speechSynthesis.resume();speechSynthesis.speak(u);
 setTimeout(()=>{if(!on)vozMal();res()},4000)}catch(e){vozMal();res()}});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function vozPump(){if(VBUSY)return;VBUSY=true;
 while(VQ.length){const[name,lvl,t]=VQ.shift();if(!SND)continue;
  if(!AL.act[name]&&performance.now()-t>1500)continue; // esperó en la cola y el aviso ya se fue
  const cur=VNOW={lvl,cut:false,stop:null},tk=lvl>1?'warning':'caution';
  if(!(VFILE[tk]&&await vozPlayFile(VFILE[tk],cur))){beep(tk);await wait(lvl>1?450:500)} // en rojo la voz entra sobre el final del tono
  if(VOZ&&SND&&!cur.cut){const f=VFILE[VOZ_F[name]];cur.stop=null;if(!(f&&await vozPlayFile(f,cur))&&!cur.cut)await vozSay(VOZ_T[name]||name,cur)}
  VNOW=null;if(cur.cut&&AL.act[name])VQ.push([name,lvl,performance.now()]); // el ámbar cortado se repite después
  if(!cur.cut)await wait(VQ[0]&&VQ[0][1]>1?0:250)}
 VBUSY=false}
const vozQueue=(name,lvl)=>{if(VQ.some(q=>q[0]===name))return;const q=[name,lvl,performance.now()];
 if(lvl>1){const k=VQ.findIndex(q=>q[1]<2);k<0?VQ.push(q):VQ.splice(k,0,q);if(VNOW&&VNOW.lvl<2&&!VNOW.cut){VNOW.cut=true;if(VNOW.stop)VNOW.stop()}}else VQ.push(q);
 vozPump()};
// estado de avisos: cuándo se anunció cada uno y cuándo se fue (evita repetir si parpadea)
const AL={act:{},gone:{},fz:undefined};
function alertTick(w,fz){const now=performance.now();
 // conexión: solo cortes en vuelo (no al entrar o salir de partida)
 const cut=m=>!!m&&(m.startsWith('NO DATA')||m.startsWith('SIN CONEX')||m.startsWith('NO LINK'));
 if(AL.fz!==undefined){if(!AL.fz&&cut(fz)&&LIVE.on)beep('lost');else if(cut(AL.fz)&&!fz)beep('back')}
 AL.fz=fz?(cut(fz)?'SIN CONEX':fz):null;
 if(!LIVE.on||fz)return;
 const cur={};for(const[n,l]of w){cur[n]=1;const a=AL.act[n];
  if(!a){const g=AL.gone[n];AL.act[n]={t:now};if(g==null||now-g>3000||l>1)vozQueue(n,l)}
  else if(l>1&&now-a.t>5000){a.t=now;vozQueue(n,l)}}
 for(const n in AL.act)if(!cur[n]){delete AL.act[n];AL.gone[n]=now}}
// botón del pie: voces sí/no (los tonos siguen)
const setVoz=on=>{VOZ=on;document.body.classList.toggle('novoz',!on);try{localStorage.setItem('panel-voz',on?'1':'0')}catch(e){}if(!on){VQ.length=0;try{speechSynthesis.cancel()}catch(e){}}};
setVoz(VOZ);
document.getElementById('vz').addEventListener('click',()=>{buzz(12);setVoz(!VOZ);logLine(VOZ?lng('voces activadas','voices on'):lng('voces desactivadas (siguen los tonos)','voices off (tones stay on)'))});
