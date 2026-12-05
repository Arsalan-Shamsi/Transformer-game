// Local flight schedules, weapon hits and non-graphic aircraft impact effects.
export const AIRLINER_HP=1000;
export const AIRLINER_CRUISE_ALTITUDE=1000;

export function createCivilianFlights(T,{root,layout,aircraft}){
  const group=new T.Group();group.name='Airport flight operations';root.add(group);
  const flights=[],history=[],effects=[],smoke=[],raycaster=new T.Raycaster(),up=new T.Vector3(0,1,0);
  const unit=new T.PlaneGeometry(1,1),sphere=new T.IcosahedronGeometry(1,1),ringGeometry=new T.TorusGeometry(1,.07,5,40);
  const basic=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,toneMapped:false});
  const normalState=new Set(['parked','taxi-out','departure-wait','line-up','takeoff','climb','cruise','descent','holding','approach','landing','taxi-in']);
  const gates=[1960,2100,2240],routes={},g=new T.Vector3(),flightVector=new T.Vector3(),angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
  let time=0,runwayOwner=null,runwayClosedUntil=0,camera=null,surfaceSampler=null,bridgeSurfaces=null;
  const crashRay=new T.Raycaster(),previousMatrix=new T.Matrix4(),previousProbe=new T.Vector3(),nextProbe=new T.Vector3();
  const v=p=>new T.Vector3(...p),wrap=(s,n)=>((s%n)+n)%n;
  function path(points,closed=false){const curve=new T.CatmullRomCurve3(points.map(v),closed,'centripetal');return{curve,length:curve.getLength()};}
  routes.climb=path([[2300,12,1110],[2750,170,1420],[3600,550,1800],[5200,1000,2100]]);
  routes.cruise=path([[5200,1000,2100],[8200,1000,1800],[10900,1000,400],[10200,1000,-1800],[7200,1000,-2200],[4100,1000,-1400],[1600,1000,-800],[1200,1000,600],[2800,1000,1800]],true);
  routes.descent=path([[5200,1000,2100],[3400,700,2700],[1500,390,2200],[600,230,1500],[900,160,1110]]);
  routes.holding=path([[900,160,1110],[1100,220,1400],[800,220,1800],[300,220,1500],[350,200,1110]],true);
  // Straight final, takeoff and rollout keep the wheels centered on the runway.
  const line=(a,b)=>{const curve=new T.LineCurve3(v(a),v(b));return{curve,length:curve.getLength()};};
  routes.lineUp=path([[1860,0,1055],[1860,0,1090],[1880,0,1110]]);
  routes.takeoff=line([1880,0,1110],[2300,0,1110]);
  routes.approach=line([900,160,1110],[1880,0,1110]);
  routes.landing=line([1880,0,1110],[2290,0,1110]);
  for(let i=0;i<3;i++){
    routes['taxiOut'+i]=path([[gates[i],0,948],[gates[i],0,995],[1900,0,1025],[1860,0,1025],[1860,0,1055]]);
    routes['taxiIn'+i]=path([[2290,0,1110],[2290,0,1050],[2240,0,1025],[gates[i],0,1000],[gates[i],0,948]]);
  }
  function note(f,event,extra={}){history.unshift({id:f.id,event,time,...extra});history.splice(160);}
  function setPhase(f,state,route=null,progress=0){f.state=state;f.age=0;f.s=route?Math.max(0,Math.min(1,progress))*route.length:0;f.route=route;f.model.userData.flightState=state;note(f,state);if(route)poseOnRoute(f,route,progress);}
  function visiblePlane(f){return f.model.visible&&!['gone','respawning'].includes(f.state)&&root.visible!==false;}
  function poseOnRoute(f,route,t){
    const p=route.curve.getPointAt(Math.max(0,Math.min(1,t))),d=route.curve.getTangentAt(Math.max(0,Math.min(1,t))).normalize(),yaw=Math.atan2(d.x,d.z),pitch=-Math.atan2(d.y,Math.hypot(d.x,d.z));
    f.model.position.copy(p);f.yaw=yaw;f.pitch=pitch;f.model.rotation.set(pitch,yaw,f.bank||0,'YXZ');
  }
  for(const [i,model]of aircraft.entries()){
    model.name='Eastgate airliner '+String(i+1).padStart(2,'0');model.userData.civilianAircraft=true;
    const healthRoot=new T.Group();healthRoot.name=model.name+' health';group.add(healthRoot);
    const back=new T.Mesh(unit,basic('#152e3d',.9));back.scale.set(11,1,1);healthRoot.add(back);
    const bar=new T.Mesh(unit,basic('#7de0cc'));bar.position.z=.01;bar.scale.set(10,.65,1);healthRoot.add(bar);healthRoot.visible=false;
    const f={id:'airliner-'+(i+1),name:model.name,model,index:i,state:'parked',health:AIRLINER_HP,maxHealth:AIRLINER_HP,age:0,s:0,route:null,speed:0,bank:0,yaw:0,pitch:0,velocity:new T.Vector3(),healthRoot,bar,damagedUntil:0,trailTimer:0,cooldown:0,cycles:0};flights.push(f);
  }
  function sample(x,z){if(surfaceSampler)return surfaceSampler(x,z);return layout.onBridge(x,z)?{kind:'bridge',y:layout.bridgeHeight(x)}:layout.isWater(x,z)?{kind:'water',y:layout.seaLevel}:{kind:'ground',y:layout.height(x,z)};}
  function claim(f){if(runwayOwner&&runwayOwner!==f.id||time<runwayClosedUntil)return false;runwayOwner=f.id;return true;}
  function release(f){if(runwayOwner===f.id)runwayOwner=null;}
  function reset(){
    time=0;runwayOwner=null;runwayClosedUntil=0;history.length=0;
    for(const e of effects){e.root.visible=false;e.age=Infinity;}for(const puff of smoke){puff.mesh.visible=false;puff.age=Infinity;}
    for(const f of flights){f.health=f.maxHealth=AIRLINER_HP;f.model.userData.health=AIRLINER_HP;f.model.userData.maxHealth=AIRLINER_HP;f.model.userData.destroyed=false;f.model.visible=true;f.healthRoot.visible=false;f.speed=0;f.bank=0;f.yaw=0;f.pitch=0;f.age=0;f.cycles=0;f.velocity.set(0,0,0);f.damagedUntil=0;f.model.position.set(gates[f.index],0,948);f.model.rotation.set(0,0,0);setPhase(f,'parked');}
    setPhase(flights[1],'cruise',routes.cruise,.16);flights[1].speed=86;
    setPhase(flights[2],'descent',routes.descent,.62);flights[2].speed=78;
  }
  // Fixed pools keep multiple crashes and repeated flights bounded in memory.
  for(let i=0;i<6;i++){
    const fx=new T.Group();fx.name='Aircraft impact effect';fx.visible=false;group.add(fx);
    const core=new T.Mesh(sphere,basic('#f46d36')),halo=new T.Mesh(sphere,basic('#f2a153',.5));fx.add(core,halo);
    const rings=[0,1].map(()=>{const mesh=new T.Mesh(ringGeometry,basic('#6acbff',.8));mesh.rotation.x=-Math.PI/2;fx.add(mesh);return mesh;});
    const particles=Array.from({length:28},()=>{const mesh=new T.Mesh(sphere,basic('#76d9ff'));fx.add(mesh);return{mesh,velocity:new T.Vector3()};});
    effects.push({root:fx,core,halo,rings,particles,age:Infinity,kind:'water',duration:6});
  }
  for(let i=0;i<72;i++){const mesh=new T.Mesh(sphere,basic('#5d6773',.6));mesh.visible=false;group.add(mesh);smoke.push({mesh,age:Infinity,start:new T.Vector3(),life:5});}
  function impact(f,kind,point){
    release(f);f.state='gone';f.model.userData.flightState='gone';f.model.visible=false;f.healthRoot.visible=false;f.cooldown=90;note(f,kind==='water'?'splash':'explosion',{point:point.toArray()});
    const e=effects.find(e=>!e.root.visible)||effects.reduce((a,b)=>a.age>b.age?a:b);e.age=0;e.kind=kind;e.root.position.copy(point);e.root.visible=true;e.duration=kind==='water'?6:5;
    const watery=kind==='water';e.core.material.color.set(watery?'#63c5ed':'#ff6332');e.halo.material.color.set(watery?'#327fc3':'#ec2f1b');
    for(const r of e.rings)r.material.color.set(watery?'#85e0ff':'#f78234');
    for(const [i,p]of e.particles.entries()){const a=i*2.39996,s=watery?12+(i%7)*3:9+(i%8)*2;p.velocity.set(Math.cos(a)*s,watery?18+(i%8)*4:12+(i%6)*5,Math.sin(a)*s);p.mesh.material.color.set(watery?(i%2?'#77d7f5':'#3487d8'):(i%3?'#ef6930':'#a52e28'));}
    if(!watery&&Math.abs(point.z-layout.airport.runway.z)<40&&Math.abs(point.x-layout.airport.runway.x)<layout.airport.runway.length/2+30)runwayClosedUntil=time+8;
  }
  function bridgeFall(f,point){
    release(f);setPhase(f,'bridge-fall');const side=point.z>=layout.bridge.z?1:-1,candidates=[];
    for(const dx of [0,-80,80,-160,160,-320,320,-600,600,-1000,1000]){const x=Math.max(layout.bridge.minX,Math.min(layout.bridge.maxX,point.x+dx)),z=layout.bridge.z+side*(layout.bridge.width/2+80);if(layout.isWater(x,z))candidates.push(new T.Vector3(x,layout.seaLevel,z));}
    if(!candidates.length)candidates.push(new T.Vector3((layout.bridge.minX+layout.bridge.maxX)/2,layout.seaLevel,layout.bridge.z+side*110));
    candidates.sort((a,b)=>a.distanceToSquared(point)-b.distanceToSquared(point));f.bridgeStart=f.model.position.clone();f.bridgeStart.y=Math.max(f.bridgeStart.y,layout.bridgeHeight(point.x)+10);f.model.position.copy(f.bridgeStart);f.bridgeEnd=candidates[0];f.bridgeDuration=Math.max(3,Math.min(7,f.bridgeStart.distanceTo(f.bridgeEnd)/65));note(f,'bridge-impact',{point:point.toArray()});
  }
  function damage(id,amount){
    const f=flights.find(f=>f.id===id);if(!f||!normalState.has(f.state)||!Number.isFinite(amount)||amount<=0||!visiblePlane(f))return{damage:0,destroyed:false};
    const before=f.health;f.health=Math.max(0,f.health-amount);f.model.userData.health=f.health;f.damagedUntil=time+9;note(f,'damage',{damage:before-f.health});
    if(!f.health){if(runwayOwner===f.id)runwayClosedUntil=Math.max(runwayClosedUntil,time+10);release(f);const velocity=f.velocity.clone();setPhase(f,'crashing');f.velocity.copy(velocity);if(f.velocity.length()<12)f.velocity.set(Math.sin(f.yaw)*18,-8,Math.cos(f.yaw)*18);f.velocity.y=Math.min(-8,f.velocity.y);f.roll=f.model.rotation.z;f.model.userData.destroyed=true;note(f,'disabled');}
    return{damage:before-f.health,destroyed:f.health===0,health:f.health};
  }
  function raycast(origin,direction,range=900){
    if(![...origin,...direction].every(Number.isFinite)||direction.lengthSq()<1e-10||range<=0)return null;
    raycaster.set(origin,direction.clone().normalize());raycaster.near=.15;raycaster.far=range;let result=null;
    for(const f of flights){if(!visiblePlane(f)||raycaster.ray.distanceToPoint(f.model.position)>40||origin.distanceTo(f.model.position)>range+40)continue;f.model.updateWorldMatrix(true,true);const hit=raycaster.intersectObject(f.model,true)[0];if(hit&&(!result||hit.distance<result.distance)){const normal=hit.face?hit.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(hit.object.matrixWorld)):direction.clone().negate();result={...hit,normal,kind:'aircraft',id:f.id,flight:f};}}
    return result;
  }
  function intended(origin,direction,range){let best=null,score=Infinity;const ray=new T.Ray(origin,direction.clone().normalize());for(const f of flights){if(!visiblePlane(f)||!f.health)continue;const center=f.model.position.clone().add(new T.Vector3(0,5,0)),along=center.clone().sub(origin).dot(ray.direction),offset=ray.distanceToPoint(center);if(along<=0||along>range||offset>20+along*.02)continue;const value=offset/along;if(value<score){best=f;score=value;}}return best;}
  const probes=[[0,.25,0],[0,4,24],[0,4,-26],[-17,4,-2],[17,4,-2]];
  function crashStep(f,dt){
    f.model.updateWorldMatrix(true,false);previousMatrix.copy(f.model.matrixWorld);
    f.age+=dt;f.velocity.y=Math.max(-95,f.velocity.y-5*dt);f.velocity.x*=Math.exp(-.025*dt);f.velocity.z*=Math.exp(-.025*dt);f.model.position.addScaledVector(f.velocity,dt);f.pitch+=(-.2-f.pitch)*(1-Math.exp(-dt));f.roll+=.4*dt;f.model.rotation.set(f.pitch,f.yaw,f.roll,'YXZ');f.model.updateWorldMatrix(true,false);
    if(bridgeSurfaces&&f.model.position.x>layout.bridge.minX-40&&f.model.position.x<layout.bridge.maxX+40&&Math.abs(f.model.position.z-layout.bridge.z)<100&&f.model.position.y<195){
      for(const p of probes){previousProbe.fromArray(p).applyMatrix4(previousMatrix);nextProbe.fromArray(p).applyMatrix4(f.model.matrixWorld);flightVector.subVectors(nextProbe,previousProbe);const distance=flightVector.length();if(distance<1e-8)continue;crashRay.set(previousProbe,flightVector.divideScalar(distance));crashRay.near=0;crashRay.far=distance+.02;const hit=crashRay.intersectObject(bridgeSurfaces,true).find(h=>h.point.y>=layout.seaLevel);if(hit){bridgeFall(f,hit.point);return;}}
    }
    for(const p of probes){g.fromArray(p).applyMatrix4(f.model.matrixWorld);const surface=sample(g.x,g.z);if(g.y<=surface.y){const point=new T.Vector3(g.x,surface.y,g.z);if(surface.kind==='bridge')bridgeFall(f,point);else impact(f,surface.kind==='water'?'water':'ground',point);return;}}
    f.trailTimer+=dt;if(f.trailTimer>.16){f.trailTimer=0;const puff=smoke.find(p=>!p.mesh.visible);if(puff){puff.age=0;puff.start.copy(f.model.position).add(new T.Vector3(0,5,0));puff.mesh.visible=true;}}
  }
  function advanceRoute(f,dt,speed,next){
    const oldYaw=f.yaw;f.s=Math.min(f.route.length,f.s+speed*dt);poseOnRoute(f,f.route,f.s/f.route.length);
    const turn=dt>0?angle(oldYaw,f.yaw)/dt:0;f.bank+=(Math.max(-.32,Math.min(.32,-turn*.5))-f.bank)*(1-Math.exp(-dt*2));f.model.rotation.z=f.bank;
    if(f.s>=f.route.length-1e-5)next();
  }
  function flightStep(f,dt){
    if(f.state==='gone'){f.cooldown-=dt;if(f.cooldown<=0){const gate=new T.Vector3(gates[f.index],0,948);if(flights.some(o=>o!==f&&visiblePlane(o)&&o.model.position.distanceTo(gate)<55)){f.cooldown=3;return;}f.health=AIRLINER_HP;f.model.userData.health=AIRLINER_HP;f.model.userData.destroyed=false;f.model.visible=true;f.model.position.copy(gate);f.model.rotation.set(0,0,0);f.bank=f.yaw=f.pitch=0;f.speed=0;setPhase(f,'parked');}return;}
    if(f.state==='crashing'){for(let remaining=dt;remaining>1e-8&&f.state==='crashing';){const step=Math.min(.035,remaining);crashStep(f,step);remaining-=step;}return;}
    if(f.state==='bridge-fall'){f.age+=dt;const t=Math.min(1,f.age/f.bridgeDuration);f.model.position.lerpVectors(f.bridgeStart,f.bridgeEnd,t);f.model.position.y+=Math.sin(t*Math.PI)*14;f.roll+=dt*1.1;f.model.rotation.set(-.25,f.yaw,f.roll,'YXZ');if(t===1)impact(f,'water',f.bridgeEnd.clone());return;}
    f.age+=dt;
    switch(f.state){
      case 'parked':if(f.age>8+f.index*5){f.health=AIRLINER_HP;f.model.userData.health=AIRLINER_HP;setPhase(f,'taxi-out',routes['taxiOut'+f.index]);}break;
      case 'taxi-out':advanceRoute(f,dt,8,()=>setPhase(f,'departure-wait'));break;
      case 'departure-wait':if(claim(f))setPhase(f,'line-up',routes.lineUp);break;
      case 'line-up':advanceRoute(f,dt,7,()=>{f.speed=9;setPhase(f,'takeoff',routes.takeoff);});break;
      case 'takeoff':f.speed=Math.min(76,f.speed+6*dt);advanceRoute(f,dt,f.speed,()=>{release(f);setPhase(f,'climb',routes.climb);});if(f.state==='takeoff'){f.model.position.y=Math.max(0,(f.s-260)/160)*12;f.model.rotation.x=-Math.max(0,(f.s-240)/180)*.07;}break;
      case 'climb':advanceRoute(f,dt,85,()=>setPhase(f,'cruise',routes.cruise));break;
      case 'cruise':advanceRoute(f,dt,86,()=>setPhase(f,'descent',routes.descent));break;
      case 'descent':advanceRoute(f,dt,78,()=>{if(claim(f))setPhase(f,'approach',routes.approach);else setPhase(f,'holding',routes.holding);});break;
      case 'holding':advanceRoute(f,dt,55,()=>{if(claim(f))setPhase(f,'approach',routes.approach);else{f.s=0;poseOnRoute(f,routes.holding,0);}});break;
      case 'approach':advanceRoute(f,dt,57,()=>{f.speed=57;setPhase(f,'landing',routes.landing);});break;
      case 'landing':f.speed=Math.max(9,f.speed-3.8*dt);advanceRoute(f,dt,f.speed,()=>setPhase(f,'taxi-in',routes['taxiIn'+f.index]));break;
      case 'taxi-in':advanceRoute(f,dt,7,()=>{release(f);f.cycles++;setPhase(f,'parked');});break;
    }
  }
  function updateEffects(dt){
    for(const e of effects){if(!e.root.visible)continue;e.age+=dt;if(e.age>=e.duration){e.root.visible=false;continue;}const t=e.age/e.duration,water=e.kind==='water';e.core.visible=e.age<(water?2:1.5);e.core.scale.set(water?8+e.age*9:9+e.age*13,water?12*(1-t):8+e.age*9,water?8+e.age*9:9+e.age*13);e.core.position.y=water?4:8;e.core.material.opacity=Math.max(0,(water?.65:1)*(1-e.age/(water?2:1.5)));e.halo.scale.set(12+e.age*12,water?1:9+e.age*8,12+e.age*12);e.halo.position.y=water?.4:6;e.halo.material.opacity=Math.max(0,.55*(1-t));
      for(const [i,r]of e.rings.entries()){r.scale.setScalar(5+e.age*(water?12:16)+i*8);r.position.y=.25+i*.08;r.material.opacity=Math.max(0,(water?.8:.5)*(1-t));}
      for(const [i,p]of e.particles.entries()){const age=Math.min(e.age,4),gravity=water?8:10;p.mesh.position.copy(p.velocity).multiplyScalar(age);p.mesh.position.y=Math.max(.1,p.mesh.position.y-gravity*age*age);p.mesh.scale.setScalar((water?1.3:1.8)*(1-t));p.mesh.material.opacity=(water?.8:.9)*(1-t);}
    }
    for(const puff of smoke){if(!puff.mesh.visible)continue;puff.age+=dt;if(puff.age>=puff.life){puff.mesh.visible=false;continue;}puff.mesh.position.copy(puff.start).add(new T.Vector3(puff.age*1.5,puff.age*2,0));puff.mesh.scale.setScalar(1.5+puff.age*1.7);puff.mesh.material.opacity=.5*(1-puff.age/puff.life);}
  }
  function update(dt,position){
    if(!Number.isFinite(dt)||dt<0)return;time+=dt;
    for(const f of flights){const before=f.model.position.clone();flightStep(f,dt);if(dt>0&&normalState.has(f.state))f.velocity.copy(f.model.position).sub(before).divideScalar(dt);f.model.userData.flightState=f.state;f.healthRoot.visible=visiblePlane(f)&&f.health>0&&(time<f.damagedUntil||position&&position.distanceTo(f.model.position)<180);if(f.healthRoot.visible){f.healthRoot.position.copy(f.model.position).add(new T.Vector3(0,17,0));if(camera)f.healthRoot.lookAt(camera.position);f.bar.scale.x=10*f.health/AIRLINER_HP;f.bar.position.x=-5+f.bar.scale.x/2;}}
    updateEffects(dt);
  }
  function resolve(position,padding=1){let hit=false;for(const f of flights){if(!visiblePlane(f)||!['parked','taxi-out','departure-wait','line-up','takeoff','landing','taxi-in'].includes(f.state)||Math.abs(position.y-f.model.position.y)>14||Math.hypot(position.x-f.model.position.x,position.z-f.model.position.z)>36+padding)continue;const dx=position.x-f.model.position.x,dz=position.z-f.model.position.z,c=Math.cos(f.yaw),s=Math.sin(f.yaw),x=dx*c-dz*s,z=dx*s+dz*c;
      for(const shape of [{hx:2.2,hz:28,cx:0,cz:0},{hx:17,hz:2.8,cx:0,cz:-2}]){const qx=x-shape.cx,qz=z-shape.cz,ex=shape.hx+padding-Math.abs(qx),ez=shape.hz+padding-Math.abs(qz);if(ex>0&&ez>0){let nx=0,nz=0,d;if(ex<ez){nx=Math.sign(qx)||1;d=ex;}else{nz=Math.sign(qz)||1;d=ez;}position.x+=(nx*c+nz*s)*(d+.02);position.z+=(-nx*s+nz*c)*(d+.02);hit=true;break;}}
    }return hit;}
  reset();
  return{root:group,flights,routes,effects,smoke,history,damage,raycast,intended,update,resolve,reset,setCamera:value=>{camera=value;},setSurfaceSampler:value=>{surfaceSampler=value;},setBridgeSurfaces:value=>{bridgeSurfaces=value;value?.updateWorldMatrix(true,true);},get runwayOwner(){return runwayOwner;},get time(){return time;}};
}
