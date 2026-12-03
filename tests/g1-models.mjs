import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from '../dist/vendor/three.module.min.js';
import {CLASSIC_ROSTER,CLASSIC_BY_ID,COMBINERS,isRoadKind} from '../dist/g1-catalog.js';
import {createClassicRig} from '../dist/g1-rigs.js';
import {createClassicCombiner} from '../dist/g1-combiners.js';
import {createAutobot} from '../dist/autobots.js';
import {createIronhide} from '../dist/ironhide.js';
import {createCassetteCharacter} from '../dist/soundwave.js';
import {createConstructicon,createDevastator,constructiconIds} from '../dist/constructicons.js';
import {createActorLod} from '../dist/actor-lod.js';
import {createCharacterWeapons} from '../dist/character-weapons.js';
import {isProtectedKind} from '../dist/g1-designs.js';

const finite=rig=>{rig.group.updateMatrixWorld(true);rig.group.traverse(m=>assert.ok([...m.position,...m.quaternion,...m.scale,...m.matrixWorld.elements].every(Number.isFinite),rig.group.name+' has finite transforms'));};
function signature(rig,mode){const hash=createHash('sha256');for(const p of rig.parts){const b=p.poses[mode];if(!b||Math.max(...b.s.toArray())<.1)continue;hash.update(p.mesh.geometry.type);hash.update(JSON.stringify([...p.mesh.geometry.attributes.position.array,...b.p,...b.q,...b.s].map(n=>+n.toFixed(6))));}return hash.digest('hex');}
const approved=JSON.parse(fs.readFileSync(new URL('./protected-modes.json',import.meta.url)));
let modes=0,protectedCount=0,wheels=0;
for(const def of CLASSIC_ROSTER){
 const rig=createClassicRig(T,def),ids=rig.parts.map(p=>p.mesh.uuid);
 for(const alt of def.alts){
  rig.snap(alt.mode);finite(rig);assert.deepEqual(rig.parts.map(p=>p.mesh.uuid),ids,'forms reuse actual meshes');
  if(isProtectedKind(alt.kind)){assert.equal(signature(rig,alt.mode),approved[def.id+':'+alt.mode],def.id+' retains original '+alt.kind);protectedCount++;}
  if(isRoadKind(alt.kind))for(const p of rig.parts.filter(p=>p.wheel&&p.wheelMode===alt.mode)){
   const center=p.mesh.position.clone();rig.step(0,0,5,2);const expected=p.poses[alt.mode].q.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),1/(p.wheelRadius*rig.scaleFor(alt.mode))));
   assert.ok(p.mesh.quaternion.angleTo(expected)<1e-6,def.id+' wheel uses distance/radius');assert.ok(center.distanceTo(p.mesh.position)<1e-8);assert.ok(p.mesh.children.length>=14);wheels++;
  }
  if(!def.titan){rig.snap(def.base);assert.equal(rig.begin(alt.mode),true);for(let i=0;i<180;i++)rig.step(.025,i*.1,3,i*.05);assert.equal(rig.current,alt.mode);assert.equal(rig.transitioning,false);finite(rig);}
  modes++;
 }
}
for(const id of ['ironhide','ratchet','wheeljack','bumblebee','jazz','sideswipe','mirage','bluestreak','sunstreaker','brawn']){
 const r=id==='ironhide'?createIronhide(T):createAutobot(T,id);assert.ok(r.hand?.parent===r.group);assert.ok(r.group.userData.g1Joints);assert.equal(r.parts.filter(p=>p.wheel).length,4);
 for(const t of [0,.3,.7,1]){r.update(t,1,4,2);finite(r);}assert.ok(r.parts.filter(p=>p.g1Retired).every(p=>p.mesh.parent===null),'replaced legacy parts leave the render tree');
}
for(const team of COMBINERS){
 const rigs=Object.fromEntries(team.members.map(id=>[id,createClassicRig(T,CLASSIC_BY_ID[id])])),combo=createClassicCombiner(T,team,rigs);
 for(const id of team.members)combo.anchors[id].add(rigs[id].group);combo.update(1,4);finite(combo);
 for(const r of Object.values(rigs)){const snapshot=r.capture();r.poseFrom(snapshot,0,.5);finite(r);r.snap(0);finite(r);}
}
for(const id of ['soundwave','rumble','frenzy',...constructiconIds]){
 const rig=constructiconIds.includes(id)?createConstructicon(T,id):createCassetteCharacter(T,id);assert.ok(rig.group.userData.g1Head);
 for(const t of [0,.4,1]){rig.update(t,1,4,2);finite(rig);}if(rig.setPose){rig.setPose('c');finite(rig);rig.setPose('r');finite(rig);}
}
const devRigs=Object.fromEntries(constructiconIds.map(id=>[id,createConstructicon(T,id)])),dev=createDevastator(T,devRigs);for(const id of constructiconIds)dev.anchors[id].add(devRigs[id].group);dev.update();finite(dev);assert.ok(devRigs.hook.parts.some(p=>p.g1Retired&&p.mesh.visible&&p.c?.s.y>1),'Devastator keeps his original combined head');

const prowl=createClassicRig(T,CLASSIC_BY_ID.prowl),lod=createActorLod(T,prowl.group);lod.update(false,'robot');const robotCount=lod.proxy.geometry.attributes.position.count;
prowl.snap(1);assert.ok(prowl.parts.every(p=>!p.mesh.isMesh||!p.mesh.visible),'pose updates do not leak detailed meshes through LOD');lod.update(false,'car');assert.ok(lod.proxy.geometry.attributes.position.count>100&&robotCount>100);lod.restore();assert.ok(prowl.parts.some(p=>p.g1&&p.mesh.visible));assert.ok(prowl.parts.filter(p=>p.g1Retired).every(p=>!p.mesh.visible));
const grimlock=createClassicRig(T,CLASSIC_BY_ID.grimlock);grimlock.snap(5);const leg=grimlock.parts.find(p=>p.g1Retired&&p.limb&&p.poses[5].s.y>.2),rest=leg.mesh.position.clone();grimlock.step(.1,1.1,4,0);assert.ok(rest.distanceTo(leg.mesh.position)>.01,'retained beast legs still animate');
const blaster=createClassicRig(T,CLASSIC_BY_ID.blaster),panel=blaster.parts.find(p=>p.g1&&p.tag==='chestGlass'),closed=panel.mesh.position.clone();blaster.setDoor(1);blaster.step(0);assert.ok(closed.distanceTo(panel.mesh.position)>.3,'new chest door opens for cassettes');blaster.setDoor(0);blaster.step(0);assert.ok(closed.distanceTo(panel.mesh.position)<1e-8);
const onslaught=createClassicRig(T,CLASSIC_BY_ID.onslaught);onslaught.snap(1);const root=new T.Group();root.add(onslaught.group);const weapons=createCharacterWeapons(T,{definitions:[CLASSIC_BY_ID.onslaught],models:{onslaught:onslaught.group},partsFor:()=>onslaught.parts,getForm:()=>1,ready:()=>true,rootFor:()=>root});
const mount=weapons.alternate.entries.get('onslaught').modes.get(1).mounts[0];assert.ok(mount.piece.g1&&mount.axisObject.parent===onslaught.group,'truck cannon uses the rebuilt visible barrel');assert.ok(weapons.shot('onslaught').direction.z>.99);
console.log(`PASS: ${CLASSIC_ROSTER.length} classic rigs, ${modes} forms, ${protectedCount} protected forms, ${wheels} rolling wheels, legacy models, every combination team, dedicated heads, LOD, beast gait, cassette door and rebuilt native truck weapons.`);
