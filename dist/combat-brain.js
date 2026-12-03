import {createCombatNavigation} from './combat-navigation.js';

export const COMBAT_RULES=Object.freeze({
  sightRange:260, sightMemory:9, hearingMemory:6,
  threatMemory:25, incomingFireMemory:4,
  decisionInterval:.18, decisionStagger:.018,
  reactionTime:.32, reactionVariation:.3,
  lowHealth:.3, lowEnergy:.12, fireRange:220,
  companionTargetLeash:135, companionReturnDistance:145,
  shotCooldown:1.15, shotCooldownVariation:1.2
});

// Local utility decisions: no model, network requests, training or paid services.
export function createCombatBrain(T,{world,layout,adapter,definition,anchor,lineClear}){
  const memories=new Map(),claims=new Map();
  const navigation=createCombatNavigation(T,{world,layout,blocked:adapter.blocked});
  const hash=id=>[...id].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,29);
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  let decisions=0;
  function memory(id){
    if(!memories.has(id)){
      const seed=hash(id),activity=adapter.profile?.(id)?.activity;
      const role=['medic','engineer'].includes(activity)?'support':activity==='scout'||activity==='restless'||id==='skywarp'?'flanker':activity==='observer'?'marksman':'guard';
      memories.set(id,{id,seed,rng:seed||1,role,nextThink:-Infinity,nextFire:0,alertUntil:0,underFireUntil:0,targetId:null,lastSeen:null,seenAt:-Infinity,visible:false,order:null,goalUntil:0,coverUntil:0,aimAt:Infinity,observations:new Map()});
    }
    return memories.get(id);
  }
  function random(m){m.rng=(Math.imul(m.rng,1664525)+1013904223)>>>0;return m.rng/4294967296;}
  function noteThreat(id,from,attacker,time){
    if(id===attacker||definition(id)?.faction===definition(attacker)?.faction)return;
    const m=memory(id);m.alertUntil=time+COMBAT_RULES.threatMemory;m.underFireUntil=time+COMBAT_RULES.incomingFireMemory;m.threatId=attacker;m.heard=from.clone();m.heardAt=time;m.nextThink=-Infinity;
  }
  function observeShot(from,to,attacker,units,time){
    const segment=new T.Line3(from,to),closest=new T.Vector3();
    for(const u of units){
      if(u.id===adapter.current()||definition(u.id)?.faction===definition(attacker)?.faction)continue;
      const center=anchor(u.id,u.root),radius=Math.min(22,Math.max(7,(definition(u.id)?.height||6)*.65));
      segment.closestPointToPoint(center,true,closest);
      if(center.distanceToSquared(closest)<=radius*radius&&lineClear(closest,center))noteThreat(u.id,from,attacker,time);
    }
  }
  function availablePoint(p,unit){
    layout.clampPosition(p);if(layout.isWater?.(p.x,p.z))return false;
    const ground=layout.height(p.x,p.z),surface=world.surfaceAt?.(p.x,p.z,unit.root.position.y+1);
    p.y=surface?.y??ground;
    const ring=Math.hypot(p.x,p.z);
    if(ring>420&&ring<740&&Math.abs(p.z)>42&&p.y<250)return false;
    for(const o of world.obstacles.nearby(p.x,p.z,4)){
      if(p.y>=layout.height(o.x,o.z)+(o.height||7)+1)continue;
      if(Math.abs(p.x-o.x)<(o.hx??o.radius??1)+2&&Math.abs(p.z-o.z)<(o.hz??o.radius??1)+2)return false;
    }
    return Math.abs(p.y-unit.root.position.y)<12;
  }
  function coverPoint(unit,threat,squad,time){
    const start=unit.root.position,candidates=[];
    for(const o of [...world.obstacles.nearby(start.x,start.z,65)].slice(0,24)){
      if((o.height||7)<4)continue;
      const hx=(o.hx??o.radius??1)+5,hz=(o.hz??o.radius??1)+5;
      for(const [x,z]of [[o.x-hx,o.z-hz],[o.x-hx,o.z+hz],[o.x+hx,o.z-hz],[o.x+hx,o.z+hz]]){
        const p=new T.Vector3(x,start.y,z);
        if(!availablePoint(p,unit)||distance(p,start)>70)continue;
        if(lineClear(threat,p.clone().add(new T.Vector3(0,3,0))))continue;
        const occupied=[...claims.values()].some(c=>c.id!==unit.id&&c.until>time&&c.point.distanceTo(p)<8);
        const crowd=squad.filter(a=>a.id!==unit.id&&a.root.position.distanceTo(p)<8).length;
        candidates.push({point:p,score:distance(start,p)+crowd*25+(occupied?60:0)});
      }
    }
    candidates.sort((a,b)=>a.score-b.score);
    const p=candidates[0]?.point;
    if(p)claims.set(unit.id,{id:unit.id,point:p.clone(),until:time+5});
    return p;
  }
  function laneClear(unit,target,units){
    const from=adapter.muzzle?.(unit.id)||anchor(unit.id,unit.root),to=anchor(target.id,target.root);
    if(!lineClear(from,to))return false;
    const segment=new T.Line3(from,to),closest=new T.Vector3();
    for(const ally of units){
      if(ally.id===unit.id||ally.id===target.id||definition(ally.id)?.faction!==definition(unit.id)?.faction)continue;
      const center=anchor(ally.id,ally.root);
      segment.closestPointToPoint(center,true,closest);
      const radius=Math.min(14,Math.max(2.5,(definition(ally.id)?.height||6)*.35));
      if(center.distanceToSquared(closest)<radius*radius)return false;
    }
    if(definition(unit.id)?.faction==='autobot')for(const civilian of world.life.people){
      if(civilian.incapacitated||civilian.model.visible===false)continue;
      const p=civilian.model.position.clone().add(new T.Vector3(0,1,0));segment.closestPointToPoint(p,true,closest);
      if(p.distanceToSquared(closest)<2.5*2.5)return false;
    }
    return true;
  }
  function think(unit,{time,opponents,squad,aggressive=false,companion=false,leader=null,busy=false}){
    const m=memory(unit.id),position=unit.root.position,v=adapter.vitals().get(unit.id);
    if(!v||v.health<=0||v.energy<=0){m.order=null;return null;}
    if(time<m.nextThink)return m.order;
    decisions++;m.nextThink=time+COMBAT_RULES.decisionInterval+(m.seed%7)*COMBAT_RULES.decisionStagger;
    const from=anchor(unit.id,unit.root),candidates=[];
    const vision=COMBAT_RULES.sightRange,leash=companion?COMBAT_RULES.companionTargetLeash:Infinity;
    for(const enemy of opponents){
      if(enemy.root.visible===false||adapter.vitals().get(enemy.id)?.health<=0)continue;
      const hostile=aggressive||m.alertUntil>time||enemy.state==='raiding'||enemy.retaliateUntil>time||enemy.root.userData.battleState==='attacking';
      if(!hostile||position.distanceTo(enemy.root.position)>vision||leader&&distance(enemy.root.position,leader.root.position)>leash)continue;
      if(!lineClear(from,anchor(enemy.id,enemy.root)))continue;
      const old=m.observations.get(enemy.id),velocity=new T.Vector3();
      if(old&&time>old.time){velocity.copy(enemy.root.position).sub(old.point).divideScalar(time-old.time);if(velocity.length()>90)velocity.setLength(90);}
      m.observations.set(enemy.id,{point:enemy.root.position.clone(),time,velocity});
      const allocated=[...memories.values()].filter(b=>b.id!==unit.id&&b.targetId===enemy.id&&b.visible&&b.nextThink>time-1).length;
      const score=3-position.distanceTo(enemy.root.position)/110+(enemy.id===m.threatId?2:0)+(enemy.id===m.targetId? .6:0)+(enemy.root.userData.battleState==='attacking'?1:0)-allocated*.35;
      candidates.push({enemy,score,velocity});
    }
    candidates.sort((a,b)=>b.score-a.score);
    const selected=candidates[0];
    for(const [id,o]of m.observations)if(time-o.time>12)m.observations.delete(id);
    if(selected){
      if(m.targetId!==selected.enemy.id)m.aimAt=time+COMBAT_RULES.reactionTime+random(m)*COMBAT_RULES.reactionVariation;
      m.targetId=selected.enemy.id;m.lastSeen=selected.enemy.root.position.clone();m.seenAt=time;m.visible=true;m.alertUntil=Math.max(m.alertUntil,time+5);m.targetVelocity=selected.velocity;
    }else m.visible=false;
    let known=m.lastSeen&&time-m.seenAt<COMBAT_RULES.sightMemory?m.lastSeen.clone():null;
    if(!known&&m.heard&&time-m.heardAt<COMBAT_RULES.hearingMemory)known=m.heard.clone();
    if(!known){m.targetId=null;m.order=null;return null;}
    if(companion&&leader&&distance(position,leader.root.position)>COMBAT_RULES.companionReturnDistance){
      m.order={combat:true,state:'regrouping',goal:leader.root.position.clone(),form:adapter.travelForm(unit.id),stop:false,fire:false,target:null};return m.order;
    }
    const target=selected?.enemy||null,range=target?position.distanceTo(target.root.position):distance(position,known);
    const base=adapter.baseForm(unit.id),fraction=v.health/v.maxHealth,low=fraction<COMBAT_RULES.lowHealth||v.energy/v.maxEnergy<COMBAT_RULES.lowEnergy;
    let state=target?'engaging':'searching',goal=known.clone(),stop=false;
    if(low||m.underFireUntil>time&&m.role!=='flanker'){
      if(!m.coverGoal||time>=m.coverUntil&&!low&&m.underFireUntil>time){
        m.coverGoal=coverPoint(unit,anchor(m.threatId||m.targetId,{position:known}),squad,time);m.coverUntil=time+4;
        if(!m.coverGoal&&low){const away=position.clone().sub(known).setY(0).normalize();m.coverGoal=position.clone().addScaledVector(away,55);if(!availablePoint(m.coverGoal,unit))m.coverGoal=position.clone();}
      }
      if(m.coverGoal){
        goal=m.coverGoal.clone();state=low?'retreating':'taking-cover';stop=distance(position,goal)<3;
        if(stop){
          state='holding-cover';m.hideUntil??=time+1.2;
          if(time>=m.hideUntil){
            if(!m.peekGoal){
              for(const [x,z]of [[8,0],[-8,0],[0,8],[0,-8],[10,10],[-10,-10],[10,-10],[-10,10]]){
                const p=m.coverGoal.clone().add(new T.Vector3(x,0,z));
                if(availablePoint(p,unit)&&lineClear(p.clone().add(new T.Vector3(0,3,0)),known.clone().add(new T.Vector3(0,3,0)))){m.peekGoal=p;m.peekUntil=time+2;break;}
              }
            }
          }
        }
        if(m.peekGoal){
          if(time<m.peekUntil){goal=m.peekGoal.clone();state='peeking';stop=distance(position,goal)<2;}
          else{m.peekGoal=null;m.hideUntil=time+1.6;}
        }
      }
    }
    if(target&&state==='engaging'){
      const preferred=m.role==='support'?135:m.role==='marksman'?150:definition(unit.id)?.height>20?150:95;
      const blockedLane=!laneClear(unit,target,[...squad,...opponents]);
      if(time>=m.goalUntil||!m.tacticalGoal||m.tacticalTarget?.distanceTo(known)>22){
        const away=position.clone().sub(known).setY(0);if(away.lengthSq()<.1)away.set(0,0,1);away.normalize();
        const side=new T.Vector3(-away.z,0,away.x).multiplyScalar(m.seed%2?1:-1);
        let point;
        if(range>preferred+30){point=known.clone().addScaledVector(away,preferred);m.moveState='advancing';}
        else if(range<30){point=position.clone().addScaledVector(away,20).addScaledVector(side,10);m.moveState='making-space';}
        else if(m.role==='flanker'||blockedLane){point=position.clone().addScaledVector(side,blockedLane?18:32).addScaledVector(away,-7);m.moveState='flanking';}
        else{point=position.clone().addScaledVector(side,12);m.moveState='strafing';}
        if(!availablePoint(point,unit))point=position.clone();
        m.tacticalGoal=point;m.tacticalTarget=known.clone();m.goalUntil=time+2.6+random(m)*1.2;
      }
      goal=m.tacticalGoal.clone();state=m.moveState;
    }else if(!target&&state==='searching'){
      stop=distance(position,known)<6;
    }
    if(companion&&leader&&distance(goal,leader.root.position)>110){
      const offset=goal.clone().sub(leader.root.position).setY(0).clampLength(0,105);goal.copy(leader.root.position).add(offset);goal.y=layout.height(goal.x,goal.z);
    }
    let form=base;
    if(!busy&&distance(position,goal)>70&&(state==='searching'||state==='retreating'||state==='advancing'))form=adapter.travelForm(unit.id);
    if(!busy&&target)form=adapter.combatForm?.(unit.id,{range,low})??form;
    const fire=!!target&&time>=m.aimAt&&time>=m.nextFire&&range<COMBAT_RULES.fireRange&&!['retreating','taking-cover','regrouping'].includes(state)&&laneClear(unit,target,[...squad,...opponents]);
    m.order={combat:true,state,goal,form,stop,fire,target,visible:!!target,walking:form===base,preferredRole:m.role};
    if(busy)m.order={...m.order,state:'defending-mission',goal:position.clone(),stop:true};
    return m.order;
  }
  function shot(unit,target,time){
    const m=memory(unit.id),from=adapter.muzzle?.(unit.id)||anchor(unit.id,unit.root),to=anchor(target.id,target.root);
    const length=from.distanceTo(to),velocity=m.targetVelocity||new T.Vector3();
    to.addScaledVector(velocity,Math.min(.18,length/1500));
    const spread=length*(m.role==='marksman'?.008:.014),side=new T.Vector3().subVectors(to,from).cross(new T.Vector3(0,1,0)).normalize();
    to.addScaledVector(side,(random(m)-.5)*spread*2);to.y+=(random(m)-.5)*spread;
    m.nextFire=time+COMBAT_RULES.shotCooldown+random(m)*COMBAT_RULES.shotCooldownVariation;m.order&&(m.order.fire=false);
    return to;
  }
  function guide(unit,goal,time){return navigation.guide(unit.id,unit.root.position,goal,time,Math.min(7,Math.max(1.5,(definition(unit.id)?.height||6)*.16)));}
  function clear(){memories.clear();claims.clear();navigation.clear();}
  return{think,noteThreat,observeShot,laneClear,shot,guide,clear,memories,navigation,get decisions(){return decisions;}};
}
