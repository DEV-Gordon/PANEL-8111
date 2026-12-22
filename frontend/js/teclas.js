// Menú de teclas (botón de teclado del pie): qué tecla del juego manda cada botón. Lo guarda el backend en config.json del PC y vale
// al momento, sin reiniciar. Hace falta el PIN. De fábrica = DEFAULT_KEYS en backend/config.py.
// Se elige con el teclado dibujado (en la tablet no hay otro) o, si el panel está abierto en un PC, pulsando la combinación.
const HKA=()=>[ // [grupo, acción de config.json, rótulo del botón, qué hace]
 [0,'gear','GEAR',lng('tren','landing gear')],[0,'flaps','FLAP','flaps'],[0,'airbrake','SPD BRK',lng('aerofrenos','speed brakes')],[0,'engine','ENG',lng('motor on/off','engine on/off')],[0,'drop_tanks','JETT',lng('soltar tanques','drop tanks')],[0,'sas','SAS',lng('alternar SAS','toggle SAS')],
 [1,'wpn_ccrp','CCRP','CCRP'],[1,'wpn_bay','BAY',lng('bahía de bombas','bomb bay')],[1,'wpn_laser','LASR',lng('láser','laser')],[1,'wpn_next','WPN',lng('cambiar arma','next weapon')],
 [2,'radar_power','SRCH',lng('búsqueda on/off','search on/off')],[2,'radar_mode','MODE',lng('modo','mode')],[2,'radar_sensor','IRST','radar / IRST'],[2,'radar_range','RNG',lng('alcance','range')],[2,'radar_scan','SCAN',lng('barrido','scan')],[2,'radar_lock','LOCK',lng('fijar blanco','lock target')],
 [3,'radar_next','TGT',lng('siguiente blanco','next target')],[3,'radar_acm','ACM',lng('combate cercano','close combat')],[3,'radar_el_up','EL ▲',lng('antena arriba','tilt up')],[3,'radar_el_down','EL ▼',lng('antena abajo','tilt down')],[3,'radar_esm','ESM',lng('conjunto ESM','ESM set')],[3,'radar_iff','IFF',lng('filtro IFF','IFF filter')],
 ...MACN.map(a=>[4,a,hkEsc(macName(a)),MACROS[a]&&MACROS[a].confirm?lng('libre · 2 toques','free · 2 taps'):lng('botón libre','free button')])];
// teclado dibujado: posiciones del teclado inglés (el juego recibe la posición, no la letra)
const HKROWS=['f1 f2 f3 f4 f5 f6 f7 f8 f9 f10 f11 f12','` 1 2 3 4 5 6 7 8 9 0 - = backspace','tab q w e r t y u i o p [ ] \\','capslock a s d f g h j k l ; \' enter','shift z x c v b n m , . / up','ctrl alt space left down right mouse_middle'];
const HKPAD=['insert home pageup printscreen','delete end pagedown','num7 num8 num9 divide','num4 num5 num6 multiply','num1 num2 num3 subtract','num0 decimal add'];
const HKN={backspace:'⌫',capslock:'CAPS',enter:'ENTER',space:['ESPACIO','SPACE'],left:'◀',right:'▶',up:'▲',down:'▼',mouse_middle:['RUEDA','WHEEL'],insert:'INS',printscreen:'PRT',delete:'DEL',pageup:'PG▲',pagedown:'PG▼',divide:'N/',multiply:'N*',subtract:'N−',add:'N+',decimal:'N.'};
const hkName=k=>Array.isArray(HKN[k])?lng(...HKN[k]):HKN[k]||(/^num\d$/.test(k)?'N'+k[3]:k.toUpperCase());
const hkEsc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const hkShow=c=>c?c.split('+').map(hkName).join(' + '):'—';
// tecla física (PC) → nombre de config.json
const HKC={Backquote:'`',Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Backslash:'\\',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',
 ControlLeft:'ctrl',ControlRight:'ctrl',ShiftLeft:'shift',ShiftRight:'shift',AltLeft:'alt',NumpadDivide:'divide',NumpadMultiply:'multiply',NumpadSubtract:'subtract',NumpadAdd:'add',NumpadDecimal:'decimal'};
