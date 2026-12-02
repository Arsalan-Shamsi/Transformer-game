import assert from 'node:assert/strict';
import {frames,key,getScene,getElement as el} from './startup.mjs';
const scene=getScene(),player=scene.children.find(o=>o.name==='Player');
const find=name=>{let result;scene.traverse(o=>{if(o.name===name)result=o;});return result;};
const visible=model=>{for(let p=model;p;p=p.parent)if(!p.visible)return false;return true;};
const tap=code=>{key(code);key(code,false);};
function cycleTo(name){el('pick-'+name.toLowerCase().replace(/[^a-z]/g,'')).events.get('click')();frames(400);assert.equal(el('character-name').textContent,name.toUpperCase());}
el('choose-blitzwing').events.get('click')();frames(20);
const labels=['Blitzwing','Megatron','Starscream','Thundercracker','Skywarp','Soundwave','Ravage','Laserbeak','Rumble','Frenzy'],rigs=labels.map(find);
assert.ok(rigs.every(visible));assert.equal(rigs[0].parent,player);
const nextPosition=rigs[1].parent.position.clone();tap('KeyS');frames(1);assert.equal(el('character-name').textContent,'MEGATRON');assert.ok(player.position.distanceTo(nextPosition)<.2,'handoff preserves location');key('KeyS',true,true);frames(5);key('KeyS',false);assert.equal(el('character-name').textContent,'MEGATRON','repeat S is ignored');
cycleTo('Blitzwing');tap('Home');frames(10);key('KeyW');frames(140);key('KeyW',false);frames(200);for(const rig of rigs.slice(1)){assert.ok(player.position.distanceTo(rig.parent.position)<100,'the enlarged squad catches up');assert.ok(player.position.distanceTo(rig.parent.position)>1,'followers maintain spacing');}
tap('KeyT');tap('KeyS');assert.equal(el('character-name').textContent,'BLITZWING','transformation locks switching');frames(160);assert.equal(el('mode-label').textContent,'TANK MODE');assert.ok(rigs[1].children[0].position.y<2);for(const rig of rigs.slice(2,5))assert.ok(rig.children[0].position.y<1,'Seekers use jet poses beside tanks');
tap('KeyS');frames(10);assert.equal(el('character-name').textContent,'MEGATRON');assert.equal(el('mode-label').textContent,'TANK MODE');const oldYaw=player.rotation.y;key('KeyD');frames(60);key('KeyD',false);assert.ok(Math.abs(player.rotation.y-oldYaw)>.6);
tap('KeyS');frames(10);assert.equal(el('character-name').textContent,'STARSCREAM');assert.equal(el('mode-label').textContent,'JET MODE');key('Space');key('KeyW');frames(180);key('Space',false);key('KeyW',false);assert.ok(Number(el('altitude-value').textContent)>30);assert.ok(rigs[1].parent.position.y<2,'Megatron follows on the ground');
for(const label of ['THUNDERCRACKER','SKYWARP']){tap('KeyS');frames(10);assert.equal(el('character-name').textContent,label);assert.equal(el('mode-label').textContent,'JET MODE');assert.ok(Number(el('altitude-value').textContent)>20);}
tap('KeyS');frames(400);assert.equal(el('character-name').textContent,'SOUNDWAVE','air-to-ground handoff lands before control changes');assert.equal(el('mode-label').textContent,'ROBOT MODE');
el('choose-blitzwing').events.get('click')();frames(10);tap('KeyT');frames(160);tap('KeyT');frames(160);tap('KeyS');assert.equal(el('mode-label').textContent,'AUTO LANDING');frames(400);assert.equal(el('character-name').textContent,'MEGATRON');assert.equal(el('mode-label').textContent,'TANK MODE');
// Use a direct form button, preserving the tank and all original controls.
el('robot-tab').events.get('click')();frames(160);assert.equal(el('mode-label').textContent,'ROBOT MODE');tap('KeyS');frames(20);assert.equal(el('character-name').textContent,'STARSCREAM');
for(const [i,label]of ['STARSCREAM','THUNDERCRACKER','SKYWARP'].entries()){
  assert.equal(el('character-name').textContent,label);tap('KeyT');frames(160);assert.equal(el('mode-label').textContent,'JET MODE');key('Space');frames(60);key('Space',false);const high=Number(el('altitude-value').textContent);key('KeyC');frames(30);key('KeyC',false);assert.ok(Number(el('altitude-value').textContent)<high);tap('KeyT');frames(350);assert.equal(el('mode-label').textContent,'ROBOT MODE');if(i<2){tap('KeyS');frames(20);}
}
el('choose-blitzwing').events.get('click')();frames(10);tap('KeyT');frames(160);tap('KeyT');frames(160);tap('KeyS');tap('Digit1');frames(450);assert.equal(el('character-name').textContent,'OPTIMUS PRIME','side changes cancel queued landings');assert.ok(rigs.every(r=>!visible(r)));
console.log('PASS: expanded Decepticon squad, position-preserving control, following, tank movement, original triple-changer/Seeker flights and landings, airborne handoffs, and side-change cleanup.');
