// Página RDR (MFD izquierdo, 5.º botón de arriba).
// Los botones de radar mandan las teclas de config.json (radar_*); el 8111 NO publica el estado del radar
// (encendido, modo, sensor, alcance) ni sus ecos. Por eso:
//  - SRCH (búsqueda, clave radar_power) solo recuerda lo que mandó el panel ("según panel"): si se toca la tecla en el teclado queda desfasado.
//  - Los contactos son los aviones de /map_obj.json (lo mismo que el minimapa del juego), no el radar propio.
//    map_obj es 2D: no hay altitud de los contactos.
// Vista B (rectangular, como el F/A-18: ancho = ángulo ±60° respecto al morro, alto = distancia) o PPI (abanico real).
const RDR={pwr:false,ppi:false,rng:40,az:60};
try{const v=JSON.parse(localStorage.getItem('panel-rdr')||'{}');if(typeof v.ppi==='boolean')RDR.ppi=v.ppi;if(ESC.includes(v.rng))RDR.rng=v.rng}catch(e){}
const rdrSave=()=>{try{localStorage.setItem('panel-rdr',JSON.stringify({ppi:RDR.ppi,rng:RDR.rng}))}catch(e){}};
// Aviones ENEMIGOS en el RDR: ocultos de fábrica (interruptor del pie, `#en`, guardado en la tablet). Gaijin dijo en su foro (may 2024) que no
// aprueba usar el 8111 para señalar enemigos en una brújula; quien los active lo hace por su cuenta. El SA (el mapa del juego) no cambia.
let ENE=false;try{ENE=localStorage.getItem('panel-ene')==='1'}catch(e){}
const rdrRng=d=>{const k=ESC.indexOf(RDR.rng);RDR.rng=ESC[clamp((k<0?3:k)+d,0,ESC.length-1)];rdrSave()};
function drawRadar(x,W,H,u){
 const hdg=S.hdg,az=RDR.az,rng=RDR.rng,fs=u*2.6;
 // zona de dibujo (deja arriba la cabecera y abajo sitio para la banda de avisos)
 const L=u*9,R=W-u*9,TOP=u*11,BOT=H-u*10,cx=(L+R)/2;
 // contactos: aviones a la vista en el mapa, relativos a mi morro
 const cts=O.filter(o=>o.a&&(ENE||o.f)).map(o=>{const nm=Math.hypot((o.x-S.x)*NM,(o.y-S.y)*NM),b=rel(brg(S.x,S.y,o.x,o.y)-hdg);return{o,nm,b}});
 const inside=cts.filter(c=>Math.abs(c.b)<=az&&c.nm<=rng),out=cts.length-inside.length;
 let pos;
 x.strokeStyle=GD;x.lineWidth=1;
 if(!RDR.ppi){
  const w=R-L,h=BOT-TOP;pos=c=>[cx+c.b/az*w/2,BOT-c.nm/rng*h];
  x.strokeStyle=GM;x.lineWidth=1.2;x.strokeRect(L,TOP,w,h);
  x.lineWidth=1;x.beginPath();for(let a=-az+10;a<az;a+=10){const xx=cx+a/az*w/2,t=a%30?u*.9:u*1.6;x.moveTo(xx,BOT);x.lineTo(xx,BOT-t)}x.stroke();
  x.strokeStyle=GM;x.globalAlpha=.55;x.setLineDash([u*.6,u*.9]);x.beginPath();
  for(const f of[.25,.5,.75]){x.moveTo(L,BOT-h*f);x.lineTo(R,BOT-h*f)}
  for(const a of[-30,30]){x.moveTo(cx+a/az*w/2,TOP);x.lineTo(cx+a/az*w/2,BOT)}
  x.stroke();x.setLineDash([]);x.globalAlpha=1;
  x.strokeStyle=GM;x.beginPath();x.moveTo(cx,BOT);x.lineTo(cx,BOT-u*2);x.moveTo(cx,TOP);x.lineTo(cx,TOP+u*2);x.stroke();
  for(const f of[.25,.5,.75,1])T(x,String(Math.round(rng*f*(S.imp?1:1.852))),L-u*1,BOT-h*f,u*FN,'right',GM);
  for(const a of[-60,-30,30,60])T(x,(a>0?'+':'')+a,cx+a/az*w/2,BOT+u*2.4,u*FN,'center',GM);
  x.fillStyle=G;x.beginPath();x.moveTo(cx,BOT-u*2.6);x.lineTo(cx+u*1.2,BOT-u*.4);x.lineTo(cx-u*1.2,BOT-u*.4);x.closePath();x.fill();
 }else{
  const Rr=Math.min(BOT-TOP,(R-L)/2/Math.sin(rad(az))),oy=BOT;
  pos=c=>[cx+Math.sin(rad(c.b))*c.nm/rng*Rr,oy-Math.cos(rad(c.b))*c.nm/rng*Rr];
  x.lineWidth=1;x.strokeStyle=GM;x.beginPath();for(let a=-az+10;a<az;a+=10){const t=a%30?u*.9:u*1.6,sn=Math.sin(rad(a)),cs=Math.cos(rad(a));x.moveTo(cx+sn*Rr,oy-cs*Rr);x.lineTo(cx+sn*(Rr-t),oy-cs*(Rr-t))}x.stroke();
  x.strokeStyle=GM;x.lineWidth=1.2;x.beginPath();x.moveTo(cx,oy);x.lineTo(cx+Math.sin(rad(-az))*Rr,oy-Math.cos(rad(az))*Rr);
  x.arc(cx,oy,Rr,rad(-90-az),rad(-90+az));x.lineTo(cx,oy);x.stroke();
  x.strokeStyle=GM;x.globalAlpha=.55;x.setLineDash([u*.6,u*.9]);x.beginPath();
  for(const f of[.25,.5,.75]){x.moveTo(cx+Math.sin(rad(-az))*Rr*f,oy-Math.cos(rad(az))*Rr*f);x.arc(cx,oy,Rr*f,rad(-90-az),rad(-90+az))}
  for(const a of[-30,0,30]){x.moveTo(cx,oy);x.lineTo(cx+Math.sin(rad(a))*Rr,oy-Math.cos(rad(a))*Rr)}
  x.stroke();x.setLineDash([]);x.globalAlpha=1;
  for(const f of[.25,.5,.75,1])T(x,String(Math.round(rng*f*(S.imp?1:1.852))),cx+Math.sin(rad(az))*Rr*f+u*1.2,oy-Math.cos(rad(az))*Rr*f,u*FN,'left',GM);
  x.fillStyle=G;x.beginPath();x.moveTo(cx,oy-u*1.8);x.lineTo(cx+u*1.2,oy);x.lineTo(cx-u*1.2,oy);x.closePath();x.fill();
 }
 // contactos: cuadro (aliado hueco azul, enemigo lleno rojo) con raya hacia donde va
 for(const c of inside){const[px,py]=pos(c),o=c.o,s=u*.9;
  x.strokeStyle=x.fillStyle=ocol(o);x.lineWidth=1.2;
  o.f?x.strokeRect(px-s,py-s,s*2,s*2):x.fillRect(px-s,py-s,s*2,s*2);
  const a=rad(rel(o.h-hdg));x.beginPath();x.moveTo(px+Math.sin(a)*s,py-Math.cos(a)*s);x.lineTo(px+Math.sin(a)*s*3.6,py-Math.cos(a)*s*3.6);x.stroke();
  T(x,String(Math.round(c.nm*(S.imp?1:1.852))),px+s*2,py+s*2.2,u*FN,'left',ocol(o))}
 // cabecera
 const unit=S.imp?'NM':'KM',rshow=S.imp?rng:Math.round(rng*1.852);
 hdr(x,W,u,'RDR · '+(RDR.ppi?'PPI':'B'),`${rshow} ${unit}`,'SRCH '+(RDR.pwr?'ON':'OFF')+lng(' · SEGÚN PANEL',' · PER PANEL'),inside.length+lng(' EN CONO',' IN CONE')+(out?` · ${out}`+lng(' FUERA',' OUT'):''),G,RDR.pwr?G:GM);
 TB(x,'HDG '+pad(hdg),cx,u*4.5,u*3,'center');
 if(!cts.length)T(x,ENE?lng('SIN AVIONES EN EL MAPA','NO AIRCRAFT ON THE MAP'):lng('SIN ALIADOS EN EL MAPA','NO FRIENDLIES ON THE MAP'),cx,(TOP+BOT)/2,fs,'center',GM);
 T(x,lng('MINIMAPA · SIN ALTITUD','MINIMAP · NO ALTITUDE')+(ENE?'':lng(' · SOLO ALIADOS',' · FRIENDLIES ONLY')),cx,H-u*4.8,u*FN,'center',GM);
}