const hkCode=c=>HKC[c]||(/^Key[A-Z]$/.test(c)?c[3].toLowerCase():/^Digit\d$/.test(c)?c[5]:/^Numpad\d$/.test(c)?'num'+c[6]:/^(F\d{1,2}|Backspace|Tab|CapsLock|Enter|Space|Insert|Delete|Home|End|PageUp|PageDown)$/.test(c)?c.toLowerCase():null);
const HKMOD=['ctrl','shift','alt'];
const HK=document.createElement('div');HK.id='hk';HK.className='ovl';HK.hidden=true;document.body.appendChild(HK);
let HKM=null,HKD={},HKE=null,HKMSG='',HKBAD=false,HKRST=0,HKW=0; // teclas, las de fábrica, edición {a,k:[]}, mensaje, ¿error?, 1.er toque en DE FÁBRICA, espera de respuesta
const hkSay=(t,bad)=>{HKMSG=t;HKBAD=!!bad};
// otra acción con la misma combinación
const hkDup=(a,c)=>c?HKA().filter(r=>r[1]!==a&&HKM[r[1]]===c).map(r=>r[2]):[];
const hkCombo=()=>[...HKMOD.filter(m=>HKE.k.includes(m)),...HKE.k.filter(k=>!HKMOD.includes(k))].join('+');
function hkRender(){
 if(!HKM)return;const L=HKA(),b=(cls,data,txt,off)=>`<button type="button" class="lb ${cls}" ${data}${off?' disabled':''}>${txt}</button>`;
 if(HKE){const r=L.find(r=>r[1]===HKE.a),c=hkCombo(),d=hkDup(HKE.a,c),key=k=>b((HKE.k.includes(k)?'sel ':'')+(k==='space'?'w3':/^(backspace|tab|capslock|enter|shift|ctrl|alt|mouse_middle)$/.test(k)?'w2':''),`data-k="${hkEsc(k)}"`,hkEsc(hkName(k)));
  const rows=R=>R.map(q=>`<div class="krow">${q.split(' ').map(key).join('')}</div>`).join('');
  const mac=MACN.includes(HKE.a); // botón libre: además, nombre y doble toque
  HK.innerHTML=`<div class="lbox kbox">${mac?`<div class="mrow"><label>${lng('NOMBRE','NAME')}<input id="mn" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="REC" value="${hkEsc(HKE.name)}"></label>${b(HKE.cf?'sel':'','data-a="cf"',lng('DOBLE TOQUE: ','DOUBLE TAP: ')+(HKE.cf?lng('SÍ','YES'):'NO'))}</div>`:`<h3>${r[2]} <small>${r[3]}</small></h3>`}<div class="kval">${hkEsc(hkShow(c))}</div>
   <p class="${HKBAD||d.length?'bad':''}">${HKMSG||(d.length?lng('También la usa: ','Also used by: ')+d.join(', '):lng('Toca una tecla, o varias para una combinación (máximo 3). Teclado inglés: la Ñ es la tecla ;','Tap one key, or several for a combination (3 at most). US keyboard layout.'))}</p>
   <div class="kbs"><div class="kmain">${rows(HKROWS)}</div><div class="kpad">${rows(HKPAD)}</div></div>
   <div class="lrow lact">${b('','data-a="none"',lng('SIN TECLA','NO KEY'),!c)}${mac?'':b('','data-a="one"',lng('DE FÁBRICA','DEFAULT'))}${b('','data-a="back"',lng('CANCELAR','CANCEL'))}${b('go','data-a="ok"',lng('GUARDAR','SAVE'))}</div></div>`;return}
 const col=g=>L.filter(r=>r[0]===g).map(([,a,t,n])=>{const c=HKM[a]||'';return`<button type="button" class="lb hkr${c?'':' vac'}${hkDup(a,c).length?' dup':''}" data-e="${a}"><span><b>${t}</b><small>${n}</small></span><i>${hkEsc(hkShow(c))}</i></button>`}).join('');
 HK.innerHTML=`<div class="lbox"><h3>${lng('TECLAS','KEYS')}</h3><div class="hkcols">${[lng('VUELO','FLIGHT'),lng('ARMAS','WEAPONS'),'RADAR','&nbsp;',lng('LIBRES','FREE')].map((h,g)=>`<div><h4>${h}</h4>${col(g)}</div>`).join('')}</div>
  <p class="${HKBAD?'bad':''}">${HKMSG||lng('Toca un botón para cambiar su tecla. Tiene que ser la misma que en War Thunder (o en NVIDIA, OBS… para los libres). En ámbar, repetidas.','Tap a button to change its key. It must match War Thunder (or NVIDIA, OBS… for the free ones). Amber = used twice.')}</p>
  <div class="lrow lact">${b(performance.now()<HKRST?'arm':'','data-a="def"',lng('DE FÁBRICA','DEFAULT'))}${b('','data-a="x"',lng('CERRAR','CLOSE'))}</div></div>`}
let HKGO=null; // botón libre que hay que abrir en cuanto lleguen las teclas
function hkOpen(on,go=null){HKE=null;HKGO=go;HKRST=0;hkSay('');
 if(!on){HK.hidden=true;HKM=null;HKW=0;return}
 if(!wsSend({type:'keys_get'})){logLine(lng('teclas: hace falta el backend en marcha','keys: the backend must be running'));return}
 const t=HKW=performance.now();setTimeout(()=>{if(HKW===t)logLine(lng('teclas: el backend no responde (reinicia run.bat)','keys: no answer from the backend (restart run.bat)'))},1500)}
