import {createEnemyTactics} from './enemy-tactics.js';
import {createCombatBrain} from './combat-brain.js';
import {createEnemyOperations} from './enemy-operations.js';
import {createWeaponWorkshop} from './weapon-workshop.js';
import {createShotFeedback} from './shot-feedback.js';

// Open-world skirmishes run independently of the future story campaign.
export function createBattleMode(T,{scene,layout,world,definitions,models,adapter,document}){
  const root=new T.Group();root.name='Battle encounters';scene.add(root);
  const shotRoot=new T.Group();shotRoot.name='Player laser traces';scene.add(shotRoot);
  const actors=new Map(),destroyed=new Set(),history=[],beams=[],companionOrders=new Map(),companionActors=new Map();
  const defById=new Map(definitions.map(d=>[d.id,d]));
  const bases={autobot:new T.Vector3(-80,0,100),decepticon:new T.Vector3(-1100,0,145)};
  let enabled=false,time=0,shotAt=-10,visualTime=0,fireCooldown=0,seed=3857,alertUntil=0,scanTime=0,nextEncounter=240,nextCityRaid=1200;
  const random=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;};
  const ui=id=>document?.getElementById(id),dist=(a,b)=>a.distanceTo(b),def=id=>defById.get(id),vital=id=>adapter.vitals().get(id);
  const faction=id=>def(id)?.faction,alive=id=>!destroyed.has(id)&&(vital(id)?.health??1)>0&&vital(id)?.state!=='broken';
  const geom=new T.CylinderGeometry(.09,.09,1,5),matA=new T.MeshBasicMaterial({color:'#69dcff'}),matD=new T.MeshBasicMaterial({color:'#ff765e'});
  for(let i=0;i<24;i++){const mesh=new T.Mesh(geom,matA);mesh.visible=false;mesh.frustumCulled=false;shotRoot.add(mesh);beams.push({mesh,until:0});}
  const baseGroup=new T.Group();baseGroup.name='Decepticon field headquarters';root.add(baseGroup);
  const baseMaterial=new T.MeshStandardMaterial({color:'#41465c',metalness:.7,roughness:.45});
  const baseFloor=new T.Mesh(new T.BoxGeometry(75,.5,48),baseMaterial);baseFloor.position.set(bases.decepticon.x,layout.height(bases.decepticon.x,bases.decepticon.z)-.1,bases.decepticon.z);baseGroup.add(baseFloor);
  const table=new T.Mesh(new T.CylinderGeometry(6,6,2,6),baseMaterial);table.position.copy(baseFloor.position).add(new T.Vector3(0,1.3,0));baseGroup.add(table);
  const holo=new T.Mesh(new T.OctahedronGeometry(2),new T.MeshBasicMaterial({color:'#bc8bff',wireframe:true}));holo.position.copy(table.position).add(new T.Vector3(0,3.5,0));baseGroup.add(holo);
  const up=new T.Vector3(0,1,0),ray=new T.Ray();
  function alert(message){history.unshift({time,message});history.splice(10);alertUntil=time+9;if(ui('battle-alert'))ui('battle-alert').textContent=message;adapter.notice(message);}
  function point(x,z){return new T.Vector3(x,layout.height(x,z),z);}
  const operations=createEnemyOperations(T,{layout,adapter,definition:def,now:()=>time});
  const workshop=createWeaponWorkshop({definitions,document,adapter,location:world.neighborhood,storage:adapter.storage});
  const feedback=createShotFeedback(document);
  const weaponDamageFor=id=>workshop.damageFor(id,adapter.damageFor?.(id)??(id==='omega'?850:150));
  let lastPlayerShot=null;
  const supplyPads=[];
  for(const [side,depots]of Object.entries(operations.depots))for(const [realm,position]of Object.entries(depots)){
    const group=new T.Group();group.name=(side==='autobot'?'Autobot':'Decepticon')+' '+(realm==='island'?'Sunreach':'mainland')+' supply depot';group.position.copy(position);root.add(group);
    const pad=new T.Mesh(new T.CylinderGeometry(12,12,.25,6),new T.MeshStandardMaterial({color:side==='autobot'?'#395866':'#53456c',metalness:.5,roughness:.6}));pad.position.y=.1;pad.receiveShadow=true;group.add(pad);
    const crates=[];for(let i=0;i<6;i++){const crate=new T.Mesh(new T.BoxGeometry(2.1,1.3,2.1),baseMaterial);crate.position.set(-5+(i%3)*2.6,.85+Math.floor(i/3)*1.4,3);crate.castShadow=true;crate.visible=false;group.add(crate);crates.push(crate);}supplyPads.push({side,key:side+':'+realm,group,crates});
  }
  function anchor(id,r){const h=Math.min(35,Math.max(2,def(id)?.height||6));return r.position.clone().add(new T.Vector3(0,h*.55,0));}
  function lineClear(a,b){
    const length=a.distanceTo(b);if(length<.001)return true;
    const sight=new T.Ray(a,b.clone().sub(a).normalize()),mid=a.clone().lerp(b,.5);
    for(const o of world.obstacles.nearby(mid.x,mid.z,length/2+10)){const hx=o.hx??o.radius??1,hz=o.hz??o.radius??1,y=layout.height(o.x,o.z),box=new T.Box3(new T.Vector3(o.x-hx,y,o.z-hz),new T.Vector3(o.x+hx,y+(o.height||7),o.z+hz)),hit=sight.intersectBox(box,new T.Vector3());if(hit&&hit.distanceTo(a)<length-.2)return false;}
    if(adapter.blocked?.(a,b))return false;
    const n=Math.ceil(length/10);for(let i=1;i<n;i++){const p=a.clone().lerp(b,i/n);if(p.y<layout.height(p.x,p.z)+.25)return false;const r=Math.hypot(p.x,p.z);if(r>420&&r<740&&Math.abs(p.z)>45&&p.y<280)return false;}return true;
  }
  const brain=createCombatBrain(T,{world,layout,adapter,definition:def,anchor,lineClear});
  const tactics=createEnemyTactics(T,{adapter,world,layout,definition:def,actors:enemies,allies,anchor,lineClear,now:()=>time});
  const escortTactics=createEnemyTactics(T,{adapter,world,layout,definition:def,actors:()=>allies().filter(a=>a.id!==adapter.current()),allies:enemies,anchor,lineClear,now:()=>time});
  function tracer(a,b,side,id){if(id){adapter.fire?.(id,b);a=adapter.muzzle?.(id)||a;}tactics.incomingFire(a,b,id);escortTactics.incomingFire(a,b,id);brain.observeShot(a,b,id,all(),time);const beam=beams.find(x=>x.until<=visualTime)||beams[0],delta=b.clone().sub(a);beam.until=visualTime+.13;beam.mesh.visible=true;beam.mesh.material=side==='autobot'?matA:matD;beam.mesh.position.copy(a).add(b).multiplyScalar(.5);beam.mesh.quaternion.setFromUnitVectors(up,delta.clone().normalize());beam.mesh.scale.set(1,delta.length(),1);}
  function damage(id,amount,attacker=null,hitPoint=null,component=null){
    if(!enabled||!alive(id)||!Number.isFinite(amount)||amount<=0)return false;
    const vitals=adapter.vitals(),s=vital(id);if(!s)return false;
    const container=vitals.combinationFor?.(id)?.id||id;
    if(attacker){
      const source=all().find(a=>a.id===attacker);
      if(source){const from=anchor(attacker,source.root);brain.noteThreat(container,from,attacker,time);const unit=actors.get(container);if(unit)tactics.react(unit,from,attacker);else if(container!==adapter.current()){const ally=allies().find(a=>a.id===container);if(ally)escortTactics.react(ally,from,attacker);}}
    }
    if(!component&&hitPoint&&def(id)?.members){
      const bounds=adapter.componentBounds?.(id)||[];
      bounds.sort((a,b)=>a.box.distanceToPoint(hitPoint)-b.box.distanceToPoint(hitPoint)||a.box.getCenter(new T.Vector3()).distanceToSquared(hitPoint)-b.box.getCenter(new T.Vector3()).distanceToSquared(hitPoint));component=bounds[0]?.id||null;
    }
    let result;
    if(vitals.damage)result=vitals.damage(id,amount,{component});
    else{s.health=Math.max(0,s.health-amount);result={destroyed:s.health===0?[id]:[]};}
    const lost=[...result.destroyed];
    if(result.combination&&vital(result.combination).health===0&&!lost.includes(result.combination))lost.push(result.combination);
    for(const dead of lost){vital(dead).state='destroyed';destroyed.add(dead);operations.release(dead);}
    for(const dead of lost)workshop.creditDefeat(dead,attacker);
    if(result.broken)adapter.onCombinationBroken?.(result.combination);
    for(const dead of lost){adapter.onDestroyed(dead);const actor=actors.get(dead);if(actor)actor.root.visible=false;alert(def(dead).name+' has been destroyed.');}
    if(result.broken)alert(def(result.combination).name+' separated. Surviving components remain active.');
    return true;
  }
  function intersectActor(sight,actor){
    const bounds=adapter.componentBounds?.(actor.id);
    if(bounds?.length){
      let closest=null;
      for(const member of bounds){const point=sight.intersectBox(member.box,new T.Vector3());if(point&&(!closest||point.distanceToSquared(sight.origin)<closest.point.distanceToSquared(sight.origin)))closest={point,component:member.id};}
      return closest;
    }
    const radius=Math.min(18,Math.max(3,(def(actor.id)?.height||6)*.4));
    const point=sight.intersectSphere(new T.Sphere(anchor(actor.id,actor.root),radius),new T.Vector3());
    return point?{point,component:null}:null;
  }

  function fireNPC(unit,intent){
    const target=intent?.target;
    if(!intent?.fire||!target||!target.root.visible||!alive(target.id)||!alive(unit.id)||(adapter.weaponReady?.(unit.id)??true)===false)return false;
    const to=brain.shot(unit,target,time),shot=adapter.shot?.(unit.id,to);
    if(shot&&!shot.aligned)return false;
    const from=shot?.from||adapter.muzzle?.(unit.id)||anchor(unit.id,unit.root),direction=shot?.direction||to.clone().sub(from).normalize();
    let hit=null,range=Math.min(shot?.range||230,from.distanceTo(to)+8),end=from.clone().addScaledVector(direction,range);
    const sight=new T.Ray(from,direction);
    for(const candidate of all()){
      if(candidate.id===unit.id)continue;
      const intersection=intersectActor(sight,candidate),point=intersection?.point;
      if(point&&point.distanceTo(from)<range){range=point.distanceTo(from);end=point;hit={...candidate,component:intersection.component};}
    }
    if(!lineClear(from,end))return false;
    tracer(from,end,faction(unit.id),unit.id);
    if(hit&&faction(hit.id)!==faction(unit.id))damage(hit.id,weaponDamageFor(unit.id),unit.id,end,hit.component);
    unit.root.userData.lastCombatShot={time,target:target.id,hit:hit?.id||null};
    return true;
  }

  function allies(){
    return adapter.allies().filter(a=>alive(a.id)&&a.root.visible).map(a=>{
      let unit=companionActors.get(a.id);
      if(!unit||unit.root!==a.root){unit={...a};companionActors.set(a.id,unit);}
      return unit;
    });
  }
  function enemies(){return [...actors.values()].filter(a=>a.root.visible&&alive(a.id));}
  function all(){return [...allies(),...enemies()];}
  function civilianHit(person){person.fleeUntil=Math.max(person.fleeUntil||0,time+15);person.threat=person.model.position.clone().add(new T.Vector3(0,0,-8));if(person.essential)return;person.incapacitated=true;person.model.visible=false;}
  function reset(){
    fireCooldown=0;for(const beam of beams){beam.until=0;beam.mesh.visible=false;}
    brain.clear();operations.clear();feedback.clear();lastPlayerShot=null;companionOrders.clear();companionActors.clear();
    for(const a of actors.values()){if(models[a.id].parent===a.root)adapter.store(a.id);root.remove(a.root);}actors.clear();
    root.visible=enabled;baseGroup.visible=enabled;if(ui('battle-hud'))ui('battle-hud').hidden=!enabled;
    for(const pad of supplyPads)pad.group.visible=enabled&&pad.side!==adapter.faction();
    if(!enabled)return;for(const a of adapter.allies())if(!alive(a.id))a.root.visible=false;
    const side=adapter.faction()==='autobot'?'decepticon':'autobot',ids=adapter.roster(side).filter(id=>!def(id)?.members&&!['ravage','laserbeak','rumble','frenzy','buzzsaw','ratbat','slugfest','overkill','eject','rewind','steeljaw','ramhorn'].includes(id));
    operations.prepare(ids.filter(alive));
    for(const [i,id]of ids.entries()){
      if(!alive(id))continue;const r=new T.Group();r.name=def(id).name+' battle unit';r.userData.actor=id;root.add(r);r.add(models[id]);models[id].visible=true;
      const deployment=operations.deployment(id,i);r.position.copy(deployment.position);
      // Every deployed unit starts grounded in its own native robot/beast form.
      adapter.pose(id,adapter.baseForm(id),0,0,0,true);
      const a={id,root:r,velocity:new T.Vector3(),phase:0,wheel:0,state:'patrolling',until:time+90,goal:deployment.position.clone(),cooldown:time+3+random()*8};actors.set(id,a);operations.register(a,i);
    }
  }
  function setEnabled(value){enabled=!!value;shotAt=time-10;workshop.resetBattle();operations.clear({resetStocks:true});for(const s of adapter.vitals().stats.values()){s.health=s.maxHealth;if(s.state==='destroyed'||s.state==='broken')s.state='ready';}destroyed.clear();nextEncounter=time+180+random()*240;nextCityRaid=time+900+random()*900;for(const p of world.life.people){p.incapacitated=false;p.health=100;p.model.visible=true;p.fleeUntil=0;p.threat=null;}reset();}
  function aimedOpponent(from,direction,range){
    const sight=new T.Ray(from,direction);let intended=null,best=Infinity;
    for(const a of all()){
      if(faction(a.id)===faction(adapter.current()))continue;
      const center=anchor(a.id,a.root),along=center.clone().sub(from).dot(direction),offset=sight.distanceToPoint(center),radius=Math.min(18,Math.max(3,(def(a.id)?.height||6)*.4));
      if(along<=0||along>range*1.25||offset>radius+Math.max(.6,along*.03))continue;
      const score=offset/along+along*.000001;if(score<best){best=score;intended=a;}
    }
    return intended;
  }
  function aimHit(from,direction,range=360){
    const sight=new T.Ray(from,direction.clone().normalize());let hit=null,nearest=range;
    for(const a of all()){
      if(faction(a.id)===faction(adapter.current()))continue;
      const intersection=intersectActor(sight,a),p=intersection?.point,d=p?.distanceTo(from);
      if(p&&d<nearest&&lineClear(from,p)){nearest=d;hit={point:p,normal:sight.direction.clone().negate(),distance:d,kind:'transformer',object:models[a.id],id:a.id,component:intersection.component};}
    }
    const plane=world.transport?.flights.raycast(from,direction,nearest);
    if(plane&&plane.distance<nearest&&lineClear(from,plane.point))hit=plane;
    return hit;
  }
  function shoot(options={}){
    if(fireCooldown>0&&!options.external||enabled&&!alive(adapter.current())||!adapter.canFire()||workshop.isOpen())return false;shotAt=time;fireCooldown=.32;
    const shooter=adapter.current(),shot=options.from&&options.direction?null:adapter.playerShot?.(),from=(options.from||shot?.from||adapter.muzzle?.(shooter)||anchor(shooter,adapter.player())).clone(),direction=(options.direction||shot?.direction||adapter.aim()).clone().normalize();ray.set(from,direction);
    let hit=null,range=options.range||shot?.range||330;
    const intended=enabled?aimedOpponent(from,direction,range):null,planeIntended=world.transport?.flights.intended(from,direction,range),tokensBefore=workshop.progress.tokens;
    for(const a of all()){if(faction(a.id)===faction(shooter))continue;const intersection=intersectActor(ray,a),p=intersection?.point;if(p){const d=p.distanceTo(from);if(d<range&&lineClear(from,p)){range=d;hit={id:a.id,component:intersection.component};}}}
    if(enabled&&faction(shooter)==='decepticon')for(const person of world.life.people){if(person.incapacitated)continue;const p=ray.intersectSphere(new T.Sphere(person.model.position.clone().add(new T.Vector3(0,1,0)),1.1),new T.Vector3());if(p){const d=p.distanceTo(from);if(d<range&&lineClear(from,p)){range=d;hit={person};}}}
    const plane=world.transport?.flights.raycast(from,direction,range);
    if(plane&&plane.distance<range&&lineClear(from,plane.point)){range=plane.distance;hit={id:plane.id,plane:plane.flight};}
    const end=from.clone().addScaledVector(direction,range),clear=lineClear(from,end);let dealt=0;
    if(options.trace!==false)tracer(from,clear?end:from.clone().addScaledVector(direction,8),faction(shooter),shooter);
    else{adapter.fire?.(shooter,end);tactics.incomingFire(from,end,shooter);escortTactics.incomingFire(from,end,shooter);brain.observeShot(from,end,shooter,all(),time);}
    if(clear){if(hit?.plane)dealt=world.transport.flights.damage(hit.id,weaponDamageFor(shooter)).damage;else if(hit?.id){const before=vital(hit.id).health;damage(hit.id,weaponDamageFor(shooter),shooter,end,hit.component);dealt=Math.max(0,before-vital(hit.id).health);}if(hit?.person)civilianHit(hit.person);}
    lastPlayerShot={time,shooter,hit:dealt>0?hit.id:null,from:from.clone(),end:end.clone(),damage:dealt,intended:intended?.id||null};
    if(dealt>0)feedback.show({type:'hit',target:hit.plane?.name||def(hit.id).name,damage:dealt,tokens:workshop.progress.tokens-tokensBefore});
    else if(intended)feedback.show({type:'miss',target:def(intended.id).name,damage:0,blocked:!clear||!lineClear(from,anchor(intended.id,intended.root))});
    else if(planeIntended)feedback.show({type:'miss',target:planeIntended.name,damage:0,blocked:!lineClear(from,planeIntended.model.position)});
    return true;
  }
  function detectPatrol(id,position){if(!enabled||faction(id)!=='autobot')return null;const enemy=enemies().find(a=>faction(a.id)==='decepticon'&&dist(a.root.position,position)<170&&lineClear(anchor(id,{position}),anchor(a.id,a.root)));if(enemy)alert(def(id).name+': Decepticons spotted in '+layout.regionAt(position.x,position.z)+'. Returning to your location!');return enemy?.id||null;}
  function update(dt){
    feedback.update(dt);visualTime+=dt;fireCooldown=Math.max(0,fireCooldown-dt);for(const b of beams)b.mesh.visible=b.until>visualTime;if(!enabled)return;time+=dt;
    if(time>alertUntil&&ui('battle-alert'))ui('battle-alert').textContent='';
    adapter.player().userData.battleState=time-shotAt<3?'attacking':'controlled';
    const friends=allies(),opponents=enemies();adapter.vitals().tick(dt,opponents.map(a=>({id:a.id,moving:a.velocity.length()>.2})));holo.rotation.y+=dt*.5;let patrolling=0,gathering=0,delivering=0,raiding=0;
    for(const pad of supplyPads){const amount=operations.stocks.get(pad.key)||0;pad.crates.forEach((crate,i)=>crate.visible=i<Math.ceil(amount/3));}
    if(time>=nextEncounter||time>=nextCityRaid){const city=time>=nextCityRaid;const candidates=opponents.filter(a=>{const job=operations.plans.get(a.id)?.job,here=!!layout.island&&a.root.position.x>6500,destination=!!layout.island&&(city?1130:adapter.player().position.x)>6500;return a.state!=='raiding'&&job?.type==='patrol'&&!layout.onBridge?.(a.root.position.x,a.root.position.z)&&dist(a.root.position,job.goal)<1500&&here===destination&&here===(!!layout.island&&job.goal.x>6500)&&!adapter.exhausted(a.id)&&(!city||faction(a.id)==='decepticon');});for(const a of candidates.sort(()=>random()-.5).slice(0,city?2:3)){a.state='raiding';a.cityRaid=city;a.until=time+25+random()*20;a.goal=city?point(1130,-190):adapter.player().position.clone();a.until+=dist(a.root.position,a.goal)/20;}if(city)nextCityRaid=time+900+random()*900;else nextEncounter=time+180+random()*240;}
    for(const a of opponents){
      operations.maintain(a);
      if(adapter.exhausted(a.id)){operations.waiting(a);continue;}
      if(adapter.updateSupport?.(a,dt)){operations.suspend(a,dt);a.root.userData.battleState='repairing';continue;}
      let goal=a.goal,target=null;
      if(a.state==='raiding'&&time>a.until){a.state='patrolling';a.cityRaid=false;}
      const intent=brain.think(a,{time,opponents:friends,squad:opponents,aggressive:a.state==='raiding'});
      const tactical=tactics.order(a);
      const work=!intent&&!tactical&&a.state!=='raiding'?operations.directive(a,dt,opponents):null;
      if(!work){operations.suspend(a,dt);a.root.userData.battleTask=intent?'Defending · '+intent.state.replaceAll('-',' '):a.state==='raiding'?'Raid patrol':'Responding to incoming fire';}else goal=work.goal;
      target=intent?.target||null;
      if(intent)goal=intent.goal.clone();
      if(!target&&faction(a.id)==='decepticon'&&a.state==='raiding'&&a.cityRaid){const p=world.life.people.filter(p=>!p.incapacitated&&dist(a.root.position,p.model.position)<180).sort((b,c)=>dist(a.root.position,b.model.position)-dist(a.root.position,c.model.position))[0];if(p)target={person:p,root:p.model};}
      if(target){if(!intent)goal=target.root.position.clone();raiding++;}
      else if(!work&&a.state==='raiding'&&dist(a.root.position,goal)<18)a.goal=adapter.player().position.clone();
      a.root.userData.battleState=target?'attacking':a.state;
      if(work){if(a.state==='patrolling')patrolling++;else if(a.state==='delivering'||a.state==='resupplying')delivering++;else gathering++;}
      const targetDistance=target?dist(a.root.position,target.root.position):Infinity;
      let desired=tactical?.form??intent?.form??(target&&(targetDistance<100||a.retaliateUntil>time)||work?.walking?adapter.baseForm(a.id):adapter.travelForm(a.id));
      if(work&&(adapter.mobile?.(a.id,desired)??true)===false)desired=adapter.baseForm(a.id);
      if(tactical?.evading)goal=tactical.goal;
      else if(!intent&&target&&targetDistance<65){
        if(!a.strafeGoal||time>a.strafeUntil){
          const away=a.root.position.clone().sub(target.root.position).setY(0).normalize(),side=new T.Vector3(-away.z,0,away.x);
          a.strafeGoal=a.root.position.clone().addScaledVector(side,(a.id.length%2?1:-1)*14).addScaledVector(away,targetDistance<25?12:0);a.strafeUntil=time+3;
        }
        goal=a.strafeGoal;
      }
      let waypoint=goal.clone();
      if(desired!==2&&!tactical?.evading&&dist(a.root.position,goal)>90)waypoint=adapter.route(a,goal,dt);
      if(desired!==2)waypoint=adapter.groundWaypoint?.(a,waypoint,goal)??waypoint;
      // Let established door/stair routes choose their next waypoint before local detours.
      if(desired!==2&&(intent||tactical?.evading||work?.needsDetour)&&!a.stairRouting&&!a.basePath?.length)waypoint=brain.guide(a,waypoint,time);
      const surface=world.surfaceAt(a.root.position.x,a.root.position.z,a.root.position.y+1).y,current=adapter.form?.(a.id)??desired;
      // Aircraft descend in aircraft mode, then transform on the ground or a rooftop.
      if(current===2&&desired!==2&&layout.isWater?.(a.root.position.x,a.root.position.z))desired=2;
      const landing=adapter.canFly(a.id)&&current===2&&desired!==2&&a.root.position.y>surface+2;
      if(landing)desired=2;
      const flying=desired===2&&adapter.canFly(a.id)&&(adapter.airborne?.(a.id,desired)??true);
      if(flying)waypoint=goal;
      const canMove=!landing&&!(intent?.stop&&!tactical?.evading)&&!work?.stop&&(adapter.ready?.(a.id)??true)&&current===desired&&(adapter.mobile?.(a.id,desired)??true);
      const delta=waypoint.clone().sub(a.root.position).setY(0),speed=canMove?Math.min(desired===adapter.baseForm(a.id)?(adapter.walkSpeed?.(a.id)||8):flying?(adapter.flightSpeed?.(a.id)||85):42,delta.length()*1.6):0;
      delta.normalize().multiplyScalar(speed);world.avoid(a.root.position,delta,2);
      if(!canMove)a.velocity.set(0,0,0);else a.velocity.lerp(delta,1-Math.exp(-4*dt));
      a.root.position.addScaledVector(a.velocity,dt);if(!flying)world.resolve(a.root.position,2,Math.max(0,a.root.position.y-layout.height(a.root.position.x,a.root.position.z)));layout.clampPosition(a.root.position);
      const flightY=flying&&!landing?world.flightFloor(a.root.position.x,a.root.position.z,a.id==='omega'?220:65):world.surfaceAt(a.root.position.x,a.root.position.z,a.root.position.y+1).y;
      a.root.position.y+=T.MathUtils.clamp(flightY-a.root.position.y,-70*dt,40*dt);
      a.root.userData.combatState=landing?'landing':tactical?.evading?'evading':intent?.state||a.state;
      if(a.velocity.length()>.4&&!flying)a.root.rotation.y=Math.atan2(a.velocity.x,a.velocity.z);
      if(flying){const angle=target&&!target.person?Math.atan2(target.root.position.x-a.root.position.x,target.root.position.z-a.root.position.z):a.velocity.length()>.4?Math.atan2(a.velocity.x,a.velocity.z):a.root.rotation.y,difference=Math.atan2(Math.sin(angle-a.root.rotation.y),Math.cos(angle-a.root.rotation.y));a.root.rotation.y+=T.MathUtils.clamp(difference,-1.4*dt,1.4*dt);}
      a.phase+=adapter.phaseAdvance?.(a.id,a.velocity.length()*dt)??a.velocity.length()*dt*1.7;a.wheel+=a.velocity.length()*dt/.5;adapter.pose(a.id,desired,dt,a.phase,a.velocity.length(),false,a.wheel);
      if(intent&&!landing&&(!tactical?.evading||adapter.canFireForm?.(a.id,current)))fireNPC(a,intent);
      // Civilian raids retain their separate, rare schedule.
      if(target?.person&&time>a.cooldown&&(adapter.weaponReady?.(a.id)??true)){
        a.cooldown=time+1.6+random()*2.7;
        const from=adapter.muzzle?.(a.id)||anchor(a.id,a.root),to=target.root.position.clone().add(new T.Vector3(0,1,0));
        if(dist(from,to)<220&&lineClear(from,to)){
          tracer(from,to,faction(a.id),a.id);target.person.threat=a.root.position.clone();target.person.fleeUntil=time+12;
          target.person.health=(target.person.health??100)-20;if(target.person.health<=0)civilianHit(target.person);
        }
      }
    }
    // The same decisions drive companion movement, while explicit missions take priority.
    companionOrders.clear();
    const leader={id:adapter.current(),root:adapter.player()};
    for(const a of friends){
      if(a.id===adapter.current()||adapter.exhausted(a.id))continue;
      const busy=adapter.busy?.(a.id)??false;
      let intent=brain.think(a,{time,opponents:opponents.filter(e=>alive(e.id)),squad:friends,companion:true,leader,busy});
      const tactical=!busy?escortTactics.order(a):null;
      if(tactical?.evading)intent={...intent,combat:true,state:'evading',goal:tactical.goal.clone(),form:tactical.form,stop:false,fire:!!intent?.fire&&!!adapter.canFireForm?.(a.id,tactical.form),visible:!!intent?.visible,walking:false};
      else if(tactical&&intent)intent={...intent,form:tactical.form};
      if(!intent){a.root.userData.combatState='following';a.root.userData.battleState='following';continue;}
      a.root.userData.battleState=intent.visible?'attacking':'searching';
      a.root.userData.combatState=intent.state;
      if(!busy){companionOrders.set(a.id,intent);a.root.userData.battleState='attacking';}
      if(intent.visible)fireNPC(a,intent);
    }

    for(const person of world.life.people){if(person.incapacitated)continue;world.resolve(person.model.position,.5,0);const threat=[...opponents,...friends.filter(a=>faction(a.id)==='decepticon')].find(a=>faction(a.id)==='decepticon'&&dist(a.root.position,person.model.position)<90&&(a.root.userData.battleState==='attacking'||a.id===adapter.current()&&time-shotAt<3));if(threat){person.threat=threat.root.position.clone();person.fleeUntil=time+8;}if(person.threat&&person.fleeUntil>time){person.model.userData.fleeing=true;}else{person.threat=null;person.model.userData.fleeing=false;}}
    scanTime+=dt;if(scanTime>.5){const from=anchor(adapter.current(),adapter.player()),direction=adapter.aim().normalize();ray.set(from,direction);let target=null,range=330;for(const a of opponents){if(!alive(a.id))continue;const hit=ray.intersectSphere(new T.Sphere(anchor(a.id,a.root),Math.min(18,Math.max(3,(def(a.id)?.height||6)*.4))),new T.Vector3());if(hit&&hit.distanceTo(from)<range&&lineClear(from,hit)){target=a;range=hit.distanceTo(from);}}if(ui('battle-target'))ui('battle-target').textContent=target?def(target.id).name+' · '+(target.root.userData.battleTask||target.state)+' · '+Math.ceil(vital(target.id).health)+' / '+vital(target.id).maxHealth+' HP':'Drag to aim · X to fire';scanTime=0;if(ui('battle-tactics')){const labels=[...companionOrders].slice(0,2).map(([id,order])=>def(id).name+': '+order.state.replaceAll('-',' '));ui('battle-tactics').textContent=labels.length?labels.join(' · '):'Squad: following · ready to defend';}if(ui('battle-status'))ui('battle-status').textContent='BATTLE · '+opponents.filter(a=>alive(a.id)).length+' OPPONENTS';if(ui('battle-objective'))ui('battle-objective').textContent='Enemies · '+patrolling+' patrolling · '+gathering+' gathering · '+delivering+' delivering · '+raiding+' engaging';}
  }
  return{root,shotRoot,actors,operations,workshop,feedback,weaponDamageFor,aimHit,destroyed,history,bases,brain,companionOrder:id=>companionOrders.get(id)||null,combatWaypoint:(state,goal)=>brain.guide({id:state.root.userData.actor,root:state.root},goal,time),setEnabled,reset,update,shoot,damage,detectPatrol,alive,lineClear,get lastPlayerShot(){return lastPlayerShot;},get enabled(){return enabled;},get time(){return time;},get nextEncounter(){return nextEncounter;},get nextCityRaid(){return nextCityRaid;}};
}
