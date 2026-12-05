import {createCivilianBatches} from './civilian-batches.js';
import {createSceneryBatches} from './scenery-batches.js';
import {freezeWorldMatrices} from './render-performance.js';
import {createOceanWorld} from './ocean-world.js';
import {createObstacleIndex} from './world-layout.js';
import {createCityLife} from './city-life.js';
import {createWorldClearance} from './world-clearance.js';
import {createRoadGuardrails} from './road-guardrails.js';
import {createNeighborhood} from './neighborhood.js';
import {createShoppingDistrict} from './shopping-district.js';
import {createTransportWorld} from './transport-world.js';

export function createExpandedWorld(T,{scene,layout,colliders,laserSurfaces,canvasFactory,terrainGeometry}){
  const root=new T.Group();root.name='Expanded world';scene.add(root);
  const groups={};for(const name of ['Roads','Mountain ring','Tunnels','Eastgate City','Northwood Forest']){const g=new T.Group();g.name=name;root.add(g);groups[name]=g;}
  let seed=90214;const random=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;};
  const material=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.86,...extra});
  const mats={asphalt:material('#37434a'),edge:material('#8d9693'),white:material('#eee8ce'),yellow:material('#ddba64'),dirt:material('#9a8059'),gravel:material('#b0a086'),rock:material('#778783',{flatShading:true}),concrete:material('#a2aaa3'),sidewalk:material('#bdc0b5'),trunk:material('#69513b'),pine:material('#355941'),pineLight:material('#4f7251'),leaf:material('#61825b'),fern:material('#536b3c'),metal:material('#3a4c51',{metalness:.45,roughness:.43}),water:material('#5dabb2',{metalness:.35,roughness:.18}),glass:material('#567e8c',{metalness:.5,roughness:.24})};
  const windowMats=[0,1,2].map(i=>material(['#678c98','#62818c','#698892'][i],{metalness:.4,roughness:.28,emissive:['#ffd49a','#acdbea','#f7bc78'][i],emissiveIntensity:0}));
  const darkGlass=material('#344e5d',{metalness:.4,roughness:.23});
  const lightBulb=new T.MeshBasicMaterial({color:'#fff1bd'}),headlights=material('#ecedcd',{emissive:'#fff0b4',emissiveIntensity:.2}),tailLights=material('#b33331',{emissive:'#ed332c',emissiveIntensity:.25});
  const unitBox=new T.BoxGeometry(1,1,1),unitPlane=new T.PlaneGeometry(1,1),batches=new Map(),dummy=new T.Object3D();
  const lamps=[],signals=[],fountains=[],buildingRecords=[],treeRecords=[],roadMeshes=[],labels=[];
  function mesh(parent,geometry,mat,p=[0,0,0],name){const m=new T.Mesh(geometry,mat);m.position.fromArray(p);m.castShadow=true;m.receiveShadow=true;if(name)m.name=name;parent.add(m);return m;}
  function box(parent,size,mat,p,name){const m=mesh(parent,unitBox,mat,p,name);m.scale.fromArray(size);return m;}
  function batch(key,parent,geometry,mat,position,scale=[1,1,1],rotation=[0,0,0],options={}){
    if(!batches.has(key))batches.set(key,{parent,geometry,mat,items:[],...options});batches.get(key).items.push({position,scale,rotation});
  }
  function texture(text,bg='#263f47',fg='#f1ebd5',w=512,h=112){
    if(!canvasFactory)return null;const c=canvasFactory(w,h),ctx=c.getContext('2d');if(!ctx)return null;c.width=w;c.height=h;
    ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);ctx.strokeStyle=fg;ctx.lineWidth=5;ctx.strokeRect(8,8,w-16,h-16);ctx.fillStyle=fg;ctx.font='bold '+Math.round(h*.44)+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,w/2,h*.53,w-40);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
  }
  function sign(parent,text,width,height,position,rotation=0,bg='#294b4c',fg='#f0e9c9'){
    const map=texture(text,bg,fg);const mat=map?new T.MeshBasicMaterial({map,side:T.DoubleSide}):material(bg);const m=mesh(parent,new T.PlaneGeometry(width,height),mat,position,'Sign: '+text);m.rotation.y=rotation;m.castShadow=false;m.userData.label=text;labels.push(m);return m;
  }
  function lamppost(x,z,y=layout.height(x,z),always=false){
    batch('lamp-poles',root,new T.CylinderGeometry(.12,.2,8.3,7),mats.metal,[x,y+4.15,z]);
    batch('lamp-arms',root,unitBox,mats.metal,[x+.9,y+8.2,z],[2,.15,.2]);
    batch('lamp-heads',root,unitBox,mats.metal,[x+1.7,y+8.1,z],[1.1,.23,.65]);
    batch('lamp-bulbs',root,unitBox,lightBulb,[x+1.7,y+7.96,z],[.8,.055,.44],undefined,{shadow:false});lamps.push({x:x+1.7,y:y+7.8,z,always});
  }
  function road(route){
    const curve=route.curve,n=Math.ceil(route.length/4),vertices=[],uvs=[],indices=[];
    for(let i=0;i<=n;i++){const t=i/n,p=curve.getPointAt(t),d=curve.getTangentAt(t),side=new T.Vector3(-d.z,0,d.x).normalize();for(const s of [-1,1]){const x=p.x+side.x*s*route.width/2,z=p.z+side.z*s*route.width/2;vertices.push(x,layout.height(x,z)+.075,z);uvs.push((s+1)/2,t*route.length/8);}}
    for(let i=0;i<n;i++){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeVertexNormals();
    const m=mesh(groups.Roads,g,route.paved?mats.asphalt:mats.dirt,[0,0,0],route.name);m.castShadow=false;m.userData.laserSurface=route.paved?'asphalt':'dirt';laserSurfaces.push(m);roadMeshes.push(m);
    for(let d=0;d<route.length;d+=8){const t=d/route.length,p=curve.getPointAt(t),v=curve.getTangentAt(t),yaw=Math.atan2(v.x,v.z),side=new T.Vector3(v.z,0,-v.x);
      if(route.paved){batch('route-dashes',groups.Roads,unitBox,mats.yellow,[p.x,layout.height(p.x,p.z)+.095,p.z],[.18,.025,3.2],[0,yaw,0],{shadow:false});for(const s of [-1,1]){const q=p.clone().addScaledVector(side,s*(route.width/2-.45));batch('route-edges',groups.Roads,unitBox,mats.white,[q.x,layout.height(q.x,q.z)+.095,q.z],[.15,.025,7.9],[0,yaw,0],{shadow:false});}}
      else for(const s of [-1,1]){const q=p.clone().addScaledVector(side,s*(route.width/2+random()*2));batch('trail-gravel',groups.Roads,new T.IcosahedronGeometry(1,0),mats.gravel,[q.x,layout.height(q.x,q.z)+.12,q.z],[.2+random()*.4,.1,.3+random()*.5],[0,random()*6,0],{shadow:false});}
    }
  }
  for(const route of layout.routes)road(route);

  // The mountain band has genuine open portals on opposite sides.
  for(let i=0;i<62;i++){
    const angle=i/62*Math.PI*2,x=Math.sin(angle)*560,z=Math.cos(angle)*560;if(Math.abs(z)<185)continue;
    const h=125+random()*130,g=new T.ConeGeometry(75+random()*50,h,7),m=mesh(groups['Mountain ring'],g,mats.rock,[x,h/2-10,z],'Mountain ridge');m.scale.set(1.15,1,1.1);m.rotation.y=random()*6;m.userData.laserSurface='rock';laserSurfaces.push(m);
  }
  for(const tunnel of layout.tunnels){
    const length=tunnel.end-tunnel.start,shape=new T.Shape();shape.moveTo(-92,-8);shape.lineTo(-92,36);shape.absarc(0,36,92,Math.PI,0,true);shape.lineTo(92,-8);shape.closePath();
    const floor=box(groups.Tunnels,[length,.08,96],mats.concrete,[(tunnel.start+tunnel.end)/2,.02,0],'Tunnel paved shoulders');floor.castShadow=false;
    const opening=new T.Path();opening.moveTo(-48,-2);opening.lineTo(48,-2);opening.lineTo(48,26);opening.absarc(0,26,48,0,Math.PI,false);opening.lineTo(-48,-2);shape.holes.push(opening);
    const geometry=new T.ExtrudeGeometry(shape,{depth:length,bevelEnabled:false,curveSegments:24});geometry.rotateY(Math.PI/2);
    const shell=mesh(groups.Tunnels,geometry,mats.rock,[tunnel.start,0,0],tunnel.name);shell.userData.laserSurface='tunnel';laserSurfaces.push(shell);
    for(let x=tunnel.start+8;x<tunnel.end;x+=32){const arch=mesh(groups.Tunnels,new T.TorusGeometry(48,.7,5,24,Math.PI),mats.concrete,[x,26,0]);arch.rotation.y=Math.PI/2;for(const s of [-1,1])box(groups.Tunnels,[1.4,26,1.4],mats.concrete,[x,13,s*48]);
      box(groups.Tunnels,[3,.24,1.5],lightBulb,[x,70,0]);lamps.push({x,y:64,z:0,always:true});
      for(const s of [-1,1]){box(groups.Tunnels,[1.5,.28,.14],lightBulb,[x,2.2,s*47]);box(groups.Tunnels,[1.1,1.9,.22],mats.metal,[x,3.5,s*47]);}
    }
    for(const end of [tunnel.start,tunnel.end]){const side=end<0?-1:1;sign(groups.Tunnels,tunnel.id==='east'?'EASTGATE  /  CITY':'NORTHWOOD  /  FOREST',43,5.8,[end+side*.25,87,0],side>0?-Math.PI/2:Math.PI/2);}
    for(const z of [-155,155]){const h=170+random()*80;const m=mesh(groups['Mountain ring'],new T.ConeGeometry(100,h,7),mats.rock,[(tunnel.start+tunnel.end)/2,h/2-8,z],'Tunnel mountain');m.scale.x=2.0;m.userData.laserSurface='rock';laserSurfaces.push(m);}
  }
  for(const [text,x,z,angle]of [['CITY  →',48,-14,-.6],['←  FOREST',-42,-25,.4],['EASTGATE  1 km',785,17,-Math.PI/2],['NORTHWOOD TRAIL',-820,20,Math.PI/2]]){box(root,[.24,4,.24],mats.trunk,[x,layout.height(x,z)+2,z]);sign(root,text,9,2.1,[x,layout.height(x,z)+4.2,z],angle);}

  // Tall forest trees are instanced in spatial chunks for culling and ray tests.
  const trunkGeometry=new T.CylinderGeometry(.7,1,1,7),pineGeometry=new T.ConeGeometry(1,1,8),crownGeometry=new T.IcosahedronGeometry(1,1);
  let accepted=0,attempts=0;
  while(accepted<6200&&attempts++<18000){
    const x=-850-random()*1730,z=(random()-.5)*2180;if(layout.isRoad(x,z,11))continue;
    const y=layout.height(x,z),tall=28+random()*32+(accepted%17===0?12:0),wide=5+random()*7,chunk=Math.floor(x/180)+','+Math.floor(z/180),broad=accepted%5===0;
    batch('forest-trunk-'+chunk,groups['Northwood Forest'],trunkGeometry,mats.trunk,[x,y+tall*.36,z],[broad?1.3:.8,tall*.72,broad?1.3:.8],[0,0,0],{surface:'tree'});
    if(broad){batch('forest-broad-'+chunk,groups['Northwood Forest'],crownGeometry,mats.leaf,[x,y+tall*.78,z],[wide,tall*.27,wide],[0,random()*6,0]);}
    else for(let layer=0;layer<3;layer++)batch('forest-pine-'+chunk,groups['Northwood Forest'],pineGeometry,accepted%2?mats.pine:mats.pineLight,[x,y+tall*(.48+layer*.17),z],[wide*(1-layer*.18),tall*.49,wide*(1-layer*.18)],[0,random()*6,0]);
    colliders.push({x,z,radius:broad?1.3:1,height:tall,kind:'tree',clearRadius:10});treeRecords.push({x,z,height:tall});accepted++;
  }
  const fernGeometry=new T.ConeGeometry(1,1,4);
  for(let i=0;i<8500;i++){const x=-850-random()*1740,z=(random()-.5)*2180;if(layout.isRoad(x,z,2))continue;batch('forest-ferns',groups['Northwood Forest'],fernGeometry,mats.fern,[x,layout.height(x,z)+.4,z],[1+random(),.8+random(),1+random()],[0,random()*6,0],{shadow:false});}
  for(let i=0;i<110;i++){const x=-950-random()*1540,z=(random()-.5)*1900;if(layout.isRoad(x,z,5))continue;const log=mesh(groups['Northwood Forest'],new T.CylinderGeometry(.7,.9,7+random()*9,7),mats.trunk,[x,layout.height(x,z)+.7,z],'Fallen log');log.rotation.set(Math.PI/2,random()*6,.12);}
  for(const t of [.15,.4,.67,.86]){const trail=layout.routes[2],p=trail.curve.getPointAt(t);box(root,[.25,3,.25],mats.trunk,[p.x+10,layout.height(p.x+10,p.z)+1.5,p.z]);sign(root,'NORTHWOOD  /  TRAIL',7.5,1.5,[p.x+10,layout.height(p.x+10,p.z)+3,p.z],Math.PI/2);}

  buildCity();
  const neighborhood=createNeighborhood(T,{root,layout,colliders,laserSurfaces,lamps,sign,windowMats});
  groups['Willowbrook Neighborhood']=neighborhood.root;buildingRecords.push(...neighborhood.buildings);
  const shopping=createShoppingDistrict(T,{root,layout,colliders,laserSurfaces,lamps,signals,sign,windowMats});
  groups['Eastgate Shopping District']=shopping.root;buildingRecords.push(...shopping.buildings);
  const transport=createTransportWorld(T,{root,layout,colliders,laserSurfaces,lamps,sign,windowMats});
  groups['Eastgate Airport']=transport.airport;groups['Eastgate Rail Station']=transport.station;buildingRecords.push(...transport.buildings);
  const sea=createOceanWorld(T,{scene,layout,colliders,laserSurfaces});
  const life=createCityLife(T,{root:groups['Eastgate City'],layout,random,signals,headlights,tailLights,canvasTexture:canvasFactory?texture:null,neighborhoodRoot:neighborhood.root,shopping,transport});
  neighborhood.resident=life.people.find(p=>p.role==='workshop');
  for(const [key,b] of batches){
    const instance=new T.InstancedMesh(b.geometry,b.mat,b.items.length);instance.name='World detail';instance.castShadow=b.shadow!==false;instance.receiveShadow=true;
    for(const [i,item]of b.items.entries()){dummy.position.fromArray(item.position);dummy.scale.fromArray(item.scale);dummy.rotation.fromArray(item.rotation||[0,0,0]);dummy.updateMatrix();instance.setMatrixAt(i,dummy.matrix);}
    instance.instanceMatrix.needsUpdate=true;instance.computeBoundingSphere();b.parent.add(instance);if(/^(forest-(trunk|broad|pine|ferns)|city-tree)/.test(key)){instance.userData.clearable=true;instance.userData.clearRadius=key.includes('ferns')?1:key.startsWith('city')?3:10;}if(b.surface){instance.userData.laserSurface=b.surface;laserSurfaces.push(instance);}
  }
  root.traverse(o=>{if(o.name==='Fallen log'){o.userData.clearable=true;o.userData.clearRadius=8;}});
  const guardrails=createRoadGuardrails(T,{root,layout,colliders,laserSurfaces}),obstacles=createObstacleIndex(colliders),clearance=createWorldClearance(T,{scene,colliders,laserSurfaces,terrainGeometry,terrainGeometries:[sea.terrain.geometry]});let baseSupport=null;
  function surfaceAt(x,z,ceiling=Infinity,padding=.8){
    let result={kind:layout.onBridge?.(x,z)?'bridge':layout.isWater?.(x,z)?'water':'terrain',y:layout.isWater?.(x,z)?layout.seaLevel:layout.height(x,z),roof:null};
    for(const p of transport.landings)if(x>=p.minX+padding&&x<=p.maxX-padding&&z>=p.minZ+padding&&z<=p.maxZ-padding&&p.y<=ceiling+.08&&p.y>result.y)result={kind:p.kind,y:p.y,roof:null};
    if(layout.inCity(x,z)||layout.inNeighborhood?.(x,z)||layout.inShopping?.(x,z)||layout.inTransport?.(x,z))for(const o of obstacles.nearby(x,z,2)){if(o.kind!=='building'||o.walkableRoof===false||Math.abs(x-o.x)>o.hx+.6-padding||Math.abs(z-o.z)>o.hz+.6-padding)continue;const y=layout.height(o.x,o.z)+o.height+.455;if(y<=ceiling+.08&&y>result.y)result={kind:'roof',y,roof:o};}
    return baseSupport?.(x,z,ceiling,padding,result)||result;
  }
  transport.flights.setSurfaceSampler((x,z)=>surfaceAt(x,z,Infinity,0));
  transport.flights.setBridgeSurfaces(sea.bridge);
  function flightFloor(x,z,cruise=220){let floor=Math.max(layout.height(x,z),layout.isWater(x,z)?layout.seaLevel:-Infinity)+cruise;for(const o of obstacles.nearby(x,z,14))floor=Math.max(floor,layout.height(o.x,o.z)+(o.height||0)+45);if(baseSupport)floor=Math.max(floor,baseSupport(x,z,Infinity,.8,{kind:'terrain',y:layout.height(x,z)}).y+70);const r=Math.hypot(x,z);if(r>385&&r<780)floor=Math.max(floor,325);return floor;}
  function mountainContact(position,padding=1,altitude=0){
    const r=Math.hypot(position.x,position.z);if(r<420-padding||r>740+padding||altitude>270)return false;
    const portal=Math.abs(position.z)<48-padding&&Math.abs(position.x)>390;
    if(portal&&altitude<26+Math.sqrt(Math.max(0,48*48-position.z*position.z))-5)return false;
    const target=r<580?420-padding:740+padding;position.x*=target/(r||1);position.z*=target/(r||1);return true;
  }
  const dryPositions=new WeakMap();
  function resolveShoreline(position){
    if(!layout.isWater(position.x,position.z)){dryPositions.set(position,{x:position.x,z:position.z});return false;}
    if(position.y>layout.seaLevel+4)return false;
    const safe=dryPositions.get(position)||layout.nearestDryPoint(position.x,position.z);
    if(safe){position.x=safe.x;position.z=safe.z;position.y=Math.max(position.y,layout.height(safe.x,safe.z));}
    return true;
  }
  function resolve(position,padding=1,altitude=0){const shoreline=resolveShoreline(position);const hit=obstacles.resolve(position,padding,altitude),mountain=mountainContact(position,padding,altitude),train=transport.rail.resolve(position,padding),plane=transport.flights.resolve(position,padding);return hit||mountain||shoreline||train||plane;}
  const pool=Array.from({length:8},()=>{const light=new T.PointLight('#ffe2a0',0,78,2);light.name='Nearby street light';root.add(light);return light;});
  let lightTimer=1,nearest=[];
  function update(dt,elapsed,position,radius,night,otherActors=[]){
    life.update(dt,elapsed,position,radius,otherActors);sea.update(dt,night);neighborhood.update(dt,elapsed);
    transport.update(dt,elapsed,[{position,radius},...otherActors,...life.cars.map(c=>({position:c.model.position,radius:3})),...life.people.filter(p=>!p.incapacitated).map(p=>({position:p.model.position,radius:.6}))]);
    for(const f of fountains){f.rotation.y=elapsed*.14;f.children.forEach((jet,i)=>{jet.scale.y=.85+Math.sin(elapsed*2.7+i)*.15;});}
    for(const m of windowMats)m.emissiveIntensity=night*1.4;
    headlights.emissiveIntensity=.15+night*3;tailLights.emissiveIntensity=.25+night*1.6;
    lightTimer+=dt;if(lightTimer>.5){lightTimer=0;nearest=lamps.map(l=>({l,d:(l.x-position.x)**2+(l.z-position.z)**2})).sort((a,b)=>a.d-b.d).slice(0,pool.length);}
    for(const [i,l]of pool.entries()){const item=nearest[i];if(!item){l.intensity=0;continue;}l.position.set(item.l.x,item.l.y,item.l.z);l.distance=item.l.always?110:52;l.intensity=item.l.always?2000:night*140;}
  }
  const dynamicRoots=[...life.cars.map(c=>c.model),...life.people.map(p=>p.model),...fountains,neighborhood.marker,transport.flights.root,...transport.aircraft,...transport.rail.trains.flatMap(t=>t.cars.map(c=>c.model)),...pool];
  const renderOptimization=freezeWorldMatrices(root,dynamicRoots);
  const sceneryBatches=createSceneryBatches(T,{root,dynamicRoots:[...dynamicRoots,...signals.flatMap(signal=>Object.values(signal.bulbs)),...transport.crossings.flatMap(c=>c.signals)]});
  const civilianBatches=createCivilianBatches(T,{root,models:[...life.cars.map(c=>c.model),...life.people.map(p=>p.model)]});
  return{root,renderOptimization,sceneryBatches,civilianBatches,groups,sea,life,neighborhood,shopping,transport,lamps,signals,labels,buildings:buildingRecords,forestTrees:treeRecords,roadMeshes,guardrails,clearance,obstacles,resolve,resolveShoreline,avoid:obstacles.avoid,update,surfaceAt,flightFloor,setBaseSupport(fn){baseSupport=fn;}};

  function buildCity(){
    const city=groups['Eastgate City'],{xs,zs}=layout.city;
    const paving=box(city,[1164,.08,1164],mats.asphalt,[1510,.005,0],'Eastgate street network');paving.castShadow=false;paving.userData.laserSurface='asphalt';laserSurfaces.push(paving);
    const wallMats=['#b7b0a1','#bf927c','#75909a','#9fafa9','#cfba96','#80949b','#b6bfc1'].map(color=>material(color));
    const brick=material('#8b6c5d'),wood=material('#987447'),parkGrass=material('#6e8b58'),red=material('#b65342'),blue=material('#3f6c89');
    const shops=['COFFEE & CO.','BAKERY','FRESH MARKET','BOOKSHOP','ARCADE','CORNER DELI','CYCLE SHOP','EASTGATE BANK','FLORIST','CITY PHARMACY','PIZZA HOUSE','GENERAL STORE'];
    const window=(key,mat,x,y,z,scale)=>batch(key,city,unitBox,mat,[x,y,z],scale,[0,0,0],{shadow:false});
    function bench(x,z,yaw=0){
      batch('bench-seats',city,unitBox,wood,[x,.75,z],[3,.15,.7],[0,yaw,0]);
      const dx=Math.sin(yaw)*-.32,dz=Math.cos(yaw)*-.32;batch('bench-backs',city,unitBox,wood,[x+dx,1.2,z+dz],[3,.7,.13],[0,yaw,0]);
      for(const s of [-1,1])batch('bench-legs',city,unitBox,mats.metal,[x+Math.cos(yaw)*s*1.05,.4,z-Math.sin(yaw)*s*1.05],[.14,.7,.5],[0,yaw,0]);
    }
    function streetTree(x,z,scale=1){
      batch('city-tree-trunks',city,new T.CylinderGeometry(.22,.34,5,7),mats.trunk,[x,2.5,z],[scale,scale,scale]);
      batch('city-tree-crowns',city,new T.IcosahedronGeometry(1,1),mats.leaf,[x,6.4*scale,z],[2.7*scale,3.4*scale,2.7*scale]);
      batch('city-tree-planters',city,unitBox,mats.concrete,[x,.25,z],[3.2,.4,3.2]);colliders.push({x,z,radius:.4,height:10,kind:'tree',clearRadius:3});
    }
    for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){
      const cx=(xs[i]+xs[i+1])/2,cz=(zs[j]+zs[j+1])/2,isPark=(i===2&&j===2)||(i===3&&j===3)||(i===0&&j===4);
      const block=box(city,[166,.22,166],mats.sidewalk,[cx,.16,cz],isPark?'City park sidewalks':'Raised city sidewalks');block.castShadow=false;
      if(isPark){
        box(city,[150,.13,150],parkGrass,[cx,.32,cz],'Park lawn');box(city,[7,.05,151],mats.sidewalk,[cx,.415,cz]);box(city,[151,.05,7],mats.sidewalk,[cx,.416,cz]);
        mesh(city,new T.CylinderGeometry(11,11,.7,32),mats.concrete,[cx,.75,cz],'Fountain basin');mesh(city,new T.CylinderGeometry(9.6,9.6,.08,32),mats.water,[cx,1.12,cz],'Fountain water');
        const jets=new T.Group();jets.position.set(cx,1.15,cz);city.add(jets);for(let k=0;k<8;k++){const a=k*Math.PI/4;const jet=mesh(jets,new T.CylinderGeometry(.12,.2,2.2,6),mats.water,[Math.sin(a)*3.5,1.1,Math.cos(a)*3.5]);jet.castShadow=false;}fountains.push(jets);
        colliders.push({x:cx,z:cz,radius:11,height:2,kind:'fountain'});
        for(const s of [-1,1])for(let k=-2;k<=2;k++){bench(cx+s*19,cz+k*19,s*Math.PI/2);streetTree(cx+s*(38+random()*20),cz+k*25,.95+random()*.35);}
        sign(city,'EASTGATE  /  CENTRAL PARK',19,2.1,[cx,3.1,cz+76]);continue;
      }
      for(const sx of [-1,1])for(const sz of [-1,1]){
        const x=cx+sx*39,z=cz+sz*39,w=50+random()*11,d=49+random()*12,central=Math.abs(cx-1510)<280&&Math.abs(cz)<300;
        let h=central?60+random()*100:14+random()*44,label=shops[(i*9+j*3+(sx+1)+(sz+1))%shops.length],special=null;
        if(i===0&&j===2&&sx===-1&&sz===-1){label='EASTGATE TRANSIT';h=18;special='transit';}
        if(i===1&&j===3&&sx===1&&sz===1){label='CITY HOSPITAL';h=38;special='hospital';}
        if(i===4&&j===4&&sx===-1&&sz===-1){label='PRIMARY SCHOOL';h=16;special='school';}
        if(i===0&&j===0&&sx===-1&&sz===-1){label='FIRE STATION';h=13;special='fire';}
        const wall=mesh(city,unitBox,special==='hospital'?wallMats[6]:special==='fire'?red:wallMats[(i+j+(sx>0?2:0)+(sz>0?1:0))%wallMats.length],[x,h/2+.28,z],label+' building');wall.scale.set(w,h,d);wall.userData.laserSurface='building';laserSurfaces.push(wall);
        colliders.push({x,z,hx:w/2,hz:d/2,height:h+.3,kind:'building'});buildingRecords.push({x,z,width:w,depth:d,height:h,label,special});
        batch('building-bases',city,unitBox,brick,[x,1.5,z],[w+1,2.4,d+1]);batch('roof-parapets',city,unitBox,mats.concrete,[x,h+.48,z],[w+1.2,.55,d+1.2]);
        if(h>25&&(i+j)%2===0){const pad=mesh(city,new T.RingGeometry(5.5,5.85,24),mats.yellow,[x,h+.79,z+7],'Rooftop landing pad');pad.rotation.x=-Math.PI/2;pad.castShadow=false;for(const side of [-1,1])box(city,[.5,.04,5.4],mats.white,[x+side*1.7,h+.79,z+7]);box(city,[3.4,.04,.5],mats.white,[x,h+.79,z+7]);}
        for(let n=0;n<2;n++){batch('roof-hvac',city,unitBox,mats.metal,[x-8+n*16,h+1.8,z-7],[7,2.4,5]);batch('roof-hvac-vents',city,unitBox,mats.concrete,[x-8+n*16,h+3.08,z-7],[5.5,.15,4]);}
        if(central){batch('roof-aerials',city,new T.CylinderGeometry(.12,.22,10,6),mats.metal,[x,h+5.5,z],[1,1,1]);}
        for(let floor=0;floor<Math.floor((h-6)/3.9);floor++)for(let col=0;col<5;col++){
          const y=7.2+floor*3.9,offset=(col-2)*w/6,offsetZ=(col-2)*d/6,lamp=random()>.23,which=Math.floor(random()*3),wm=lamp?windowMats[which]:darkGlass,key=lamp?'facade-windows-'+which:'facade-dark';
          for(const side of [-1,1]){window(key,wm,x+offset,y,z+side*(d/2+.045),[w/10,1.75,.075]);window(key,wm,x+side*(w/2+.045),y,z+offsetZ,[.075,1.75,d/10]);}
        }
        for(const side of [-1,1])window('storefront-glass',mats.glass,x,2.1,z+side*(d/2+.08),[w*.83,2.7,.12]);
        const front=z+sz*(d/2+.16),facing=sz>0?0:Math.PI;
        box(city,[2.1,2.9,.18],mats.metal,[x,1.8,front+sz*.04]);window('shop-doors',mats.glass,x,1.95,front+sz*.15,[1.7,2.3,.1]);
        sign(city,label,Math.min(24,w*.7),2.15,[x,4.35,front+sz*.12],facing,special==='hospital'?'#eceade':special==='fire'?'#9f3d35':i%2?'#3f655f':'#364e69',special==='hospital'?'#a44640':'#f2e6bd');
        if(!central){const awning=box(city,[w*.84,.22,2],(i+j)%2?blue:red,[x,3.1,front+sz*.75]);awning.rotation.x=-sz*.1;for(let k=0;k<6;k++)batch('awning-stripes',city,unitBox,mats.white,[x+(k-2.5)*w*.14,3.235,front+sz*.75],[w*.055,.025,1.95]);}
        if(special==='hospital'){box(city,[1,5,.14],red,[x,10.3,front+sz*.18]);box(city,[4,1,.15],red,[x,10.3,front+sz*.2]);}
        if(special==='fire')for(const s of [-1,1]){box(city,[8,4.6,.15],mats.metal,[x+s*13,2.6,front+sz*.18]);for(let k=0;k<4;k++)box(city,[7.8,.06,.18],mats.concrete,[x+s*13,1.1+k,front+sz*.29]);}
      }
      for(const sx of [-1,1])for(const sz of [-1,1])streetTree(cx+sx*73,cz+sz*56,.9+random()*.35);
      bench(cx-73,cz,Math.PI/2);bench(cx+73,cz,-Math.PI/2);
    }
    // Lane paint, crossings and stop lines follow the same grid as civilian routes.
    for(const z of zs)for(let x=940;x<2080;x+=8){if(xs.some(v=>Math.abs(x-v)<27))continue;batch('city-center-dashes',city,unitBox,mats.yellow,[x,.073,z],[3.8,.025,.17],[0,0,0],{shadow:false});for(const side of [-1,1])batch('city-road-edge-lines',city,unitBox,mats.white,[x,.073,z+side*11.4],[7.9,.025,.13],[0,0,0],{shadow:false});}
    for(const x of xs)for(let z=-570;z<570;z+=8){if(zs.some(v=>Math.abs(z-v)<27))continue;batch('city-vertical-dashes',city,unitBox,mats.yellow,[x,.074,z],[.17,.025,3.8],[0,0,0],{shadow:false});for(const side of [-1,1])batch('city-vertical-edges',city,unitBox,mats.white,[x+side*11.4,.074,z],[.13,.025,7.9],[0,0,0],{shadow:false});}
    const signalMaterials={red:new T.MeshBasicMaterial({color:'#ff5748'}),amber:new T.MeshBasicMaterial({color:'#ffca62'}),green:new T.MeshBasicMaterial({color:'#79e4b1'})},off=new T.MeshBasicMaterial({color:'#253633'});
    for(const x of xs)for(const z of zs){
      for(const side of [-1,1])for(let k=-5;k<=5;k++){batch('crosswalk-x',city,unitBox,mats.white,[x+k*1.9,.09,z+side*17],[1.12,.025,4.6],[0,0,0],{shadow:false});batch('crosswalk-z',city,unitBox,mats.white,[x+side*17,.09,z+k*1.9],[4.6,.025,1.12],[0,0,0],{shadow:false});}
      for(const [dx,dz,axis,yaw]of [[-17,15,'ew',-Math.PI/2],[17,-15,'ew',Math.PI/2],[-15,-17,'ns',Math.PI],[15,17,'ns',0]]){
        const group=new T.Group();group.position.set(x+dx,0,z+dz);group.rotation.y=yaw;group.name='Traffic signal';city.add(group);
        box(group,[.14,6.5,.14],mats.metal,[0,3.25,0]);box(group,[.65,1.8,.44],mats.metal,[0,6.05,.15]);const bulbs={};for(const [i,color]of ['red','amber','green'].entries())bulbs[color]=mesh(group,new T.SphereGeometry(.18,8,6),off,[0,6.58-i*.52,.4]);signals.push({axis,bulbs,materials:signalMaterials,off});
      }
    }
    for(const z of zs)for(let x=980;x<2070;x+=63){lamppost(x,z-17,.22);lamppost(x+26,z+17,.22);}
    // Bus shelters, benches and bicycle racks give streets a human scale.
    for(const [x,z]of [[1000,20],[1210,-210],[1450,210],[1770,400],[1980,-400],[1600,-550]]){
      const shelter=new T.Group();shelter.position.set(x,0,z);shelter.name='CityLink bus stop';city.add(shelter);
      box(shelter,[7,.16,3.4],mats.metal,[0,3.4,0]);box(shelter,[6.4,2.6,.1],mats.glass,[0,1.95,-1.5]);for(const s of [-1,1])box(shelter,[.15,3.2,.15],mats.metal,[s*3.1,1.8,-1.3]);bench(x,z,0);sign(shelter,'CITYLINK  /  07',5.5,.65,[0,3.08,1.73]);
      box(city,[.18,4,.18],mats.metal,[x+5,2,z]);sign(city,'BUS',1.2,1.6,[x+5,3.7,z+.1]);
    }
    for(let i=0;i<42;i++){
      const x=975+(i%6)*190,z=-495+Math.floor(i/6)*152;batch('street-bins',city,new T.CylinderGeometry(.35,.4,.95,8),mats.metal,[x,.72,z]);
      if(i%3===0)for(let k=0;k<4;k++)batch('bike-racks',city,new T.TorusGeometry(.55,.065,5,12,Math.PI),mats.metal,[x+k*1.1,1,z+2],[1,1,1],[0,Math.PI/2,0]);
    }
    sign(city,'WELCOME TO EASTGATE',39,4,[875,10.5,-20],-Math.PI/2);sign(city,'NORTHWOOD  ←  VIA TUNNEL',31,3,[905,7,19],-Math.PI/2);
  }
}
