import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {CLASSIC_BY_ID,COMBINERS} from '../dist/g1-catalog.js';
import {createClassicRig} from '../dist/g1-rigs.js';
import {createClassicCombiner} from '../dist/g1-combiners.js';
import {createConstructicon,createDevastator,constructiconIds} from '../dist/constructicons.js';
import {createCharacterWeapons} from '../dist/character-weapons.js';
const defs=[...COMBINERS,{id:'devastator',name:'Devastator',faction:'decepticon',members:constructiconIds}],models={},rigs={},roots={},states={};
for(const d of defs){const members=Object.fromEntries(d.members.map(id=>[id,d.id==='devastator'?createConstructicon(T,id):createClassicRig(T,CLASSIC_BY_ID[id])]));const rig=d.id==='devastator'?createDevastator(T,members):createClassicCombiner(T,d,members);for(const id of d.members)rig.anchors[id].add(members[id].group);rig.update();models[d.id]=rig.group;roots[d.id]=new T.Group();roots[d.id].add(rig.group);rigs[d.id]=rig;states[d.id]=d.camera?3:0;}
const w=createCharacterWeapons(T,{definitions:defs,models,partsFor:id=>Object.entries(rigs[id].anchors).map(([key,mesh])=>({mesh,r:rigs[id].rest[key].p,limb:defs.find(d=>d.id===id).roles?.[key]||({scavenger:'rightArm',bonecrusher:'leftArm',mixmaster:'leftLeg',scrapper:'rightLeg'})[key],shoulderY:11.5})),getForm:id=>states[id],ready:()=>true,rootFor:id=>roots[id],handFor:id=>rigs[id].hand});
for(const d of defs)w.aim(d.id,new T.Vector3(10,10,80));w.update(1/60,defs.map(d=>({id:d.id,moving:5,phase:2})));
for(const d of defs){const e=w.entries.get(d.id);assert(e.group.visible,d.id+' has a visible combined gun');assert(w.canFire(d.id));const muzzle=w.muzzle(d.id),dir=e.mounts[0].gun.getWorldDirection(new T.Vector3());assert(dir.dot(e.target.clone().sub(muzzle).normalize())>.99,d.id+' barrel follows target');if(rigs[d.id].hand){const grip=rigs[d.id].hand.getWorldPosition(new T.Vector3()),gun=e.mounts[0].gun.getWorldPosition(new T.Vector3());assert(gun.distanceTo(grip)<.01,d.id+' gun is held by the actual fist');assert(e.fingerHands.find(h=>h.side===1).group.visible);}}
w.restore();for(const d of defs)rigs[d.id].update(2,5);w.update(.1,defs.map(d=>({id:d.id,moving:5,phase:2})));for(const r of Object.values(roots))r.traverse(o=>{for(const n of [...o.position,...o.quaternion,...o.scale])assert(Number.isFinite(n));});
console.log('PASS: all nine assembled combiners equip, grip, aim and articulate their guns with finite transforms, including camera-form Reflector.');
