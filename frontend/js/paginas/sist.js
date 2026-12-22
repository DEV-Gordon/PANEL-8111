// Página FCS (MFD derecho): silueta del avión vista desde arriba con las superficies de control dibujadas en su sitio,
// como la página FCS del F/A-18. Vista en planta: no se ve si una superficie sube o baja, por eso la franja detrás
// del borde de salida crece con el % de deflexión y el número lleva el signo. Arriba, a los lados del morro, G, AOA, AOS y ROLL RATE;
// abajo, barras centradas de AIL, ELEV y RUD (izquierda/derecha del centro = signo).
function drawSys(x,W,H,u){
 const ail=ST['aileron, %'],elv=ST['elevator, %'],rud=ST['rudder, %'],flp=ST['flaps, %'],ab=ST['airbrake, %'],gr=ST['gear, %'];
 hdr(x,W,u,'FCS','');
 // silueta: unidades k desde el centro (cx,cy), morro arriba
 const k=u*1.15,cx=W/2,cy=u*46.5,p=(a,b)=>[cx+a*k,cy+b*k];
 const poly=pts=>{x.beginPath();pts.forEach(([a,b],i)=>{const[X,Y]=p(a,b);i?x.lineTo(X,Y):x.moveTo(X,Y)});x.closePath()};
 // silueta genérica en contorno: fuselaje, ala en flecha, estabilizadores, cabina, tomas de aire, tobera y una deriva en el eje
 x.strokeStyle=GM;x.lineWidth=1.3;x.lineJoin='round';
 poly([[0,-31],[2.4,-25],[3.6,-16],[3.8,-4],[3.8,22],[3,28],[-3,28],[-3.8,22],[-3.8,-4],[-3.6,-16],[-2.4,-25]]);x.stroke();
 for(const s of[-1,1]){poly([[3.8*s,-4],[26*s,7.5],[26*s,10.2],[3.8*s,12]]);x.stroke();poly([[3.8*s,18],[14*s,24],[14*s,26.5],[3.8*s,26.5]]);x.stroke()}
 // cabina con marco
 {const[X,Y]=p(0,-18);x.beginPath();x.ellipse(X,Y,k*1.4,k*3.6,0,0,7);x.stroke();x.strokeStyle=GD;x.beginPath();x.moveTo(X-k*1.3,Y+k*.6);x.lineTo(X+k*1.3,Y+k*.6);x.stroke()}
 x.strokeStyle=GD;x.lineWidth=1.1;
 // tomas de aire a los lados y tobera
 for(const s of[-1,1]){poly([[3.8*s,-12],[5*s,-11],[5*s,-5],[3.8*s,-4.5]]);x.stroke()}
 {const[X,Y]=p(0,28);x.beginPath();x.moveTo(X-k*2.2,Y);x.lineTo(X-k*1.8,Y+k*1.6);x.lineTo(X+k*1.8,Y+k*1.6);x.lineTo(X+k*2.2,Y);x.stroke()}
 // líneas de bisagra de las superficies (ala y estabilizadores) y flap de borde de ataque
 for(const s of[-1,1]){x.beginPath();let[X,Y]=p(5*s,10.6);x.moveTo(X,Y);[X,Y]=p(25.5*s,8.8);x.lineTo(X,Y);x.stroke();
  x.beginPath();[X,Y]=p(6*s,-1.6);x.moveTo(X,Y);[X,Y]=p(25*s,8.2);x.lineTo(X,Y);x.stroke();
  x.beginPath();[X,Y]=p(16*s,8.8);x.moveTo(X,Y);[X,Y]=p(16*s,10.9);x.lineTo(X,Y);x.stroke()}
 x.strokeStyle=GM;x.lineWidth=1.3;
 // superficie de borde de salida: contorno fijo + franja que crece hacia atrás con |%|, verde si se mueve
 const te=(a0,a1,b0,b1,v,on)=>{const d=clamp(Math.abs(v)/100,0,1)*3.2;x.fillStyle=on?G:GD;x.globalAlpha=on?.9:.6;poly([[a0,b0],[a1,b1],[a1,b1+.5+d],[a0,b0+.5+d]]);x.fill();x.globalAlpha=1;x.strokeStyle=GM;x.lineWidth=1.3};
 // alerones (externos): + = alabeo a la derecha → derecho sube, izquierdo baja (mismo tamaño, se ve en el número)
 te(-25.5,-16,9.9,10.8,ail,Math.abs(ail)>2);te(16,25.5,10.8,9.9,ail,Math.abs(ail)>2);
 // flaps (internos)
 te(-15,-5,11,11.9,flp,flp>2);te(5,15,11.9,11,flp,flp>2);
 // elevador / estabilizadores
 te(-13.5,-4.5,26.5,26.5,elv,Math.abs(elv)>2);te(4.5,13.5,26.5,26.5,elv,Math.abs(elv)>2);
 // timón: deriva en el eje, gira con el %
 {const[X,Y]=p(0,18),ra=rad(clamp(rud,-100,100)*.3);x.strokeStyle=Math.abs(rud)>2?G:GM;x.lineWidth=u*.6;x.beginPath();x.moveTo(X,Y);x.lineTo(X,Y+k*7);x.stroke();
  x.save();x.translate(X,Y+k*7);x.rotate(-ra);x.beginPath();x.moveTo(0,0);x.lineTo(0,k*4);x.stroke();x.restore()}
 // aerofrenos: dos paneles a los lados del fuselaje trasero, articulados adelante; se abren hacia afuera con el % (hasta 45°)
 {const on=ab>2,th=rad(clamp(ab,0,100)*.45);x.strokeStyle=on?G:GM;x.lineWidth=on?u*.6:u*.4;x.lineCap='round';
  for(const s of[-1,1]){const[X,Y]=p(3.8*s,13.5);x.beginPath();x.moveTo(X,Y);x.lineTo(X+s*Math.sin(th)*k*4,Y+Math.cos(th)*k*4);x.stroke()}x.lineCap='butt'}
 // tren: tres ruedas; llenas = abajo, huecas = arriba, ámbar = en tránsito
 {const col=gr>95?G:gr<5?GM:'#ffb23a';for(const[a,b]of[[0,-25],[-6.5,7],[6.5,7]]){const[X,Y]=p(a,b);x.strokeStyle=x.fillStyle=col;x.lineWidth=1.4;x.beginPath();x.arc(X,Y,k*1.1,0,7);gr>95?x.fill():x.stroke()}}
 // rótulos junto a cada superficie
 const sg=v=>(v>0?'+':v<0?'−':'')+Math.abs(Math.round(v));
 const lab=(t,v,a,b,al,on)=>{const[X,Y]=p(a,b);T(x,t,X,Y,u*FN,al,GM);TB(x,v,X,Y+u*2.9,u*FL,al,on?G:GM)};
 lab('AIL',sg(ail)+'%',-27,15,'left',Math.abs(ail)>2);
 lab('FLAP',Math.round(flp)+'%',-13,15.5,'center',flp>2);
 lab('ELEV',sg(elv)+'%',-14,29.5,'left',Math.abs(elv)>2);
 lab('RUD',sg(rud)+'%',4.5,29.5,'left',Math.abs(rud)>2);
 lab('SPD BRK',Math.round(ab)+'%',13,15.5,'center',ab>2);
 lab('GEAR',gr>95?'DOWN':gr<5?'UP':Math.round(gr)+'%',4.5,-20,'left',gr>5);
 // datos en las esquinas de arriba, a los lados del morro: G y AOA a la izq., AOS y ROLL RATE a la der.
 [['G',ST.Ny.toFixed(2),0],['AOA',ST['AoA, deg'].toFixed(1)+'°',0],['AOS',ST['AoS, deg'].toFixed(1)+'°',1],['ROLL RATE',(Math.round(ST['Wx, deg/s'])+0)+'°/s',1]].forEach(([l,v,r],i)=>{
  const X=r?W-u*4:u*4,al=r?'right':'left',y=u*14+(i%2)*u*10;T(x,l,X,y,u*FL,al,GM);TB(x,v,X,y+u*3.6,u*3.6,al)});
 // barras centradas: posición de los mandos
 const bw=(W-u*12)/3;[['AIL',ail],['ELEV',elv],['RUD',rud]].forEach(([l,v],i)=>cbar(x,u*4+i*(bw+u*2),u*90,bw,v,l,u));
}
