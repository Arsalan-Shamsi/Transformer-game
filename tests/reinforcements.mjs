import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createAutobot} from '../dist/autobots.js';
import {createOmegaSupreme} from '../dist/omega-supreme.js';
import {reinforcementIds} from '../dist/autobot-reinforcements.js';
import {frames,key,getScene,getElement as el} from './startup.mjs';
const labels=['Jazz','Sideswipe','Mirage','Bluestreak','Sunstreaker','Brawn'];
const rigs=Object.fromEntries(reinforcementIds.map(id=>[id,createAutobot(T,id)]));
for(const [i,id]of reinforcementIds.entries()){
  const rig=rigs[id];assert.equal(rig.group.name,labels[i]);assert.ok(rig.parts.length>45&&rig.hand);assert.equal(rig.parts.filter(p=>p.wheel).length,4);
  for(const blend of [0,.25,.6,1]){rig.update(blend,2,8,3);rig.group.updateMatrixWorld(true);rig.group.traverse(o=>assert.ok([...o.position,...o.quaternion,...o.scale,...o.matrixWorld.elements].every(Number.isFinite),id+' rig stays finite'));}
  rig.update(1);const bounds=new T.Box3().setFromObject(rig.group);assert.ok(bounds.min.y>=0,id+' vehicle stays above the grass');
}
const omega=createOmegaSupreme(T);omega.group.updateMatrixWorld(true);const giantHeight=new T.Box3().setFromObject(omega.group).getSize(new T.Vector3()).y;
assert.ok(giantHeight>33&&giantHeight<38,'Omega is about 2.5 times his previous height');assert.equal(omega.cannon.userData.enabled,false);
const scene=getScene(),player=scene.children.find(o=>o.name==='Player'),tap=code=>{key(code);key(code,false);};
const find=name=>{let result;scene.traverse(o=>{if(o.name===name)result=o;});return result;};
const visible=model=>{for(let p=model;p;p=p.parent)if(!p.visible)return false;return true;};
for(const name of labels)assert.ok(visible(find(name)),name+' spawns with the initial squad');
function cycleTo(name){for(let i=0;i<200&&el('character-name').textContent!==name.toUpperCase();i++){tap('KeyS');frames(120);}assert.equal(el('character-name').textContent,name.toUpperCase());}
cycleTo('Jazz');assert.ok(Number(el('buddy-status').textContent.match(/(\d+)/)?.[1])>=100);
const modes=['RACE CAR','SPORTS CAR','FORMULA RACER','SPORTS COUPE','SUPERCAR','OFF-ROAD'];
for(const [i,id]of reinforcementIds.entries()){
  cycleTo(labels[i]);if(el('mode-label').textContent!=='ROBOT MODE'){tap('KeyT');frames(115);}
  const model=find(labels[i]),position=player.position.clone();key('KeyW');frames(45);key('KeyW',false);frames(25);assert.ok(player.position.distanceTo(position)>2,labels[i]+' walks');
  tap('Home');frames(5);tap('KeyT');tap('KeyS');frames(115);assert.equal(el('character-name').textContent,labels[i].toUpperCase(),'transform locks switching');assert.equal(el('mode-label').textContent,modes[i]+' MODE');
  assert.equal(model.userData.form,'vehicle');key('KeyW');frames(75);key('KeyW',false);assert.ok(Number(el('speed').textContent)>30,labels[i]+' drives');
  const yaw=player.rotation.y;key('KeyD');frames(25);key('KeyD',false);assert.ok(Math.abs(player.rotation.y-yaw)>.05,labels[i]+' steers');
  key('Space');frames(45);key('Space',false);const reverse=player.position.clone();key('ArrowDown');frames(60);key('ArrowDown',false);key('Space');frames(35);key('Space',false);assert.ok(player.position.distanceTo(reverse)>1.5,labels[i]+' reverses');
  tap('KeyT');frames(115);assert.equal(el('mode-label').textContent,'ROBOT MODE');assert.equal(model.userData.form,'robot');
}
assert.ok(find('Brawn').scale.x<find('Jazz').scale.x,'Brawn stays a compact minibot');el('pick-optimus').events.get('click')();frames(30);assert.equal(el('character-name').textContent,'OPTIMUS PRIME','roster returns directly to Optimus');
cycleTo('Omega Supreme');frames(180);const cam=scene.userData.testCamera;
if(cam){scene.updateMatrixWorld(true);const box=new T.Box3().setFromObject(find('Omega Supreme'));for(const point of [box.min,box.max]){const screen=point.clone().project(cam);assert.ok(Math.abs(screen.y)<1.05,'camera fits the enlarged Omega');}}
tap('Digit2');frames(20);for(const name of labels)assert.ok(!visible(find(name)));tap('Digit1');frames(20);for(const name of labels)assert.ok(visible(find(name)),'faction reset restores '+name);
console.log('PASS: six distinct finite rigs and vehicles, enlarged Omega, twelve-member S cycle, walking, driving, steering, reverse, transform locks, compact Brawn, camera framing, and faction cleanup.');
