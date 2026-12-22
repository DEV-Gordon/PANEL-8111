// Piezas comunes de las páginas: cajas, barras y unidades.
function box(x,lab,val,unit,X,Y,w,u,big){
 const fs=u*3;x.strokeStyle=GM;x.lineWidth=1.2;x.strokeRect(X,Y,w,u*(big?13:10));
 T(x,lab,X+u*1.2,Y+u*2.6,u*FL,'left',GM);
 TB(x,val,X+w-u*1.4,Y+u*(big?8.3:6.4),u*(big?6.8:5),'right');
 if(unit)T(x,unit,X+u*1.2,Y+u*(big?10.3:7.6),fs*.8,'left',GM);
}
function bar(x,X,Y,w,h,f,lab,val,u){
 x.strokeStyle=GM;x.lineWidth=1.2;x.strokeRect(X,Y,w,h);x.fillStyle=G;x.globalAlpha=.85;x.fillRect(X+2,Y+2,(w-4)*clamp(f,0,1),h-4);x.globalAlpha=1;
 T(x,lab,X,Y-u*2,u*2.6,'left',GM);T(x,val,X+w,Y-u*2,u*2.6,'right');
}
// Cabecera común de las páginas de texto (ENG, FUEL, FCS, WYPT, ILS, RDR): nombre de la página arriba a la izquierda,
// dato clave arriba a la derecha y, debajo, una línea chica a cada lado. SA, HSI y ADI son gráficas y no la llevan.
function hdr(x,W,u,title,right,sub,subR,cR,cS,cSR){
 TB(x,title,u*4,u*4.5,u*3,'left');
 if(right)TB(x,right,W-u*4,u*4.5,u*3,'right',cR||G);
 if(sub)T(x,sub,u*4,u*8.2,u*FN,'left',cS||GM);
 if(subR)T(x,subR,W-u*4,u*8.2,u*FN,'right',cSR||GM);
}
// Unidades. El 8111 entrega métrico (km/h, m, m/s, kg); aquí se convierte si eliges imperial.
const SPD=k=>S.imp?{v:k/1.852,u:'KT'}:{v:k,u:'KM/H'};
const ALT=m=>S.imp?{v:m/.3048,u:'FT'}:{v:m,u:'M'};
const VY=ms=>S.imp?{v:ms*196.85,u:'FT/MIN'}:{v:ms,u:'M/S'};
const KG=k=>S.imp?{v:k*2.2046,u:'LB'}:{v:k,u:'KG'};
const DST=nm=>S.imp?{v:nm,u:'NM'}:{v:nm*1.852,u:'KM'};
// tiempo en ruta m:ss; parado o sin velocidad (Infinity/NaN) muestra --:--
const eteTxt=s=>Number.isFinite(s)&&s>=0&&s<360000?Math.floor(s/60)+':'+String(Math.round(s%60)).padStart(2,'0'):'--:--';
const navName=o=>o.mk?'MK '+o.n:o.obj?'TGT':o.poi?'POI':o.rsp?(o.f?'FRD RSP':'HOS RSP'):o.f?'FRD AF':'HOS AF';
// número de punto (orden de ◀ WYPT / WYPT ▶) y texto "WYPT 3 FRD AF"
const wyptNo=o=>BASES().indexOf(O.indexOf(o))+1;
const wyptTxt=o=>`WYPT ${wyptNo(o)} ${navName(o)}`;
// origen del rumbo: brújula del avión (MAG) o dirección en el mapa (MAP)
const hdgNote=(x,cx,y,u)=>T(x,S.hdgSrc==='MAG'?'HDG·MAG':'HDG·MAP',cx-u*5.8,y,u*FN,'right',GM);
function cbar(x,X,Y,w,val,lab,u){
 const h=u*2.4;x.strokeStyle=GM;x.lineWidth=1.1;x.strokeRect(X,Y,w,h);
 x.fillStyle=G;x.globalAlpha=.85;const f=clamp(val/100,-1,1)*(w/2-2);x.fillRect(f<0?X+w/2+f:X+w/2,Y+2,Math.abs(f),h-4);x.globalAlpha=1;
 x.beginPath();x.moveTo(X+w/2,Y-u*.6);x.lineTo(X+w/2,Y+h+u*.6);x.stroke();
 T(x,lab,X,Y-u*1.8,u*FN,'left',GM);T(x,Math.round(val)+'%',X+w,Y-u*1.8,u*FN,'right');
}
