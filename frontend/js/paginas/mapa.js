// Página MAPA (MFD izquierdo).
function drawMap(x,W,H,u,id){
 const R=S.rng,z=80/R,fs=u*3;
 const side=Math.min(W,H)-u*5,ox=(W-side)/2,oy=(H-side)/2;
 const fc=S.mapC||[S.x,S.y],cx=z===1?.5:clamp(fc[0],.5/z,1-.5/z),cy=z===1?.5:clamp(fc[1],.5/z,1-.5/z);
 // TRK↑: todo gira alrededor del centro de la pantalla para que el rumbo quede arriba (rot = −rumbo)
 const rot=TRKUP?-rad(S.hdg):0,co=Math.cos(rot),si=Math.sin(rot),hx=ox+side/2,hy=oy+side/2;
 const P=(mx,my)=>{const a=(mx-cx)*z*side,b=(my-cy)*z*side;return[hx+a*co-b*si,hy+a*si+b*co]};scr[id].m={ox,oy,side,cx,cy,z,rot};
 const hRef=TRKUP?S.hdg:0;
 x.save();x.beginPath();x.rect(ox,oy,side,side);x.clip();
 x.shadowBlur=0;if(MF.img){const[m0x,m0y]=P(0,0);x.save();x.translate(m0x,m0y);x.rotate(rot);x.drawImage(mapSoft(),0,0,side*z,side*z);x.restore();x.fillStyle='rgba(3,16,13,.42)';x.fillRect(ox,oy,side,side)}x.shadowColor='rgba(0,0,0,.9)';x.shadowBlur=u*.6;
 x.strokeStyle='rgba(198,243,154,.25)';x.lineWidth=1;
 // cuadrícula del juego: números = columnas (arriba), letras = filas (izquierda)
 if(MF.grid){const g=GRID,X0=g.x0,Y0=g.y0,X1=g.x0+g.nx*g.sx,Y1=g.y0+g.ny*g.sy,L=(a,b,c,d)=>{const[p,q]=P(a,b),[r,s]=P(c,d);x.moveTo(p,q);x.lineTo(r,s)};
  x.beginPath();for(let i=0;i<=g.nx;i++)L(X0+i*g.sx,Y0,X0+i*g.sx,Y1);
  for(let j=0;j<=g.ny;j++)L(X0,Y0+j*g.sy,X1,Y0+j*g.sy);x.stroke();
  // rótulos en los bordes solo con norte arriba (girados no caen en el borde)
  // con fondo oscuro (sobre tierra clara no se leían) y pegados al borde de la cuadrícula si queda dentro de la vista
  const gl=(t,X,Y)=>{x.save();x.shadowBlur=0;x.font=`700 ${fs*.8}px ${FONT}`;const w=x.measureText(t).width+u*1.2;x.fillStyle='rgba(4,8,14,.72)';x.fillRect(X-w/2,Y-fs*.55,w,fs*1.1);x.restore();TB(x,t,X,Y,fs*.8,'center',G)};
  const[,gTop]=P(0,Y0),[gLeft]=P(X0,0),yN=Math.max(oy,gTop)+fs*.75,xL=Math.max(ox,gLeft)+fs*.75;
  if(!TRKUP)for(let i=0;i<g.nx;i++){const[gx]=P(g.x0+(i+.5)*g.sx,0);if(gx>xL+fs&&gx<ox+side-fs&&yN<oy+side-fs*2)gl(String(i+1),gx,yN)}
  if(!TRKUP)for(let j=0;j<g.ny;j++){const[,gy]=P(0,g.y0+(j+.5)*g.sy);if(gy>yN+fs&&gy<oy+side-fs*2&&xL<ox+side-fs)gl(String.fromCharCode(65+j),xL,gy)}}
 if(MF.trail&&TRK.length>1){x.save();x.shadowBlur=0;x.strokeStyle=G;x.globalAlpha=.55;x.lineWidth=1.3;x.setLineDash([u*.5,u*.7]);x.beginPath();TRK.forEach(([tx,ty],i)=>{const[px,py]=P(tx,ty);i?x.lineTo(px,py):x.moveTo(px,py)});const[qx,qy]=P(S.x,S.y);x.lineTo(qx,qy);x.stroke();x.restore()}
 O.forEach((o,i)=>{if(o.g&&!MF.terr)return;const[px,py]=P(o.x,o.y);sym(x,TRKUP&&o.b?{...o,h:o.h-S.hdg}:o,px,py,u,hRef);if(i===S.nav){x.strokeStyle=G;x.lineWidth=1.3;x.setLineDash([u*.7,u*.7]);const[sx2,sy2]=P(S.x,S.y);x.beginPath();x.moveTo(sx2,sy2);x.lineTo(px,py);x.stroke();x.setLineDash([]);x.beginPath();x.arc(px,py,u*3.4,0,7);x.stroke()}});
 const[sx,sy]=P(S.x,S.y),s=u*2.2;
 x.save();x.translate(sx,sy);x.rotate(rad(S.hdg-hRef));x.fillStyle=G;x.strokeStyle=G;x.lineWidth=2;
 x.beginPath();x.moveTo(0,-s);x.lineTo(s*.75,s*.8);x.lineTo(0,s*.3);x.lineTo(-s*.75,s*.8);x.closePath();x.fill();
 x.setLineDash([u*.8,u*.8]);x.beginPath();x.moveTo(0,-s*1.3);x.lineTo(0,-s*5);x.stroke();x.restore();
 x.restore();
 x.strokeStyle=GM;x.lineWidth=1.2;x.strokeRect(ox,oy,side,side);
 const esc=String(Math.round(DST(R).v)),by=oy+side-fs*1.1;
 x.font=`${fs}px ${FONT}`;const ew=x.measureText(esc).width;
 x.fillStyle=BK;x.globalAlpha=.75;x.fillRect(ox+fs*1.6,by-fs*.75,ew+fs*.8,fs*1.5);x.fillRect(ox+side-fs*(TRKUP?4.4:3.2),by-fs*.75,fs*(TRKUP?4:2.8),fs*1.5);x.globalAlpha=1;
 T(x,esc,ox+fs*2,by,fs,'left');T(x,TRKUP?'TRK↑':'N↑',ox+side-fs*.8,by,fs,'right');
 // destino elegido: rumbo y distancia desde el avión, abajo al centro
 {const nb=O[S.nav];if(nb){const d=DST(Math.hypot((nb.x-S.x)*NM,(S.y-nb.y)*NM)),t=`${pad(brg(S.x,S.y,nb.x,nb.y))}° · ${d.v.toFixed(1)} ${d.u}`;
  // con avisos, la banda ocupa abajo al centro: el recuadro sube por encima de ella
  const tw=x.measureText(t).width,cxm=WARN_NOW.length?W/2:ox+fs*2.4+ew+(side-fs*5.6-ew)/2,ny=WARN_NOW.length?H-u*5.5-u*3.2*.85-fs*1.25:by;
  x.fillStyle=BK;x.globalAlpha=.75;x.fillRect(cxm-tw/2-fs*.4,ny-fs*.75,tw+fs*.8,fs*1.5);x.globalAlpha=1;T(x,t,cxm,ny,fs,'center',G)}}
 if(S.tap&&performance.now()-S.tap.t<5000){const o=S.tap.o,[px,py]=P(o.x,o.y),dd=DST(Math.hypot(o.x-S.x,o.y-S.y)*NM);
  const t=`RWY ${rwyNum(o.h)}/${rwyNum(o.h+180)} · ${dd.v.toFixed(1)} ${dd.u}`;x.font=`${fs}px ${FONT}`;const tw=x.measureText(t).width,ty=py>oy+fs*5?py-fs*2.6:py+fs*2.6;
  x.fillStyle=BK;x.globalAlpha=.85;x.fillRect(clamp(px-tw/2-fs*.4,ox,ox+side-tw-fs*.8),ty-fs*.75,tw+fs*.8,fs*1.5);x.globalAlpha=1;T(x,t,clamp(px,ox+tw/2+fs*.4,ox+side-tw/2-fs*.4),ty,fs,'center')}
 if(S.mapC){const t=lng('LIBRE · 2 TOQUES CENTRA','FREE · DOUBLE TAP CENTRES');const tw=x.measureText(t).width;x.fillStyle=BK;x.globalAlpha=.75;x.fillRect(ox+side/2-tw/2-fs*.4,oy+fs*1.9,tw+fs*.8,fs*1.5);x.globalAlpha=1;T(x,t,ox+side/2,oy+fs*2.65,fs,'center')}
}
