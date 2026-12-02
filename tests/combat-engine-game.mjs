import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {getScene,getElement,frames,key} from './startup.mjs';
const scene=getScene(),battle=scene.userData.battle,missions=scene.userData.missions,world=scene.userData.expandedWorld,layout=scene.userData.layout;
const click=id=>getElement(id).events.get('click')();
key('KeyM');key('KeyM',false);click('experience-battle');click('start-s1');click('choose-optimus');frames(2);
const player=scene.getObjectByName('Player'),followers=scene.userData.followerStates;
for(const enemy of battle.actors.values())enemy.root.visible=false;
for(const state of followers)if(!['hound','ironhide'].includes(state.root.userData.actor))state.root.visible=false;
const hound=followers.find(s=>s.root.visible&&s.root.userData.actor==='hound'),ironhide=followers.find(s=>s.root.visible&&s.root.userData.actor==='ironhide'),meg=battle.actors.get('megatron');
meg.root.visible=true;meg.state='planning';meg.until=battle.time+1000;
// Find an open part of the real clearing; do not replace the game's collision world.
let placed=false;
for(let x=80;x<=260&&!placed;x+=30)for(let z=-140;z<=100&&!placed;z+=30){
  const points=[new T.Vector3(x,0,z),new T.Vector3(x+15,0,z-20),new T.Vector3(x-15,0,z-20),new T.Vector3(x,0,z+90)];
  for(const p of points)p.y=layout.height(p.x,p.z);
  if(points.some(p=>world.resolve(p.clone(),3,0)))continue;
  if(!points.slice(0,3).every(p=>battle.lineClear(p.clone().add(new T.Vector3(0,3,0)),points[3].clone().add(new T.Vector3(0,3,0)))))continue;
  for(const [i,root]of [player,hound.root,ironhide.root,meg.root].entries())root.position.copy(points[i]);placed=true;
}
assert(placed,'real grassland has an open test lane');
const start=hound.root.position.clone();battle.damage('megatron',1,'optimus');
frames(90);
assert.equal(battle.brain.memories.get('hound').role,'flanker');
assert(battle.companionOrder('hound'),'a companion receives a combat movement order');
assert(hound.root.position.distanceTo(start)>1,'actual companion moves to fight instead of just firing from formation');
assert.equal(missions.adapter.form('hound'),0,'the scout uses its robot form to engage');
assert.match(getElement('battle-tactics').textContent,/Hound|Ironhide/,'the HUD reports companion decisions');
let fired=false;
for(let i=0;i<12;i++){frames(20);fired||=!!hound.root.userData.lastCombatShot||!!ironhide.root.userData.lastCombatShot;}
assert(fired,'real companion weapon adapter fires from a tactical order');
battle.damage('hound',1,'megatron');meg.root.visible=false;frames(2);
assert.equal(battle.companionOrder('hound')?.state,'evading');
assert.equal(battle.companionOrder('hound').form,1,'a hit makes the companion choose its own vehicle mode');
let drove=false,recovered=false;
for(let i=0;i<40;i++){
  frames(20);drove||=missions.adapter.form('hound')===1&&missions.adapter.ready('hound');
  if(drove&&missions.adapter.form('hound')===0&&missions.adapter.ready('hound')){recovered=true;break;}
}
assert(drove&&recovered,'the actual companion rig completes vehicle evasion and returns to its robot');
assert(missions.assign('metal',['hound']).ok);frames(5);
assert.equal(missions.jobs.get('hound')?.type,'metal','a player-assigned job retains priority');
assert.equal(battle.companionOrder('hound'),null,'combat does not replace the mission movement');
missions.recall('hound');
// Player handoff removes that character from automatic movement and aiming.
for(let i=0;i<10&&!missions.adapter.ready('hound');i++)frames(20);
click('pick-hound');frames(3);assert.equal(missions.adapter.current(),'hound');
assert.equal(battle.companionOrder('hound'),null);
const before=player.position.clone();frames(20);
assert(Math.hypot(player.position.x-before.x,player.position.z-before.z)<.1,'the engine never drives the player character');
key('KeyM');key('KeyM',false);click('experience-free');click('start-s1');frames(2);
assert(!battle.enabled);assert.equal(battle.brain.memories.size,0);assert.equal(battle.companionOrder('ironhide'),null);
console.log('PASS: actual companion flanking/movement/robot weapon fire/HUD, mission priority, player handoff and clean free-roam reset.');
