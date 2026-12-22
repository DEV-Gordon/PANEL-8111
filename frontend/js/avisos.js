// ===================== AVISOS =====================
// Umbrales pensados para no dar falsas alarmas (ajustables aquí).
// Fuera de vuelo: al salir de la partida o al elegir avión, el 8111 sigue diciendo valid:true pero con un avión "vacío"
// (combustible 0, parado, ~32 m; visto en grabaciones). Sin esto saltaba FUEL LO al salir. Quedarse sin combustible volando
// no entra aquí: hay velocidad.
const noFlight=()=>!(ST['Mfuel, kg']>0)&&!(ST['TAS, km/h']>20);
function warnings(){
 if(noFlight())return[];
 const w=[],ny=ST.Ny,ias=ST['IAS, km/h'],gearUp=ST['gear, %']<50,f=ST['Mfuel, kg'],f0=ST['Mfuel0, kg'];
 if(ny>8.5||ny<-3)w.push(['OVER G',2]);
 if(ST['AoA, deg']>22&&ias>60&&ias<350)w.push(['STALL',2]);
 const o=landRwy(),a=o?approach(o):null,hab=a?a.hab:ST['H, m'];
 // PULL UP (como el GPWS del F/A-18): a este ritmo de bajada, menos de 5 s para el suelo. Altura sobre la pista de referencia
 // (el 8111 no da el terreno): APROXIMADO. Si salta, reemplaza a ALTITUDE.
 const vy=ST['Vy, m/s'],tti=vy<-10?hab/-vy:99;
 if(ias>150&&hab<1000&&tti<5)w.push(['PULL UP',2]);
 else if(gearUp&&ias>150&&hab<150&&vy<-3)w.push(['ALTITUDE',2]);
 if(a&&o.f&&gearUp&&a.dist>0&&a.dist<6000&&a.hab<300&&ias<450)w.push(['WHEELS',1]);
 if(f0>1&&f/f0<.15)w.push(['FUEL LO',1]);
 // BINGO: por debajo del mínimo fijado, o si al llegar a la pista propia más cercana quedaría menos que el bingo
 if(BINGO>0&&f>0){let home=null,hd=1e9;for(const o of O)if(o.b&&o.f){const d=Math.hypot(o.x-S.x,o.y-S.y);if(d<hd){hd=d;home=o}}
  const left=home&&S.burn>.01&&ST['TAS, km/h']>100?f-S.burn*hd*NM*1852/(ST['TAS, km/h']/3.6):f;
  if(f<=BINGO||left<BINGO)w.push(['BINGO',1])}
 const nb=O[S.nav];if(nb&&nb.b&&nb.f&&S.burn>.01&&ST['TAS, km/h']>100){const ete=Math.hypot(nb.x-S.x,nb.y-S.y)*NM*1852/(ST['TAS, km/h']/3.6);if(f-S.burn*ete<0)w.push(['FUEL RNG',1])}
 return w;
}
function drawWarn(x,W,H,u,w){
 if(!w.length)return;
 const red=w.some(a=>a[1]>1),col=red?'#ff4a3a':'#ffb23a',t=w.map(a=>a[0]).join(' · '),fs=u*3.2,y=H-u*5.5,blink=(performance.now()%600)<350;
 x.save();x.shadowBlur=0;x.font=`700 ${fs}px ${FONT}`;const tw=x.measureText(t).width,bx=W/2-tw/2-u*2,bw=tw+u*4;
 x.fillStyle=red&&blink?'#3a0806':'#000';x.globalAlpha=.9;x.fillRect(bx,y-fs*.85,bw,fs*1.7);x.globalAlpha=1;
 x.strokeStyle=col;x.lineWidth=2;x.strokeRect(bx,y-fs*.85,bw,fs*1.7);TB(x,t,W/2,y,fs,'center',col);x.restore();
}
// Datos congelados: velo oscuro y cartel ámbar en el centro; lo de abajo queda quieto (último dato).
function drawFrozen(x,W,H,u,t){
 x.save();x.shadowBlur=0;x.fillStyle='rgba(0,0,0,.45)';x.fillRect(0,0,W,H);
 const fs=u*3.6;x.font=`700 ${fs}px ${FONT}`;const tw=x.measureText(t).width,bw=tw+u*6,bh=fs*2.2;
 x.fillStyle='#000';x.fillRect(W/2-bw/2,H/2-bh/2,bw,bh);x.strokeStyle='#ffb23a';x.lineWidth=2;x.strokeRect(W/2-bw/2,H/2-bh/2,bw,bh);
 TB(x,t,W/2,H/2,fs,'center','#ffb23a');x.restore();
}
// Estela del avión en el MAPA (un punto cada ~0,15 % del mapa, hasta 600).
const TRK=[];
function track(){const p=TRK[TRK.length-1],d=p?Math.hypot(p[0]-S.x,p[1]-S.y):1;if(d>.0015){if(p&&d>.08)TRK.length=0;TRK.push([S.x,S.y]);if(TRK.length>600)TRK.shift()}}
