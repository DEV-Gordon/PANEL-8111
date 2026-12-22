// Lienzos de las pantallas, texto, leyendas de los OSB y símbolos del mapa.
// Fondo de mapa de EJEMPLO, dibujado por código. En el panel real aquí va la imagen
// que entrega el 8111 (la ruta de la imagen del mapa, p. ej. /map.img), que cambia en cada partida:
//   const MAPIMG=new Image(); MAPIMG.src='/map.img';  // servida por tu backend en la red local
let MAPIMG=(()=>{
 const n=256,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),im=g.createImageData(n,n);
 const hs=(x,y)=>{const v=Math.sin(x*127.1+y*311.7)*43758.5453;return v-Math.floor(v)};
 const vn=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,s=t=>t*t*(3-2*t),a=hs(xi,yi),b=hs(xi+1,yi),c2=hs(xi,yi+1),d=hs(xi+1,yi+1),u=s(xf),v=s(yf);return a+(b-a)*u+(c2-a)*v+(a-b-c2+d)*u*v};
 const C=[[.44,[122,170,206]],[.5,[163,201,226]],[.53,[226,222,186]],[.62,[221,214,150]],[.72,[205,184,112]],[.82,[180,150,92]],[1,[156,128,84]]];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  let h=0,a=.5,f=4/n;for(let o=0;o<5;o++){h+=vn(x*f,y*f)*a;a/=2;f*=2}
  h=h*1.05+(x/n)*.18-.08;
  const col=C.find(e=>h<e[0])[1],k=(y*n+x)*4,sh=(h*90%1)<.06&&h>.53?.9:1;
  im.data[k]=col[0]*sh;im.data[k+1]=col[1]*sh;im.data[k+2]=col[2]*sh;im.data[k+3]=255}
 g.putImageData(im,0,0);
 g.strokeStyle='rgba(60,90,130,.45)';g.lineWidth=1;for(let i=1;i<8;i++){g.beginPath();g.moveTo(i*n/8,0);g.lineTo(i*n/8,n);g.moveTo(0,i*n/8);g.lineTo(n,i*n/8);g.stroke()}
 g.strokeStyle='rgba(150,60,50,.55)';g.lineWidth=1.4;g.beginPath();g.moveTo(n*.12,n*.8);g.bezierCurveTo(n*.35,n*.6,n*.5,n*.7,n*.62,n*.46);g.lineTo(n*.85,n*.2);g.stroke();
 return c})();
// Copia del mapa con los bordes desvanecidos (MAP_FEATHER del lado): al girar (HSI, SA en TUP) el borde de la imagen se pierde
// suave en el fondo en vez de verse como una línea recta. Se rehace solo cuando cambia la imagen.
const MAP_FEATHER=.07;let MAPSOFT={src:null,c:null};
function mapSoft(){const im=MAPIMG;if(!im||!im.width)return im;if(MAPSOFT.src===im&&MAPSOFT.w===im.width)return MAPSOFT.c;
 const w=im.width,h=im.height,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(im,0,0);
 g.globalCompositeOperation='destination-out';const fw=w*MAP_FEATHER,fh=h*MAP_FEATHER;
 for(const[x0,y0,x1,y1,rx,ry,rw,rh]of[[0,0,fw,0,0,0,fw,h],[w,0,w-fw,0,w-fw,0,fw,h],[0,0,0,fh,0,0,w,fh],[0,h,0,h-fh,0,h-fh,w,fh]]){
  const gr=g.createLinearGradient(x0,y0,x1,y1);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(rx,ry,rw,rh)}
 MAPSOFT={src:im,w,c};return c}
const scr={};
for(const id of['L','R']){
 const c=$('#'+id+' canvas'),x=c.getContext('2d');scr[id]={c,x,W:0,H:0};
 const ro=new ResizeObserver(()=>{const d=devicePixelRatio||1;c.width=Math.round(c.clientWidth*d);c.height=Math.round(c.clientHeight*d);scr[id].W=c.clientWidth;scr[id].H=c.clientHeight;x.setTransform(d,0,0,d,0,0)});
 ro.observe(c);
}
function T(x,s,X,Y,sz,al='center',col=G,bl='middle'){x.font=`${sz}px ${FONT}`;x.fillStyle=col===GM?GT:col;x.textAlign=al;x.textBaseline=bl;x.fillText(s,X,Y)}
function TB(x,s,X,Y,sz,al='center',col=G){x.font=`700 ${sz}px ${FONT}`;x.fillStyle=col===GM?GT:col;x.textAlign=al;x.textBaseline='middle';x.fillText(s,X,Y)}

