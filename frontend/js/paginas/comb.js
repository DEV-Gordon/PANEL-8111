// Página FUEL (MFD derecho): cajas arriba y gráfico de combustible contra tiempo.
// Gráfico: a la izquierda del "AHORA" los últimos 5 min (HIST, en motor.js); a la derecha la proyección con el consumo
// actual (línea punteada) hasta el cero. Línea ámbar = BINGO; marca del destino = combustible al llegar.
// Los cruces con el BINGO y con el cero llevan el tiempo que falta.
function drawFuel(x,W,H,u){
 const L=u*4,w=W-u*8,fs=u*3,AM='#ffb23a';
 const f=ST['Mfuel, kg'],f0=ST['Mfuel0, kg'],burn=S.burn||0,fk=KG(f),nob=burn<=.01;
 hdr(x,W,u,'FUEL',Math.round(f/f0*100)+'%','',nob?lng('SIN CONSUMO (Mfuel no baja)','NO FUEL FLOW (Mfuel not dropping)'):'',G,GM,nob?AM:GM);
 // cajas: TOTAL | FF | ENDUR
 const cw=(w-u*4)/3,bk=KG(burn*60);
 box(x,'TOTAL',fmt(fk.v),fk.u,L,u*11,cw,u);
 box(x,'FF',nob?'—':fmt(bk.v),bk.u+'/MIN',L+cw+u*2,u*11,cw,u);
 const hm=t=>t>=360000?'—':Math.floor(t/3600)+':'+String(Math.floor(t/60)%60).padStart(2,'0');
 box(x,'ENDUR',nob?'—':hm(f/burn),'H:MM',L+(cw+u*2)*2,u*11,cw,u);
 // destino
 const nb=O[S.nav],tas=(ST['TAS, km/h']||0)/3.6;let ete=null,left=null;
 if(nb){const d=Math.hypot((nb.x-S.x)*NM,(S.y-nb.y)*NM),dd=DST(d);ete=tas>20?d*1852/tas:null;left=ete!=null?f-burn*ete:null;
  const lk=left!=null?KG(Math.max(0,left)):null;
  T(x,`${wyptTxt(nb)}  ${pad(brg(S.x,S.y,nb.x,nb.y))}°  ${dd.v.toFixed(1)} ${dd.u}  ${eteTxt(ete)}`,L,u*25,fs*.85,'left');
  TB(x,left==null?'AT DEST —':left>0?`AT DEST ${fmt(lk.v)} ${lk.u}`:lng('AT DEST: NO ALCANZA','AT DEST: NOT ENOUGH'),W-u*4,u*25,fs*.85,'right',left!=null&&left<=Math.max(BINGO,0)?AM:G)}
 else T(x,lng('SIN DESTINO','NO WAYPOINT'),L,u*25,fs*.85,'left',GM);
 // ---- gráfico ----
 const gx=u*14,gw=W-u*18,gy=u*31,gh=u*52,now=performance.now()/1000,past=300;
 const tZero=nob?null:f/burn,tB=!nob&&BINGO>0&&f>BINGO?(f-BINGO)/burn:null;
 const fut=clamp(Math.max(tZero?Math.min(tZero,3600)*1.08:600,ete?ete*1.2:0,600),600,3600);
 // el pasado ocupa siempre el primer cuarto del ancho; el futuro, el resto (t relativo a ahora, en s)
 const tx=t=>t<0?gx+(t+past)/past*gw*.25:gx+gw*.25+t/fut*gw*.75;
 const top=Math.max(f0||f,f)*1.02||1,ty=v=>gy+gh-clamp(v/top,0,1)*gh;
 x.strokeStyle=GM;x.lineWidth=1.2;x.strokeRect(gx,gy,gw,gh);
 // eje vertical: 0, 50 %, 100 % del inicial
 for(const q of[0,.5,1]){const v=top*q/1.02,yy=ty(v);x.strokeStyle=GD;x.setLineDash([u*.5,u*.8]);x.beginPath();x.moveTo(gx,yy);x.lineTo(gx+gw,yy);x.stroke();x.setLineDash([]);T(x,fmt(KG(v).v),gx-u*1,yy,u*FN,'right',GM)}
 T(x,fk.u,gx-u*1,gy-u*2.2,u*FN,'right',GM);
 // eje de tiempo: marcas cada 5 min
 const nowX=tx(0),stp=fut>1800?10:5;for(let m=-5;m*60<=fut;m+=(m<0?5:stp)){const xx=tx(m*60);if(xx<gx-1)continue;x.strokeStyle=m?GD:GM;x.lineWidth=m?1:1.4;x.beginPath();x.moveTo(xx,gy);x.lineTo(xx,gy+gh);x.stroke();T(x,m?(m>0?'+':'')+m+'′':lng('AHORA','NOW'),Math.min(xx,W-u*7),gy+gh+u*2.2,u*FN,'center',m?GM:G)}
 // BINGO
 if(BINGO>0){const yy=ty(BINGO);x.strokeStyle=AM;x.lineWidth=1.4;x.beginPath();x.moveTo(gx,yy);x.lineTo(gx+gw,yy);x.stroke();T(x,'BINGO',gx+u*1,yy-u*1.6,u*FN,'left',AM)}
 // pasado
 const pts=HIST.filter(s=>now-s.t<=past);
 if(pts.length>1){x.strokeStyle=G;x.lineWidth=2;x.beginPath();pts.forEach((s,i)=>{const a=tx(s.t-now),b=ty(s.f);i?x.lineTo(a,b):x.moveTo(a,b)});x.lineTo(nowX,ty(f));x.stroke()}
 x.fillStyle=G;x.beginPath();x.arc(nowX,ty(f),u*.9,0,7);x.fill();
 // proyección
 if(!nob){const tEnd=Math.min(tZero,fut);x.strokeStyle=G;x.lineWidth=1.5;x.setLineDash([u*1,u*.8]);x.beginPath();x.moveTo(nowX,ty(f));x.lineTo(tx(tEnd),ty(f-burn*tEnd));x.stroke();x.setLineDash([]);
  if(tB!=null&&tB<=fut){const xx=tx(tB),yy=ty(BINGO);x.strokeStyle=AM;x.lineWidth=1.5;x.beginPath();x.arc(xx,yy,u*1.1,0,7);x.stroke();TB(x,'BINGO '+eteTxt(tB),xx,yy-u*3.2,u*FN,'center',AM)}
  if(tZero<=fut){const xx=tx(tZero),yy=ty(0);x.strokeStyle=RED;x.lineWidth=1.5;x.beginPath();x.moveTo(xx-u,yy-u);x.lineTo(xx+u,yy+u);x.moveTo(xx+u,yy-u);x.lineTo(xx-u,yy+u);x.stroke();TB(x,'0 · '+eteTxt(tZero),Math.min(xx,gx+gw-u*6),yy-u*2.6,u*FN,'center',RED)}}
 // destino: vertical en el tiempo de llegada con el combustible que quedaría
 if(ete!=null&&ete<=fut){const xx=tx(ete),yy=ty(Math.max(0,left));x.strokeStyle=BLUE;x.lineWidth=1.2;x.setLineDash([u*.4,u*.6]);x.beginPath();x.moveTo(xx,gy);x.lineTo(xx,gy+gh);x.stroke();x.setLineDash([]);
  x.fillStyle=BLUE;x.beginPath();x.moveTo(xx,yy-u*1.4);x.lineTo(xx+u*1.4,yy);x.lineTo(xx,yy+u*1.4);x.lineTo(xx-u*1.4,yy);x.closePath();x.fill();{const rt=xx<gx+gw-u*9;T(x,'DEST',xx+(rt?u:-u),gy+u*3.2,u*FN,rt?'left':'right',BLUE)}}
 if(pts.length<2&&nob)T(x,lng('JUNTANDO DATOS…','COLLECTING DATA…'),gx+gw/2,gy+gh/2,fs*.8,'center',GM);
 // pie: bingo
 {const bkg=KG(BINGO);T(x,BINGO>0?`BINGO ${fmt(bkg.v)} ${bkg.u}`:'BINGO OFF',W-u*4,u*91,fs*.8,'right',BINGO>0&&f<=BINGO?AM:G)}
}
