import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {getScene,getElement,frames,key} from './startup.mjs';
const scene=getScene(),battle=scene.userData.battle,missions=scene.userData.missions;
const click=id=>getElement(id).events.get('click')();
key('KeyM');key('KeyM',false);click('experience-battle');click('start-s1');click('choose-optimus');frames(2);
const player=scene.getObjectByName('Player'),followers=scene.userData.followerStates;
for(const a of battle.actors.values())a.root.visible=false;
for(const state of followers)if(state.root.userData.actor!=='ratchet')state.root.visible=false;
player.position.set(120,0,-100);
const ratchet=missions.adapter.rootFor('ratchet');ratchet.position.copy(player.position).add(new T.Vector3(42,0,0));
const v=missions.vitals.get('optimus');v.health=v.maxHealth*.5;
frames(3);assert.equal(missions.jobs.get('ratchet')?.type,'repair');assert.equal(v.health,v.maxHealth*.5,'actual scene does not heal remotely');
for(let i=0;i<60&&v.health===v.maxHealth*.5;i++)frames(20);
assert(v.health>v.maxHealth*.5,'the real Ratchet rig drives, transforms and begins repair');
assert(ratchet.position.distanceTo(player.position)<=10.1);assert.equal(missions.adapter.form('ratchet'),0);
assert(scene.getObjectByName('Ratchet stabilization beam').visible);
assert.match(getElement('mission-tracker-text').textContent,/Repairing Optimus Prime/);
missions.cancelAll();
click('pick-ratchet');frames(2);assert.equal(missions.adapter.current(),'ratchet');
const patientRoot=missions.adapter.rootFor('optimus');patientRoot.position.copy(player.position).add(new T.Vector3(6,0,0));
v.health=v.maxHealth*.8;const manualHP=v.health;key('KeyE');key('KeyE',false);frames(3);
assert(missions.jobs.get('ratchet')?.manual,'E starts a repair while actually controlling Ratchet');assert(v.health>manualHP);
missions.cancelAll();v.health=v.maxHealth;click('pick-optimus');frames(2);
for(const state of followers)state.root.visible=false;
// The actual Seeker rig, not a pose stub, must complete both transformations.
ratchet.visible=false;
const seeker=battle.actors.get('starscream');seeker.root.visible=true;seeker.root.position.copy(player.position).add(new T.Vector3(0,0,55));seeker.state='planning';seeker.until=battle.time+1000;
const seekerHP=missions.vitals.get('starscream');battle.damage('starscream',seekerHP.maxHealth*.05,'optimus');
frames(2);assert.equal(seeker.reaction.form,2);assert(Math.abs(seeker.root.position.y-scene.userData.layout.height(seeker.root.position.x,seeker.root.position.z))<.1,'real jet stays grounded at transformation start');
let flew=false,returned=false;
for(let i=0;i<70;i++){
  frames(20);
  if(missions.adapter.form('starscream')===2&&seeker.root.position.y>5)flew=true;
  if(flew&&missions.adapter.form('starscream')===0&&missions.adapter.ready('starscream')&&seeker.root.position.y<2.1){returned=true;break;}
}
assert(flew,'real Seeker jet evades in flight');assert(returned,'real Seeker lands and returns to robot mode');
assert(seeker.root.position.toArray().every(Number.isFinite));assert(battle.nextCityRaid>battle.time+800);
// Enemy-side Ratchet uses the same physical support job when playing Decepticons.
click('choose-blitzwing');frames(2);
for(const a of battle.actors.values()){a.root.position.set(-80+(a.id.length%4)*8,0,100);a.state='planning';a.until=battle.time+1000;}
const auto=battle.actors.get('optimus'),enemyMedic=battle.actors.get('ratchet');
assert(auto&&enemyMedic);const autoHP=missions.vitals.get('optimus');battle.damage('optimus',autoHP.maxHealth*.4);
frames(3);assert.equal(missions.jobs.get('ratchet')?.type,'repair');
const start=autoHP.health;for(let i=0;i<25&&autoHP.health===start;i++)frames(20);
assert(autoHP.health>start,'opposing Ratchet repairs his Autobot squad instead of normal battle movement');
assert.equal(enemyMedic.root.userData.battleState,'repairing');
console.log('PASS: real Ratchet travel/robot/beam/health/HUD, actual Seeker transform-flight-landing cycle, rare raids, and enemy-side Autobot medical support.');