// Leyenda de cada OSB escrita en el propio botón (no en la pantalla); el activo lleva barra verde.
function renderOSB(){
 for(const k in PEND)if(performance.now()-PEND[k].t>1500){FLASH[PEND[k].bk]={ok:false,t:performance.now()};logLine(PEND[k].name+lng('  → sin respuesta del backend','  → no answer from the backend'));delete PEND[k]}
 for(const id of['L','R']){const d=defs(id);
  for(const b of document.querySelectorAll('#'+id+' .osb')){
   const e=d[b.dataset.s][+b.dataset.i],t=e?(typeof e.lab==='function'?e.lab():e.lab):'';
   if(b.dataset.t!==t){b.dataset.t=t;b.innerHTML=t?'<span'+(t.split('\n').some(l=>l.length>4)&&/left|right/.test(b.dataset.s)?' class="long"':'')+'>'+t.replace('\n','<br>')+'</span>':'';b.setAttribute('aria-label',e?e.name:'');b.disabled=!e}
   b.classList.toggle('on',!!(e&&e.on&&e.on()));b.classList.toggle('nokey',!!(e&&e.key&&!keyOk(e.key)));b.classList.toggle('gk',!!(e&&e.key));
   const fk=id+b.dataset.s+b.dataset.i,fl=FLASH[fk],nw=performance.now();
   b.classList.toggle('ok',!!(fl&&fl.ok&&nw-fl.t<900));b.classList.toggle('bad',!!(fl&&!fl.ok&&nw-fl.t<1500));
   b.classList.toggle('arm',!!(ARM&&ARM.k===id+b.dataset.s+b.dataset.i&&performance.now()<ARM.t))}}
}
const BLUE='#4aa8ff',RED='#ff4a3a',SQ='#39d921';
const ocol=o=>o.sq?SQ:o.f?BLUE:RED; // escuadrón verde, aliado azul, enemigo rojo
function sym(x,o,px,py,u,hdgRef){
 x.strokeStyle=x.fillStyle=ocol(o);x.lineWidth=1.4;
 if(o.a){const s=u*1.5;x.save();x.translate(px,py);x.rotate(rad(o.h-hdgRef));x.beginPath();x.moveTo(0,-s);x.lineTo(s*.8,s*.8);x.lineTo(0,s*.35);x.lineTo(-s*.8,s*.8);x.closePath();o.f?x.stroke():x.fill();x.restore()}
 else if(o.g){const s=u*1;o.f?x.strokeRect(px-s/2,py-s/2,s,s):x.fillRect(px-s/2,py-s/2,s,s)}
 else if(o.b){const s=u*3;x.save();x.translate(px,py);x.rotate(rad(o.h));x.lineWidth=u*.7;x.beginPath();x.moveTo(0,-s);x.lineTo(0,s);x.stroke();x.lineWidth=1.2;x.beginPath();x.arc(0,0,u*1.6,0,7);o.f?x.stroke():(x.globalAlpha=.35,x.fill());x.restore()}
 else if(o.mk){const s=u*1.6;x.strokeStyle=x.fillStyle=G;x.lineWidth=2;x.beginPath();x.moveTo(px-s,py-s);x.lineTo(px+s,py+s);x.moveTo(px+s,py-s);x.lineTo(px-s,py+s);x.stroke();x.font=`700 ${u*2.2}px ${FONT}`;x.textAlign='left';x.textBaseline='middle';x.fillText(String(o.n),px+s*1.2,py-s*1.1)}
 else if(o.poi){const s=u*1.9;x.lineWidth=1.5;x.beginPath();x.moveTo(px,py-s);x.lineTo(px+s,py);x.lineTo(px,py+s);x.lineTo(px-s,py);x.closePath();x.stroke();x.beginPath();x.arc(px,py,u*.45,0,7);x.fill()}
 else if(o.rsp){const s=u*1.5;x.lineWidth=1.3;x.strokeRect(px-s,py-s,s*2,s*2);x.font=`700 ${u*1.9}px ${FONT}`;x.textAlign='center';x.textBaseline='middle';x.fillText(o.kind,px,py+u*.1)}
 else if(o.obj){const s=u*2.2;x.lineWidth=1.3;x.beginPath();x.arc(px,py,s,0,7);o.f?x.stroke():(x.globalAlpha=.6,x.stroke(),x.globalAlpha=1);x.beginPath();x.moveTo(px-s*1.5,py);x.lineTo(px-s*.5,py);x.moveTo(px+s*.5,py);x.lineTo(px+s*1.5,py);x.moveTo(px,py-s*1.5);x.lineTo(px,py-s*.5);x.moveTo(px,py+s*.5);x.lineTo(px,py+s*1.5);x.stroke()}
}
