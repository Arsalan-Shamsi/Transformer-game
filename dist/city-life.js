// Civilian routes use the street grid and crossings; they never target characters.
export function createCityLife(T,{root,layout,random,signals,headlights,tailLights,canvasTexture,neighborhoodRoot,shopping,transport,spatialQueries=true}){
  const {xs,zs}=layout.city,cars=[],people=[],junctions=xs.flatMap(x=>zs.map(z=>({x,z}))),axisX=new T.Vector3(1,0,0);
  if(shopping)junctions.push(...shopping.junctions);
  const dark=new T.MeshStandardMaterial({color:'#202b32',roughness:.82}),glass=new T.MeshStandardMaterial({color:'#4e7180',metalness:.35,roughness:.24}),silver=new T.MeshStandardMaterial({color:'#bfc8cb',metalness:.6,roughness:.3});
  const carMaterials=['#b7453a','#e5dbb8','#386e9c','#6b8b74','#d9aa45','#d8e2df','#454c66','#a16f93'].map(color=>new T.MeshStandardMaterial({color,metalness:.3,roughness:.43}));
  const skin=['#e4b98e','#b77d59','#805840','#f0cfac'].map(color=>new T.MeshStandardMaterial({color,roughness:.95}));
  const clothes=['#c17457','#52899a','#789663','#d5b758','#7c709e','#e0d7c4','#466477'].map(color=>new T.MeshStandardMaterial({color,roughness:.9}));
  const boxGeo=new T.BoxGeometry(1,1,1),headGeo=new T.SphereGeometry(.19,8,6),tireGeo=new T.CylinderGeometry(.36,.36,.23,12);tireGeo.rotateZ(Math.PI/2);
  const hubGeo=new T.CylinderGeometry(.2,.2,.245,10);hubGeo.rotateZ(Math.PI/2);
  function box(parent,size,mat,p){const m=new T.Mesh(boxGeo,mat);m.scale.fromArray(size);m.position.fromArray(p);m.castShadow=true;parent.add(m);return m;}
  function curveFor(nodes){
    const corners=[];
    for(let i=0;i<nodes.length;i++){
      const p=new T.Vector3(...[nodes[i][0],0,nodes[i][1]]),before=new T.Vector3(nodes[(i+nodes.length-1)%nodes.length][0],0,nodes[(i+nodes.length-1)%nodes.length][1]),after=new T.Vector3(nodes[(i+1)%nodes.length][0],0,nodes[(i+1)%nodes.length][1]);
      corners.push({entry:p.clone().add(before.sub(p).normalize().multiplyScalar(16)),center:p,exit:p.clone().add(after.sub(p).normalize().multiplyScalar(16))});
    }
    const curve=new T.CurvePath();for(let i=0;i<corners.length;i++){const c=corners[i];curve.add(new T.QuadraticBezierCurve3(c.entry,c.center,c.exit));curve.add(new T.LineCurve3(c.exit,corners[(i+1)%corners.length].entry));}return curve;
  }
  const trafficRoutes=[];
  for(let i=0;i<6;i++){const z=i%2?190:-190,nodes=[[xs[0],0],[xs[6],0],[xs[6],z],[xs[0],z]];if(i%3===0)nodes.reverse();const curve=curveFor(nodes);trafficRoutes.push({curve,length:curve.getLength(),mainStreet:true});}
  for(let i=0;i<18;i++){
    const a=i%5,b=Math.min(6,a+1+(i%3)),c=(i*3)%5,d=Math.min(6,c+1+(i%2));
    const nodes=[[xs[a],zs[c]],[xs[b],zs[c]],[xs[b],zs[d]],[xs[a],zs[d]]];if(i%2)nodes.reverse();
    const curve=curveFor(nodes);trafficRoutes.push({curve,length:curve.getLength()});
  }
  function trafficCar(i,assignedRoute=null,parent=root){
    const bus=i%15===0,van=!bus&&i%9===0,model=new T.Group();model.name=bus?'CityLink bus':'Civilian car '+(i+1);model.userData.civilian=true;
    const mat=carMaterials[i%carMaterials.length],length=bus?8.4:van?5.5:4.3,width=bus?2.7:1.95;
    box(model,[width,bus?1.8:.64,length],mat,[0,bus?1.55:.77,0]);
    box(model,[width*.84,bus?.75:.72,length*(bus?.94:van?.68:.52)],glass,[0,bus?2.6:1.38,bus?0:van?-.35:-.22]);
    box(model,[width*.94,.13,length*(bus?.98:.57)],mat,[0,bus?3.02:1.79,bus?0:-.24]);
    box(model,[width*.9,.16,.11],silver,[0,.5,length/2+.015]);
    const wheels=[];
    for(const s of [-1,1])for(const z of [-length*.32,length*.32]){const wheel=new T.Group();wheel.position.set(s*width*.49,.39,z);wheel.add(new T.Mesh(tireGeo,dark),new T.Mesh(hubGeo,silver));model.add(wheel);wheels.push(wheel);}
    for(const s of [-1,1]){box(model,[.3,.16,.08],headlights,[s*width*.32,.91,length/2+.04]);box(model,[.26,.17,.08],tailLights,[s*width*.34,.91,-length/2-.04]);}
    box(model,[.48,.13,.035],silver,[0,.64,-length/2-.055]);
    if(bus){for(const s of [-1,1])for(let j=0;j<7;j++)box(model,[.025,.78,.09],mat,[s*width*.43,2.6,-3.1+j*1.02]);if(canvasTexture){const material=new T.MeshBasicMaterial({map:canvasTexture('CITYLINK  07','#e4b74d','#1c3a48',512,96)});const sign=new T.Mesh(new T.PlaneGeometry(2.3,.42),material);sign.position.set(0,2.78,length/2+.03);model.add(sign);}}
    parent.add(model);const route=assignedRoute||trafficRoutes[i<48?i%6:6+i%18];const car={model,wheels,route,u:(i*.179)%1,speed:0,cruise:bus?8.3:9+random()*5,length,distance:0,role:route.shopping?'shopping':null};cars.push(car);return car;
  }
  for(let i=0;i<96;i++)trafficCar(i);
  const shoppingTraffic=[];
  if(shopping){
    const s=shopping.spec;
    for(const [i,nodes]of [
      [[s.west,-570],[s.east,-570],[s.east,s.north],[s.west,s.north]],
      [[s.west,s.south],[s.east,s.south],[s.east,s.aisle],[s.west,s.aisle]],
      [[s.west,s.aisle],[s.east,s.aisle],[s.east,s.north],[s.west,s.north]]
    ].entries())for(const reverse of [false,true]){
      const curve=curveFor(reverse?[...nodes].reverse():nodes),route={curve,length:curve.getLength(),shopping:true};
      shoppingTraffic.push(route);trafficRoutes.push(route);
    }
    for(let i=0;i<s.trafficCount;i++){const car=trafficCar(96+i,shoppingTraffic[i%shoppingTraffic.length],shopping.root);car.model.name='Shopping district '+(car.length>8?'CityLink bus':'civilian car')+' '+(i+1);}
  }

  const pedestrianRoutes=[];
  for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++)pedestrianRoutes.push({points:[[xs[i]+17,zs[j]+17],[xs[i+1]-17,zs[j]+17],[xs[i+1]-17,zs[j+1]-17],[xs[i]+17,zs[j+1]-17]],crossing:false});
  for(let i=1;i<6;i+=2)for(let j=1;j<6;j+=2)pedestrianRoutes.push({points:[[xs[i]-17,zs[j]-17],[xs[i]+17,zs[j]-17],[xs[i]+17,zs[j]+17],[xs[i]-17,zs[j]+17]],crossing:true});
  const parkRoutes=[];for(const [i,j]of [[2,2],[3,3],[0,4]]){const x=(xs[i]+xs[i+1])/2,z=(zs[j]+zs[j+1])/2;parkRoutes.push({points:[[x-25,z-25],[x+25,z-25],[x+25,z+25],[x-25,z+25]],crossing:false});}
  const centralRoutes=pedestrianRoutes.filter(r=>r.points.some(p=>Math.abs(p[1])<210));
  function pedestrian(i,customRoute=null,parent=root,role=null){
    const model=new T.Group();model.name='Civilian pedestrian '+(i+1);model.userData.civilian=true;
    const shirt=clothes[i%clothes.length],face=skin[i%skin.length],trousers=clothes[(i+3)%clothes.length];
    box(model,[.43,.58,.25],shirt,[0,1.12,0]);const head=new T.Mesh(headGeo,face);head.position.y=1.63;model.add(head);box(model,[.34,.12,.3],dark,[0,1.77,-.015]);
    for(const s of [-1,1]){box(model,[.035,.025,.012],dark,[s*.065,1.66,.176]);}
    const limbs=[];
    for(const s of [-1,1]){
      const leg=new T.Group();leg.position.set(s*.115,.85,0);model.add(leg);box(leg,[.17,.63,.18],trousers,[0,-.31,0]);box(leg,[.19,.1,.28],dark,[0,-.64,.05]);limbs.push({joint:leg,side:s,arm:false});
      const arm=new T.Group();arm.position.set(s*.29,1.36,0);model.add(arm);box(arm,[.14,.36,.17],shirt,[0,-.18,0]);box(arm,[.12,.21,.14],face,[0,-.44,0]);limbs.push({joint:arm,side:s,arm:true});
    }
    parent.add(model);const route=customRoute||(i<32?parkRoutes[i%parkRoutes.length]:i<144?centralRoutes[i%centralRoutes.length]:pedestrianRoutes[i%pedestrianRoutes.length]),segment=i%4,a=route.points[segment],b=route.points[(segment+1)%4],t=random();
    const p={model,limbs,route,segment,t,speed:1.2+random()*.65,phase:random()*6,waiting:false,role};model.position.set(a[0]+(b[0]-a[0])*t,.22,a[1]+(b[1]-a[1])*t);people.push(p);return p;
  }
  for(let i=0;i<200;i++)pedestrian(i);
  const neighborhoodRoutes=[];
  if(neighborhoodRoot&&layout.neighborhood){
    const n=layout.neighborhood;
    for(const side of [-1,1]){const x=n.centerX+side*n.sidewalkOffset;neighborhoodRoutes.push({points:[[x-2,n.sidewalkStart+5],[x+2,n.sidewalkStart+5],[x+2,n.endZ-9],[x-2,n.endZ-9]],crossing:false,neighborhood:true});}
    for(let i=0;i<n.pedestrianCount;i++){const p=pedestrian(200+i,neighborhoodRoutes[i%2],neighborhoodRoot,'resident');p.model.name='Willowbrook resident '+(i+1);}
    const {x,z}=n.resident,route={points:[[x,z],[x+.5,z],[x+.5,z+.5],[x,z+.5]],crossing:false,neighborhood:true};
    const vendor=pedestrian(200+n.pedestrianCount,route,neighborhoodRoot,'workshop');vendor.model.name=n.resident.name+' · weapon workshop';vendor.model.position.set(x,.22,z);vendor.home=new T.Vector3(x,.22,z);vendor.essential=true;vendor.segment=0;vendor.t=0;
  }
  const shoppingWalks=shopping?.pedestrianRoutes||[];
  if(shopping)for(let i=0;i<shopping.spec.pedestrianCount;i++){
    const person=pedestrian(225+i,shoppingWalks[i%shoppingWalks.length],shopping.root,'shopper');person.model.name='Shopping district shopper '+(i+1);
  }
  if(transport){
    let number=people.length;
    for(const role of ['airport','station']){
      const routes=transport.pedestrianRoutes.filter(r=>r.role===role),count=role==='airport'?layout.airport.pedestrianCount:layout.station.pedestrianCount;
      for(let i=0;i<count;i++){const p=pedestrian(number++,routes[i%routes.length],transport[role],role);p.model.name=(role==='airport'?'Airport traveler ':'Rail passenger ')+(i+1);}
    }
  }

  function signalState(elapsed){const phase=elapsed%76;return{phase,ew:phase<32?'green':phase<35?'amber':'red',ns:phase>=38&&phase<70?'green':phase>=70&&phase<73?'amber':'red'};}
  const p=new T.Vector3(),dir=new T.Vector3(),right=new T.Vector3(),delta=new T.Vector3();
  function placeCar(car){
    car.route.curve.getPointAt(car.u,p);car.route.curve.getTangentAt(car.u,dir);right.set(dir.z,0,-dir.x);
    // Right-hand traffic: a +X lane lies on the +Z side of the centerline.
    right.negate();car.model.position.copy(p).addScaledVector(right,4.5);car.model.position.y=.11;car.model.rotation.y=Math.atan2(dir.x,dir.z);
  }
  for(const car of cars)placeCar(car);
  // Broad-phase queries only discard impossible interactions; the existing
  // braking, crossing and walking equations still run for every nearby pair.
  function trafficIndex(){
    const cells=new Map(),locations=new WeakMap(),result=[],size=48;
    const cellFor=p=>{const key=Math.floor(p.x/size)+','+Math.floor(p.z/size);let cell=cells.get(key);if(!cell){cell=[];cells.set(key,cell);}return cell;};
    return{
      rebuild(items){for(const cell of cells.values())cell.length=0;for(const item of items){const cell=cellFor(item.model.position);cell.push(item);locations.set(item,cell);}},
      moved(item){const previous=locations.get(item),next=cellFor(item.model.position);if(previous===next)return;if(previous){const index=previous.indexOf(item);if(index>=0)previous.splice(index,1);}next.push(item);locations.set(item,next);},
      near(p,radius){result.length=0;for(let x=Math.floor((p.x-radius)/size);x<=Math.floor((p.x+radius)/size);x++)for(let z=Math.floor((p.z-radius)/size);z<=Math.floor((p.z+radius)/size);z++){const cell=cells.get(x+','+z);if(cell)for(const item of cell)result.push(item);}return result;}
    };
  }
  const carIndex=trafficIndex(),personIndex=trafficIndex();
  function update(dt,elapsed,playerPosition,playerRadius=4,otherActors=[]){
    const state=signalState(elapsed),actors=[{position:playerPosition,radius:playerRadius},...otherActors];
    for(const signal of signals){const active=signal.axis==='ew'?state.ew:state.ns;for(const [color,mesh]of Object.entries(signal.bulbs))mesh.material=color===active?signal.materials[color]:signal.off;}
    for(const person of people){
      if(person.incapacitated)continue;
      if(person.role==='workshop'&&!person.threat){const delta=person.home.clone().sub(person.model.position),distance=delta.length();person.waiting=distance<.05;if(!person.waiting){delta.normalize();person.model.position.addScaledVector(delta,Math.min(distance,dt*2.4));person.model.rotation.y=Math.atan2(delta.x,delta.z);person.phase+=dt*8;}else person.model.rotation.y=Math.PI;for(const limb of person.limbs)limb.joint.rotation.x=person.waiting?0:Math.sin(person.phase+(limb.side>0?Math.PI:0))*(limb.arm?-.28:.4);continue;}
      if(person.threat){const delta=person.model.position.clone().sub(person.threat).setY(0);if(delta.lengthSq()<.01)delta.set(1,0,0);delta.normalize();person.model.position.addScaledVector(delta,5.4*dt);person.model.rotation.y=Math.atan2(delta.x,delta.z);person.phase+=dt*14;person.waiting=false;for(const limb of person.limbs)limb.joint.rotation.x=Math.sin(person.phase+(limb.side>0?Math.PI:0))*(limb.arm?-.7:.8);person.rejoin=true;continue;}
      if(person.rejoin){let best=Infinity;for(let i=0;i<person.route.points.length;i++){const a=person.route.points[i],b=person.route.points[(i+1)%4],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((person.model.position.x-a[0])*dx+(person.model.position.z-a[1])*dz)/(dx*dx+dz*dz))),d=Math.hypot(person.model.position.x-a[0]-dx*t,person.model.position.z-a[1]-dz*t);if(d<best){best=d;person.segment=i;person.t=t;}}person.rejoin=false;}
      const route=person.route,a=route.points[person.segment],b=route.points[(person.segment+1)%4],length=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
      // A short walk-start window leaves time to finish the 34 m crossing.
      const crossingOK=!route.crossing||(Math.abs(dx)>.5?state.phase<7:state.phase>=38&&state.phase<45);
      const nearPlayer=actors.some(a=>{const dx=person.model.position.x-a.position.x,dz=person.model.position.z-a.position.z,r=a.radius+2;return Math.abs(dx)<r&&Math.abs(dz)<r&&Math.hypot(dx,dz)<r;});
      person.waiting=(person.t<.04&&!crossingOK)||nearPlayer;
      if(!person.waiting){person.t+=person.speed*dt/length;person.phase+=person.speed*dt*5.5;if(person.t>=1){person.t=0;person.segment=(person.segment+1)%4;}}
      const nextA=route.points[person.segment],nextB=route.points[(person.segment+1)%4];person.model.position.set(nextA[0]+(nextB[0]-nextA[0])*person.t,.22,nextA[1]+(nextB[1]-nextA[1])*person.t);person.model.rotation.y=Math.atan2(nextB[0]-nextA[0],nextB[1]-nextA[1]);
      for(const limb of person.limbs)limb.joint.rotation.x=person.waiting?0:Math.sin(person.phase+(limb.side>0?Math.PI:0))*(limb.arm?-.28:.4);
    }
    if(spatialQueries){carIndex.rebuild(cars);personIndex.rebuild(people);}
    for(const car of cars){
      car.route.curve.getTangentAt(car.u,dir);let desired=car.cruise;
      for(const j of junctions){const dx=j.x-car.model.position.x,dz=j.z-car.model.position.z,along=dx*dir.x+dz*dir.z,across=Math.abs(dx*dir.z-dz*dir.x);if(along>10&&along<48&&across<11){const axis=Math.abs(dir.x)>Math.abs(dir.z)?'ew':'ns';if(state[axis]!=='green')desired=Math.min(desired,Math.max(0,(along-18)*1.5));}}
      for(const other of spatialQueries?carIndex.near(car.model.position,26):cars)if(other!==car){delta.subVectors(other.model.position,car.model.position);const along=delta.dot(dir),across=Math.abs(delta.x*dir.z-delta.z*dir.x);if(along>0&&along<25&&across<3.1)desired=Math.min(desired,Math.max(0,(along-(car.length+other.length)*.5-3)*1.5));}
      let along,across;for(const actor of actors){delta.subVectors(actor.position,car.model.position);along=delta.dot(dir);across=Math.abs(delta.x*dir.z-delta.z*dir.x);if(along>-3&&along<actor.radius+32&&across<actor.radius+2)desired=Math.min(desired,Math.max(0,(along-actor.radius-5)*1.4));}
      for(const person of spatialQueries?personIndex.near(car.model.position,16):people){delta.subVectors(person.model.position,car.model.position);along=delta.dot(dir);across=Math.abs(delta.x*dir.z-delta.z*dir.x);if(along>0&&along<15&&across<1.8)desired=Math.min(desired,Math.max(0,(along-4)*1.5));}
      car.speed+=(desired-car.speed)*(1-Math.exp(-(desired<car.speed?5:1.5)*dt));const distance=car.speed*dt;car.u=(car.u+distance/car.route.length)%1;car.distance+=distance;placeCar(car);if(spatialQueries)carIndex.moved(car);
      for(const wheel of car.wheels)wheel.quaternion.setFromAxisAngle(axisX,car.distance/.36);
    }
    return state;
  }
  return{cars,people,routes:trafficRoutes,pedestrianRoutes,neighborhoodRoutes,shoppingWalks,shoppingTraffic,signalState,update};
}
