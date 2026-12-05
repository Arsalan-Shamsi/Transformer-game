import {createFormationNeighbors} from './formation-neighbors.js';
import {personalityFor} from './transformer-personalities.js';
import {STOREY_HEIGHT} from './base-shell.js';

export function createTransformerBehavior(T,{definitions,world,layout,getBase=()=>null,vitals=()=>null,document=null}){
  const profiles=new Map(definitions.map(d=>[d.id,personalityFor(d)])),definitionsById=new Map(definitions.map(d=>[d.id,d])),$=id=>document?.getElementById(id);
  let lastPlayer=null,lastRadio=-Infinity,radioUntil=0,radioCount=0;
  const point=new T.Vector3(),delta=new T.Vector3();
  const profile=id=>profiles.get(id)||personalityFor(id),seed=id=>[...id].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,19);
  function memory(state,time){
    const id=state.root.userData.actor;
    if(state.mind?.id!==id){state.mind={id,seed:seed(id),sampleTime:time,sample:state.root.position.clone(),lastScan:-Infinity,speedCap:Infinity,idling:false,yielding:false,label:'Keeping formation'};state.stairRoute=null;state.stairRouting=false;}
    const m=state.mind;if(m.sample.distanceTo(state.root.position)>80){m.sample.copy(state.root.position);m.sampleTime=time;state.stairRoute=null;m.recovery=null;}
    state.root.userData.personality=profile(id).trait;state.root.userData.role=profile(id).role;return m;
  }
  function formation(id,slot){const p=profile(id);if(definitionsById.get(id)?.titan)return slot;return{...slot,back:slot.back*p.formationScale,side:slot.side*p.formationScale};}
  function inside(b,p,margin=0){return p.x>b.minX+margin&&p.x<b.maxX-margin&&p.z>b.minZ+margin&&p.z<b.maxZ-margin;}
  function free(p,root,padding=1.5){
    const q=p.clone(),altitude=Math.max(0,root.position.y-layout.height(root.position.x,root.position.z));if(world.resolve(q,padding,altitude))return false;
    return!getBase()?.hasStructures||!getBase().navigation.blockedLine(root.position,p);
  }
  function stairFlight(plan,level,descending=false){
    const lane=descending?1.4:-1.4,s=plan.stairs,y=plan.y+level*STOREY_HEIGHT,a=s.minX+s.flightWidth/2+lane,b=s.minX+s.width-s.flightWidth/2-lane,z=s.minZ,result=[new T.Vector3(a,y,z-3),new T.Vector3(a,y,z+4)];
    for(let i=1;i<=s.steps;i+=4)result.push(new T.Vector3(a,y+i*s.rise,z+s.landing+(i-.5)*s.tread));
    result.push(new T.Vector3(a,y+STOREY_HEIGHT/2,z+60.6),new T.Vector3(b,y+STOREY_HEIGHT/2,z+60.6));
    for(let i=1;i<=s.steps;i+=4)result.push(new T.Vector3(b,y+STOREY_HEIGHT/2+i*s.rise,z+s.landing+(s.steps-i+.5)*s.tread));
    result.push(new T.Vector3(b,y+STOREY_HEIGHT,z+4),new T.Vector3(b,y+STOREY_HEIGHT,z-3));return result;
  }
  function stairs(state,goal,targetY){
    const def=definitionsById.get(state.root.userData.actor);if(def?.titan||def?.members&&def.id!=='reflector'||def?.height>20){state.stairRoute=null;state.stairRouting=false;return null;}
    const root=state.root,base=getBase(),plans=[base?.plan,base?.quickBase?.plan].filter(p=>p?.floors>1),plan=plans.find(p=>inside(p.bounds,goal,3)||inside(p.bounds,root.position,2));
    if(state.stairRoute){const route=state.stairRoute;if(!plans.includes(route.plan)){state.stairRoute=null;state.stairRouting=false;}else{
      while(route.index<route.points.length&&Math.hypot(root.position.x-route.points[route.index].x,root.position.z-route.points[route.index].z)<.85&&Math.abs(root.position.y-route.points[route.index].y)<1)route.index++;
      if(route.index<route.points.length){state.stairRouting=true;state.mind.label='Using the stairs';return route.points[route.index].clone();}state.stairRoute=null;state.stairRouting=false;
    }}
    if(!plan){state.stairRouting=false;return null;}
    const max=plan.floors-1;if(root.position.y>plan.y+max*STOREY_HEIGHT+2)return null;
    const own=inside(plan.bounds,root.position)?Math.max(0,Math.min(max,Math.floor((root.position.y-plan.y+.65)/STOREY_HEIGHT))):0,target=inside(plan.bounds,goal,3)?Math.max(0,Math.min(max,Math.floor((targetY-plan.y+.65)/STOREY_HEIGHT))):0;
    if(own===target)return null;const points=[];
    if(target>own)for(let level=own;level<target;level++)points.push(...stairFlight(plan,level));else for(let level=own-1;level>=target;level--)points.push(...stairFlight(plan,level,true).reverse());
    state.stairRoute={plan,points,index:0};state.stairRouting=true;state.basePath=null;state.mind.label='Heading for the stairs';return points[0].clone();
  }
  function guide(state,goal,{time,dt,player,speed=0,travel=false,flying=false,roadFollowing=false,actors=[]}){
    const m=memory(state,time),p=profile(m.id);m.idling=false;
    if(!flying){const stairGoal=stairs(state,goal,player.position.y);if(stairGoal)return stairGoal;}
    if(time-m.sampleTime>2.5){const progress=m.sample.distanceTo(state.root.position),remaining=Math.hypot(goal.x-state.root.position.x,goal.z-state.root.position.z);
      if(progress<.5&&remaining>10&&!m.yielding&&!flying){state.roadPath=null;state.basePath=null;state.roadTimer=1;
        const forward=goal.clone().sub(state.root.position).setY(0).normalize();
        for(const side of [m.seed%2?1:-1,m.seed%2?-1:1]){const candidate=state.root.position.clone().addScaledVector(forward,3).add(new T.Vector3(forward.z,0,-forward.x).multiplyScalar(side*3));if(roadFollowing&&!layout.isRoad(candidate.x,candidate.z,0)&&!layout.cityStreet(candidate.x,candidate.z))continue;if(free(candidate,state.root)&&actors.every(a=>a.root===state.root||Math.hypot((a.root?.position||a.position).x-candidate.x,(a.root?.position||a.position).z-candidate.z)>3)){m.recovery={point:candidate,until:time+2};m.label='Finding a clear route';break;}}
      }m.sample.copy(state.root.position);m.sampleTime=time;
    }
    if(m.recovery){if(time<m.recovery.until&&m.recovery.point.distanceTo(state.root.position)>1)return m.recovery.point.clone();m.recovery=null;}
    if(flying){m.label=p.activity==='performer'?'Flying a wide formation':'Watching the airspace';const amplitude=p.activity==='performer'?p.patrolRadius:Math.min(2.5,p.patrolRadius);return goal.clone().add(new T.Vector3(Math.sin(time*.14+m.seed)*amplitude,0,Math.cos(time*.12+m.seed)*amplitude));}
    if(travel||speed>.4||goal.distanceTo(state.root.position)>18){m.label=roadFollowing?'Following the road':'Regrouping';return goal;}
    m.idling=true;m.label=({guard:'Guarding the flank',scout:'Checking nearby ground',medic:'Watching the team',engineer:'Inspecting the surroundings',performer:'Keeping an eye on the team',observer:'Scanning the area',restless:'Taking a short patrol'})[p.activity];
    if(p.patrolRadius===0)return goal;
    if(p.activity==='medic'){
      const needy=actors.map(a=>({a,v:vitals()?.get(a.id||a.root?.userData.actor)})).filter(x=>x.a.root!==state.root&&(x.a.id||x.a.root?.userData.actor)!==m.id&&x.v&&x.v.energy/x.v.maxEnergy<.45&&(x.a.root?.position||x.a.position).distanceTo(state.root.position)<50).sort((a,b)=>a.v.energy/a.v.maxEnergy-b.v.energy/b.v.maxEnergy)[0];
      if(needy){const pos=needy.a.root?.position||needy.a.position,candidate=pos.clone().add(new T.Vector3(5,0,4));if(free(candidate,state.root)){m.label='Checking a teammate';return candidate;}}
    }
    const phase=Math.floor(time/(p.activity==='restless'?9:15))+m.seed,amplitude=['scout','restless'].includes(p.activity)?p.patrolRadius:p.patrolRadius*.35,candidate=goal.clone().add(new T.Vector3(Math.sin(phase*2.399)*amplitude,0,Math.cos(phase*2.399)*amplitude));
    return free(candidate,state.root)?candidate:goal;
  }
  function steer(state,wanted,{time,dt,travel=false,flying=false,roadFollowing=false,goal,actors=[]}){
    const m=memory(state,time),p=profile(m.id);if(flying||wanted.lengthSq()<.001)return wanted;
    let cap=definitionsById.get(m.id)?.titan?Infinity:state.stairRouting?4.2:m.idling?2.2:travel?92*p.cruiseScale:14*p.cruiseScale;
    if(time-m.lastScan>.18/p.reaction){
      m.lastScan=time;m.speedCap=Infinity;m.yielding=false;const speed=state.velocity.length(),direction=wanted.clone().setY(0).normalize(),remaining=goal?Math.hypot(goal.x-state.root.position.x,goal.z-state.root.position.z):Infinity,look=Math.min(38,6+speed*.6),height=Math.max(0,state.root.position.y-layout.height(state.root.position.x,state.root.position.z));
      for(let d=3;travel&&!state.stairRouting&&d<=look&&d<remaining-1;d+=4){point.copy(state.root.position).addScaledVector(direction,d);const hit=[...world.obstacles.nearby(point.x,point.z,2.5)].some(o=>height<=(o.height||12)+2&&world.obstacles.contact(o,point.x,point.z,1.8));if(hit){m.speedCap=Math.min(m.speedCap,Math.max(0,(d-3)*1.6));m.label='Braking for an obstacle';break;}}
      const traffic=roadFollowing?[...world.life.cars.map(c=>({position:c.model.position,radius:2.4})),...world.life.people.map(p=>({position:p.model.position,radius:1.2}))]:[];
      if(state.stairRouting)for(const a of actors)if(a.root!==state.root)traffic.push({position:a.root?.position||a.position,radius:1.3});
      for(const other of traffic){if(Math.abs(other.position.y-state.root.position.y)>3)continue;delta.subVectors(other.position,state.root.position);const along=delta.x*direction.x+delta.z*direction.z,across=Math.abs(delta.x*direction.z-delta.z*direction.x),gap=state.stairRouting?3.2:7+other.radius;
        if(along>0&&along<look&&across<(state.stairRouting?2.1:other.radius+1.6)){m.speedCap=Math.min(m.speedCap,Math.max(0,(along-gap)*1.7));m.yielding=true;m.label=state.stairRouting?'Waiting on the stairs':'Yielding to traffic';}
      }
    }
    cap=Math.min(cap,m.speedCap);wanted.clampLength(0,Math.max(0,cap));state.root.userData.activity=m.label;return wanted;
  }
  function faceIdle(state,dt,player,time){const m=state.mind;if(!m||!m.idling||state.stairRouting||state.velocity.length()>.2)return;const p=profile(m.id),outward=p.activity==='guard',dx=outward?state.root.position.x-player.position.x:player.position.x-state.root.position.x,dz=outward?state.root.position.z-player.position.z:player.position.z-state.root.position.z,target=Math.atan2(dx,dz)+Math.sin(time*.3+m.seed)*(p.activity==='observer'?.7:.2),difference=Math.atan2(Math.sin(target-state.root.rotation.y),Math.cos(target-state.root.rotation.y));state.root.rotation.y+=difference*(1-Math.exp(-dt*.75));}
  function radio(id,line,time){const panel=$('squad-radio');if(!panel)return;panel.hidden=false;$('squad-radio-name').textContent=profile(id).name.toUpperCase();$('squad-radio-line').textContent=line;lastRadio=time;radioUntil=time+5.5;radioCount++;}
  function updateUI({playerId,time,states=[],playerPosition=new T.Vector3()}){
    const current=profile(playerId);if($('actor-personality')){const node=$('actor-personality'),title=current.role+' · '+current.trait;if(node.textContent!==current.trait)node.textContent=current.trait;if(node.title!==title)node.title=title;}
    if(playerId!==lastPlayer){lastPlayer=playerId;radio(playerId,current.lines.selected,time);}
    else if(time-lastRadio>17){const nearby=states.filter(s=>s.root.visible&&s.root.userData.actor&&s.mind&&s.root.position.distanceTo(playerPosition)<80);const state=nearby.length?nearby[radioCount%nearby.length]:null;if(state){const p=profile(state.root.userData.actor),line=state.mind.yielding||state.mind.speedCap===0?p.lines.blocked:state.mind.idling?p.lines.idle:state.roadFollowing?p.lines.driving:p.lines.regroup;radio(p.id,line,time);}}
    if($('squad-radio')&&time>=radioUntil)$('squad-radio').hidden=true;
  }
  return{neighbors:createFormationNeighbors(),profiles,profile,prepare:memory,formation,guide,stairs,steer,faceIdle,updateUI,get radioCount(){return radioCount;}};
}
