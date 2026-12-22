// Estimación de la actitud (alabeo). Sin DOM: la prueban tests/test_actitud.mjs con grabaciones reales.
// Alabeo (probado con una grabación en partida, 19 dic 2026, F-35A):
// "Wx, deg/s" es la velocidad de ALABEO (sigue al alerón: +100 % → +221 °/s; positivo = a la derecha).
// Se integra Wx paquete a paquete (como un giróscopo, admite tonel completo e invertido) y, cuando no se
// está alabeando, se corrige despacio hacia la referencia de viraje coordinado: tan(alabeo)=V·ψ'/g, con
// ψ' = variación del rumbo del mapa; el signo de Ny distingue derecho de invertido.
// En vuelo recto el resultado queda en 0 ± 2°; en un viraje de 10 G da ~85°.
const ATT={t:null,mt:null,hdg:null,yr:0,bank:0,wx:0,rx:0,mrx:0,real:false,p0:0,pe0:0,rt:0};
// Horizonte real: muchos aviones publican aviahorizon_roll/_pitch en /indicators (el F-35A no). Comprobado con el
// P-51D y el Su-25TM (19 dic 2026, muestras/indicators_p-51d-20-na_2026-12-19.jsonl): rango −180..180 (sirve invertido),
// pero con el signo al revés que el panel: roll positivo = alabeo a la IZQUIERDA, pitch positivo = morro ABAJO.
// Llega 10 veces por segundo: cada lectura fija el alabeo y entre lecturas se sigue integrando Wx (50 Hz), así va
// fluido y exacto. El cabeceo = última lectura + lo que cambió desde entonces la estimación (trayectoria + AoA).
const pitchEst=(st,bank)=>{const v=Math.max((+st['TAS, km/h']||0)/3.6,1);return Math.asin(clamp((+st['Vy, m/s']||0)/v,-1,1))*180/Math.PI+(+st['AoA, deg']||0)*Math.cos(rad(bank))};
function attInd(ind,st){
 const r=ind&&ind.valid!==false?ind.aviahorizon_roll:null,p=ind?ind.aviahorizon_pitch:null;
 // algunos aviones lo publican pero en 0 fijo (Su-30SM, P-39 en las grabaciones): solo se cree si alguna vez se movió
 if(typeof r!=='number'||typeof p!=='number'){ATT.real=false;return}
 if(Math.abs(r)>.5||Math.abs(p)>.5)ATT.moved=ind.type||true;
 if(ATT.moved!==(ind.type||true)){ATT.real=false;return}
 ATT.real=true;ATT.bank=rel(-r);ATT.p0=-p;ATT.pe0=st?pitchEst(st,ATT.bank):0;ATT.rt=performance.now();
}
// Cada paquete de /state (~50 por segundo): integra Wx y corrige hacia la referencia de viraje.
function attState(st,t){
 if(!st)return;
 if(ATT.t==null||!(t>ATT.t)||t-ATT.t>.5){ATT.t=t;return}
 const dt=t-ATT.t;ATT.t=t;
 const wx=+st['Wx, deg/s']||0,ny=+st.Ny||1,v=Math.max((+st['TAS, km/h']||0)/3.6,1);
 const b=rel(ATT.bank+wx*dt),hz=v*rad(ATT.yr)/9.81;
 const ref=Math.atan2(hz,(Math.abs(ny)>.2?Math.sign(ny):1)*(Math.abs(ny)>Math.abs(hz)?Math.sqrt(ny*ny-hz*hz):1))*180/Math.PI;
 ATT.bank=ATT.real?b:rel(b+rel(ref-b)*(1-Math.exp(-dt/(Math.abs(wx)<15?1:6))));ATT.wx=wx;ATT.rx=performance.now();
}
// Cada paquete completo (~10 por segundo): velocidad de viraje con el rumbo del mapa.
function attMap(objs,t){
 const me=(objs||[]).find(o=>o&&o.icon==='Player'),hdg=me&&(me.dx||me.dy)?dirToHdg(me.dx,me.dy):null;
 if(ATT.mt!=null&&t>ATT.mt&&t-ATT.mt<1&&hdg!=null&&ATT.hdg!=null)ATT.yr=ATT.yr*.6+.4*rel(hdg-ATT.hdg)/(t-ATT.mt);
 else if(hdg==null)ATT.yr*=.6;
 ATT.mt=t;ATT.hdg=hdg;ATT.mrx=performance.now();
}