// respuestas del backend
function hkReply(d){
 if(d.type==='keys_err'){HKW=0;if(HKE)HKE.sent=false;const t={pin:['Hace falta el PIN.','PIN needed.'],bad:['Esa combinación o ese nombre no se puede usar.','That combination or name cannot be used.'],save:['No se pudo guardar config.json en el PC.','Could not save config.json on the PC.']}[d.error]||[d.error,d.error];
  if(d.error==='pin'){hkOpen(false);pinOpen(true);return}
  hkSay(lng(...t),1);beep('bad');if(!HK.hidden)hkRender();return}
 KEYSET=new Set(Object.keys(d.keys).filter(k=>d.keys[k]));MACROS=d.macros||{};
 if(HKW||!HK.hidden){HKM=d.keys;HKD=d.def;if(HKW){HKW=0;HK.hidden=false;if(HKGO)hkEdit(HKGO);HKGO=null}else if(HKE&&HKE.sent){HKE=null;hkSay(lng('Guardado.','Saved.'))}hkRender()}}
const hkEdit=a=>{HKE={a,k:HKM[a]?HKM[a].split('+'):[],name:(MACROS[a]&&MACROS[a].name)||'',cf:!!(MACROS[a]&&MACROS[a].confirm)};hkSay('')};
function hkSet(keys,macros){hkSay('');if(!wsSend({type:'keys_set',keys,macros})){hkSay(lng('Sin conexión con el PC.','No link to the PC.'),1);return false}return true}
function hkToggle(k){hkSay('');const i=HKE.k.indexOf(k);
 if(i>=0)HKE.k.splice(i,1);else if(HKE.k.length>=3)hkSay(lng('Máximo 3 teclas: quita una primero.','3 keys at most: remove one first.'),1);else HKE.k.push(k);hkRender()}
function hkTap(b){const{e,k,a}=b.dataset;
 if(a!=='def')HKRST=0;
 if(e)hkEdit(e);
 else if(a==='cf')HKE.cf=!HKE.cf;
 else if(k){hkToggle(k);return}
 else if(a==='x'){hkOpen(false);return}
 else if(a==='back'){HKE=null;hkSay('')}
 else if(a==='none'){HKE.k=[];hkSay('')}
 else if(a==='one'){HKE.k=HKD[HKE.a]?HKD[HKE.a].split('+'):[];hkSay('')}
 else if(a==='ok'){HKE.sent=hkSet({[HKE.a]:hkCombo()},MACN.includes(HKE.a)?{[HKE.a]:{name:HKE.name.trim(),confirm:HKE.cf}}:undefined)}
 else if(a==='def'){if(performance.now()<HKRST){HKRST=0;if(hkSet(Object.fromEntries(Object.entries(HKD).filter(([a])=>!MACN.includes(a)))))hkSay(lng('Teclas de fábrica puestas.','Default keys restored.'))}
  else{HKRST=performance.now()+2500;hkSay(lng('Toca DE FÁBRICA otra vez: se cambian todas menos las libres.','Tap DEFAULT again: all keys change except the free ones.'));setTimeout(()=>{if(HKRST&&performance.now()>=HKRST){HKRST=0;hkSay('');if(!HK.hidden)hkRender()}},2600)}}
 hkRender()}
HK.addEventListener('pointerdown',e=>{const b=e.target.closest('.lb');if(!b||b.disabled)return;e.preventDefault();buzz(12);hkTap(b)});
HK.addEventListener('input',e=>{if(HKE&&e.target.id==='mn')HKE.name=e.target.value});
// teclado físico: la combinación que se mantiene pulsada reemplaza a la elegida
const HKH=new Set();
addEventListener('keydown',e=>{if(HK.hidden||!PN.hidden)return;if(e.target.id==='mn'&&e.key!=='Escape'){if(e.key==='Enter')e.target.blur();return}if(e.key==='Escape'){e.preventDefault();if(HKE){HKE=null;hkSay('');hkRender()}else hkOpen(false);return}
 const k=HKE&&hkCode(e.code);if(!k)return;e.preventDefault();if(e.repeat)return;HKH.add(k);HKE.k=[...HKH].slice(0,3);hkSay('');hkRender()});
addEventListener('keyup',e=>{const k=hkCode(e.code);if(k)HKH.delete(k)});addEventListener('blur',()=>HKH.clear());
$('#ky').addEventListener('click',()=>{buzz(12);if(!LM.hidden)layOpen(false);hkOpen(HK.hidden)});
