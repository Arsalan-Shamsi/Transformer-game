import {buildCartoonParts} from './g1-model-parts.js';
import {g1Design,redesignModes,transformationSequence,vehicleFamily} from './g1-designs.js';

const ease=t=>t*t*(3-2*t),clamp=t=>Math.max(0,Math.min(1,t));
function visibility(parts,group){for(const p of parts){const show=Math.max(p.mesh.scale.x,p.mesh.scale.y,p.mesh.scale.z)>.018;p.mesh.userData.g1PoseVisible=show;p.mesh.visible=show&&(!p.mesh.isMesh||group.userData.lodDetailed!==false);}}
function pivotsFor(T,j){return{leftArm:new T.Vector3(-j.armX,j.shoulder,0),rightArm:new T.Vector3(j.armX,j.shoulder,0),leftLeg:new T.Vector3(-j.legX,j.hip,0),rightLeg:new T.Vector3(j.legX,j.hip,0)};}
function groundPanels(T,parts){const matrix=new T.Matrix4();for(const p of parts){p.mesh.geometry.computeBoundingBox();for(const b of Object.values(p.poses)){if(Math.max(...b.s.toArray())<.02)continue;matrix.compose(b.p,b.q,b.s);const bounds=p.mesh.geometry.boundingBox.clone().applyMatrix4(matrix);if(bounds.min.y<.02)b.p.y+=.02-bounds.min.y;}}}
function metadata(rig,def){const d=g1Design(def);rig.group.userData.g1Design={vehicle:d.vehicle,head:d.head,chest:d.chestStyle,sequence:transformationSequence(d.vehicle).name};}

export function refitClassicRig(T,rig){
 const def=rig.def,modes=redesignModes(def);
 // Dedicated animal-only cassettes keep their actual animal chassis. Fixed-wing
 // and tank-only characters retain the models approved in the existing game.
 if(!modes.length||def.base!==0)return rig;
 const built=buildCartoonParts(T,def),replace=new Set([0,...built.roadModes]),original=[...rig.parts];
 for(const p of original){for(const mode of replace)if(p.poses[mode])p.poses[mode]=built.pose([0,.8,0],[0,0,0],[.001,.001,.001]);
  if(built.roadModes.includes(p.wheelMode))p.wheel=false;
  if(p.combat){if(replace.has(p.combat.mode))delete p.combat;else if(p.combat.modes){p.combat={...p.combat,modes:p.combat.modes.filter(m=>!replace.has(m))};if(!p.combat.modes.length)delete p.combat;}}
  p.g1Retired=true;
  if(Object.values(p.poses).every(b=>Math.max(b.s.x,b.s.y,b.s.z)<.1)){p.mesh.removeFromParent();p.g1Detached=true;}
 }
 for(const p of built.parts){rig.parts.push(p);rig.group.add(p.mesh);}
 groundPanels(T,built.parts);rig.hand=built.hand;rig.group.userData.hand=rig.hand;rig.group.userData.g1Joints=built.joints;metadata(rig,def);
 const snap=rig.snap,setPose=rig.setPose,poseFrom=rig.poseFrom,begin=rig.begin,step=rig.step;
 let animation=null,doorAmount=0;
 const walkPivots=pivotsFor(T,built.joints),walkAxis=new T.Vector3(1,0,0),walkTurn=new T.Quaternion();
 const nativeSetDoor=rig.setDoor,doorPivot=new T.Vector3(-.86,4.55,.59),doorTurn=new T.Quaternion();
 function applyDoor(){if(def.id!=='blaster'||rig.current!==0||rig.transitioning)return;doorTurn.setFromAxisAngle(new T.Vector3(0,1,0),-doorAmount*1.18);for(const p of built.parts)if(p.tag==='chestPlate'||p.tag==='chestGlass'){const b=p.poses[0];p.mesh.position.copy(b.p).sub(doorPivot).applyQuaternion(doorTurn).add(doorPivot);p.mesh.quaternion.copy(b.q).premultiply(doorTurn);}}
 rig.setDoor=amount=>{doorAmount=clamp(amount);nativeSetDoor?.(amount);applyDoor();};
 rig.setPose=mode=>{setPose(mode);applyDoor();visibility(rig.parts,rig.group);};
 rig.poseFrom=(state,mode,f)=>{poseFrom(state,mode,f);visibility(rig.parts,rig.group);};
 rig.snap=(mode=def.base)=>{animation=null;snap(mode);applyDoor();visibility(rig.parts,rig.group);};
 rig.begin=mode=>{
  const state=rig.capture(),from=rig.current;
  if(!begin(mode))return false;
  const alt=def.alts.find(a=>a.mode===(mode===0?from:mode)),family=vehicleFamily(def,alt?.kind||def.kind);
  animation={state,from,to:mode,time:0,sequence:transformationSequence(family)};
  rig.group.userData.transformation=animation.sequence.name;return true;
 };
 rig.step=(dt,phase=0,speed=0,wheels=0)=>{
  const a=animation,finished=step(a?dt*1.4/a.sequence.duration:dt,phase,speed,wheels);
  if(a){a.time=Math.min(1,a.time+dt/a.sequence.duration);for(const [i,p]of rig.parts.entries()){
    const start=a.state.parts[i],end=p.poses[a.to]||p.poses[0];if(!start||!end)continue;
    const stage=p.stage||(p.limb?.endsWith('Leg')?'legs':p.limb?'arms':'shell'),window=a.sequence.groups[stage]||[.1,.9];
    const lo=a.to===0?1-window[1]:window[0],hi=a.to===0?1-window[0]:window[1],f=ease(clamp((a.time-lo)/(hi-lo)));
    p.mesh.position.lerpVectors(start.p,end.p,f);p.mesh.quaternion.slerpQuaternions(start.q,end.q,f);p.mesh.scale.lerpVectors(start.s,end.s,f);
    p.mesh.position.y+=Math.sin(Math.PI*f)*a.sequence.lift;
   }
   if(a.time===1){animation=null;setPose(a.to);}
  }
  if(!animation&&rig.current===0&&speed>.01)for(const p of built.parts)if(p.limb){const b=p.poses[0],angle=Math.sin(phase+(p.limb.startsWith('left')?0:Math.PI))*Math.min(speed/5,1)*(p.limb.endsWith('Leg')?.36:-.25);walkTurn.setFromAxisAngle(walkAxis,angle);p.mesh.position.copy(b.p).sub(walkPivots[p.limb]).applyQuaternion(walkTurn).add(walkPivots[p.limb]);p.mesh.quaternion.copy(b.q).premultiply(walkTurn);}
  applyDoor();visibility(rig.parts,rig.group);return finished;
 };
 rig.snap();return rig;
}

