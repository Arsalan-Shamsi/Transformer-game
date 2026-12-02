import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {frames,key,getScene,getElement} from './startup.mjs';
import {weaponProfile} from '../dist/character-weapons.js';
const scene=getScene(),weapons=scene.userData.weapons,aim=scene.userData.aimControl,canvas=getElement('world'),e=weapons.entries.get('optimus');
assert.equal(e.fingerHands.length,2);assert(e.fingerHands.every(h=>h.fingers.length===5));
const left=e.fingerHands[0].fingers[0],rest=left.tip.rotation.x;
key('ShiftLeft');canvas.events.get('pointermove')({clientX:960,clientY:200,pointerId:1});frames(3);
assert(aim.active());assert.equal(aim.cursor.x,.5);assert.equal(aim.cursor.y,.5);assert.equal(getElement('aim-reticle').style.left,'75%');assert.equal(getElement('aim-reticle').style.top,'25%');assert.equal(getElement('aim-reticle').hidden,false);assert(e.group.userData.aiming);assert(left.tip.rotation.x>rest+.2,'fingers close to support the aimed weapon');
const muzzle=weapons.muzzle('optimus'),direction=e.mounts[0].gun.getWorldDirection(new T.Vector3()),desired=e.target.clone().sub(muzzle).normalize();assert(direction.dot(desired)>.99,'visible barrel points at the same 3D target as the targeting square');
canvas.events.get('pointermove')({clientX:400,clientY:500,pointerId:1});frames(3);assert(aim.cursor.x<0&&aim.cursor.y<0,'trackpad-style motion moves square freely without dragging');
key('ShiftLeft',false);frames(2);assert(!aim.active());assert(getElement('aim-reticle').hidden);
assert(weapons.damageFor('megatron')>weapons.damageFor('optimus'));assert(weapons.damageFor('optimus')>weapons.damageFor('bumblebee'));assert(weapons.damageFor('omega')>weapons.damageFor('megatron'));
for(const id of ['devastator','superion','defensor','computron','menasor','bruticus','predaking','abominus','reflector']){const c=weapons.entries.get(id);assert(c);assert(c.mounts[0].gun.children.some(m=>m.isMesh));assert(c.profile.damage>=250);assert(c.profile.name.includes('cannon')||c.profile.name.includes('rifle')||c.profile.name.includes('blaster')||c.profile.name.includes('gun'));}
console.log('PASS: Shift mouse aiming, moving square, barrel-to-target alignment, five articulated fingers on both hands, aim release, weapon damage tiers, and all nine combiner weapons.');
