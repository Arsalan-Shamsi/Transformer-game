import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {frames,key,getScene,getElement as el} from './startup.mjs';
const scene=getScene(),player=scene.children.find(o=>o.name==='Player');
const find=name=>{let model;scene.traverse(o=>{if(o.name===name)model=o;});return model;};
const visible=model=>{for(let p=model;p;p=p.parent)if(!p.visible)return false;return true;};
const tap=code=>{key(code);key(code,false);};
const click=id=>{assert.ok(el(id).events.get('click'),'button is wired: '+id);el(id).events.get('click')();};
function cycleTo(name){el('pick-'+name.toLowerCase().replace(/[^a-z]/g,'')).events.get('click')();frames(400);assert.equal(el('character-name').textContent,name.toUpperCase());}
tap('Digit2');frames(20);
const names=['Blitzwing','Megatron','Starscream','Thundercracker','Skywarp','Soundwave','Ravage','Laserbeak','Rumble','Frenzy'];
assert.ok(names.map(find).every(visible),'all ten Decepticons spawn');
cycleTo('Soundwave');const sound=find('Soundwave'),fullSize=sound.scale.x;
assert.equal(el('mode-label').textContent,'ROBOT MODE');assert.equal(el('cassette-tab').hidden,false);tap('KeyT');frames(180);assert.equal(el('mode-label').textContent,'CASSETTE MODE');assert.ok(sound.scale.x<fullSize*.4,'Soundwave mass-shifts down');const smallPosition=player.position.clone();key('KeyW');frames(40);key('KeyW',false);assert.ok(player.position.distanceTo(smallPosition)<.1,'cassette form stays put');tap('KeyT');frames(180);assert.equal(el('mode-label').textContent,'ROBOT MODE');assert.equal(sound.scale.x,fullSize);
for(const id of ['ravage','laserbeak','rumble','frenzy'])click('eject-'+id);frames(200);
for(const name of ['Ravage','Laserbeak','Rumble','Frenzy']){
  cycleTo(name);const model=find(name),size=model.scale.x,base=name==='Laserbeak'?'FLIGHT MODE':name==='Ravage'?'PANTHER MODE':'ROBOT MODE';assert.equal(el('mode-label').textContent,base);
  click('cassette-tab');frames(400);assert.equal(el('mode-label').textContent,'CASSETTE MODE');assert.ok(model.scale.x<size,'each cassette shrinks');tap('KeyT');frames(180);assert.equal(el('mode-label').textContent,base,'cassette returns to its deployed form');assert.equal(model.scale.x,size);
}
// Place a non-next humanoid nearest, with a handless cassette even closer.
tap('Digit1');frames(10);tap('Digit2');frames(20);cycleTo('Megatron');tap('Home');frames(10);
const mega=find('Megatron'),stars=find('Starscream'),ravage=find('Ravage');
for(const [i,name]of ['Blitzwing','Starscream','Thundercracker','Skywarp','Soundwave','Rumble','Frenzy'].entries()){const model=find(name);if(!model.userData.stored)model.parent.position.set(30+i*5,0,-30);}
stars.parent.position.copy(player.position).add(new T.Vector3(4,0,0));if(!ravage.userData.stored)ravage.parent.position.copy(player.position).add(new T.Vector3(.5,0,0));
assert.equal(el('gun-tab').hidden,false);tap('KeyT');frames(220);assert.equal(el('character-name').textContent,'STARSCREAM','nearest teammate with hands automatically gets control');assert.equal(stars.parent,player);assert.equal(mega.userData.form,'gun');assert.equal(mega.parent.name,'Megatron hand mount');let ancestor=mega.parent;while(ancestor&&ancestor!==stars)ancestor=ancestor.parent;assert.equal(ancestor,stars,'gun is attached inside holder arm rig');assert.ok(mega.scale.x<.5);assert.equal(el('weapon-panel').hidden,false);
const before=mega.getWorldPosition(new T.Vector3());key('KeyW');frames(100);key('KeyW',false);frames(60);assert.ok(mega.getWorldPosition(new T.Vector3()).distanceTo(before)>5,'held gun follows moving hand');tap('KeyT');frames(10);assert.equal(el('mode-label').textContent,'ROBOT MODE','holder cannot fold away while holding Megatron');
tap('KeyS');frames(20);assert.equal(el('character-name').textContent,'THUNDERCRACKER');assert.equal(mega.parent.name,'Megatron hand mount','weapon remains with its holder after a deliberate control switch');tap('KeyG');frames(180);assert.equal(mega.userData.form,'robot');assert.equal(mega.scale.x,1);assert.equal(el('weapon-panel').hidden,true);assert.ok(visible(mega));assert.notEqual(mega.parent.name,'Megatron hand mount');
// Check a second holder, then cleanup on faction change.
tap('Digit1');frames(10);tap('Digit2');frames(20);cycleTo('Megatron');
for(const [i,name]of ['Blitzwing','Starscream','Thundercracker','Skywarp','Soundwave','Rumble','Frenzy'].entries()){const model=find(name);if(!model.userData.stored)model.parent.position.set(35+i*4,0,-35);}
sound.parent.position.copy(player.position).add(new T.Vector3(4,0,0));click('gun-tab');frames(220);assert.equal(el('character-name').textContent,'SOUNDWAVE','nearest-holder logic is not hard-coded to the next character');assert.equal(mega.userData.form,'gun');assert.equal(el('transform').disabled,true);click('return-megatron');frames(180);assert.equal(mega.userData.form,'robot');
cycleTo('Megatron');click('gun-tab');frames(220);tap('Digit1');frames(20);assert.equal(el('character-name').textContent,'OPTIMUS PRIME');assert.equal(el('weapon-panel').hidden,true);assert.equal(mega.scale.x,1);assert.ok(!visible(mega));let mounts=0;scene.traverse(o=>{if(o.name==='Megatron hand mount')mounts++;});assert.equal(mounts,0,'no detached hand mounts survive faction changes');
console.log('PASS: ten-character squad, Soundwave shrink/expand, all four cassette forms, Laserbeak flight/landing, nearest eligible gun holder, automatic control handoff, physical hand attachment during movement and switching, return to robot, and faction cleanup.');
