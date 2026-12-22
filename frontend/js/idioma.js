// Idioma del panel (desplegable del pie, junto a pantalla completa): español o inglés. Se guarda en la tablet (`panel-lang`);
// la primera vez sigue el idioma del navegador. Cada texto se escribe en su sitio con lng('español','inglés') y se resuelve al
// dibujar, así el cambio es inmediato y sin recargar. Las siglas de cabina (GEAR, WYPT, RTB…) son iguales en los dos.
let LANG='es';try{const v=localStorage.getItem('panel-lang');LANG=v==='es'||v==='en'?v:/^es/i.test(navigator.language||'es')?'es':'en'}catch(e){}
const lng=(es,en)=>LANG==='en'?en:es;
// textos fijos de panel.html y de las perillas
const LTIP={rl:['Recargar el panel (sigue en pantalla completa)','Reload the panel (stays in full screen)'],vz:['Voces de aviso (tocar para activar o desactivar)','Warning voices (tap to turn on or off)'],
 snd:['Sonido (tocar para silenciar)','Sound (tap to mute)'],frb:['Mostrar u ocultar MSN / HUD MSG','Show or hide MSN / HUD MSG'],en:['Mostrar u ocultar aviones enemigos en RDR','Show or hide enemy aircraft on RDR'],lay:['Elegir las páginas de cada MFD','Choose the pages of each MFD'],
 sw:['Intercambiar MFD','Swap MFDs'],fs:['Pantalla completa','Full screen'],lg:['Idioma','Language'],ky:['Teclas y botones libres','Keys and free buttons']};
const LKNOB={bri:['Brillo','Brightness'],con:['Contraste','Contrast'],sch:['Color','Colour'],bg:['Fondo iluminado','Backlit background']};
// motivos que manda el backend cuando no pulsa una tecla
const LERR={'no permitida':'not allowed','sin pydirectinput':'pydirectinput missing','el juego no está al frente':'the game is not in front','error al pulsar':'key press failed',
 'reproducción: no se mandan teclas':'replay: keys are not sent','falta el PIN':'PIN needed'};
const txErr=e=>LANG==='en'?LERR[e]||e:e;
function langApply(){
 document.documentElement.lang=LANG;
 for(const k in LTIP){const el=document.getElementById(k);if(el){el.title=lng(...LTIP[k]);el.setAttribute('aria-label',el.title)}}
 for(const k in LKNOB)document.querySelectorAll(`[data-k="${k}"]`).forEach(el=>el.setAttribute('aria-label',lng(...LKNOB[k])));
 document.querySelectorAll('.osb').forEach(b=>{b.dataset.t='?'}); // renderOSB() rehace los nombres
 LOG.length=0;$('#log').innerHTML=''; // lo ya escrito en el pie estaba en el otro idioma
 FR_DIRTY=true;lastNote=-1e9;document.querySelector('footer .note').title='';
 if(!LM.hidden)layRender();if(!PN.hidden)pinRender();if(!HK.hidden)hkRender();
 const t=DK.querySelector('.dtab');t.title=lng('Botones libres','Free buttons');t.setAttribute('aria-label',t.title)}
function langInit(){const s=document.getElementById('lg');s.value=LANG;langApply();
 s.addEventListener('change',()=>{LANG=s.value==='en'?'en':'es';try{localStorage.setItem('panel-lang',LANG)}catch(e){}buzz(12);laySay('');langApply();s.blur()})}
