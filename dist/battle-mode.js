import {createEnemyTactics} from './enemy-tactics.js';

// Open-world skirmishes run independently of the future story campaign.
export function createBattleMode(T,{scene,layout,world,definitions,models,adapter,document}){
  const root=new T.Group();root.name='Battle encounters';scene.add(root);
  const actors=new Map(),destroyed=new Set(),history=[],beams=[];
  const defById=new Map(definitions.map(d=>[d.id,d]));
  const bases={autobot:new T.Vector3(-80,0,100),decepticon:new T.Vector3(-1100,0,145)};
  const poi=[[150,30],[330,15],[-260,-40],[-840,0],[-1540,-100],[-1990,210],[940,0],[1130,-190],[1510,190],[1890,-380],[2080,380]];
  let enabled=false,time=0,shotAt=-10,seed=3857,alertUntil=0,scanTime=0,nextEncounter=240,nextCityRaid=1200;
  const random=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;};
  const ui=id=>document?.getElementById(id),dist=(a,b)=>a.distanceTo(b),def=id=>defById.get(id),vital=id=>adapter.vitals().get(id);
  const faction=id=>def(id)?.faction,alive=id=>!destroyed.has(id)&&(vital(id)?.health??1)>0;
  const geom=new T.CylinderGeometry(.09,.09,1,5),matA=new T.MeshBasicMaterial({color:'#69dcff'}),matD=new T.MeshBasicMaterial({color:'#ff765e'});
  for(let i=0;i<24;i++){const mesh=new T.Mesh(geom,matA);mesh.visible=false;mesh.frustumCulled=false;root.add(mesh);beams.push({mesh,until:0});}
  const baseGroup=new T.Group();baseGroup.name='Decepticon field headquarters';root.add(baseGroup);
  const baseMaterial=new T.MeshStandardMaterial({color:'#41465c',metalness:.7,roughness:.45});
  const baseFloor=new T.Mesh(new T.BoxGeometry(75,.5,48),baseMaterial);baseFloor.position.set(bases.decepticon.x,layout.height(bases.decepticon.x,bases.decepticon.z)-.1,bases.decepticon.z);baseGroup.add(baseFloor);
  const table=new T.Mesh(new T.CylinderGeometry(6,6,2,6),baseMaterial);table.position.copy(baseFloor.position).add(new T.Vector3(0,1.3,0));baseGroup.add(table);
  const holo=new T.Mesh(new T.OctahedronGeometry(2),new T.MeshBasicMaterial({color:'#bc8bff',wireframe:true}));holo.position.copy(table.position).add(new T.Vector3(0,3.5,0));baseGroup.add(holo);
  const up=new T.Vector3(0,1,0),ray=new T.Ray();
  function alert(message){history.unshift({time,message});history.splice(10);alertUntil=time+9;if(ui('battle-alert'))ui('battle-alert').textContent=message;adapter.notice(message);}
  function point(x,z){return new T.Vector3(x,layout.height(x,z),z);}
  function anchor(id,r){const h=Math.min(35,Math.max(2,def(id)?.height||6));return r.position.clone().add(new T.Vector3(0,h*.55,0));}
  function lineClear(a,b){
    const length=a.distanceTo(b);if(length<.001)return true;
    const sight=new T.Ray(a,b.clone().sub(a).normalize()),mid=a.clone().lerp(b,.5);
    for(const o of world.obstacles.nearby(mid.x,mid.z,length/2+10)){const hx=o.hx??o.radius??1,hz=o.hz??o.radius??1,y=layout.height(o.x,o.z),box=new T.Box3(new T.Vector3(o.x-hx,y,o.z-hz),new T.Vector3(o.x+hx,y+(o.height||7),o.z+hz)),hit=sight.intersectBox(box,new T.Vector3());if(hit&&hit.distanceTo(a)<length-.2)return false;}
    if(adapter.blocked?.(a,b))return false;
    const n=Math.ceil(length/10);for(let i=1;i<n;i++){const p=a.clone().lerp(b,i/n);if(p.y<layout.height(p.x,p.z)+.25)return false;const r=Math.hypot(p.x,p.z);if(r>420&&r<740&&Math.abs(p.z)>45&&p.y<280)return false;}return true;
  }
  const tactics=createEnemyTactics(T,{adapter,world,layout,definition:def,actors:enemies,allies,anchor,lineClear,now:()=>time});
  function tracer(a,b,side,id){if(id){adapter.fire?.(id,b);a=adapter.muzzle?.(id)||a;}tactics.incomingFire(a,b,id);const beam=beams.find(x=>x.until<=time)||beams[0],delta=b.clone().sub(a);beam.until=time+.13;beam.mesh.visible=true;beam.mesh.material=side==='autobot'?matA:matD;beam.mesh.position.copy(a).add(b).multiplyScalar(.5);beam.mesh.quaternion.setFromUnitVectors(up,delta.clone().normalize());beam.mesh.scale.set(1,delta.length(),1);}
  function damage(id,amount,attacker=null){if(!enabled||!alive(id)||!Number.isFinite(amount)||amount<=0)return false;const s=vital(id);if(!s)return false;s.health=Math.max(0,s.health-amount);const unit=actors.get(id);if(unit&&attacker){const attackerRoot=tactics.attackerRoot(attacker);if(attackerRoot)tactics.react(unit,anchor(attacker,attackerRoot),attacker);}if(!s.health){s.state='destroyed';destroyed.add(id);adapter.onDestroyed(id);const a=actors.get(id);if(a)a.root.visible=false;alert(def(id).name+' has been destroyed.');}return true;}
  function allies(){return adapter.allies().filter(a=>alive(a.id)&&a.root.visible);}
  function enemies(){return [...actors.values()].filter(a=>a.root.visible&&alive(a.id));}
  function all(){return [...allies(),...enemies()];}
  function civilianHit(person){person.fleeUntil=Math.max(person.fleeUntil||0,time+15);person.threat=person.model.position.clone().add(new T.Vector3(0,0,-8));person.incapacitated=true;person.model.visible=false;}
  function reset(){
    for(const a of actors.values()){if(models[a.id].parent===a.root)adapter.store(a.id);root.remove(a.root);}actors.clear();
    root.visible=enabled;baseGroup.visible=enabled;if(ui('battle-hud'))ui('battle-hud').hidden=!enabled;
    if(!enabled)return;for(const a of adapter.allies())if(!alive(a.id))a.root.visible=false;
    const side=adapter.faction()==='autobot'?'decepticon':'autobot',ids=adapter.roster(side).filter(id=>!def(id)?.members&&!['ravage','laserbeak','rumble','frenzy','buzzsaw','ratbat','slugfest','overkill','eject','rewind','steeljaw','ramhorn'].includes(id));
    for(const [i,id]of ids.entries()){
      if(!alive(id))continue;const r=new T.Group();r.name=def(id).name+' battle unit';r.userData.actor=id;root.add(r);r.add(models[id]);models[id].visible=true;
      const home=bases[side],site=i%4!==1?[home.x,home.z]:poi[(i-1+poi.length)%poi.length];r.position.copy(point(site[0]+(i%3-1)*11,site[1]+Math.floor((i%9)/3)*10));
      // Every deployed unit starts grounded in its own native robot/beast form.
      adapter.pose(id,adapter.baseForm(id),0,0,0,true);
      const a={id,root:r,velocity:new T.Vector3(),phase:0,wheel:0,state:i%4!==1?'planning':'roaming',until:time+90+random()*180,goal:point(...poi[(i+2)%poi.length]),cooldown:time+3+random()*8};actors.set(id,a);
    }
  }
  function setEnabled(value){enabled=!!value;for(const s of adapter.vitals().stats.values()){s.health=s.maxHealth;if(s.state==='destroyed')s.state='ready';}destroyed.clear();nextEncounter=time+180+random()*240;nextCityRaid=time+900+random()*900;for(const p of world.life.people){p.incapacitated=false;p.health=100;p.model.visible=true;p.fleeUntil=0;p.threat=null;}reset();}
  function shoot(){
    if(!enabled||time-shotAt<.32||!alive(adapter.current())||!adapter.canFire())return false;shotAt=time;
    const shooter=adapter.current(),from=adapter.muzzle?.(shooter)||anchor(shooter,adapter.player()),direction=adapter.aim().normalize();ray.set(from,direction);
    let hit=null,range=330;
    for(const a of all()){if(faction(a.id)===faction(shooter))continue;const center=anchor(a.id,a.root),radius=Math.min(18,Math.max(3,(def(a.id)?.height||6)*.4));const p=ray.intersectSphere(new T.Sphere(center,radius),new T.Vector3());if(p){const d=p.distanceTo(from);if(d<range&&lineClear(from,p)){range=d;hit={id:a.id};}}}
    if(faction(shooter)==='decepticon')for(const person of world.life.people){if(person.incapacitated)continue;const p=ray.intersectSphere(new T.Sphere(person.model.position.clone().add(new T.Vector3(0,1,0)),1.1),new T.Vector3());if(p){const d=p.distanceTo(from);if(d<range&&lineClear(from,p)){range=d;hit={person};}}}
    const end=from.clone().addScaledVector(direction,range);if(lineClear(from,end)){tracer(from,end,faction(shooter),shooter);if(hit?.id)damage(hit.id,adapter.damageFor?.(shooter)??(shooter==='omega'?850:150),shooter);if(hit?.person)civilianHit(hit.person);}else tracer(from,from.clone().addScaledVector(direction,8),faction(shooter),shooter);
    return true;
  }
  function detectPatrol(id,position){if(!enabled||faction(id)!=='autobot')return null;const enemy=enemies().find(a=>faction(a.id)==='decepticon'&&dist(a.root.position,position)<170&&lineClear(anchor(id,{position}),anchor(a.id,a.root)));if(enemy)alert(def(id).name+': Decepticons spotted in '+layout.regionAt(position.x,position.z)+'. Returning to your location!');return enemy?.id||null;}
  function update(dt){
    if(!enabled)return;time+=dt;for(const b of beams)b.mesh.visible=b.until>time;
    if(time>alertUntil&&ui('battle-alert'))ui('battle-alert').textContent='';
    const friends=allies(),opponents=enemies();adapter.vitals().tick(dt,opponents.map(a=>({id:a.id,moving:a.velocity.length()>.2})));holo.rotation.y+=dt*.5;let planning=0,raiding=0;
    if(time>=nextEncounter||time>=nextCityRaid){const city=time>=nextCityRaid;const candidates=opponents.filter(a=>a.state!=='raiding'&&(!city||faction(a.id)==='decepticon'));for(const a of candidates.sort(()=>random()-.5).slice(0,city?2:3)){a.state='raiding';a.cityRaid=city;a.until=time+25+random()*20;a.goal=city?point(1130,-190):adapter.player().position.clone();a.until+=dist(a.root.position,a.goal)/20;}if(city)nextCityRaid=time+900+random()*900;else nextEncounter=time+180+random()*240;}
    for(const a of opponents){
      if(adapter.exhausted(a.id))continue;
      if(adapter.updateSupport?.(a,dt)){a.root.userData.battleState='repairing';continue;}
      const home=bases[faction(a.id)];let goal=a.goal,target=null;
      if(time>a.until){if(a.state==='planning'){a.state='roaming';a.goal=point(...poi[Math.floor(random()*6)]);a.until=time+90+random()*180;}else if(a.state==='returning'&&dist(a.root.position,home)<40){a.state='planning';a.until=time+120+random()*180;}else{a.state='returning';a.until=time+120;}}
      if(a.state==='planning'){planning++;goal=point(home.x+(a.id.length%5-2)*11,home.z+(a.id.length%3)*9);}
      else if(a.state==='returning')goal=point(home.x,home.z);
      // Being shot overrides planning and the trip home, as well as ordinary roaming.
      if(a.retaliateUntil>time||a.state==='raiding'){
        target=friends.find(b=>b.id===a.attacker&&dist(a.root.position,b.root.position)<330);
        target??=friends.filter(b=>dist(a.root.position,b.root.position)<230).sort((b,c)=>dist(a.root.position,b.root.position)-dist(a.root.position,c.root.position))[0];
      }
      if(!target&&faction(a.id)==='decepticon'&&a.state==='raiding'&&a.cityRaid){const p=world.life.people.filter(p=>!p.incapacitated&&dist(a.root.position,p.model.position)<180).sort((b,c)=>dist(a.root.position,b.model.position)-dist(a.root.position,c.model.position))[0];if(p)target={person:p,root:p.model};}
      if(target){goal=target.root.position.clone();raiding++;}
      else if(!['planning','returning'].includes(a.state)&&dist(a.root.position,goal)<18)a.goal=point(...poi[Math.floor(random()*poi.length)]);
      a.root.userData.battleState=target?'attacking':a.state;
      const tactical=tactics.order(a),targetDistance=target?dist(a.root.position,target.root.position):Infinity;
      let desired=tactical?.form??(target&&(targetDistance<100||a.retaliateUntil>time)||a.state==='planning'?adapter.baseForm(a.id):adapter.travelForm(a.id));
      if(tactical?.evading)goal=tactical.goal;
      else if(target&&targetDistance<65){
        if(!a.strafeGoal||time>a.strafeUntil){
          const away=a.root.position.clone().sub(target.root.position).setY(0).normalize(),side=new T.Vector3(-away.z,0,away.x);
          a.strafeGoal=a.root.position.clone().addScaledVector(side,(a.id.length%2?1:-1)*14).addScaledVector(away,targetDistance<25?12:0);a.strafeUntil=time+3;
        }
        goal=a.strafeGoal;
      }
      let waypoint=goal.clone();if(!tactical?.evading&&dist(a.root.position,goal)>55)waypoint=adapter.route(a,goal,dt);
      const surface=world.surfaceAt(a.root.position.x,a.root.position.z,a.root.position.y+1).y,current=adapter.form?.(a.id)??desired;
      // Aircraft descend in aircraft mode, then transform on the ground or a rooftop.
      const landing=adapter.canFly(a.id)&&current===2&&desired!==2&&a.root.position.y>surface+2;
      if(landing)desired=2;
      const flying=desired===2&&adapter.canFly(a.id)&&(adapter.airborne?.(a.id,desired)??true);
      if(flying)waypoint=goal;
      const canMove=!landing&&(adapter.ready?.(a.id)??true)&&current===desired&&(adapter.mobile?.(a.id,desired)??true);
      const delta=waypoint.clone().sub(a.root.position).setY(0),speed=canMove?Math.min(desired===adapter.baseForm(a.id)?8:flying?85:42,delta.length()*1.6):0;
      delta.normalize().multiplyScalar(speed);world.avoid(a.root.position,delta,2);
      if(!canMove)a.velocity.set(0,0,0);else a.velocity.lerp(delta,1-Math.exp(-4*dt));
      a.root.position.addScaledVector(a.velocity,dt);if(!flying)world.resolve(a.root.position,2,Math.max(0,a.root.position.y-layout.height(a.root.position.x,a.root.position.z)));layout.clampPosition(a.root.position);
      const flightY=flying&&!landing?world.flightFloor(a.root.position.x,a.root.position.z,a.id==='omega'?220:65):world.surfaceAt(a.root.position.x,a.root.position.z,a.root.position.y+1).y;
      a.root.position.y+=T.MathUtils.clamp(flightY-a.root.position.y,-70*dt,40*dt);
      a.root.userData.combatState=landing?'landing':!canMove?'transforming':tactical?.evading?'evading':target?'returning-fire':a.state;
      if(a.velocity.length()>.4)a.root.rotation.y=Math.atan2(a.velocity.x,a.velocity.z);a.phase+=a.velocity.length()*dt*1.7;a.wheel+=a.velocity.length()*dt/.5;adapter.pose(a.id,desired,dt,a.phase,a.velocity.length(),false,a.wheel);
      if(target&&!landing&&!tactical?.evading&&time>a.cooldown&&(adapter.weaponReady?.(a.id)??true)){a.cooldown=time+1.6+random()*2.7;const from=adapter.muzzle?.(a.id)||anchor(a.id,a.root),to=target.person?target.root.position.clone().add(new T.Vector3(0,1,0)):anchor(target.id,target.root);if(dist(from,to)<220&&lineClear(from,to)){tracer(from,to,faction(a.id),a.id);if(target.person){target.person.threat=a.root.position.clone();target.person.fleeUntil=time+12;target.person.health=(target.person.health??100)-20;if(target.person.health<=0)civilianHit(target.person);}else damage(target.id,adapter.damageFor?.(a.id)??(40+random()*35),a.id);}}
    }
    // Teammates defend themselves and humans, without interrupting their jobs.
    for(const a of friends){if(a.id===adapter.current()||adapter.exhausted(a.id)||adapter.weaponReady?.(a.id)===false)continue;a.root.userData.nextBattleShot??=time+random()*3;if(time<a.root.userData.nextBattleShot)continue;a.root.userData.nextBattleShot=time+2.5+random()*2;const target=opponents.filter(e=>alive(e.id)&&(e.root.userData.battleState==='attacking'||e.retaliateUntil>time)&&dist(a.root.position,e.root.position)<190).sort((b,c)=>dist(a.root.position,b.root.position)-dist(a.root.position,c.root.position))[0];if(target){const from=adapter.muzzle?.(a.id)||anchor(a.id,a.root),to=anchor(target.id,target.root);if(lineClear(from,to)){tracer(from,to,faction(a.id),a.id);damage(target.id,adapter.damageFor?.(a.id)??(a.id==='omega'?400:55),a.id);}}}
    for(const person of world.life.people){if(person.incapacitated)continue;world.resolve(person.model.position,.5,0);const threat=[...opponents,...friends.filter(a=>faction(a.id)==='decepticon')].find(a=>faction(a.id)==='decepticon'&&dist(a.root.position,person.model.position)<90&&(a.root.userData.battleState==='attacking'||a.id===adapter.current()&&time-shotAt<3));if(threat){person.threat=threat.root.position.clone();person.fleeUntil=time+8;}if(person.threat&&person.fleeUntil>time){person.model.userData.fleeing=true;}else{person.threat=null;person.model.userData.fleeing=false;}}
    scanTime+=dt;if(scanTime>.5){const from=anchor(adapter.current(),adapter.player()),direction=adapter.aim().normalize();ray.set(from,direction);let target=null,range=330;for(const a of opponents){if(!alive(a.id))continue;const hit=ray.intersectSphere(new T.Sphere(anchor(a.id,a.root),Math.min(18,Math.max(3,(def(a.id)?.height||6)*.4))),new T.Vector3());if(hit&&hit.distanceTo(from)<range&&lineClear(from,hit)){target=a;range=hit.distanceTo(from);}}if(ui('battle-target'))ui('battle-target').textContent=target?def(target.id).name+' · '+Math.ceil(vital(target.id).health)+' / '+vital(target.id).maxHealth+' HP':'Drag to aim · X to fire';scanTime=0;if(ui('battle-status'))ui('battle-status').textContent='BATTLE · '+opponents.filter(a=>alive(a.id)).length+' OPPONENTS';if(ui('battle-objective'))ui('battle-objective').textContent=(adapter.faction()==='autobot'?'Protect civilians':'Lead the Decepticons')+' · '+planning+' planning · '+raiding+' engaging · Energon still required';}
  }
  return{root,actors,destroyed,history,bases,setEnabled,reset,update,shoot,damage,detectPatrol,alive,lineClear,get enabled(){return enabled;},get time(){return time;},get nextEncounter(){return nextEncounter;},get nextCityRaid(){return nextCityRaid;}};
}
