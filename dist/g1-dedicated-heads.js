import {buildCartoonParts} from './g1-model-parts.js';

// The showroom head designs also work with the dedicated cassette and
// construction rigs. Their doors, mass shifting and combined poses stay native.
export function refitDedicatedHead(T,id,rig){
 if(!['soundwave','rumble','frenzy','scrapper','hook','bonecrusher','longhaul','scavenger','mixmaster'].includes(id))return rig;
 const def={id,name:rig.group.name,faction:'decepticon',base:0,alts:[]};
 const heads=buildCartoonParts(T,def).parts.filter(p=>p.stage==='head'),retired=[];
 for(const p of rig.parts){
  const tagged=['head','face','eyes','mouth','ear','visor'].includes(p.tag),cassette=['soundwave','rumble','frenzy'].includes(id)&&p.r.p.y>5.35&&Math.abs(p.r.p.x)<.85&&p.r.p.z>-.35;
  if(tagged||cassette){p.r.s.setScalar(.001);p.g1Retired=true;retired.push(p);if([p.r,p.v,p.c].filter(Boolean).every(b=>Math.max(b.s.x,b.s.y,b.s.z)<.1)){p.mesh.removeFromParent();p.g1Detached=true;}}
 }
 for(const p of heads){p.r=p.poses[0];p.r.p.y+=id==='soundwave'?.02:-.28;p.v={p:new T.Vector3(0,1,0),q:new T.Quaternion(),s:new T.Vector3(.001,.001,.001)};p.c={p:new T.Vector3(0,4,0),q:new T.Quaternion(),s:new T.Vector3(.001,.001,.001)};p.delay=0;rig.parts.push(p);rig.group.add(p.mesh);}
 const sync=()=>{for(const p of [...retired,...heads]){const show=Math.max(p.mesh.scale.x,p.mesh.scale.y,p.mesh.scale.z)>.018;p.mesh.userData.g1PoseVisible=show;p.mesh.visible=show&&rig.group.userData.lodDetailed!==false;}};
 for(const method of ['update','setPose','poseFrom'])if(rig[method]){const native=rig[method];rig[method]=(...args)=>{const result=native(...args);sync();return result;};}
 rig.group.userData.g1Head=true;rig.update(0,0,0,0);return rig;
}
