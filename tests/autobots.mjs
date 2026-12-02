import assert from 'node:assert/strict';
import {frames,key,getScene,getElement as el} from './startup.mjs';
const scene=getScene(),player=scene.children.find(o=>o.name==='Player');
const find=name=>{let result;scene.traverse(o=>{if(o.name===name)result=o;});return result;};
const visible=model=>{for(let node=model;node;node=node.parent)if(!node.visible)return false;return true;};
const tap=code=>{key(code);key(code,false);};
const labels=['Optimus Prime','Ironhide','Wheeljack','Ratchet','Bumblebee','Omega Supreme','Jazz','Sideswipe','Mirage','Bluestreak','Sunstreaker','Brawn'],ids=['optimus','ironhide','wheeljack','ratchet','bumblebee','omega','jazz','sideswipe','mirage','bluestreak','sunstreaker','brawn'],rigs=labels.map(find);
assert.ok(rigs.every(visible),'the original twelve Autobots are present initially');
for(let i=1;i<labels.length;i++){const positions=rigs.map(model=>model.parent.position.clone()),next=i%labels.length;tap('KeyS');frames(1);assert.equal(el('character-name').textContent,labels[next].toUpperCase());assert.equal(rigs[next].parent,player);assert.ok(player.position.distanceTo(positions[next])<.2,'handoff keeps the new actor in place');for(let j=0;j<labels.length;j++)assert.ok(rigs[j].parent.position.distanceTo(positions[j])<.8,'all followers preserve position during promotion');assert.ok(el('roster-'+ids[next]).classList.contains('active'));}
el('pick-optimus').events.get('click')();frames(5);key('KeyS',true,true);frames(5);key('KeyS',false);assert.equal(el('character-name').textContent,'OPTIMUS PRIME','repeat key does not cycle again');
tap('Home');frames(10);key('KeyW');key('ShiftLeft');frames(150);key('KeyW',false);key('ShiftLeft',false);frames(220);for(const model of rigs.slice(1)){assert.ok(model.parent.position.distanceTo(player.position)<(model.name==='Omega Supreme'?110:80),'eleven followers catch up');assert.ok(model.parent.position.distanceTo(player.position)>3.2,'followers maintain spacing');}
tap('KeyT');tap('KeyS');assert.equal(el('character-name').textContent,'OPTIMUS PRIME','switch is locked during transformation');frames(110);assert.equal(el('mode-label').textContent,'TRUCK MODE');
tap('KeyS');frames(10);assert.equal(el('character-name').textContent,'IRONHIDE');assert.equal(el('mode-label').textContent,'VAN MODE');
for(const [i,mode]of ['CAR MODE','AMBULANCE MODE','CAR MODE'].entries()){
  tap('KeyS');frames(10);assert.equal(el('character-name').textContent,labels[i+2].toUpperCase());assert.equal(el('mode-label').textContent,mode);assert.equal(el('jet-tab').hidden,true);assert.equal(el('vehicle-tab').hidden,false);assert.ok(rigs[i+2].children[0].position.y<2,'model folds into its vehicle pose');
  tap('Home');frames(10);key('KeyW');frames(140);key('KeyW',false);assert.ok(Number(el('speed').textContent)>70,'each new Autobot drives');const oldYaw=player.rotation.y;key('KeyD');frames(30);key('KeyD',false);assert.notEqual(player.rotation.y,oldYaw,'each vehicle steers');key('Space');frames(70);key('Space',false);const beforeReverse=player.position.clone();key('ArrowDown');frames(100);key('ArrowDown',false);assert.ok(player.position.distanceTo(beforeReverse)>4,'Down Arrow reverses without switching');key('Space');frames(50);key('Space',false);
  tap('KeyT');frames(110);assert.equal(el('mode-label').textContent,'ROBOT MODE');const start=player.position.clone();key('KeyW');frames(80);key('KeyW',false);frames(80);assert.ok(player.position.distanceTo(start)>5,'each new robot walks');tap('KeyT');frames(110);assert.equal(el('mode-label').textContent,mode,'each robot transforms back');
}
assert.ok(rigs[4].scale.x<rigs[0].scale.x,'Bumblebee is smaller');
tap('Digit2');frames(20);assert.ok(rigs.every(model=>!visible(model)),'Autobot squad hides on the Decepticon side');tap('Digit1');frames(20);assert.ok(rigs.every(visible));assert.equal(el('character-name').textContent,'OPTIMUS PRIME');assert.equal(el('mode-label').textContent,'ROBOT MODE');
console.log('PASS: all twelve Autobots, initial squad spawn, S cycle/position preservation, eleven followers, Wheeljack/Ratchet/Bumblebee robot and vehicle movement, steering/reverse, both transformation directions, smaller Bumblebee, and faction changes.');