const legacyKinds={ironhide:'van',ratchet:'van',wheeljack:'wedge',bumblebee:'car',jazz:'coupe',sideswipe:'wedge',mirage:'formula',bluestreak:'coupe',sunstreaker:'wedge',brawn:'jeep'};
export function refitLegacyRig(T,id,rig){
 const kind=legacyKinds[id];if(!kind||rig.group.userData.g1Design)return rig;
 const def={id,name:rig.group.name,faction:'autobot',base:0,kind,body:'#c3c8cb',accent:'#c3c8cb',scale:1,alts:[{kind,mode:1}]},built=buildCartoonParts(T,def),old=[...rig.parts];
 for(const p of old){p.r.s.setScalar(.001);p.v.s.setScalar(.001);p.limb=undefined;p.wheel=false;p.g1Retired=true;p.mesh.removeFromParent();p.g1Detached=true;}
 groundPanels(T,built.parts);
 for(const p of built.parts){p.r=p.poses[0];p.v=p.poses[1];p.delay=0;rig.parts.push(p);rig.group.add(p.mesh);}
 rig.hand=built.hand;rig.group.userData.hand=rig.hand;rig.group.userData.g1Joints=built.joints;metadata(rig,def);
 const update=rig.update,sequence=transformationSequence(built.design.vehicle),axis=new T.Vector3(1,0,0),q=new T.Quaternion();
 const pivots=pivotsFor(T,built.joints);
 rig.update=(blend,phase=0,speed=0,wheels=0)=>{
  update(blend,phase,speed,wheels);
  for(const p of built.parts){const [lo,hi]=sequence.groups[p.stage]||[.1,.9],f=ease(clamp((blend-lo)/(hi-lo)));
   p.mesh.position.lerpVectors(p.r.p,p.v.p,f);p.mesh.quaternion.slerpQuaternions(p.r.q,p.v.q,f);p.mesh.scale.lerpVectors(p.r.s,p.v.s,f);p.mesh.position.y+=Math.sin(Math.PI*f)*sequence.lift;
   if(p.limb&&blend<.01&&speed>.01){const angle=Math.sin(phase+(p.limb.startsWith('left')?0:Math.PI))*Math.min(speed/5,1)*(p.limb.endsWith('Leg')?.36:-.25);q.setFromAxisAngle(axis,angle);p.mesh.position.sub(pivots[p.limb]).applyQuaternion(q).add(pivots[p.limb]);p.mesh.quaternion.premultiply(q);}
   if(p.wheel&&blend>.99){q.setFromAxisAngle(axis,wheels*.43/p.wheelRadius);p.mesh.quaternion.multiply(q);}
  }
  visibility(rig.parts,rig.group);
 };
 rig.update(0,0,0,0);return rig;
}
