// Página ENG (MFD derecho): corte del motor de lado + historial de 2 minutos.
// Corte (flujo de izquierda a derecha): el compresor se llena según las RPM; la cámara toma el color de la temperatura
// del aceite; la tobera se abre con el empuje; pasado el 100 % de THR (WEP/postcombustión) sale llama; la flecha final
// es el THRUST. RPM y empuje van relativos al máximo visto en esta sesión (el 8111 no da los máximos del avión).
// Marcas APROXIMADAS (no vienen del 8111): THR 100 %; OIL ámbar desde 110 °C y rojo desde 125 °C.
// MAX: G y AOA máximos desde el último MAX RST (botón lateral derecho). Lo que el avión manda siempre en 0 no se dibuja.
const ENGSEEN={},ENGMAX={rpm:1,thrust:1};
const MAXV={g:0,gmin:1,aoa:0};
// historial: una muestra por segundo (combustible para FUEL; RPM, aceite y empuje para ENG), 10 min
const HIST=[];let HIST_T=0;
function trackMax(){if(!LIVE.on&&LIVE.tried)return;const g=ST.Ny,a=ST['AoA, deg'];if(typeof g!=='number')return;
 if(g>MAXV.g)MAXV.g=g;if(g<MAXV.gmin)MAXV.gmin=g;if(typeof a==='number'&&a>MAXV.aoa)MAXV.aoa=a;
 const now=performance.now()/1000;if(now-HIST_T<1)return;HIST_T=now;
 const f=ST['Mfuel, kg'],p=HIST[HIST.length-1];
 if(p&&(f>p.f+50||now-p.t>30))HIST.length=0; // repostó / reapareció, o hubo un corte largo: empieza de nuevo
 HIST.push({t:now,f,rpm:ST['RPM 1']||0,oil:ST['oil temp 1, C']||0,th:ST['thrust 1, kgs']||0});if(HIST.length>600)HIST.shift()}
