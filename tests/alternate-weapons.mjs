import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {CLASSIC_BY_ID,CLASSIC_ROSTER} from '../dist/g1-catalog.js';
import {createClassicRig} from '../dist/g1-rigs.js';
import {createMegatron} from '../dist/megatron.js';
import {createBlitzwing} from '../dist/blitzwing.js';
import {createSeeker} from '../dist/seekers.js';
import {createCharacterWeapons} from '../dist/character-weapons.js';
import {alternateWeaponProfile,tankHealthMultiplier} from '../dist/alternate-combat.js';
const legacy=['megatron','blitzwing','starscream','thundercracker','skywarp'],ids=[...legacy,'brawl','warpath','hardhead','galvatron','sixshot','onslaught','swindle','skyfire','silverbolt','airraid','ramjet','dirge','thrust','blades','vortex','springer','sandstorm','blastoff','astrotrain','tracks','shockwave','scattershot','broadside','cosmos','seaspray','jazz','pointblank','afterburner','bumblebee','soundwave'];
const defs=ids.map(id=>CLASSIC_BY_ID[id]||{id,name:id,faction:['bumblebee'].includes(id)?'autobot':'decepticon'}),models={},rigs={},roots={},forms=new Map(),ready=new Map();
const scene=new T.Scene();for(const d of defs){const rig=d.id==='megatron'?createMegatron(T):d.id==='blitzwing'?createBlitzwing(T):legacy.includes(d.id)?createSeeker(T,d.id):createClassicRig(T,!d.alts?{...d,scale:1,body:'#345678',accent:'#888888',base:0,kind:d.id==='soundwave'?'cassette':'car',alts:[{mode:d.id==='soundwave'?3:1,kind:d.id==='soundwave'?'cassette':'car'}]}:d);rigs[d.id]=rig;models[d.id]=rig.group;roots[d.id]=new T.Group();roots[d.id].add(rig.group);scene.add(roots[d.id]);forms.set(d.id,0);}
let holder=null;
const w=createCharacterWeapons(T,{definitions:defs,models,partsFor:id=>rigs[id].parts,getForm:id=>forms.get(id),ready:id=>ready.get(id)!==false,rootFor:id=>roots[id],heldWeaponFor:id=>holder===id?'megatron':null});
function snap(id,form){w.restore();forms.set(id,form);if(id==='megatron'){if(form===4){rigs[id].beginSpecial(4);rigs[id].stepSpecial(2);}else{rigs[id].reset();rigs[id].update(form===1?1:0,0,0);}}else if(rigs[id].snap)rigs[id].snap(form);else rigs[id].update(form===2?1:0,0,0);}
let cases=0;
for(const d of defs){const modes=d.alts?.map(a=>a.mode)||(d.id==='megatron'?[1,4]:d.id==='blitzwing'?[1,2]:legacy.includes(d.id)?[2]:[]);
  for(const form of modes){if(!alternateWeaponProfile(d,form))continue;snap(d.id,form);const target=new T.Vector3(8,4,100);w.update(.02,[{id:d.id}]);assert(w.canFire(d.id),d.id+' can fire in mode '+form);assert(!w.entries.get(d.id).group.visible,'handheld robot gun stays hidden');
    const shot=w.shot(d.id,target);assert(shot&&shot.from.toArray().every(Number.isFinite));assert(Math.abs(shot.direction.length()-1)<1e-8);assert(shot.direction.dot(new T.Vector3(0,0,1))>.8);
    const entry=w.alternate.entries.get(d.id),mode=entry.modes.get(form);assert(mode.mounts.every(m=>m.source.parent),'shots have a real model-mounted origin');w.fire(d.id,target);w.update(.08,[{id:d.id}]);assert(mode.mounts.some(m=>m.flash.visible));assert(mode.group.userData.recoil>.1,'visible alternate gun recoil');
    ready.set(d.id,false);assert(!w.canFire(d.id),'cannot fire partway through transformation');ready.set(d.id,true);snap(d.id,0);w.update(.02,[{id:d.id}]);assert(mode.mounts.every(m=>!m.flash.visible));cases++;
  }
}
snap('brawl',1);const rootYaw=roots.brawl.rotation.y,side=w.shot('brawl',new T.Vector3(100,2,0));assert(side.direction.x>.98,'native turret turns to the side');assert.equal(roots.brawl.rotation.y,rootYaw,'aiming a turret does not steer the tank');
snap('starscream',2);const behind=w.shot('starscream',new T.Vector3(0,0,-100));assert(behind.direction.z>.8,'jet guns stay in their forward firing cone');
snap('megatron',4);holder='swindle';forms.set('swindle',0);models.swindle.add(models.megatron);const held=w.shot('swindle',new T.Vector3(100,2,40));assert(held&&held.direction.x>.8);assert.equal(w.damageFor('swindle'),w.entries.get('megatron').profile.damage,'holder uses Megatron damage');holder=null;roots.megatron.add(models.megatron);
assert.equal(alternateWeaponProfile({id:'soundwave'},3),null);assert.equal(alternateWeaponProfile(CLASSIC_BY_ID.viewfinder,3),null);assert.equal(alternateWeaponProfile({id:'bumblebee'},1),null);assert.equal(tankHealthMultiplier(CLASSIC_BY_ID.sixshot,2),1);
for(const d of CLASSIC_ROSTER)for(const a of d.alts){const p=alternateWeaponProfile(d,a.mode);if(p)assert(p.count>=1&&p.count<=2);}
w.restore();scene.updateMatrixWorld(true);scene.traverse(o=>assert([...o.matrixWorld.elements].every(Number.isFinite)));
console.log('PASS: '+cases+' armed alternate forms across both factions, native cannon origins, mounted pods, recoil/flash, transition guards, independent turret aim, forward-only jets, Megatron held gun and unarmed-form exclusions.');
