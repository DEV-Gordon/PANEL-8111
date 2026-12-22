// Página LIST (MFD izquierdo): todos los destinos elegibles (los mismos que ◀ OBJ / OBJ ▶) ordenados por distancia,
// con cuadro de la cuadrícula, rumbo, distancia y tiempo. Tocar una fila la deja como destino (otra vez = sin destino).
// ▲ / ▼ (botones laterales) pasan de página si no caben.
const LIST={rows:[],y0:0,rh:0,per:12,off:0};
function listName(o){
 if(o.mk)return'MK '+o.n;
 if(o.b)return'AF '+rwyNum(o.h)+'/'+rwyNum(o.h+180);
 if(o.poi)return'POI';
 if(o.rsp)return'RSP '+(o.kind==='B'?'BMR':'FTR');
 return'TGT';
}
function drawList(x,W,H,u){
 const fs=u*2.75,tas=(ST['TAS, km/h']||0)/3.6;
 const all=BASES().map(i=>{const o=O[i],nm=Math.hypot((o.x-S.x)*NM,(S.y-o.y)*NM);return{i,o,nm}}).sort((a,b)=>a.nm-b.nm);
 LIST.per=all.length<=8?8:12;LIST.off=clamp(LIST.off,0,Math.max(0,Math.ceil(all.length/LIST.per)-1));
 const rows=all.slice(LIST.off*LIST.per,(LIST.off+1)*LIST.per);
 const cols=[u*4,u*45,u*60,u*79,W-u*4];// tipo | cuadro | rumbo | distancia (dcha.) | tiempo (dcha.)
 hdr(x,W,u,'WYPT',all.length?String(all.length):'',lng('POR DISTANCIA','BY DISTANCE'),all.length>LIST.per?`${lng('PÁG','PAGE')} ${LIST.off+1}/${Math.ceil(all.length/LIST.per)}`:'');
 const hy=u*13;[['TYPE','left'],['GRID','left'],['BRG','left'],['DIST','right'],['TTG','right']].forEach(([t,al],k)=>T(x,t,cols[k],hy,u*FN,al,GM));
 x.strokeStyle=GD;x.lineWidth=1;x.beginPath();x.moveTo(u*3,hy+u*2.2);x.lineTo(W-u*3,hy+u*2.2);x.stroke();
 LIST.y0=hy+u*3;LIST.rh=u*(LIST.per===8?9.2:6.6);LIST.rows=rows.map(r=>r.i);
 if(!rows.length){T(x,lng('NO HAY DESTINOS EN EL MAPA','NO WAYPOINTS ON THE MAP'),W/2,H/2,fs);return}
 rows.forEach((r,k)=>{const y=LIST.y0+k*LIST.rh+LIST.rh/2,o=r.o,sel=r.i===S.nav&&!S.navOff,d=DST(r.nm);
  if(sel){x.fillStyle=GD;x.globalAlpha=.55;x.fillRect(u*2.5,y-LIST.rh/2+u*.4,W-u*5,LIST.rh-u*.8);x.globalAlpha=1;x.strokeStyle=G;x.lineWidth=1.2;x.strokeRect(u*2.5,y-LIST.rh/2+u*.4,W-u*5,LIST.rh-u*.8)}
  const col=o.mk?G:ocol(o);
  sym(x,{...o,n:''},cols[0]+u*3,y,u*.8,0);T(x,listName(o),cols[0]+u*7,y,fs,'left',col);
  T(x,gridRef(o.x,o.y).length>3?'—':gridRef(o.x,o.y),cols[1],y,fs,'left',GM);
  T(x,pad(brg(S.x,S.y,o.x,o.y))+'°',cols[2],y,fs,'left');
  T(x,`${d.v.toFixed(d.v<10?1:0)} ${d.u}`,cols[3],y,fs,'right');
  T(x,tas>20?eteTxt(r.nm*1852/tas):'--:--',cols[4],y,fs,'right',GM);
 });
 T(x,lng('TOCA UNA FILA: DESTINO','TAP A ROW: SET WAYPOINT'),W/2,H-u*3.5,u*FN,'center',GM);
}
// toque en la página: fila → destino (la misma fila elegida otra vez quita el destino)
function listTap(e){const r=e.target.getBoundingClientRect(),y=e.clientY-r.top,k=Math.floor((y-LIST.y0)/LIST.rh);
 if(k<0||k>=LIST.rows.length)return;const i=LIST.rows[k];
 if(i===S.nav&&!S.navOff){noNav();return}
 setNav(i);logLine(lng('Navegar a ','Navigate to ')+listName(O[i])+onlyTab())}
