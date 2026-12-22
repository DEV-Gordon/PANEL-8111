// Página HSI (MFD izquierdo).
function drawHSI(x,W,H,u){
 const cx=W/2,cy=u*52,r=u*42,fs=u*3;
 // texto con recuadro oscuro detrás (mismo estilo que los valores del SA), para leerse sobre el mapa
 const bt=(t,X,Y,sz,al,col,b)=>{x.save();x.shadowBlur=0;x.font=`${b?'700 ':''}${sz}px ${FONT}`;const w=x.measureText(t).width,p=sz*.4,x0=al==='left'?X-p:al==='right'?X-w-p:X-w/2-p;
  x.fillStyle=BK;x.globalAlpha=.75;x.fillRect(x0,Y-sz*.75,w+p*2,sz*1.5);x.restore();(b?TB:T)(x,t,X,Y,sz,al,col)};
 // escala automática: con el mapa de fondo, no se aleja más de lo que el mapa cubre (si no, se ve su borde girando).
 // Se mide con el círculo que pasa por las esquinas de la pantalla, así no cambia al girar. Mínimo 2 NM (cerca del borde del mapa).
 let R=S.rng,auto=false;
 if(MF.hsiImg&&MAPIMG&&MAPIMG.width){const D=Math.hypot(W/2,Math.max(cy,H-cy)),m=Math.min(S.x,1-S.x,S.y,1-S.y)-MAP_FEATHER*.6; // sin contar el borde desvanecido
 if(m>0){const rmax=Math.max(2,r*NM*m/D);if(rmax<R){R=rmax;auto=true}}}
 // rumbo arriba (por defecto) o norte arriba (NUP, último lateral der.)
 const ref=MF.hsiNup?0:S.hdg,ang=b=>rad(rel(b-ref));
 // mapa a pantalla completa (como el mapa del AV-8B), girado con el rumbo; se oscurece poco para que se lean los símbolos
 if(MF.hsiImg){x.save();x.shadowBlur=0;const k=r/(R/NM);x.translate(cx,cy);x.rotate(-rad(ref));x.drawImage(mapSoft(),-S.x*k,-S.y*k,k,k);x.restore();
 x.fillStyle='rgba(3,12,10,.35)';x.fillRect(0,0,W,H);}x.shadowColor='rgba(0,0,0,.9)';x.shadowBlur=u*.6;
 // anillos de distancia en números redondos (como mucho 3, en la unidad elegida); el número va abajo a la derecha de cada uno
 {const Rd=DST(R).v,st=[.5,1,2,5,10,20,50,100].find(s=>Rd*.78/s<4)||200;x.strokeStyle=MF.hsiImg?G:GM;x.lineWidth=MF.hsiImg?1.5:1;
  for(let n=1;n*st<=Rd*.78;n++){const q=r*n*st/Rd;x.globalAlpha=.8;x.setLineDash([u*.6,u*.9]);x.beginPath();x.arc(cx,cy,q,0,7);x.stroke();x.setLineDash([]);x.globalAlpha=1;
   bt(String(n*st),cx+q*.71,cy+q*.71,u*FN,'center',GM)}}
 for(let d=0;d<360;d+=5){
  // rosa: anillo de puntos (más grandes cada 10° y cada 30°), sin círculo ni fondo propio
  const a=ang(d),pr=d%30===0?u*.7:d%10===0?u*.5:u*.3;
  x.fillStyle=d%10===0?G:GM;x.beginPath();x.arc(cx+Math.sin(a)*(r-u*.6),cy-Math.cos(a)*(r-u*.6),pr,0,7);x.fill();
  if(d%30===0){const t={0:'N',90:'E',180:'S',270:'W'}[d]||String(d/10);x.save();x.translate(cx+Math.sin(a)*(r-u*5.2),cy-Math.cos(a)*(r-u*5.2));x.rotate(a);TB(x,t,0,0,fs*(t.length===1&&isNaN(t)?1.1:.9));x.restore()}
 }
 // marca de rumbo (en el borde) y avión (girado con el rumbo si es norte arriba)
 x.save();x.translate(cx,cy);x.rotate(ang(S.hdg));x.fillStyle=G;x.beginPath();x.moveTo(0,-r-u*.4);x.lineTo(-u*1.4,-r-u*2.6);x.lineTo(u*1.4,-r-u*2.6);x.closePath();x.fill();x.translate(-cx,-cy);
 x.strokeStyle=G;x.lineWidth=2;x.beginPath();x.moveTo(cx,cy-u*3.2);x.lineTo(cx,cy+u*3.2);x.moveTo(cx-u*3,cy-u*.6);x.lineTo(cx+u*3,cy-u*.6);x.moveTo(cx-u*1.3,cy+u*2.6);x.lineTo(cx+u*1.3,cy+u*2.6);x.stroke();x.restore();
 if(auto)bt('SCL AUTO',u*3,H-u*3,u*FN,'left',GM);
 // bases y objetivos
 const offs=new Set();
 O.forEach((o,i)=>{if(!(o.b||o.obj||o.poi||o.rsp||o.mk))return;const dx=(o.x-S.x)*NM,dy=(S.y-o.y)*NM,d=Math.hypot(dx,dy),b=brg(S.x,S.y,o.x,o.y),a=ang(b);
  if(d<=R){const px=cx+Math.sin(a)*r*d/R,py=cy-Math.cos(a)*r*d/R;sym(x,{...o,h:o.h-ref},px,py,u,0);T(x,DST(d).v.toFixed(0),px+u*2.4,py-u*2.4,u*FN,'left',GM)}
  else{const kb=(o.f?'f':'e')+Math.round(b/8);if(i!==S.nav&&offs.has(kb))return;offs.add(kb);const px=cx+Math.sin(a)*(r+u*1.6),py=cy-Math.cos(a)*(r+u*1.6);x.save();x.translate(px,py);x.rotate(a);x.fillStyle=ocol(o);x.globalAlpha=i===S.nav?1:.6;x.beginPath();x.moveTo(0,-u*1.2);x.lineTo(u*1,u*.8);x.lineTo(-u*1,u*.8);x.closePath();o.f?(x.strokeStyle=x.fillStyle,x.lineWidth=1.2,x.stroke()):x.fill();x.globalAlpha=1;x.restore()}});
 // course needle to nav base
 const nb=O[S.nav];
 if(nb){const d=Math.hypot((nb.x-S.x)*NM,(S.y-nb.y)*NM),b=brg(S.x,S.y,nb.x,nb.y),a=ang(b),tas=S.ias*(1+S.alt/60000),ete=d/tas*3600;
  // directo: la aguja apunta al destino. Curso a mano (CRS): aguja en el curso y barra de desvío (CDI), escala ±2 NM;
  // la barra se corre hacia donde queda la línea del curso (volar hacia la barra).
  const crs=CRS??b,man=CRS!=null,ex=(S.x-nb.x)*NM,ey=(nb.y-S.y)*NM,lat=ex*Math.cos(rad(crs))-ey*Math.sin(rad(crs)),dv=clamp(-lat/2,-1,1)*u*12;
  x.save();x.translate(cx,cy);x.rotate(ang(crs));x.strokeStyle=G;x.fillStyle=G;x.lineWidth=u*.55;
  x.beginPath();x.moveTo(0,-r+u*7.5);x.lineTo(0,-u*(man?14:6));x.moveTo(0,u*(man?14:6));x.lineTo(0,r-u*7.5);x.stroke();
  x.beginPath();x.moveTo(0,-r+u*5.6);x.lineTo(u*1.6,-r+u*8.6);x.lineTo(-u*1.6,-r+u*8.6);x.closePath();x.fill();
  if(man){x.fillStyle=GM;for(const f of[-1,-.5,.5,1]){x.beginPath();x.arc(f*u*12,0,u*.55,0,7);x.fill()}
   x.strokeStyle=G;x.beginPath();x.moveTo(dv,-u*12);x.lineTo(dv,u*12);x.stroke()}
  x.restore();
  bt(`CRS ${pad(crs)}°${man?' MAN':''}`,u*3,u*3.6,fs,'left',G);
  if(man)bt(`XTK ${DST(Math.abs(lat)).v.toFixed(1)} ${lat>0?'L':'R'}`,u*3,u*12.4,fs*.85,'left',G);bt(`${DST(d).v.toFixed(1)} ${DST(d).u}`,W-u*3,u*3.6,fs,'right',G,1);
  bt(navName(nb),u*3,u*8,fs*.85,'left',GM);bt(`TTG ${eteTxt(ete)}`,W-u*3,u*8,fs*.85,'right',GM);}
 x.fillStyle=BK;x.fillRect(cx-u*5,u*1,u*10,u*5);x.strokeStyle=G;x.lineWidth=1.3;x.strokeRect(cx-u*5,u*1,u*10,u*5);TB(x,pad(S.hdg),cx,u*3.6,u*3.4);bt(S.hdgSrc==='MAG'?'HDG·MAG':'HDG·MAP',cx-u*5.8,u*3.6,u*FN,'right',GM);
}
