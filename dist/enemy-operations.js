// Peaceful enemy work runs alongside the local combat brain. All supplies have
// real world pickups and an individual inventory; this director never fires.
export function createEnemyOperations(T,{layout,adapter,definition,now}){
 const plans=new Map(),history=[],stocks=new Map(),fallbackBags=new Map(),couriers=new Map();
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),island=p=>!!layout.island&&p.x>6500;
 const supplies=()=>typeof adapter.resources==='function'?adapter.resources():adapter.resources;
 const bag=id=>adapter.inventoryFor?.(id)||fallbackBags.get(id)||(()=>{const b={metal:0,pieces:0,cubes:0};fallbackBags.set(id,b);return b;})();
 const living=id=>{const v=adapter.vitals().get(id);return!!v&&v.health>0&&!['destroyed','broken'].includes(v.state);};
 function point(x,z){let p=new T.Vector3(x,layout.height(x,z),z);if(layout.isWater?.(x,z)){const dry=layout.nearestDryPoint?.(x,z);if(dry)p.set(dry.x,layout.height(dry.x,dry.z),dry.z);}layout.clampPosition(p);return p;}
 function routePoints(id,fallback){const route=layout.routes?.find(r=>r.id===id);return route?.curve?[.08,.32,.57,.82].map(t=>{const p=route.curve.getPointAt(t);return point(p.x,p.z);}):fallback.map(p=>point(...p));}
 const zones={
  clearing:routePoints('east-road',[[150,30],[330,15],[235,48],[-260,-40]]),
  forest:routePoints('forest-trail',[[-840,0],[-1540,-100],[-1990,210],[-1200,-460]]),
  city:[[940,190],[1510,190],[1890,-380],[1130,-190]].map(p=>point(...p))
 };
 if(layout.island){zones.desert=routePoints('desert-highway',[[8800,460],[9600,700],[11400,1100],[11500,-550]]);zones.redwoods=routePoints('redwood-trail',[[9400,-800],[10600,-1650],[11900,-450],[11500,-550]]);}
 const zoneNames={clearing:'Grassland',forest:'Northwood Forest',city:'Eastgate City',desert:'Sunreach Desert',redwoods:'Titanwood Redwoods'};
 const depots={autobot:{mainland:point(-80,100)},decepticon:{mainland:point(-1100,145)}};
 if(layout.island){depots.autobot.island=point(10500,800);depots.decepticon.island=point(8800,460);}
 let expeditionId=null,islandId=null,serial=0;
 function home(unit,p=unit.root.position){const side=definition(unit.id)?.faction||'decepticon',realm=island(p)?'island':'mainland';return{key:side+':'+realm,p:depots[side][realm]||depots[side].mainland};}
 function record(unit,event,job,extra={}){history.unshift({time:now(),id:unit.id,event,mission:job?.type,region:job?.region,...extra});history.splice(60);}
 function clearRoute(unit){unit.roadPath=null;unit.roadGoal=null;unit.roadIndex=0;unit.basePath=null;adapter.clearRoute?.(unit.id);}
 function releaseNode(job){if(job?.node?.enemyReservation===job){if(job.node.reservedBy===job.owner)job.node.reservedBy=null;delete job.node.enemyReservation;}if(job)job.node=null;}
 function release(id){const p=plans.get(id);if(p){releaseNode(p.job);if(p.job?.receiver&&couriers.get(p.job.receiver)===id)couriers.delete(p.job.receiver);p.job=null;}}
 function clear({resetStocks=false}={}){for(const id of plans.keys())release(id);plans.clear();couriers.clear();if(resetStocks)stocks.clear();history.length=0;}
 function prepare(ids){
  clear();const mobileGround=id=>!definition(id)?.titan&&!adapter.canFly(id)&&(adapter.mobile?.(id,adapter.travelForm(id))??true);
  expeditionId=layout.island?(ids.find(id=>mobileGround(id)&&adapter.travelForm(id)!==adapter.baseForm(id))||ids.find(mobileGround)||null):null;
  islandId=layout.island&&ids.length>1?[...ids].reverse().find(id=>id!==expeditionId&&!definition(id)?.titan)||null:null;
 }
 function deployment(id,index){
  const slot=id===expeditionId?3:id===islandId?4:index%8;
  const region=slot===2?'forest':slot===1||slot===3?'city':slot===4&&zones.desert?'desert':slot===5&&zones.redwoods?'redwoods':'clearing';
  const side=definition(id)?.faction||'decepticon',p=slot===0||slot===7?depots[side].mainland.clone():slot===3?point(2080,190):zones[region][index%zones[region].length].clone();
  return{position:point(p.x+(index%3-1)*5,p.z+(Math.floor(index/3)%3-1)*5),region,expedition:id===expeditionId};
 }
 function plan(unit){if(!plans.has(unit.id))plans.set(unit.id,{unit,sequence:0,region:island(unit.root.position)?'desert':unit.root.position.x< -805?'forest':unit.root.position.x>850?'city':'clearing',job:null,ignored:new Map()});return plans.get(unit.id);}
 function setGoal(unit,job,p){job.goal=p.clone();job.lastPosition=unit.root.position.clone();job.checkedAt=now();job.stuck=0;job.deadline=now()+Math.max(120,distance(unit.root.position,p)/Math.max(4,adapter.walkSpeed?.(unit.id)||8)*2.5+120);unit.goal=job.goal.clone();unit.until=job.deadline;clearRoute(unit);}
 function makeJob(unit,type,region){release(unit.id);const p=plan(unit),job={serial:++serial,owner:unit.id,type,region:zones[region]?region:p.region,phase:'travel',count:0,timer:0,started:now()};p.job=job;return job;}
 function patrol(unit,region){
  const p=plan(unit),job=makeJob(unit,'patrol',region),points=zones[job.region];let i=0,best=Infinity;
  for(let n=0;n<points.length;n++){const d=distance(unit.root.position,points[n]);if(d<best){best=d;i=n;}}
  if(best<65)i=(i+1)%points.length;job.index=i;job.legs=0;setGoal(unit,job,points[i]);return job;
 }
 function candidates(unit,type){
  const p=plan(unit),v=adapter.vitals().get(unit.id),wantCube=type==='resupply'||v.energy/v.maxEnergy<.55;
  const nodes=(supplies()?.nodes||[]).filter(n=>n.available&&n.collectible!==false&&!n.reservedBy&&!layout.isWater?.(n.position.x,n.position.z)&&island(n.position)===island(unit.root.position)&&now()>=(p.ignored.get(n.id)||0)&&(type==='metal'?n.type==='metal':type==='resupply'?n.type==='cubes':['pieces','cubes'].includes(n.type)));
  nodes.sort((a,b)=>(wantCube?(a.type==='cubes'?0:1)-(b.type==='cubes'?0:1):0)||distance(unit.root.position,a.position)-distance(unit.root.position,b.position));
  return nodes;
 }
 function claim(unit,job){
  const n=candidates(unit,job.type)[0];if(!n)return false;job.node=n;n.reservedBy=unit.id;n.enemyReservation=job;job.phase='travel';setGoal(unit,job,point(n.position.x,n.position.z));return true;
 }
 function gather(unit,type,region){const job=makeJob(unit,type,region);if(!claim(unit,job))return patrol(unit,region);return job;}
 function next(unit){
  const p=plan(unit),v=adapter.vitals().get(unit.id);p.sequence++;
  // Revisit both landmasses through real journeys, rather than periodically
  // resetting a long trip to headquarters. City Titans remain on their landmass.
  if(zones.desert&&p.sequence%4===0&&!definition(unit.id)?.titan){p.region=island(unit.root.position)?['forest','city','clearing'][p.sequence%3]:p.sequence%8===0?'redwoods':'desert';return patrol(unit,p.region);}
  if(v.energy/v.maxEnergy<.55&&!bag(unit.id).cubes)return gather(unit,'energon',p.region);
  return p.sequence%3===1?gather(unit,'metal',p.region):p.sequence%3===2?gather(unit,'energon',p.region):patrol(unit,p.region);
 }
 function register(unit,index){const start=deployment(unit.id,index),p=plan(unit);p.region=start.region;
  const job=start.expedition&&zones.desert?patrol(unit,'desert'):index%3===1?gather(unit,'metal',p.region):index%3===2?gather(unit,'energon',p.region):patrol(unit,p.region);publish(unit,job);return job;
 }
 function drink(id){const v=adapter.vitals().get(id),b=bag(id);if(!v||!living(id)||!b.cubes||v.energy>=v.maxEnergy-.001)return false;
  if(adapter.drinkEnergon)return adapter.drinkEnergon(id);b.cubes--;adapter.vitals().restore(id,.25);return true;
 }
 function maintain(unit){const v=adapter.vitals().get(unit.id);if(living(unit.id)&&v.energy/v.maxEnergy<=.35)drink(unit.id);}
 function waiting(unit){unit.velocity.set(0,0,0);unit.state='awaiting-energon';unit.root.userData.battleState='awaiting-energon';unit.root.userData.battleTask='Awaiting an Energon delivery';suspend(unit,0);}
 function supplyJob(unit,units){
  const p=plan(unit),v=adapter.vitals().get(unit.id);if(v.energy/v.maxEnergy<.4||p.job?.type==='resupply')return null;
  const patient=units.filter(a=>a.id!==unit.id&&living(a.id)&&!couriers.has(a.id)&&adapter.vitals().get(a.id).energy/adapter.vitals().get(a.id).maxEnergy<.12&&island(a.root.position)===island(unit.root.position)&&distance(a.root.position,unit.root.position)<1800).sort((a,b)=>distance(a.root.position,unit.root.position)-distance(b.root.position,unit.root.position))[0];
  if(!patient)return null;
  if(!bag(unit.id).cubes&&!candidates(unit,'resupply').length)return null;
  const job=makeJob(unit,'resupply',p.region);job.receiver=patient.id;couriers.set(patient.id,unit.id);
  if(bag(unit.id).cubes){job.phase='deliver';setGoal(unit,job,patient.root.position);}else if(!claim(unit,job)){release(unit.id);return null;}
  record(unit,'courier-dispatched',job,{receiver:patient.id});return job;
 }
 function publish(unit,job){
  const returning=['return','unload'].includes(job.phase),collecting=job.phase==='collect';
  unit.state=job.type==='resupply'?'resupplying':returning?'delivering':job.type==='patrol'?'patrolling':job.type==='metal'?'gathering-metal':'gathering-energon';
  const task=job.type==='patrol'?'Patrol':job.type==='resupply'?'Energon delivery':returning?'Return supplies':job.type==='metal'?'Collect metal':'Collect Energon';
  unit.root.userData.battleTask=task+' · '+zoneNames[job.region];unit.root.userData.assignment={type:job.type,phase:job.phase,region:job.region,collected:job.count,receiver:job.receiver||null};
  unit.goal=job.goal.clone();return{goal:job.goal.clone(),stop:collecting||job.phase==='unload',walking:collecting||job.phase==='unload'||job.type!=='patrol'&&distance(unit.root.position,job.goal)<28,needsDetour:job.detourUntil>now()||distance(unit.root.position,job.goal)<90,type:job.type,phase:job.phase};
 }
 function finish(unit,job){record(unit,'completed',job,{collected:job.count});const p=plan(unit);if(job.type==='patrol')p.region=job.region;release(unit.id);return next(unit);}
 function returning(unit,job){releaseNode(job);job.phase='return';setGoal(unit,job,home(unit,job.goal).p);}
 function suspend(unit,dt){const p=plans.get(unit.id),job=p?.job;if(!job)return;job.deadline+=dt;job.lastPosition.copy(unit.root.position);job.checkedAt=now();}
 function directive(unit,dt,units=[]){
  const p=plan(unit);let job=p.job;
  if(!job)job=next(unit);
  const vitality=adapter.vitals().get(unit.id);
  if(vitality.energy/vitality.maxEnergy<.3&&!bag(unit.id).cubes&&!['energon','resupply'].includes(job.type)&&now()>=(p.energySearchAt||0)){
   p.energySearchAt=now()+20;
   // A search with no available supplies must not discard a bridge crossing.
   if(candidates(unit,'energon').length)job=gather(unit,'energon',p.region);
  }
  const rescue=supplyJob(unit,units);if(rescue)job=rescue;
  if(job.type==='resupply'){
   const patient=units.find(a=>a.id===job.receiver);
   if(!patient||!living(job.receiver)||adapter.vitals().get(job.receiver).energy/adapter.vitals().get(job.receiver).maxEnergy>=.2){job=finish(unit,job);return publish(unit,job);}
   if(job.phase==='deliver'&&!bag(unit.id).cubes){if(!claim(unit,job)){job=finish(unit,job);return publish(unit,job);}}
   if(job.phase==='deliver'){
    if(distance(job.goal,patient.root.position)>10)setGoal(unit,job,patient.root.position);
    if(distance(unit.root.position,patient.root.position)<4&&Math.abs(unit.root.position.y-patient.root.position.y)<5&&bag(unit.id).cubes>0){bag(unit.id).cubes--;bag(job.receiver).cubes++;drink(job.receiver);record(unit,'delivered-energon',job,{receiver:job.receiver});job=finish(unit,job);}
   }
  }
  if(job.type==='patrol'){
   const radius=adapter.canFly(unit.id)?45:12;
   if(distance(unit.root.position,job.goal)<radius){job.legs++;if(job.legs>=3)job=finish(unit,job);else{job.index=(job.index+1)%zones[job.region].length;setGoal(unit,job,zones[job.region][job.index]);}}
  }else if(job.phase==='travel'||job.phase==='collect'){
   const node=job.node,owned=node&&!node.available&&node.collectedBy===unit.id;
   if(!node||!node.available&&!owned||node.reservedBy&&node.reservedBy!==unit.id){releaseNode(job);if(!claim(unit,job)){if(job.count)returning(unit,job);else job=patrol(unit,p.region);}}
   else if(owned||distance(unit.root.position,node.position)<=3.2&&Math.abs(unit.root.position.y-node.position.y)<4&&(adapter.ready?.(unit.id)??true)&&(adapter.form?.(unit.id)??adapter.baseForm(unit.id))===adapter.baseForm(unit.id)){
    job.phase='collect';job.timer+=dt;
    if(owned||job.timer>=1.6){const type=node.type;if(owned||supplies()?.collect(node)){
      if(!owned){bag(unit.id)[type]++;node.collectedBy=unit.id;}job.count++;record(unit,'collected',job,{resource:type,node:node.id});releaseNode(job);job.timer=0;
      if(job.type==='resupply'){const patient=units.find(a=>a.id===job.receiver);if(patient){job.phase='deliver';setGoal(unit,job,patient.root.position);}else job=finish(unit,job);}
      else if(job.count>=3||!claim(unit,job))returning(unit,job);
     }else{releaseNode(job);if(!claim(unit,job))job=patrol(unit,p.region);}}
   }else if(job.phase==='collect'){job.phase='travel';job.timer=0;}
  }else if(job.phase==='return'&&distance(unit.root.position,job.goal)<9&&Math.abs(unit.root.position.y-job.goal.y)<5){job.phase='unload';job.timer=0;}
  else if(job.phase==='unload'){
   job.timer+=dt;if(job.timer>=2){if(job.type==='metal'){const amount=bag(unit.id).metal,key=home(unit).key;bag(unit.id).metal=0;stocks.set(key,(stocks.get(key)||0)+amount);record(unit,'deposited-metal',job,{amount,depot:key});}job=finish(unit,job);}
  }
  // Progress is measured on the actual actor. A blocked pickup releases its
  // reservation; a long island journey is rerouted, never aborted after 90 s.
  if(now()-job.checkedAt>=12){
   const moving=distance(unit.root.position,job.lastPosition),ready=adapter.ready?.(unit.id)??true;
   if(!['collect','unload'].includes(job.phase)&&ready&&moving<2){job.stuck+=12;job.detourUntil=now()+18;clearRoute(unit);record(unit,'rerouting',job);
    if(job.stuck>=36){if(job.node){p.ignored.set(job.node.id,now()+120);releaseNode(job);if(!claim(unit,job))job=job.count?(returning(unit,job),job):patrol(unit,p.region);}else if(job.type==='patrol'){job.index=(job.index+1)%zones[job.region].length;setGoal(unit,job,zones[job.region][job.index]);}}}
   else job.stuck=0;job.lastPosition.copy(unit.root.position);job.checkedAt=now();
  }
  if(now()>job.deadline){clearRoute(unit);job.deadline=now()+Math.max(120,distance(unit.root.position,job.goal)/4+120);record(unit,'extended-route',job);}
  return publish(unit,job);
 }
 function assign(unit,type,region=plan(unit).region){const job=type==='patrol'?patrol(unit,region):gather(unit,type,region);publish(unit,job);return job;}
 return{prepare,deployment,register,directive,maintain,waiting,suspend,release,clear,assign,plans,stocks,depots,history,zones,zoneNames,bagFor:bag};
}
