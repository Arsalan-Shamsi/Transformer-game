import {createTransformerVitals} from './transformer-vitals.js';
import {createMissionResources} from './mission-resources.js';
import {createMissionUI} from './mission-ui.js';
import {createEnergonInventory} from './energon-inventory.js';

export const MISSION_TYPES={
  metal:{title:'Gather metal',description:'Transform, travel to salvage, collect three loads per worker and return them to the clearing stockpile.',resource:'metal'},
  energon:{title:'Make Energon',description:'Hound, Mirage and Bluestreak walk one Energon piece each to Omega Supreme’s rocket base. One piece makes one purple cube.'},
  pieces:{title:'Gather Energon pieces',description:'Each worker gathers three pieces into their own inventory for Energon production.',resource:'pieces'},
  patrol:{title:'Patrol',description:'Visit the selected region, scan each checkpoint, then return to the clearing.'}
};

export function createMissionSystem(T,{scene,layout,people,definitions,adapter,document=null}){
  const vitals=createTransformerVitals(definitions,{getForm:adapter.form,ready:adapter.ready}),resources=createMissionResources(T,{scene,layout,people});
  const {depot,base,bay,stock,distance}=resources,jobs=new Map(),bags=new Map(),bars=new Map(),history=[],drinks=[];
  let time=0,production=false,medicTarget=null,medicTimer=0,ratchetReserveTimer=0,temporaryMedic=false,refreshTime=0,omegaAnchor=null,idleTime=0,lastCommander=null;
  const say=message=>adapter.notice?.(message),rootFor=id=>adapter.rootFor(id),name=id=>adapter.name(id);
  const definitionsById=new Map(definitions.map(d=>[d.id,d]));
  const repairRoot=id=>adapter.repairRootFor?.(id)||rootFor(id);
  const repairRange=10;
  const emptyBag=()=>({metal:0,pieces:0,cubes:0});
  function bagFor(id){if(!bags.has(id))bags.set(id,emptyBag());return bags.get(id);}
  function result(ok,message){say(message);ui?.refresh();return{ok,message};}
  function releaseCargo(job){if(job.cargo){if(!job.cargo.owned){if(job.cargo.type==='metal')stock.metal+=job.cargo.amount;else bagFor(job.id)[job.cargo.type]+=job.cargo.amount;}job.cargo=null;}job.cargoModel?.removeFromParent();job.cargoModel=null;}
  function clearReservation(job){if(job.node?.reservedBy===job.id)job.node.reservedBy=null;job.node=null;}
  function recall(id,announce=false){
    if(id==='omega')omegaAnchor=null;
    if(id==='ratchet'&&medicTarget){const patient=vitals.get(medicTarget);if(patient?.health>0)patient.state='exhausted';medicTarget=null;medicTimer=0;beam.visible=false;}
    if(production&&['omega','hound','mirage','bluestreak'].includes(id)){for(const key of ['omega','hound','mirage','bluestreak'])stopJob(key);production=false;}
    else stopJob(id);
    if(announce)result(true,name(id)+' recalled. Carried supplies stay with the Transformer.');
  }
  function stopJob(id,deposit=false){const j=jobs.get(id);if(!j)return;if(j.type==='repair')beam.visible=false;clearReservation(j);if(j.cargo&&!deposit&&!j.cargo.owned){bagFor(id)[j.cargo.type]+=j.cargo.amount;j.cargo=null;}releaseCargo(j);jobs.delete(id);adapter.clearRoute?.(id);}
  function cancelAll(){for(const id of [...jobs.keys()])stopJob(id,true);inventory.cancelRefining();omegaAnchor=null;production=false;medicTarget=null;medicTimer=0;beam.visible=false;if(temporaryMedic)adapter.dismissMedic?.();temporaryMedic=false;ui?.refresh();}
  function eligible(id){return !jobs.has(id)&&!vitals.isExhausted(id)&&adapter.canAssign(id);}
  function assign(type,ids,region='clearing'){
    if(!MISSION_TYPES[type])return result(false,'Choose a mission first.');
    if(type==='energon')return startProduction();
    const crew=[...new Set(ids)];if(!crew.length)return result(false,'Choose at least one available Transformer.');
    if(crew.some(id=>!eligible(id)||id==='omega'))return result(false,'Choose available teammates. Omega Supreme is reserved for Energon production.');
    for(const id of crew){jobs.set(id,{id,type,region,phase:type==='patrol'?'patrol':'find',done:0,quota:3,timer:0,cargo:null,waypoint:0});adapter.clearRoute?.(id);}
    return result(true,crew.length+' Transformer'+(crew.length===1?'':'s')+' dispatched · '+MISSION_TYPES[type].title);
  }
  function startProduction(){
    if(production)return result(false,'An Energon batch is already in progress.');
    if(adapter.faction()!=='autobot')return result(false,'Energon production is an Autobot operation. Switch to the Autobots to use Omega Supreme.');
    adapter.prepareProduction?.();
    const ids=['hound','mirage','bluestreak','omega'];
    if(ids.some(id=>id==='omega'&&omegaAnchor?!rootFor(id)||vitals.isExhausted(id):!eligible(id)))return result(false,'Hound, Mirage, Bluestreak and Omega Supreme must all be available and energized.');
    production=true;
    for(const [i,id]of ids.entries()){if(id==='omega'&&omegaAnchor)continue;jobs.set(id,{id,type:'energon',phase:id==='omega'?'base':'stock',slot:i,timer:0,cargo:null,done:0,quota:1});adapter.clearRoute?.(id);}
    return result(true,'Energon team dispatched. Omega Supreme is deploying his rocket base.');
  }
  function toggleOmegaBase(){
    if(!rootFor('omega')||adapter.faction()!=='autobot')return result(false,'Omega Supreme is available with the Autobots.');
    if(vitals.isExhausted('omega'))return result(false,'Omega Supreme needs Ratchet or his own Energon before transforming.');
    if(adapter.current()==='omega'){adapter.toggleControlledOmega?.();return{ok:true};}
    const deploying=jobs.get('omega')?.type==='omega-base'&&jobs.get('omega').desired===1;
    const retract=deploying||production||adapter.form('omega')===1;
    if(production){for(const id of ['hound','mirage','bluestreak'])stopJob(id);production=false;}
    stopJob('omega');omegaAnchor=retract?null:rootFor('omega').position.clone();
    jobs.set('omega',{id:'omega',type:'omega-base',phase:'base',desired:retract?0:1,anchor:rootFor('omega').position.clone()});adapter.clearRoute?.('omega');
    return result(true,retract?'Omega Supreme, return to robot mode.':'Omega Supreme, deploy rocket base · E refines your own pieces nearby');
  }
  const basePosition=()=>omegaAnchor||base;
  function patrolPoints(region){if(region==='city')return[[940,0],[1130,-190],[1510,-190],[1510,190],[1130,190],[940,0]];if(region==='forest')return[[-840,0],[-1090,145],[-1540,-100],[-1990,210],[-1610,-285],[-840,0]];return[[80,-35],[210,45],[330,15],[-70,-51],[-260,-40],[-340,8]];}
  const point=(x,z)=>new T.Vector3(x,layout.height(x,z),z);
  const refineryGoal=slot=>(rootFor('omega')?.position||basePosition()).clone().add(new T.Vector3(-19-((slot||0)%2),0,2+(slot||0)*3.5));
  function targetFor(j){
    if(j.type==='repair')return (repairRoot(j.target)?.position||repairRoot('ratchet')?.position||depot).clone().add(new T.Vector3(6,0,0));
    if(j.type==='refinery')return refineryGoal(j.slot);
    if(j.type==='supply')return j.node?.position||rootFor(j.id)?.position||depot;
    if(j.type==='omega-base')return j.anchor;
    if(j.type==='rescue'){const r=rootFor(j.target);if(!r)return depot;return adapter.rescuePoint?.(r.position)||r.position.clone();}
    if(j.type==='medic-return')return depot;
    if(j.type==='energon'){if(j.id==='omega')return basePosition();if(j.phase==='base'||j.phase==='refine')return refineryGoal(j.slot);if(j.phase==='stock'&&j.node)return j.node.position;return rootFor(j.id)?.position||depot;}
    if(j.phase==='contact')return adapter.commanderPosition?.().clone()||depot;
    if(j.phase==='return'||j.phase==='unload')return depot;
    if(j.type==='patrol'){const p=patrolPoints(j.region)[j.waypoint];return p?point(...p):depot;}
    return j.node?.position||rootFor(j.id)?.position||depot;
  }
  function directive(id){
    if(isReceivingRepair(id))return{goal:repairRoot(id).position.clone(),form:adapter.baseForm(id),stop:true};
    const j=jobs.get(id);if(vitals.isExhausted(id))return{goal:rootFor(id)?.position.clone()||depot,form:adapter.form(id),stop:true};
    if(!j)return null;
    if(j.type==='repair'){
      const r=repairRoot(id),patient=repairRoot(j.target),near=r&&patient&&r.position.distanceTo(patient.position)<=18;
      return{goal:targetFor(j),form:near?adapter.baseForm(id):null,stop:!!repairContact(r,patient),walking:!!near};
    }
    if(j.type==='omega-base')return{goal:j.anchor,form:j.desired,stop:true};
    const goal=targetFor(j),forceWalk=(j.type==='energon'&&j.id!=='omega')||j.type==='refinery'&&distance(rootFor(id)?.position||depot,goal)<55;
    return{goal,form:j.id==='omega'&&j.phase==='base'?(distance(rootFor(id)?.position||depot,basePosition())<3?1:0):forceWalk?0:null,stop:['collect','unload','refine','scan','stabilize'].includes(j.phase)||j.type==='energon'&&j.id==='omega'&&distance(rootFor(id)?.position||depot,basePosition())<3,walking:forceWalk};
  }
  function arrived(j,radius=4){const r=rootFor(j.id);if(!r||distance(r.position,targetFor(j))>radius)return false;if(j.type==='rescue'||j.type==='medic-return')return adapter.ready(j.id);return adapter.ready(j.id)&&Math.abs(r.position.y-layout.height(r.position.x,r.position.z))<5&&(adapter.form(j.id)===adapter.baseForm(j.id)||j.id==='omega'&&adapter.form(j.id)===1);}
  function carry(j,type,amount=1,owned=false){j.cargo={type,amount,owned};}
  function finish(j,message){releaseCargo(j);clearReservation(j);jobs.delete(j.id);adapter.clearRoute?.(j.id);history.unshift({title:message,time});if(history.length>5)history.pop();}
  function tickJobs(dt){
    for(const j of [...jobs.values()]){
      if(vitals.isExhausted(j.id))continue;
      if(j.type==='omega-base'){if(j.desired===0&&adapter.form('omega')===0&&adapter.ready('omega'))stopJob('omega');continue;}
      if(j.type!=='supply'&&j.node&&!j.node.available&&j.node.collectedBy!==j.id){clearReservation(j);j.phase=j.type==='energon'?'stock':'find';}
      const type=MISSION_TYPES[j.type];
      if(type?.resource){
        if(j.phase==='find'){j.node=resources.nearest(rootFor(j.id)?.position||depot,type.resource);if(j.node){j.node.reservedBy=j.id;j.phase='travel';}}
        else if(j.phase==='travel'&&arrived(j)){j.phase='collect';j.timer=1.6;}
        else if(j.phase==='collect'){j.timer-=dt;if(j.timer<=0){const alreadyOwned=j.node?.collectedBy===j.id&&!j.node.available;if(alreadyOwned||resources.collect(j.node)){if(!alreadyOwned){bagFor(j.id)[type.resource]++;j.node.collectedBy=j.id;}carry(j,type.resource,1,true);j.phase='return';}else j.phase='find';clearReservation(j);}}
        else if(j.phase==='return'&&arrived(j,5)){j.phase='unload';j.timer=1;}
        else if(j.phase==='unload'){j.timer-=dt;if(j.timer<=0){if(j.cargo?.type==='metal'){const amount=Math.min(bagFor(j.id).metal,j.cargo.amount);bagFor(j.id).metal-=amount;stock.metal+=amount;}releaseCargo(j);j.done++;if(j.done>=j.quota)finish(j,name(j.id)+' completed '+type.title);else j.phase='find';}}
      }else if(j.type==='patrol'){
        if(j.phase!=='contact'&&adapter.faction()==='autobot'&&rootFor(j.id)&&adapter.detectPatrol?.(j.id,rootFor(j.id).position)){j.phase='contact';adapter.clearRoute?.(j.id);}
        if(j.phase==='contact'){if(arrived(j,12))finish(j,name(j.id)+' returned with an enemy patrol report');continue;}
        if(j.phase==='patrol'&&arrived(j,7)){j.phase='scan';j.timer=2;}
        else if(j.phase==='scan'){j.timer-=dt;if(j.timer<=0){j.waypoint++;j.done++;j.phase=j.waypoint>=patrolPoints(j.region).length?'return':'patrol';}}
        else if(j.phase==='return'&&arrived(j,5))finish(j,name(j.id)+' finished the '+j.region+' patrol');
      }else if((j.type==='energon'&&j.id!=='omega')||j.type==='refinery'){
        if(j.phase==='stock'){
          if(bagFor(j.id).pieces>0){clearReservation(j);j.phase='base';}
          else if(!j.node){j.node=resources.nearest(rootFor(j.id)?.position||depot,'pieces');if(j.node)j.node.reservedBy=j.id;}
          else if(arrived(j,3)&&resources.collect(j.node)){j.node.collectedBy=j.id;bagFor(j.id).pieces++;clearReservation(j);}
        }
        else if(j.phase==='base'&&arrived(j,2)&&inventory.canRefine(j.id)){
          j.completedBefore=inventory.completed.get(j.id)||0;if(inventory.startRefine(j.id))j.phase='refine';
          else if(!bagFor(j.id).pieces)finish(j,name(j.id)+' has no pieces left to refine');
        }
        else if(j.phase==='refine'&&!inventory.refining.has(j.id)){
          if((inventory.completed.get(j.id)||0)>j.completedBefore){j.done++;if(j.type==='refinery'&&j.done<j.quota&&bagFor(j.id).pieces>0&&adapter.form('omega')===1)j.phase='base';else finish(j,name(j.id)+' supplied purple cubes to Omega’s stacks');}
          else if(adapter.form('omega')===1&&adapter.ready('omega'))j.phase='base';
          else finish(j,name(j.id)+' kept the unfinished piece after the refinery closed');
        }
      }else if(j.type==='supply'){
        if(j.node?.collectedBy===j.id&&!j.node.available||bagFor(j.id).cubes>0)finish(j,name(j.id)+' collected their share of Energon');
        else if(!j.node?.available){j.node=nearestOutput(rootFor(j.id)?.position||depot);if(!j.node)finish(j,name(j.id)+' is waiting for the next Energon output');}
      }
    }
    if(production&&![...jobs.values()].some(j=>j.type==='energon'&&j.id!=='omega')){if(!omegaAnchor)stopJob('omega');production=false;say('Energon batch complete. Purple cubes are stacking around Omega Supreme’s base.');}
  }
  const beam=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),new T.LineBasicMaterial({color:'#8af3ed',transparent:true,opacity:.9}));beam.name='Ratchet stabilization beam';beam.visible=false;scene.add(beam);
  function medicalBeam(a,b,color){
    const p=beam.geometry.attributes.position;
    p.setXYZ(0,a.position.x,a.position.y+3,a.position.z);
    p.setXYZ(1,b.position.x,b.position.y+2,b.position.z);
    p.needsUpdate=true;beam.geometry.computeBoundingSphere();beam.material.color.set(color);beam.visible=true;
  }
  function repairContact(medic,patient){
    if(!medic||!patient||medic.position.distanceTo(patient.position)>repairRange)return false;
    return adapter.repairReachable?.(medic.position.clone().add(new T.Vector3(0,3,0)),patient.position.clone().add(new T.Vector3(0,2,0)))??true;
  }
  function damagedAllies(){
    return (adapter.repairActors?.()||adapter.actors()).filter(a=>{
      const v=vitals.get(a.id),r=repairRoot(a.id);
      const faction=adapter.actorFaction?.(a.id)||definitionsById.get(a.id)?.faction||adapter.faction();
      return a.id!=='ratchet'&&faction==='autobot'&&r?.visible&&v?.health>0&&v.health<v.maxHealth-.01&&!adapter.isDestroyed?.(a.id)&&(adapter.repairAccessible?.(a.id)??true);
    });
  }
  function isReceivingRepair(id){
    const job=jobs.get('ratchet'),r=repairRoot('ratchet'),patient=repairRoot(id);
    return id!==adapter.current()&&job?.type==='repair'&&job.target===id&&repairContact(r,patient);
  }
  function startRepair(target,manual=false){
    stopJob('ratchet');jobs.set('ratchet',{id:'ratchet',target,type:'repair',phase:'travel',manual});
    adapter.clearRoute?.('ratchet');
    if(rootFor(target))say('Ratchet is responding to '+name(target)+' for repairs.');
  }
  function tickRepairs(dt){
    const medic=repairRoot('ratchet'),v=vitals.get('ratchet');
    let job=jobs.get('ratchet');
    const available=medic?.visible&&v?.health>0&&v.energy>0&&!adapter.isDestroyed?.('ratchet')&&!temporaryMedic;
    if(!available){if(job?.type==='repair')stopJob('ratchet');return;}
    if(!job&&adapter.current()!=='ratchet'&&!medicTarget){
      const patient=damagedAllies().filter(a=>{const s=vitals.get(a.id);return s.health/s.maxHealth<=.9;}).sort((a,b)=>{
        const av=vitals.get(a.id),bv=vitals.get(b.id);
        return av.health/av.maxHealth-bv.health/bv.maxHealth||medic.position.distanceTo(repairRoot(a.id).position)-medic.position.distanceTo(repairRoot(b.id).position);
      })[0];
      if(patient){startRepair(patient.id);job=jobs.get('ratchet');}
    }
    if(job?.type!=='repair')return;
    const patient=repairRoot(job.target),health=vitals.get(job.target);
    if(!patient?.visible||!health||health.health<=0||adapter.isDestroyed?.(job.target)||health.health>=health.maxHealth-.01||!job.manual&&adapter.repairAccessible?.(job.target)===false){stopJob('ratchet');return;}
    const near=medic.position.distanceTo(patient.position)<=repairRange;
    const robot=adapter.form('ratchet')===adapter.baseForm('ratchet')&&adapter.ready('ratchet');
    if(job.manual&&(adapter.current()!=='ratchet'||!near||!robot)){stopJob('ratchet');return;}
    if(near&&robot&&repairContact(medic,patient)){
      job.phase='repairing';vitals.repair(job.target,health.maxHealth*.04*dt);medicalBeam(medic,patient,'#7bffaa');
      if(health.health>=health.maxHealth-.01){health.health=health.maxHealth;stopJob('ratchet');if(rootFor(job.target))say(name(job.target)+' fully repaired.');}
    }else{job.phase='travel';beam.visible=false;}
  }
  function tickRescue(dt){
    if(adapter.isDestroyed?.('ratchet')||medicTarget&&adapter.isDestroyed?.(medicTarget)){recall('ratchet');return;}
    if(medicTarget&&!vitals.isExhausted(medicTarget)){if(medicTarget!=='ratchet')jobs.set('ratchet',{id:'ratchet',type:'medic-return',phase:'return'});medicTarget=null;medicTimer=0;beam.visible=false;}
    if(!medicTarget){const candidate=adapter.actors().find(a=>vitals.isExhausted(a.id)&&a.id!=='ratchet');if(candidate){
      if(adapter.current()==='ratchet'){const alternate=adapter.canRelinquish?.()===false?null:adapter.actors().find(a=>a.id!=='ratchet'&&!vitals.isExhausted(a.id)&&!jobs.has(a.id));if(alternate)adapter.takeControl?.(alternate.id);}
      if(adapter.current()!=='ratchet'){
        stopJob('ratchet');const support=adapter.ensureMedic(depot);temporaryMedic=temporaryMedic||support;medicTarget=candidate.id;jobs.set('ratchet',{id:'ratchet',target:candidate.id,type:'rescue',phase:'travel'});adapter.clearRoute?.('ratchet');say(name(candidate.id)+' is out of energy. Ratchet is responding.');
      }
    }}
    if(vitals.isExhausted('ratchet')){ratchetReserveTimer+=dt;if(ratchetReserveTimer>=6){vitals.restore('ratchet',.35);ratchetReserveTimer=0;say('Ratchet activated his emergency stabilizer.');}}
    const j=jobs.get('ratchet');if(j?.type==='rescue'){
      if(arrived(j,5)){j.phase='stabilize';medicTimer+=dt;vitals.get(medicTarget).state='stabilizing';
        const a=rootFor('ratchet'),b=rootFor(medicTarget);if(a&&b)medicalBeam(a,b,'#8af3ed');
        if(medicTimer>=6){vitals.restore(medicTarget,.35);say(name(medicTarget)+' stabilized · 35% energy restored');medicTarget=null;medicTimer=0;beam.visible=false;jobs.set('ratchet',{id:'ratchet',type:'medic-return',phase:'return'});}
      }else{j.phase='travel';medicTimer=0;beam.visible=false;}
    }else if(j?.type==='medic-return'&&arrived(j,5)){stopJob('ratchet');if(temporaryMedic){adapter.dismissMedic?.();temporaryMedic=false;}}
  }
  function nearbyHelper(position){return resources.helpers.find(h=>h.cooldown===0&&!h.person.incapacitated&&!h.person.threat&&distance(position,h.person.model.position)<7);}
  function context(){
    const id=adapter.current(),r=rootFor(id);if(!r)return null;
    if(id==='ratchet'&&adapter.form(id)===adapter.baseForm(id)&&adapter.ready(id)&&!vitals.isExhausted(id)&&vitals.get(id).health>0){
      const active=jobs.get(id);
      if(active?.type==='repair')return{kind:'stop-repair',text:'E · Stop repairing '+name(active.target)};
      const patient=damagedAllies().filter(a=>r.position.distanceTo(repairRoot(a.id).position)<=repairRange).sort((a,b)=>vitals.get(a.id).health/vitals.get(a.id).maxHealth-vitals.get(b.id).health/vitals.get(b.id).maxHealth)[0];
      if(patient)return{kind:'repair',target:patient.id,text:'E · Repair '+name(patient.id)};
    }
    if(inventory.refining.has(id))return{kind:'refining',text:'Refining your piece · stay near Omega Supreme'};
    if(inventory.canRefine(id)&&bagFor(id).pieces>0)return{kind:'refine',text:'E · Feed a piece into Omega’s refinery'};
    if(Math.abs(r.position.y-layout.height(r.position.x,r.position.z))>8)return null;
    if(distance(r.position,depot)<8&&bagFor(id).metal)return{kind:'deposit',text:'E · Deposit metal · Energon stays in your inventory'};
    const helper=nearbyHelper(r.position);if(helper)return{kind:'helper',helper,text:'E · Civilian offers '+(helper.type==='pieces'?'an Energon piece':'salvage metal')};
    const node=resources.nearest(r.position,'metal',6);return node?{kind:'resource',node,text:'E · Pick up metal'}:null;
  }
  function interact(){
    inventory.collectNearby();const c=context(),id=adapter.current(),bag=bagFor(id);
    if(!c)return result(false,'Energon collects automatically nearby. I opens each Transformer’s inventory.');
    if(c.kind==='repair'){startRepair(c.target,true);return result(true,'Repairing '+name(c.target)+' · stay close in robot mode · E to stop');}
    if(c.kind==='stop-repair'){stopJob('ratchet');return result(true,'Repairs stopped.');}
    if(c.kind==='refining')return result(false,'Your Energon piece is already being refined.');
    if(c.kind==='refine')return result(inventory.startRefine(id),'Piece fed into the base · the purple cube will join the stacks outside');
    if(c.kind==='deposit'){stock.metal+=bag.metal;bag.metal=0;return result(true,'Metal deposited. Your Energon remains in your own inventory.');}
    if(c.kind==='helper'){bag[c.helper.type]++;c.helper.cooldown=150;return result(true,'Civilian: “Thank you! These supplies are for your inventory.”');}
    if(resources.collect(c.node)){bag.metal++;return result(true,'Metal collected. Energon pieces and cubes collect automatically.');}
  }
  function drinkEffect(id){const model=new T.Group();model.name=name(id)+' Energon absorption pulse';const halo=new T.Mesh(new T.TorusGeometry(1.8,.065,5,24),new T.MeshBasicMaterial({color:'#d6a1ff',transparent:true,opacity:.75}));halo.rotation.x=Math.PI/2;model.add(halo);drinks.push({id,model,halo,life:0});}
  function drink(){inventory.collectNearby();const id=adapter.current(),s=vitals.get(id);if(s.energy>=s.maxEnergy-.001)return result(false,'Energy is already full.');const drank=inventory.drink(id);return result(drank,drank?'Your cube restores up to 25% maximum energy.':'This Transformer needs a purple cube in their own inventory.');}
  const barGeometry=new T.PlaneGeometry(1,1),barBack=new T.MeshBasicMaterial({color:'#12252c',depthTest:false}),barHealth=new T.MeshBasicMaterial({color:'#7bdaa0',depthTest:false}),barEnergy=new T.MeshBasicMaterial({color:'#be7cef',depthTest:false});
  function updateWorldBars(camera){for(const group of bars.values())group.visible=false;for(const {id}of adapter.actors()){const actor=rootFor(id),s=vitals.get(id);if(!actor||!s||id===adapter.current()||actor.position.distanceToSquared(camera.position)>140*140)continue;let group=bars.get(id);if(!group){group=new T.Group();group.name=name(id)+' health and energy';for(let i=0;i<2;i++){const back=new T.Mesh(barGeometry,barBack);back.scale.set(2.8,.17,1);back.position.y=-i*.24;group.add(back);const fill=new T.Mesh(barGeometry,i?barEnergy:barHealth);fill.position.set(0,-i*.24,.01);group.add(fill);}scene.add(group);bars.set(id,group);}const def=definitions.find(d=>d.id===id),h=def.height||((def.scale||1)*6.5);group.position.copy(actor.position).add(new T.Vector3(0,h+1,0));group.quaternion.copy(camera.quaternion);group.visible=true;for(let i=0;i<2;i++){const pct=i?s.energy/s.maxEnergy:s.health/s.maxHealth,fill=group.children[i*2+1];fill.scale.set(2.8*pct,.12,1);fill.position.x=-1.4+1.4*pct;}}}
  function updateDrinks(dt){for(let i=drinks.length-1;i>=0;i--){const d=drinks[i],r=rootFor(d.id)||adapter.repairRootFor?.(d.id);d.life+=dt;if(!r||d.life>1.3){d.model.removeFromParent();d.halo.geometry.dispose();d.halo.material.dispose();drinks.splice(i,1);continue;}r.add(d.model);const height=adapter.form(d.id)===0?Math.max(2.8,(definitions.find(x=>x.id===d.id)?.height||6.5)*.75):1.7;d.model.position.set(.7,2+(height-2)*Math.min(1,d.life*3),.8);d.model.rotation.z=-Math.min(1,d.life*2)*.65;d.halo.material.opacity=.75*(1-d.life/1.3);d.halo.scale.setScalar(1+d.life);}}
  function nearestOutput(position){let best=null,d=Infinity;for(const n of resources.nodes){if(n.source!=='refinery'||!n.available||n.collectible===false)continue;const next=distance(position,n.position);if(next<d){best=n;d=next;}}return best;}
  function updateIdleRefinery(dt){
    const commander=rootFor(adapter.current()),omega=rootFor('omega');
    const still=commander&&lastCommander&&commander.position.distanceToSquared(lastCommander)<.01;
    idleTime=still?idleTime+dt:0;lastCommander=commander?.position.clone();
    const held=jobs.get('omega')?.type==='omega-base'&&jobs.get('omega').desired===1||adapter.current()==='omega'&&adapter.form('omega')===1;
    if(!held&&!production)for(const j of [...jobs.values()])if(j.type==='refinery')finish(j,name(j.id)+' kept their pieces after the base was recalled');
    if(idleTime<4||!held||production||!omega||!adapter.ready('omega')||adapter.form('omega')!==1||vitals.isExhausted('omega'))return;
    let count=[...jobs.values()].filter(j=>['refinery','supply'].includes(j.type)).length;
    for(const a of adapter.actors()){
      if(count>=3)break;if(a.id===adapter.current()||a.id==='omega'||!eligible(a.id)||inventory.refining.has(a.id))continue;
      const bag=bagFor(a.id),v=vitals.get(a.id),output=!bag.cubes&&v.energy/v.maxEnergy<=.6?nearestOutput(omega.position):null;
      if(output&&distance(omega.position,output.position)<70){jobs.set(a.id,{id:a.id,type:'supply',phase:'pickup',node:output});count++;adapter.clearRoute?.(a.id);}
      else if(bag.pieces>0){jobs.set(a.id,{id:a.id,type:'refinery',phase:'base',slot:count,done:0,quota:Math.min(3,bag.pieces)});count++;adapter.clearRoute?.(a.id);}
    }
  }
  const inventory=createEnergonInventory({vitals,resources,adapter:{...adapter,busy:id=>jobs.has(id)},bagFor,onDrink:drinkEffect});
  function update(dt){if(!Number.isFinite(dt)||dt<0)return;time+=dt;vitals.syncForms();resources.update(dt,time);vitals.tick(dt,adapter.actors().map(a=>({...a,working:jobs.has(a.id)})));inventory.update(dt);tickJobs(dt);tickRescue(dt);tickRepairs(dt);updateIdleRefinery(dt);updateDrinks(dt);refreshTime+=dt;ui?.updateHUD();if(refreshTime>.75){refreshTime=0;ui?.refresh();}}
  const api={vitals,resources,jobs,bags,inventory,toggleOmegaBase,history,assign,recall,cancelAll,update,directive,interact,drink,bagFor,context,updateWorldBars,isAssigned:id=>jobs.has(id)||!!isReceivingRepair(id),isReceivingRepair,isExhausted:vitals.isExhausted,eligible,definitions,get production(){return production;},get medicTarget(){return medicTarget;},get time(){return time;},adapter};
  const ui=document?createMissionUI({document,system:api,types:MISSION_TYPES}):null;
  api.toggle=()=>ui?.toggle();api.close=()=>{ui?.toggle(false);ui?.toggleInventory(false);};api.toggleInventory=()=>ui?.toggleInventory();api.refresh=()=>ui?.refresh();api.isOpen=()=>!!ui?.isOpen||!!ui?.inventoryOpen;
  return api;
}
