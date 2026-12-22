// Modo DEMO: datos simulados cuando no hay backend.
function sim(dt,t){
 if(t>S.tT){S.tT=t+4+Math.random()*5;S.turnT=(Math.random()*2-1)*3}
 if(Math.hypot(S.x-.5,S.y-.5)>.3)S.turnT=Math.sign(rel(brg(S.x,S.y,.5,.5)-S.hdg))*3;
 S.turn+=(S.turnT-S.turn)*Math.min(1,dt*.8);
 S.hdg=wrap(S.hdg+S.turn*dt);
 const spd=S.ias*(1+S.alt/60000)/3600/NM;
 S.x+=Math.sin(rad(S.hdg))*spd*dt;S.y-=Math.cos(rad(S.hdg))*spd*dt;
 if(t>S.tV){S.tV=t+5+Math.random()*6;S.vsT=(Math.random()*2-1)*1800}
 if(S.alt<9000)S.vsT=1500;if(S.alt>28000)S.vsT=-1500;
 S.vs+=(S.vsT-S.vs)*Math.min(1,dt*.5);S.alt+=S.vs*dt/60;
 const w=rad(Math.abs(S.turn)),v=S.ias*.514;S.g=Math.hypot(1,v*w/9.81);S.bank=Math.sign(S.turn)*Math.atan(v*w/9.81)*180/Math.PI;
 S.aoa=2.5+S.g*1.8+(S.gear?1.2:0)+S.flaps*.6;
 S.thr+=((S.ab?58:86)-S.thr)*dt*.5;
 const iasT=(S.ab?380:490)-S.vs*.012-(S.gear?70:0)-S.flaps*15;
 S.ias+=(iasT-S.ias)*dt*.2+(Math.random()-.5)*.5;
 S.rpm+=((3000+S.thr*105)-S.rpm)*dt*.7+(Math.random()-.5)*8;
 S.oil+=((70+S.thr*.45)-S.oil)*dt*.2;
 S.thrust=S.thr/100*12400*(1-S.alt/150000);S.eff=97.2+Math.random()*.5;
 S.ail+=(clamp((S.turnT-S.turn)*25,-60,60)-S.ail)*dt*2;S.elv+=(clamp((S.g-1)*14+(S.vsT-S.vs)/200,-40,60)-S.elv)*dt*2;S.rud=(Math.random()-.5)*3;S.aos=S.rud*.1;
 S.burn=.55+S.thr/100*1.15;S.fuel=Math.max(0,S.fuel-dt*S.burn);
 // Lo que daría /state. En el panel real: ST = JSON que tu backend lee de http://<ip-del-pc>:8111/state cada ~100 ms.
 const tas=S.ias*(1+S.alt/60000)*1.852;
 ST={'aileron, %':S.ail,'elevator, %':S.elv,'rudder, %':S.rud,'flaps, %':[0,20,50,100][S.flaps],'gear, %':S.gear?100:0,'airbrake, %':S.ab?100:0,
  'H, m':S.alt*.3048,'TAS, km/h':tas,'IAS, km/h':S.ias*1.852,'M':tas/1225*(1+S.alt/120000),'AoA, deg':S.aoa,'AoS, deg':S.aos,'Ny':S.g,'Vy, m/s':S.vs*.00508,'Wx, deg/s':S.turn,
  'Mfuel, kg':S.fuel,'Mfuel0, kg':S.fuel0,'throttle 1, %':S.thr,'RPM 1':S.rpm,'oil temp 1, C':S.oil,'thrust 1, kgs':S.thrust,'efficiency 1, %':S.eff};
 for(const o of O){
  if(!o.a)continue;
  if(Math.hypot(o.x-.5,o.y-.5)>.42){const b=brg(o.x,o.y,.5,.5);if(Math.abs(rel(b-o.h))>60)o.h=wrap(b+(Math.random()-.5)*40)}
  o.x+=Math.sin(rad(o.h))*o.v*dt;o.y-=Math.cos(rad(o.h))*o.v*dt;
 }
}
