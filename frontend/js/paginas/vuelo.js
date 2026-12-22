// Página VUELO (MFD derecho): cinta de rumbo, actitud, velocidad y altura.
// Potencia metida (posición de la palanca, "throttle 1, %"): barra vertical a la izquierda, 0..110 %. Por encima de 100
// (postquemador) va en ámbar. No es el empuje real. Si el avión no publica el dato, no se dibuja.
function thrBar(x,u){
 const v=ST['throttle 1, %'];if(!Number.isFinite(v))return;
 const X=u*3,w=u*2.6,Y=u*21,h=u*59,y=p=>Y+h*(1-clamp(p,0,110)/110),AMB='#ffb23a',ab=v>100;
 x.save();if(MF.hzn){x.save();x.shadowBlur=0;x.fillStyle=BK;x.globalAlpha=.75;x.fillRect(u*1.5,Y-u*5,u*11,h+u*11);x.restore()}
 x.strokeStyle=GM;x.lineWidth=1.2;x.strokeRect(X,Y,w,h);
 const g=y(Math.min(v,100));x.fillStyle=G;x.globalAlpha=.85;x.fillRect(X+2,g,w-4,Math.max(0,Y+h-2-g));x.globalAlpha=1;
 if(ab){x.fillStyle=AMB;x.fillRect(X+2,y(v)+2,w-4,Math.max(0,y(100)-y(v)-3))}
 x.strokeStyle=G;x.beginPath();for(const p of[0,25,50,75,100]){x.moveTo(X+w,y(p));x.lineTo(X+w+u*(p===100?1.8:1),y(p))}x.stroke();
 for(const p of[50,100])T(x,String(p),X+w+u*2,y(p),u*FN,'left',GM);T(x,'AB',X+w+u*2,y(107),u*FN,'left',ab?AMB:GM);
 T(x,'THR',u*2.5,Y-u*2.8,u*FN,'left',GM);TB(x,Math.round(v)+'%',u*2.5,Y+h+u*3.2,u*3,'left',ab?AMB:G);x.restore();
}
function drawFlight(x,W,H,u){
 const cx=W/2+u*3; // centro del horizonte y de la cinta de rumbo: en medio de las dos columnas de datos (a la izq. está la barra THR)
 const tw=W-u*40,tc=cx,ty=u*7.4;
 const TOP=u*13.8,BOT=H-u*12.5; // banda del horizonte: de la cinta de rumbo a las dos líneas de abajo
 x.strokeStyle=G;x.lineWidth=1.3;
 const th=LIVE.on?wrap(S.hdg+ATT.yr*clamp((performance.now()-ATT.mrx)/1000,0,.15)):S.hdg;
 S.hdgD=S.hdgD==null||!LIVE.on?th:wrap(S.hdgD+rel(th-S.hdgD)*(1-Math.exp(-FDT/.06)));
 const hd=S.hdgD,base=Math.floor(hd/5)*5;
 for(let k=-8;k<=8;k++){const h=base+k*5,off=rel(h-hd);if(Math.abs(off)>30)continue;const X=tc+off/30*tw/2,long=wrap(h)%10===0;
  x.beginPath();x.moveTo(X,ty);x.lineTo(X,ty+u*(long?2.4:1.3));x.stroke();if(long&&Math.abs(off)>4)T(x,pad(wrap(h)/10,2),X,ty+u*4.6,u*FL)}
 x.fillStyle=BK;x.fillRect(tc-u*5,ty-u*6.2,u*10,u*5.2);x.strokeRect(tc-u*5,ty-u*6.2,u*10,u*5.2);TB(x,pad(wrap(Math.round(hd))),tc,ty-u*3.5,u*3.6);
 hdgNote(x,tc,ty-u*3.5,u);
 // Actitud estimada: /state no trae cabeceo ni alabeo, así que se derivan.
 // Alabeo: ATT.bank (ver attState/attMap).
 // Cabeceo ≈ ángulo de trayectoria (Vy/TAS) + AoA·cos(alabeo) (el AoA va en ejes del avión: invertido resta).
 // Se dibuja suavizado (filtro de ~40 ms) para que no salte entre paquetes; entre uno y otro se
 // adelanta con Wx (alabeo) como mucho 60 ms.
 let tb=S.bank;
 if(LIVE.on){const ahead=clamp((performance.now()-ATT.rx)/1000,0,.06);tb=rel(ATT.bank+ATT.wx*ahead)}
 // con horizonte real (ATT.real): última lectura del cabeceo + lo que cambió la estimación desde entonces
 const tp=LIVE.on&&ATT.real?ATT.p0+(pitchEst(ST,tb)-ATT.pe0):pitchEst(ST,tb);
 // de dónde sale la actitud: horizonte del avión (REAL) o estimada (EST, aviones sin horizonte como el F-35A)
 T(x,LIVE.on&&ATT.real?'ACT·REAL':'ACT·EST',W-u*3,u*3.6,u*FN,'right',GM);
 const kf=1-Math.exp(-FDT/.04);
 if(S.bankD==null||!LIVE.on){S.bankD=tb;S.pitchD=tp}else{S.bankD=rel(S.bankD+rel(tb-S.bankD)*kf);S.pitchD+=(tp-S.pitchD)*kf}
 const bank=S.bankD,pitch=S.pitchD;
 const cy=u*50.5,ppd=u*1.7;
 const LB=WARN_NOW.length?H-u*17.4:BOT; // con avisos, la escala termina antes de las dos líneas de texto
 const LIM=u*25; // medio ancho libre entre las columnas de datos: la escala de cabeceo no sale de ahí
 // horizonte con color (HZN, lateral der.): cielo azul arriba, tierra naranja abajo, apagados para que se lea la escala;
 // banda de lado a lado de la pantalla, entre la cinta de rumbo y los datos de abajo
 if(MF.hzn){x.save();x.shadowBlur=0;x.beginPath();x.rect(0,TOP,W,BOT-TOP);x.clip();x.translate(cx,cy);x.rotate(-rad(bank));const hy=pitch*ppd;
  x.fillStyle='#1d4f86';x.fillRect(-u*80,hy-u*160,u*160,u*160);x.fillStyle='#8a4a17';x.fillRect(-u*80,hy,u*160,u*160);x.restore()}
 x.save();x.beginPath();x.rect(MF.hzn?0:cx-LIM,TOP,MF.hzn?W:LIM*2,BOT-TOP);x.clip();
 x.translate(cx,cy);x.rotate(-rad(bank));x.strokeStyle=G;x.lineWidth=1.6;
 const hy=pitch*ppd;
 const hl=MF.hzn?u*80:u*48,lw=u*14,lt=u*17; // con HZN el horizonte va de borde a borde; la escala mide igual
 x.beginPath();x.moveTo(-hl,hy);x.lineTo(-u*7,hy);x.moveTo(u*7,hy);x.lineTo(hl,hy);x.stroke();
 // escala recortada entre las columnas; un número que quedaría cortado o fuera no se dibuja
 x.rotate(rad(bank));x.beginPath();x.rect(-LIM,TOP-cy,LIM*2,LB-TOP);x.clip();x.rotate(-rad(bank));
 const cb=Math.cos(rad(bank)),sb=Math.sin(rad(bank)),num=(t,X,Y)=>{const sx=X*cb+Y*sb,sy=-X*sb+Y*cb;if(Math.abs(sx)<LIM-u*1.6&&sy>TOP-cy+u*1.6&&sy<LB-cy-u*1.6)T(x,t,X,Y,u*2.4,'center')};
 for(let p=-30;p<=30;p+=5){if(!p)continue;const y=(pitch-p)*ppd;if(Math.abs(y)>u*46)continue;
  x.setLineDash(p<0?[u*1.2,u*.9]:[]);x.beginPath();x.moveTo(-lw,y+(p<0?-u*1.2:u*1.2));x.lineTo(-lw,y);x.lineTo(-u*5,y);x.moveTo(u*5,y);x.lineTo(lw,y);x.lineTo(lw,y+(p<0?-u*1.2:u*1.2));x.stroke();x.setLineDash([]);
  num(String(Math.abs(p)),-lt,y);num(String(Math.abs(p)),lt,y)}
 x.restore();
 thrBar(x,u);
 // escala de alabeo fija (0, 10, 20, 30, 45, 60) y puntero de cielo, que gira con el horizonte
 const ra=u*31.5;x.strokeStyle=G;x.lineWidth=1.3;
 for(const a of[-60,-45,-30,-20,-10,0,10,20,30,45,60]){const l=a%30===0?u*2.2:u*1.3,sn=Math.sin(rad(a)),cs=Math.cos(rad(a));x.beginPath();x.moveTo(cx+sn*ra,cy-cs*ra);x.lineTo(cx+sn*(ra+l),cy-cs*(ra+l));x.stroke()}
 x.save();x.translate(cx,cy);x.rotate(-rad(bank));x.fillStyle=G;x.beginPath();x.moveTo(0,-ra+u*.3);x.lineTo(-u*1.2,-ra+u*2.5);x.lineTo(u*1.2,-ra+u*2.5);x.closePath();x.fill();x.restore();
 // vector de vuelo: por dónde va el avión de verdad (AoA hacia abajo, derrape de lado). Atenuado si se sale.
 if(MF.fpm){const fy=ST['AoA, deg']*ppd,fx=-ST['AoS, deg']*ppd,lx=u*18,ly=u*31,out=Math.abs(fy)>ly||Math.abs(fx)>lx,px=cx+clamp(fx,-lx,lx),py=cy+clamp(fy,-ly,ly);
  x.strokeStyle=G;x.lineWidth=1.6;x.globalAlpha=out?.45:1;x.beginPath();x.arc(px,py,u*1.2,0,7);x.moveTo(px-u*1.2,py);x.lineTo(px-u*3.2,py);x.moveTo(px+u*1.2,py);x.lineTo(px+u*3.2,py);x.moveTo(px,py-u*1.2);x.lineTo(px,py-u*2.4);x.stroke();x.globalAlpha=1}
 // símbolo del avión (línea de vuelo)
 x.strokeStyle=G;x.lineWidth=2;x.beginPath();x.moveTo(cx-u*6,cy);x.lineTo(cx-u*3,cy);x.lineTo(cx-u*1.5,cy+u*1.8);x.lineTo(cx,cy);x.lineTo(cx+u*1.5,cy+u*1.8);x.lineTo(cx+u*3,cy);x.lineTo(cx+u*6,cy);x.stroke();
 // cajas de velocidad y altura, abiertas como en la MFD real
 const ias=SPD(ST['IAS, km/h']),h=ALT(ST['H, m']),bh=u*5.4,XL=u*13,XR=W-u*3; // XL = borde izq. de la columna izquierda; XR = borde der. de la derecha
 // con HZN, fondo oscuro detrás de los datos: el horizonte pasa por detrás
 if(MF.hzn){x.save();x.shadowBlur=0;x.fillStyle=BK;x.globalAlpha=.75;x.fillRect(XL,cy-bh/2-u*3.4,u*13,u*31);x.fillRect(XR-u*18.5,cy-bh/2-u*3.4,u*18.5,u*31);x.restore()}
 const vbox=(X,bw,txt,unit,al)=>{x.fillStyle=BK;x.fillRect(X,cy-bh/2,bw,bh);x.strokeStyle=G;x.lineWidth=1.6;x.strokeRect(X,cy-bh/2,bw,bh);TB(x,txt,al==='left'?X+u*1:X+bw-u*1,cy+u*.2,u*3.4,al);T(x,unit,al==='left'?X:X+bw,cy-bh/2-u*1.8,u*FN,al,GM)};
 vbox(XL,u*13,fmt(ias.v),ias.u,'right');vbox(XR-u*15,u*15,fmt(h.v),h.u,'left');
 const vy=VY(ST['Vy, m/s']);
 T(x,'α '+ST['AoA, deg'].toFixed(1),XL+u*1,u*62,u*2.9,'left');
 T(x,'M '+ST.M.toFixed(2),XL+u*1,u*67,u*2.9,'left');
 T(x,'G '+ST.Ny.toFixed(1),XL+u*1,u*72,u*2.9,'left');
 T(x,(vy.v>=0?'+':'−')+(S.imp?fmt(Math.abs(vy.v)):Math.abs(vy.v).toFixed(1)),XR-u*1,u*62,u*2.9,'right');
 T(x,vy.u,XR-u*1,u*66.4,u*FN,'right',GM);
 const f=KG(ST['Mfuel, kg']);T(x,`${fmt(f.v)} ${f.u}`,XR-u*1,u*72,u*2.9,'right');
 // las dos líneas de abajo; con avisos (su banda ocupa ese sitio) suben sobre el horizonte, con fondo oscuro
 const wn=WARN_NOW.length>0,y1=wn?H-u*15.3:H-u*9.2,y2=wn?H-u*11:H-u*4.4;
 if(wn){x.save();x.shadowBlur=0;x.fillStyle=BK;x.globalAlpha=.75;x.fillRect(u*17,H-u*17.4,W-u*34,u*8.6);x.restore()}
 T(x,`GEAR ${Math.round(ST['gear, %'])}%   FLAP ${Math.round(ST['flaps, %'])}%   SPD BRK ${Math.round(ST['airbrake, %'])}%`,W/2,y1,u*2.6,'center',S.gear||S.flaps||S.ab?G:GM);
 const nb=O[S.nav];if(nb){const d=Math.hypot((nb.x-S.x)*NM,(S.y-nb.y)*NM),ete=d/(ST['TAS, km/h']/1.852)*3600,dd=DST(d);
  TB(x,`${wyptTxt(nb)}  ${pad(brg(S.x,S.y,nb.x,nb.y))}°  ${dd.v.toFixed(1)} ${dd.u}  ${eteTxt(ete)}`,W/2,y2,u*2.7);}
}