const maxReset=()=>{MAXV.g=0;MAXV.gmin=1;MAXV.aoa=0;logLine(lng('máximos de G y AOA a cero','G and AOA maximums reset'))};
const oilCol=c=>c>=125?RED:c>=110?'#ffb23a':G;
// línea de historial: los últimos `secs` segundos de la clave k en una caja
function spark(x,X,Y,w,h,k,lab,val,col,u,secs,lines){
 x.strokeStyle=GD;x.lineWidth=1;x.strokeRect(X,Y,w,h);
 T(x,lab,X+u*1,Y+u*1.9,u*FN,'left',GM);TB(x,val,X+w-u*1,Y+u*1.9,u*FL,'right',col);
 const now=performance.now()/1000,pts=HIST.filter(s=>now-s.t<=secs);if(pts.length<2)return;
 let lo=Math.min(...pts.map(s=>s[k])),hi=Math.max(...pts.map(s=>s[k]));lines=(lines||[]).filter(([v])=>v-hi<20); // límites solo si los datos se acercan (si no, aplastan la curva)
 for(const[v]of lines){lo=Math.min(lo,v);hi=Math.max(hi,v)}
 if(hi-lo<1e-6){hi+=1;lo-=1}const pad2=(hi-lo)*.12;lo-=pad2;hi+=pad2;
 const py=v=>Y+h-u*.6-(v-lo)/(hi-lo)*(h-u*4.2),px=t=>X+w-(now-t)/secs*w;
 for(const[v,c]of lines){if(v<lo||v>hi)continue;x.strokeStyle=c;x.setLineDash([u*.5,u*.6]);x.beginPath();x.moveTo(X,py(v));x.lineTo(X+w,py(v));x.stroke();x.setLineDash([])}
 x.strokeStyle=col;x.lineWidth=1.5;x.beginPath();pts.forEach((s,i)=>{const a=px(s.t),b=py(s[k]);i?x.lineTo(a,b):x.moveTo(a,b)});x.stroke();
}
function drawEngine(x,W,H,u){
 const thr=ST['throttle 1, %'],rpm=ST['RPM 1'],oilC=ST['oil temp 1, C'],thk=ST['thrust 1, kgs'],eff=ST['efficiency 1, %'];
 for(const k of['RPM 1','oil temp 1, C','thrust 1, kgs','efficiency 1, %'])if(ST[k])ENGSEEN[k]=1;
 ENGMAX.rpm=Math.max(ENGMAX.rpm,rpm||0);ENGMAX.thrust=Math.max(ENGMAX.thrust,thk||0);
 hdr(x,W,u,'ENG',`THR ${Math.round(thr)}%`,'',`MAX G ${MAXV.g.toFixed(1)} / ${MAXV.gmin.toFixed(1)} · AOA ${MAXV.aoa.toFixed(0)}°`,thr>100?'#ffb23a':G,GM,G);
 const oil=S.imp?oilC*9/5+32:oilC,oilT=Math.round(oil)+(S.imp?'°F':'°C'),th=KG(thk),thT=fmt(th.v)+(S.imp?' LBF':' KGF');
 // ---- corte del motor ----
 const L=u*4,R=W-u*22,cy=u*31,rc=u*8,X=f=>L+(R-L)*f;
 const fr=clamp(rpm/ENGMAX.rpm,0,1),ft=clamp(thk/ENGMAX.thrust,0,1),oc=oilCol(oilC);
 // carcasa: entrada → fan → compresor (se estrecha) → cámara → turbina → tobera (se abre con el empuje). Contornos, sin rellenos.
 const rExit=rc*(.45+.4*ft),top=[[0,rc],[.03,rc*1.05],[.12,rc*1.02],[.38,rc*.84],[.58,rc*.84],[.7,rc*.9],[.86,rc*.9],[1,rExit]];
 x.strokeStyle=GM;x.lineWidth=1.4;x.lineJoin='round';for(const sg of[-1,1]){x.beginPath();top.forEach(([f,r],i)=>{i?x.lineTo(X(f),cy+sg*r):x.moveTo(X(f),cy+sg*r)});x.stroke()}
 // núcleo: cono de entrada, cubo y cono de cola (solo contorno)
 const hub=f=>f<.1?rc*.3*clamp((f-.02)/.08,0,1):f<.38?rc*(.3+.15*(f-.1)/.28):f<.7?rc*.45:rc*.45*(1-clamp((f-.7)/.22,0,1));
 x.strokeStyle=GD;x.lineWidth=1.2;for(const sg of[-1,1]){x.beginPath();for(let f=.02;f<=.92;f+=.01)x.lineTo(X(f),cy+sg*hub(f));x.stroke()}
 const caseR=f=>{for(let i=1;i<top.length;i++)if(f<=top[i][0]){const[f0,r0]=top[i-1],[f1,r1]=top[i];return r0+(r1-r0)*(f-f0)/(f1-f0)}return rExit};
 const blade=(f,on,wid)=>{x.strokeStyle=on?G:GD;x.lineWidth=wid;x.beginPath();for(const sg of[-1,1]){x.moveTo(X(f),cy+sg*(hub(f)+u*.3));x.lineTo(X(f),cy+sg*(caseR(f)-u*.4))}x.stroke()};
 // fan (2 etapas, más gruesas) + compresor (7): se encienden de izquierda a derecha con las RPM
 const nb=9;for(let i=0;i<nb;i++){const f=i<2?.08+i*.03:.17+(i-2)*.03,on=(i+1)/nb<=fr+.001;blade(f,on,i<2?u*.7:u*.45)}
 // cámara de combustión en el conducto: color = temperatura del aceite
 {const x0=X(.41),w=X(.56)-x0,r0=rc*.5,r1=rc*.8;x.fillStyle=oc;x.globalAlpha=.2+.4*clamp(thr/100,0,1);for(const sg of[-1,1])x.fillRect(x0,sg<0?cy-r1:cy+r0,w,r1-r0);x.globalAlpha=1;
  x.strokeStyle=oc;x.lineWidth=1.3;for(const sg of[-1,1])x.strokeRect(x0,sg<0?cy-r1:cy+r0,w,r1-r0)}
 // turbina (3)
 for(let i=0;i<3;i++)blade(.61+i*.03,fr>.05,u*.5);
 // llama de WEP/postcombustión
 if(thr>100.5){const lf=clamp((thr-100)/10,.2,1)*u*12;x.fillStyle='#ffb23a';x.globalAlpha=.75;x.beginPath();x.moveTo(X(1),cy-rExit*.85);x.lineTo(X(1)+lf,cy);x.lineTo(X(1),cy+rExit*.85);x.closePath();x.fill();x.globalAlpha=1}
 // flecha de empuje
 {const a0=X(1)+u*1.5,len=u*14*ft;if(len>u*1){x.strokeStyle=x.fillStyle=G;x.lineWidth=u*.6;x.beginPath();x.moveTo(a0,cy+rc*1.5);x.lineTo(a0+len,cy+rc*1.5);x.stroke();
  x.beginPath();x.moveTo(a0+len+u*1.6,cy+rc*1.5);x.lineTo(a0+len,cy+rc*1.5-u*1.2);x.lineTo(a0+len,cy+rc*1.5+u*1.2);x.closePath();x.fill()}}
 // rótulos
 const lab=(t,v,cx,y,col,al='center')=>{T(x,t,cx,y,u*FN,al,GM);TB(x,v,cx,y+u*2.9,u*FL,al,col)};
 lab('RPM',fmt(rpm),X(.22),cy-rc-u*6,G);
 if(ENGSEEN['oil temp 1, C'])lab('OIL',oilT,X(.48),cy-rc-u*6,oc);
 lab('THRUST',thT,X(1)+u*1.5,cy+rc*1.5+u*2.4,G,'left');
 if(ENGSEEN['efficiency 1, %'])lab('EFF',eff.toFixed(1)+'%',X(.48),cy+rc+u*2.4,G);
 // ---- historial 2 min ----
 const sw=W-u*8,sx=u*4,nh=ENGSEEN['oil temp 1, C']?3:2,sh=(u*38.8-u*1.5*(nh-1))/nh;let sy=u*51.2;
 spark(x,sx,sy,sw,sh,'rpm','RPM · 2 MIN',fmt(rpm),G,u,120);sy+=sh+u*1.5;
 if(ENGSEEN['oil temp 1, C']){spark(x,sx,sy,sw,sh,'oil','OIL · 2 MIN',oilT,oc,u,120,[[110,'#ffb23a'],[125,RED]]);sy+=sh+u*1.5}
 spark(x,sx,sy,sw,sh,'th','THRUST · 2 MIN',thT,G,u,120);
}
