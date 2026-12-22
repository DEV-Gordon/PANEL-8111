// PIN de la tablet: el backend solo manda teclas al juego a las tablets autorizadas (backend/acceso.py). El PIN sale en la consola
// del PC; se escribe una vez y la tablet guarda la llave que le devuelve el backend (`panel-tok`). Sin PIN el panel se ve igual,
// pero los botones que mandan teclas no hacen nada.
const PN=document.createElement('div');PN.id='pn';PN.className='ovl';PN.hidden=true;document.body.appendChild(PN);
let PINV='',PINM=null,PINB=false; // cifras escritas, mensaje [es,en], esperando respuesta
const tokGet=()=>{try{return localStorage.getItem('panel-tok')||''}catch(e){return''}};
const wsSend=o=>{if(LIVE.ws&&LIVE.ws.readyState===1){LIVE.ws.send(JSON.stringify(o));return true}return false};
const pinHello=()=>{PINB=false;wsSend({type:'auth',token:tokGet()})}; // al conectar
function pinRender(){
 const k=n=>`<button type="button" class="lb" data-n="${n}">${n}</button>`;
 PN.innerHTML=`<div class="lbox pbox" role="dialog" aria-label="PIN"><h3>${lng('PIN DEL PANEL','PANEL PIN')}</h3>
  <p>${lng('Escribe el PIN de 6 cifras que sale en la consola del PC. Solo se pide una vez en esta tablet.','Type the 6-digit PIN shown in the console on the PC. This tablet only asks once.')}</p>
  <div class="pdots" aria-label="${PINV.length}/6">${[0,1,2,3,4,5].map(i=>`<i class="${i<PINV.length?'f':''}"></i>`).join('')}</div>
  <p class="bad">${PINM?lng(...PINM):''}</p>
  <div class="pkeys">${[1,2,3,4,5,6,7,8,9].map(k).join('')}<button type="button" class="lb s" data-n="x">${lng('SOLO VER','VIEW ONLY')}</button>${k(0)}<button type="button" class="lb s" data-n="d">${lng('BORRAR','DELETE')}</button></div></div>`}
function pinOpen(on){PINV='';PINM=null;PINB=false;PN.hidden=!on;if(on)pinRender()}
function pinKey(n){
 if(n==='x'){pinOpen(false);logLine(lng('sin PIN: el panel no manda teclas al juego','no PIN: the panel will not send keys to the game'));return}
 if(PINB)return;
 if(n==='d')PINV=PINV.slice(0,-1);else if(PINV.length<6){PINV+=n;PINM=null}
 if(PINV.length===6){PINB=wsSend({type:'pair',pin:PINV});if(!PINB){PINV='';PINM=['Sin conexión con el PC.','No link to the PC.']}}
 pinRender()}
// respuesta del backend a auth y a pair
function pinReply(d){
 if(d.ok){if(d.token)try{localStorage.setItem('panel-tok',d.token)}catch(e){}
  if(!PN.hidden){pinOpen(false);if(d.token){buzz(25);logLine(lng('tablet autorizada: ya puede mandar teclas','tablet authorised: it can send keys now'))}}return}
 if(d.error==='pin'||d.error==='wait'){PINV='';PINB=false;PINM=d.error==='pin'?['PIN incorrecto.','Wrong PIN.']:[`Demasiados intentos. Espera ${d.wait} s.`,`Too many attempts. Wait ${d.wait} s.`];beep('bad');PN.hidden=false;pinRender();return}
 if(PN.hidden)pinOpen(true)}
PN.addEventListener('pointerdown',e=>{const b=e.target.closest('.lb');if(!b)return;e.preventDefault();buzz(12);pinKey(b.dataset.n)});
addEventListener('keydown',e=>{if(PN.hidden)return;const n=/^\d$/.test(e.key)?e.key:e.key==='Backspace'?'d':e.key==='Escape'?'x':null;if(n){e.preventDefault();pinKey(n)}});
