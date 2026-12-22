// ===================== ATERRIZAJE =====================
// Pista: el destino si es una pista; si no, la pista propia más cercana. Umbral = el extremo más
// cercano al avión (INV o tocar la pantalla invierte el sentido). Senda GS (2,5/3/3,5°, botón SENDA).
// La elevación de la pista no viene en el 8111: se mide sola cuando estás parado en esa pista
// (IAS < 60 km/h con el tren abajo) y se guarda en la tablet; si no, ELEV ▲▼ la fija a mano; si no, se asume 0.
const RWY_LEN=2500;
const rwyNum=h=>String(Math.round(wrap(h)/10)||36).padStart(2,'0');
const rwyEnds=o=>{if(o.sx!=null)return[o.sx,o.sy,o.ex,o.ey];const l=RWY_LEN/2/(NM*1852),sn=Math.sin(rad(o.h)),cs=Math.cos(rad(o.h));return[o.x-sn*l,o.y+cs*l,o.x+sn*l,o.y-cs*l]};
const ELEV=(()=>{try{return JSON.parse(localStorage.getItem('panel-elev')||'{}')}catch(e){return{}}})();
const elevKey=o=>Math.round(NM)+':'+Math.round(o.x*2000)+','+Math.round(o.y*2000);
function learnElev(){
 if(!(ST['IAS, km/h']<60&&ST['gear, %']>50))return;
 let best=null,bd=3000/(NM*1852);O.forEach(o=>{if(o.b){const d=Math.hypot(o.x-S.x,o.y-S.y);if(d<bd){bd=d;best=o}}});
 if(best){const k=elevKey(best),h=Math.round(ST['H, m']);if(ELEV[k]!==h){ELEV[k]=h;try{localStorage.setItem('panel-elev',JSON.stringify(ELEV))}catch(e){}}}
}
function landRwy(){let o=O[S.nav];if(o&&o.b)return o;o=null;let bd=1e9;O.forEach(b=>{if(b.b&&b.f){const d=Math.hypot(b.x-S.x,b.y-S.y);if(d<bd){bd=d;o=b}}});return o}
function approach(o){
 const m=NM*1852,[sx,sy,ex,ey]=rwyEnds(o);let near=Math.hypot(sx-S.x,sy-S.y)<=Math.hypot(ex-S.x,ey-S.y);if(S.flip)near=!near;
 const[Tx,Ty,Ex,Ey]=near?[sx,sy,ex,ey]:[ex,ey,sx,sy],len=Math.hypot(Ex-Tx,Ey-Ty)*m||1,ux=(Ex-Tx)*m/len,uy=(Ey-Ty)*m/len,vx=(S.x-Tx)*m,vy=(S.y-Ty)*m;
 const dist=-(vx*ux+vy*uy),cross=vy*ux-vx*uy,ek=ELEV[elevKey(o)],elev=ek==null?0:ek,hab=ST['H, m']-elev,dd=Math.max(dist,1);
 return{o,len,dist,cross,hdg:wrap(Math.atan2(ux,-uy)*180/Math.PI),elev,known:ek!=null,hab,loc:Math.atan2(cross,dd)*180/Math.PI,gs:Math.atan2(hab,dd)*180/Math.PI};
}
function drawLand(x,W,H,u){
 const fs=u*3,o=landRwy();
 if(!o){T(x,lng('NO HAY PISTA PROPIA EN EL MAPA','NO FRIENDLY RUNWAY ON THE MAP'),W/2,H/2,fs);T(x,lng('elige una con ◀ RWY / RWY ▶ o ◀ WYPT / WYPT ▶','pick one with ◀ RWY / RWY ▶ or ◀ WYPT / WYPT ▶'),W/2,H/2+u*5,fs*.85,'center',GM);return}
 const a=approach(o),dd=DST(a.dist/1852);
 hdr(x,W,u,'ILS · RWY '+rwyNum(a.hdg),a.dist>0?`${dd.v.toFixed(1)} ${dd.u}`:'ON RWY',`CRS ${pad(a.hdg)}°  ${o.f?'FRD':'HOS'}`,S.flip?'RECIP':lng('TOCA: INVERTIR SENTIDO','TAP: REVERSE DIRECTION'),G,GM,S.flip?G:GM);
 // izquierda: planta alta, con la pista hacia arriba (umbral arriba, el avión llega desde abajo)
 const PX=u*4,PW=u*38,top=u*12,bot=u*62,tx=PX+PW/2,ty=top+u*9,k=(bot-ty-u*4)/Math.max(a.dist*1.05,Math.abs(a.cross)*2.6,1500);
 x.save();x.beginPath();x.rect(PX,top,PW,bot-top);x.clip();
 x.strokeStyle=GM;x.lineWidth=1.2;x.setLineDash([u*1,u*1]);x.beginPath();x.moveTo(tx,ty);x.lineTo(tx,bot);x.stroke();x.setLineDash([]);
 // marcas de distancia al umbral, en la unidad elegida: el paso (1, 2, 5, 10…) deja sitio al número
 {const m1=S.imp?1852:1000,st=[1,2,5,10,20,50,100].find(n=>n*m1*k>=u*5)||200;
  for(let n=st;n*m1*k<bot-ty;n+=st){const yy=ty+n*m1*k;x.beginPath();x.moveTo(tx-u*1.4,yy);x.lineTo(tx+u*1.4,yy);x.stroke();T(x,String(n),tx-u*2.4,yy,u*FN,'right',GM)}}
 x.fillStyle=GD;x.strokeStyle=G;x.lineWidth=1.6;const rl=clamp(a.len*k,u*4,u*7);x.fillRect(tx-u*1.2,ty-rl,u*2.4,rl);x.strokeRect(tx-u*1.2,ty-rl,u*2.4,rl);
 TB(x,rwyNum(a.hdg),tx+u*2.6,ty-rl/2,u*FL,'left',G);
 const ax=tx+a.cross*k,ay=ty+a.dist*k;x.save();x.translate(clamp(ax,PX+u*2.5,PX+PW-u*2.5),clamp(ay,top+u*2.5,bot-u*2.5));x.rotate(rad(S.hdg-a.hdg));x.fillStyle=G;const sz=u*2.2;
 x.beginPath();x.moveTo(0,-sz);x.lineTo(sz*.75,sz*.8);x.lineTo(0,sz*.3);x.lineTo(-sz*.75,sz*.8);x.closePath();x.fill();x.restore();x.restore();
 x.strokeStyle=GD;x.lineWidth=1;x.strokeRect(PX,top,PW,bot-top);
 // derecha: localizador y senda (estilo ILS); las agujas muestran dónde está la línea ideal
 const h2=u*25,bx=W-u*4-h2,by=top+h2;x.strokeStyle=GM;x.lineWidth=1.2;x.strokeRect(bx-h2,by-h2,h2*2,h2*2);
 for(const f of[-1,-.5,.5,1]){x.beginPath();x.arc(bx+f*h2*.9,by,u*.7,0,7);x.stroke();x.beginPath();x.arc(bx,by+f*h2*.9,u*.7,0,7);x.stroke()}
 // avión de referencia (alas y cola, fijo en el centro)
 x.lineWidth=u*.5;x.beginPath();x.moveTo(bx-u*6,by);x.lineTo(bx-u*1.7,by);x.lineTo(bx-u*1.7,by+u*1.5);x.moveTo(bx+u*6,by);x.lineTo(bx+u*1.7,by);x.lineTo(bx+u*1.7,by+u*1.5);x.stroke();x.fillStyle=GM;x.fillRect(bx-u*.6,by-u*.6,u*1.2,u*1.2);
 if(a.dist>0){const lf=a.loc/2.5,gf=(a.gs-GS)/.7,lx=bx-clamp(lf,-1,1)*h2*.9,gy=by+clamp(gf,-1,1)*h2*.9;x.lineWidth=u*.6;
  x.strokeStyle=Math.abs(lf)>=1?'#ffb23a':G;x.beginPath();x.moveTo(lx,by-h2+u*.8);x.lineTo(lx,by+h2-u*.8);x.stroke();
  x.strokeStyle=Math.abs(gf)>=1?'#ffb23a':G;x.beginPath();x.moveTo(bx-h2+u*.8,gy);x.lineTo(bx+h2-u*.8,gy);x.stroke()}
 // abajo: cuatro columnas; ALT y VS llevan debajo lo que pide la senda (CMD)
 const tas=ST['TAS, km/h']/3.6,tgt=ALT(a.elev+Math.max(a.dist,0)*Math.tan(rad(GS))),cur=ALT(ST['H, m']),vso=VY(-tas*Math.tan(rad(GS))),vs=VY(ST['Vy, m/s']),ias=SPD(ST['IAS, km/h']);
 const fv=v=>(v.v<0?'−':'')+(S.imp?fmt(Math.abs(v.v)):Math.abs(v.v).toFixed(1)),gr=ST['gear, %'];
 const cols=[['ALT '+cur.u,fmt(cur.v),'CMD '+fmt(tgt.v)],['VS '+vs.u,fv(vs),'CMD '+fv(vso)],['IAS '+ias.u,fmt(ias.v),''],['GEAR',gr>95?'DOWN':gr<5?'UP':Math.round(gr)+'%','FLAP '+Math.round(ST['flaps, %'])+'%']];
 const CX=[4,31,58,77];cols.forEach(([l,v,s],i)=>{const X=u*CX[i];T(x,l,X,u*67.5,u*FL,'left',GM);TB(x,v,X,u*73,u*4.4,'left');if(s)T(x,s,X,u*78.5,u*3,'left',i<2?G:GM)});
 const el=ALT(a.elev);T(x,a.known?`RWY ELEV ${fmt(el.v)} ${el.u}${lng(' (GUARDADA)',' (SAVED)')}`:lng('RWY ELEV ? (SE ASUME 0)','RWY ELEV ? (ASSUMING 0)'),u*4,u*85.5,u*FN,'left',GM);T(x,`GS ${GS.toFixed(1)}°`,W-u*4,u*85.5,u*FN,'right',GM);
}
