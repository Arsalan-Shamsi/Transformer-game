// Reactions are local to incoming fire; quiet patrols keep their rare attack schedule.
export function createEnemyTactics(T,{adapter,world,layout,definition,actors,allies,anchor,lineClear,now}){
  const horizontalDistance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  function escapePoint(unit,origin){
    const start=unit.root.position;
    const away=start.clone().sub(origin).setY(0);
    if(away.lengthSq()<.01)away.set(0,0,-1);
    away.normalize();
    const side=new T.Vector3(-away.z,0,away.x).multiplyScalar(unit.id.length%2?1:-1);
    const vital=adapter.vitals().get(unit.id),retreat=vital.health/vital.maxHealth<.3;
    const goal=start.clone().addScaledVector(away,retreat?85:38).addScaledVector(side,retreat?30:48);
    let best=Infinity;
    // Prefer the far side of a solid obstacle to stopping in an open firing lane.
    for(const obstacle of world.obstacles.nearby(start.x,start.z,95)){
      if((obstacle.height||7)<4)continue;
      const hx=obstacle.hx??obstacle.radius??1,hz=obstacle.hz??obstacle.radius??1;
      if(Math.max(hx,hz)<3)continue;
      const cover=new T.Vector3(obstacle.x,0,obstacle.z);
      if(Math.abs(away.x)>Math.abs(away.z))cover.x+=Math.sign(away.x)*(hx+5);
      else cover.z+=Math.sign(away.z)*(hz+5);
      cover.y=layout.height(cover.x,cover.z);
      const distance=horizontalDistance(start,cover);
      if(distance<12||distance>95||distance>=best)continue;
      if(!lineClear(origin,cover.clone().add(new T.Vector3(0,3,0)))){goal.copy(cover);best=distance;}
    }
    layout.clampPosition(goal);
    goal.y=layout.height(goal.x,goal.z);
    return goal;
  }
  function react(unit,origin,attacker){
    if(!unit||definition(unit.id)?.faction===definition(attacker)?.faction)return;
    unit.retaliateUntil=now()+25;
    unit.attacker=attacker;
    unit.threatPosition=origin.clone();
    if(unit.reaction||now()<(unit.nextReaction||0))return;
    const base=adapter.baseForm(unit.id),current=adapter.form?.(unit.id)??base;
    const form=current!==base?base:(adapter.evasionForm?.(unit.id)??adapter.travelForm(unit.id));
    unit.reaction={form,goal:escapePoint(unit,origin),started:now(),holdUntil:null,stage:form===base?'fight':'evade'};
    unit.nextReaction=now()+12;
    adapter.clearRoute?.(unit.id);
  }
  function incomingFire(from,to,attacker){
    if(!attacker)return;
    const segment=new T.Line3(from,to),closest=new T.Vector3();
    for(const unit of actors()){
      if(definition(unit.id)?.faction===definition(attacker)?.faction)continue;
      const center=anchor(unit.id,unit.root),radius=Math.min(22,Math.max(7,(definition(unit.id)?.height||6)*.65));
      segment.closestPointToPoint(center,true,closest);
      if(center.distanceToSquared(closest)<=radius*radius&&lineClear(closest,center))react(unit,from,attacker);
    }
  }
  function order(unit){
    const reaction=unit.reaction;
    if(!reaction)return null;
    const base=adapter.baseForm(unit.id),ready=adapter.ready?.(unit.id)??true;
    const current=adapter.form?.(unit.id)??reaction.form;
    if(reaction.stage==='evade'){
      if(current===reaction.form&&ready)reaction.holdUntil??=now()+3.5;
      if(now()>(reaction.holdUntil??Infinity)||now()-reaction.started>12)reaction.stage='fight';
      else return{goal:reaction.goal,form:reaction.form,evading:true};
    }
    if(current===base&&ready)unit.reaction=null;
    return{form:base,evading:false};
  }
  function attackerRoot(id){return allies().find(a=>a.id===id)?.root;}
  return{react,incomingFire,order,attackerRoot};
}
