import {createRailTraffic} from './rail-traffic.js';
import {createCivilianFlights} from './civilian-flights.js';

export function createTransportWorld(T,{root,layout,colliders,laserSurfaces,lamps,sign,windowMats}) {
  const group=new T.Group();group.name='Airport and railway';root.add(group);
  const airport=new T.Group(),station=new T.Group(),tracks=new T.Group();airport.name='Eastgate Airport';station.name='Eastgate Rail Station';tracks.name='Mainland double-track railway';group.add(airport,station,tracks);
  const unit=new T.BoxGeometry(1,1,1),dummy=new T.Object3D(),batches=new Map();
  const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.78,...extra});
  const concrete=mat('#b8c1bc'),white=mat('#e1e7df'),dark=mat('#30444d'),asphalt=mat('#35454d'),roof=mat('#566a76'),steel=mat('#89999f',{metalness:.65}),yellow=mat('#efd083'),wood=mat('#856b57'),ballast=mat('#7e8179'),blue=mat('#407f9d');
  const blueLamp=new T.MeshBasicMaterial({color:'#5bc7f3'}),whiteLamp=new T.MeshBasicMaterial({color:'#eef3da'}),greenLamp=new T.MeshBasicMaterial({color:'#78e0ad'}),redLamp=new T.MeshBasicMaterial({color:'#f56d56'});
  const buildings=[],landings=[],pedestrianRoutes=[],crossings=[],runwayLights=[];
  function box(parent,name,size,material,at,surface=null){const m=new T.Mesh(unit,material);m.name=name;m.scale.fromArray(size);m.position.fromArray(at);m.castShadow=m.receiveShadow=true;parent.add(m);if(surface){m.userData.laserSurface=surface;laserSurfaces.push(m);}return m;}
  function detail(parent,name,size,material,at,yaw=0){const key=parent.uuid+name+material.uuid;if(!batches.has(key))batches.set(key,{parent,name,material,items:[]});batches.get(key).items.push({size,at,yaw});}
  function solid(parent,name,x,z,width,depth,height,paint) {
    const body=box(parent,name,[width,height,depth],paint,[x,height/2,z],'building');
    box(parent,name+' roof',[width+.8,.5,depth+.8],roof,[x,height+.25,z],'building');
    colliders.push({x,z,hx:(width+.8)/2,hz:(depth+.8)/2,height:height+.5-.455,kind:'building',walkableRoof:true});
    buildings.push({label:name,x,z,width:width+.8,depth:depth+.8,height:height+.5,special:'transport'});return body;
  }
  function slab(parent,name,x,z,width,depth,paint=concrete,y=.12){const m=box(parent,name,[width,.14,depth],paint,[x,y,z],paint===asphalt?'asphalt':'concrete');m.castShadow=false;return m;}
  function lamp(parent,x,z){detail(parent,'Transport lamp pole',[.2,8,.2],dark,[x,4,z]);detail(parent,'Transport lamp head',[2,.25,.8],white,[x,8,z]);lamps.push({x,y:7.7,z,always:false});}
  function bench(parent,x,z){detail(parent,'Passenger bench seats',[4,.2,1],wood,[x,.8,z]);detail(parent,'Passenger bench backs',[4,.7,.16],wood,[x,1.2,z+.5]);for(const s of [-1,1])detail(parent,'Passenger bench legs',[.15,.8,.9],dark,[x+s*1.4,.4,z]);}
  function walk(points,role){pedestrianRoutes.push({points,crossing:false,transport:true,role});}
  // Airport: road forecourt, glass terminal, apron, gates, taxiways and runway.
  const a=layout.airport,t=a.terminal,r=a.runway;
  slab(airport,'Airport terminal forecourt',2100,796,430,16);slab(airport,'Airport apron',2100,954,436,130,asphalt);
  solid(airport,'Eastgate passenger terminal',t.x,t.z,t.width,t.depth,t.height,concrete);
  for(const side of [-1,1])for(let i=-5;i<=5;i++)detail(airport,'Airport terminal glass',[18,8,.16],windowMats[1],[t.x+i*22,7.1,t.z+side*(t.depth/2+.12)]);
  box(airport,'Airport entrance canopy',[126,.7,15],blue,[2100,7.5,810],'metal');
  for(const x of [2050,2150]){detail(airport,'Terminal canopy supports',[.4,7.2,.4],steel,[x,3.6,806]);colliders.push({x,z:806,radius:.3,height:7.4,kind:'column'});}
  sign(airport,'EASTGATE INTERNATIONAL AIRPORT',118,4.5,[2100,12.7,814.7],Math.PI,'#31596e');
  for(const x of [2000,2100,2200]){lamp(airport,x,793);bench(airport,x+18,803);}
  walk([[1995,792],[2205,792],[2205,798],[1995,798]],'airport');
  const runway=slab(airport,'Runway 09 / 27',r.x,r.z,r.length,r.width,asphalt,.08);
  landings.push({minX:r.x-r.length/2,maxX:r.x+r.length/2,minZ:r.z-r.width/2,maxZ:r.z+r.width/2,y:.15,kind:'runway'});
  slab(airport,'Airport taxiway',2090,1025,490,20,asphalt,.085);
  for(const x of [1900,2290])slab(airport,'Runway taxiway connector',x,1068,20,100,asphalt,.085);
  for(let x=r.x-r.length/2+20;x<r.x+r.length/2-20;x+=24)detail(airport,'Runway white center dashes',[12,.025,1.1],white,[x,.17,r.z]);
  for(const side of [-1,1]){
    for(let x=r.x-r.length/2+8;x<=r.x+r.length/2-8;x+=16){detail(airport,'Runway edge lights',[.6,.4,.6],whiteLamp,[x,.35,r.z+side*(r.width/2+1.2)]);runwayLights.push({x,z:r.z+side*(r.width/2+1.2)});}
    for(let n=0;n<6;n++){detail(airport,'Runway threshold stripes',[22,.025,1.5],white,[r.x+side*(r.length/2-22),.172,r.z+(n-2.5)*5]);detail(airport,'Runway end lights',[.65,.4,.65],side<0?greenLamp:redLamp,[r.x+side*(r.length/2+2),.35,r.z+(n-2.5)*7]);}
  }
  for(let x=1860;x<2330;x+=20){detail(airport,'Taxiway center line',[19.8,.025,.16],yellow,[x,.18,1025]);for(const s of [-1,1])detail(airport,'Taxiway blue lights',[.4,.3,.4],blueLamp,[x,.28,1025+s*11]);}
  const runwayNumber=(text,x)=>{const label=sign(airport,text,10,6,[x,.185,1110],0,'#35454d','#e8eddc');label.rotation.set(-Math.PI/2,0,Math.PI/2);};runwayNumber('09',1884);runwayNumber('27',2295);
  solid(airport,'Airport control tower',2320,856,13,13,36,white);
  const towerGlass=solid(airport,'Control tower observation deck',2320,856,24,24,6,windowMats[1]);
  // The observation deck is elevated; its collision and roof use that elevation.
  towerGlass.position.y=37;const deckRoof=airport.getObjectByName('Control tower observation deck roof');deckRoof.position.y=40.25;
  const towerCollider=colliders.at(-1);towerCollider.height=40.5-.455;buildings.at(-1).height=40.5;
  solid(airport,'West aircraft hangar',1814,953,82,66,18,concrete);
  box(airport,'Hangar sliding doors',[66,12,.2],dark,[1814,6.3,986.2],'metal');sign(airport,'AIRCRAFT SERVICES',49,2.6,[1814,15,986.5],0);
  const aircraft=[];
  function airplane(x,z,paint,index) {
    const plane=new T.Group();plane.name='Civilian airliner at gate '+index;plane.position.set(x,0,z);airport.add(plane);aircraft.push(plane);
    const body=new T.Mesh(new T.CylinderGeometry(2,2,42,14),white);body.rotation.x=Math.PI/2;body.position.y=5;plane.add(body);body.castShadow=true;
    const nose=new T.Mesh(new T.SphereGeometry(2,12,8),white);nose.scale.set(1,1,1.8);nose.position.set(0,5,21);plane.add(nose);
    const tailCone=new T.Mesh(new T.ConeGeometry(2,9,12),white);tailCone.rotation.x=-Math.PI/2;tailCone.position.set(0,5,-24);plane.add(tailCone);
    box(plane,'Airliner swept wing',[34,.55,5],paint,[0,4,-2]);box(plane,'Airliner tailplane',[14,.4,3.4],paint,[0,6,-20]);box(plane,'Airliner tail fin',[.5,8,6],paint,[0,8.5,-21]);
    box(plane,'Cockpit glazing',[2.9,1,.16],windowMats[1],[0,5.8,22.5]);
    for(const side of [-1,1]){
      for(let i=0;i<12;i++)box(plane,'Cabin passenger window',[.08,.45,.6],windowMats[0],[side*1.99,5.65,-15+i*2.7]);
      const engine=new T.Mesh(new T.CylinderGeometry(1.25,1.25,5,12),steel);engine.rotation.x=Math.PI/2;engine.position.set(side*9,2.7,1);plane.add(engine);
      box(plane,'Airliner undercarriage',[.5,2,.6],steel,[side*3,1.6,-4]);box(plane,'Airliner landing wheel',[.65,1,1.8],dark,[side*3,.8,-4]);
    }
    box(plane,'Nose landing wheel',[.65,1,1.3],dark,[0,.8,15]);
  }
  for(const [i,x]of [1960,2100,2240].entries()){
    airplane(x,948,[blue,mat('#aa5a49'),mat('#65936e')][i],i+1);
    box(airport,'Passenger jet bridge',[6,3.2,27],concrete,[x,5.1,902],'building');
    colliders.push({x,z:902,hx:3,hz:13.5,height:6.7,kind:'building',walkableRoof:false});
    sign(airport,'GATE '+(i+1),10,1.6,[x,10,885.2],0);
  }
  // Rail station: street entrance, clock hall, long covered platform and bay.
  const s=layout.station,b=s.terminal;
  slab(station,'Station forecourt plaza',1100,1042,330,27);
  solid(station,'Eastgate station hall',b.x,b.z,b.width,b.depth,b.height,mat('#b9ac94'));
  for(let i=-5;i<=5;i++){detail(station,'Station entrance glass',[14,6,.16],windowMats[0],[1100+i*21,5.5,1059.8]);detail(station,'Station rear windows',[14,5,.16],windowMats[0],[1100+i*21,6.3,1140.2]);}
  sign(station,'EASTGATE RAIL STATION',93,4,[1100,11.2,1059.6],Math.PI,'#355b64');
  const clock=new T.Mesh(new T.CircleGeometry(3,24),white);clock.position.set(1100,18,1095.4);clock.rotation.y=Math.PI;station.add(clock);
  box(station,'Station clock pedestal',[10,8,9],roof,[1100,16.5,1100],'building');
  box(station,'Clock hour hand',[.23,1.9,.16],dark,[1100,18.7,1095.3]);box(station,'Clock minute hand',[2.2,.19,.16],dark,[1101,18,1095.3]);
  colliders.push({x:1100,z:1100,hx:5,hz:4.5,height:20.5-.455,kind:'building',walkableRoof:true});
  // Walk around either side of the hall to the rear platform and boarding box.
  for(const x of [960,1240])slab(station,'Station side footpath',x,1150,14,206);
  slab(station,'Station rear concourse',1100,1194,300,104);
  slab(station,'Station passenger platform',1100,1254,320,18,concrete,.12);
  box(station,'Platform yellow safety edge',[320,.025,.65],yellow,[1100,.205,1262.5]);
  box(station,'Platform canopy',[314,.7,13],roof,[1100,7.4,1251],'metal');
  for(let x=956;x<=1244;x+=48){box(station,'Platform canopy column',[.45,7,.45],steel,[x,3.5,1248],'metal');colliders.push({x,z:1248,radius:.32,height:7.7,kind:'column'});bench(station,x+15,1251);lamp(station,x,1200);}
  sign(station,'PLATFORM 1  /  MAINLAND LOOP',65,2.2,[1100,6.4,1258],0);
  sign(station,'ARRIVALS  /  AURORA EXPRESS  /  MAINLAND FREIGHT',64,2.5,[1100,6.2,1154],0);
  const bay=s.bay;
  slab(station,'Astrotrain boarding box',bay.x,bay.z,bay.hx*2,bay.hz*2,mat('#356975'),.125);
  for(const side of [-1,1]){detail(station,'Astrotrain bay glowing outline',[bay.hx*2,.04,.5],blueLamp,[bay.x,.24,bay.z+side*bay.hz]);detail(station,'Astrotrain bay glowing outline',[.5,.04,bay.hz*2],blueLamp,[bay.x+side*bay.hx,.24,bay.z]);}
  sign(station,'ASTROTRAIN  /  LOCOMOTIVE BAY',36,2.5,[bay.x,5.3,bay.z-16],0,'#215362','#c6f0ee');
  sign(station,'ENTER BOX  /  CHOOSE LOCOMOTIVE',32,1.7,[bay.x,3.5,bay.z-16],0,'#215362','#c6f0ee');
  walk([[985,1037],[1210,1037],[1210,1047],[985,1047]],'station');
  walk([[977,1255],[1225,1255],[1225,1260],[977,1260]],'station');
  for(const x of [960,1240]){lamp(station,x,1038);bench(station,x+12,1048);}
  sign(station,'RAIL STATION  /  ASTROTRAIN BAY',39,3,[1158,7,784],Math.PI);
  sign(airport,'AIRPORT  /  TERMINAL & RUNWAY',40,3,[2110,7,704],Math.PI);
  // Rails follow a smooth closed course, with real ties, ballast and two lines.
  const course=layout.railway,railCount=Math.ceil(course.length/4),railStep=course.length/railCount;
  for(let i=0;i<railCount;i++)for(const lane of [0,1]) {
    const a=course.at(i*railStep,lane),b=course.at((i+1)*railStep,lane),p=a.position.clone().add(b.position).multiplyScalar(.5),delta=b.position.clone().sub(a.position),yaw=Math.atan2(delta.x,delta.z),chunk=Math.floor(i/45),name='Rail chunk '+chunk;
    detail(tracks,name+' ballast',[4.8,.24,delta.length()+.05],ballast,[p.x,p.y-.33,p.z],yaw);
    detail(tracks,name+' wooden sleepers',[3.5,.13,.5],wood,[p.x,p.y-.15,p.z],yaw);
    for(const side of [-1,1]){
      const normal=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw)),q=p.clone().addScaledVector(normal,side*course.spec.gauge/2);
      detail(tracks,name+' steel rails',[.14,.18,delta.length()+.06],steel,[q.x,q.y-.061,q.z],yaw);
    }
  }
  for(const [x,z]of [[800,0],[2400,190]]) {
    const crossing={x,z,signals:[]};crossings.push(crossing);
    for(const side of [-1,1]) {
      const cx=x+side*17;
      box(tracks,'Rail crossing post',[.3,4,.3],white,[cx,layout.height(cx,z)+2,z+13],'metal');
      const lampMesh=box(tracks,'Rail crossing warning lamp',[.65,.65,.25],redLamp,[cx,layout.height(cx,z)+3.5,z+13.2]);crossing.signals.push(lampMesh);
      sign(tracks,'RAIL CROSSING',14,2,[cx,5.4,z+13.4],0,'#eee3c5','#343d43');
    }
  }
  for(const b of batches.values()) {
    const mesh=new T.InstancedMesh(unit,b.material,b.items.length);mesh.name=b.name;mesh.castShadow=!/rails|ballast|sleepers|line|stripe|light/i.test(b.name);mesh.receiveShadow=true;
    for(const [i,item]of b.items.entries()){dummy.position.fromArray(item.at);dummy.scale.fromArray(item.size);dummy.rotation.set(0,item.yaw,0);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();b.parent.add(mesh);
  }
  const rail=createRailTraffic(T,{root:tracks,layout,windowMats});
  const flights=createCivilianFlights(T,{root:airport,layout,aircraft});
  function update(dt,elapsed,actors) {
    rail.update(dt,actors);
    flights.update(dt,actors[0]?.position);
    for(const c of crossings){const active=rail.trains.some(t=>t.cars.some(car=>Math.hypot(car.model.position.x-c.x,car.model.position.z-c.z)<125));for(const lamp of c.signals)lamp.visible=!active||Math.floor(elapsed*3)%2===0;}
  }
  const protectedBounds=[a.bounds,s.bounds];
  function canPrepare(bounds) {
    if(protectedBounds.some(b=>bounds.maxX>b.minX&&bounds.minX<b.maxX&&bounds.maxZ>b.minZ&&bounds.minZ<b.maxZ))return false;
    // Reserve the continuous rail corridor, including outside the two hubs.
    return !course.samples.some(p=>p.position.x>bounds.minX-15&&p.position.x<bounds.maxX+15&&p.position.z>bounds.minZ-15&&p.position.z<bounds.maxZ+15);
  }
  return {root:group,airport,station,tracks,buildings,aircraft,runway,runwayLights,landings,pedestrianRoutes,rail,flights,crossings,canPrepare,update};
}
