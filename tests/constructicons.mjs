import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {frames,key,getScene,getElement as el} from './startup.mjs';
import {createConstructicon,createDevastator,constructiconIds as ids} from '../dist/constructicons.js';
const scene=getScene(),player=scene.children.find(o=>o.name==='Player');
const names={scrapper:'Scrapper',hook:'Hook',bonecrusher:'Bonecrusher',longhaul:'Long Haul',scavenger:'Scavenger',mixmaster:'Mixmaster'};
const find=name=>{let result;scene.traverse(o=>{if(o.name===name)result=o;});return result;};
const visible=model=>{for(let p=model;p;p=p.parent)if(!p.visible)return false;return true;};
const tap=code=>{key(code);key(code,false);};
const click=id=>el(id).events.get('click')();
function cycleTo(name){for(let i=0;i<200&&el('character-name').textContent!==name.toUpperCase();i++){tap('KeyS');frames(170);}assert.equal(el('character-name').textContent,name.toUpperCase());}
// All panels interpolate finitely among all three poses, including vehicle starts.
const rigs=Object.fromEntries(ids.map(id=>[id,createConstructicon(T,id)])),giant=createDevastator(T,rigs);
for(const id of ids){const rig=rigs[id];assert.ok(rig.hand);for(const b of [0,.4,1]){rig.update(b,1,5,2);const snap=rig.capture();for(const f of [0,.3,1])rig.poseFrom(snap,'c',f);for(const p of rig.parts)assert.ok([...p.mesh.position,...p.mesh.quaternion,...p.mesh.scale].every(Number.isFinite));}giant.anchors[id].add(rig.group);}
giant.update(1,7);giant.group.updateMatrixWorld(true);const size=new T.Box3().setFromObject(giant.group).getSize(new T.Vector3());assert.ok(size.y>12&&size.y<17,'combiner has giant proportions');
tap('Digit2');frames(20);
for(const id of ids)assert.ok(visible(find(names[id])),id+' joins the Decepticon formation');
cycleTo('Scrapper');assert.equal(el('combine-panel').hidden,false);assert.ok(el('movement-keys').innerHTML.includes('→'));
const regularIds=ids.map(id=>find(names[id]).uuid);
const before=player.position.clone();key('ArrowRight');frames(30);key('ArrowRight',false);frames(30);assert.ok(player.position.distanceTo(before)>1,'right arrow moves a Constructicon');
// Every member has its distinctive vehicle form and remains selectable.
for(const id of ids){cycleTo(names[id]);if(el('mode-label').textContent!=='ROBOT MODE'){tap('KeyT');frames(170);}assert.equal(el('mode-label').textContent,'ROBOT MODE');tap('KeyT');frames(170);assert.equal(el('mode-label').textContent,({scrapper:'LOADER',hook:'CRANE',bonecrusher:'BULLDOZER',longhaul:'DUMP TRUCK',scavenger:'EXCAVATOR',mixmaster:'MIXER'})[id]+' MODE');}
// Combine directly from vehicle form, ignoring repeat D, S, T and Home in transit.
tap('KeyD');frames(45);assert.equal(el('combine-label').textContent,'COMBINING…');const frozen=player.position.clone();
key('KeyD',true,true);key('KeyD',false);tap('KeyS');tap('KeyT');tap('Home');key('KeyW');frames(70);key('KeyW',false);assert.ok(player.position.distanceTo(frozen)<.05,'assembly freezes movement');frames(190);
assert.equal(el('character-name').textContent,'DEVASTATOR');assert.equal(el('transform').hidden,true);assert.equal(el('combine-label').textContent,'SEPARATE');
const dev=find('Devastator');assert.equal(dev.parent,player);
for(const [i,id]of ids.entries()){assert.equal(find(names[id]).uuid,regularIds[i],'original mesh rig is reused');assert.equal(find(names[id]).parent.name,names[id]+' combiner joint');assert.ok(el('roster-'+id).classList.contains('combined'));}
frames(180); // Followers finish returning from the construction convoy to robot mode.
const pos=player.position.clone();key('KeyW');frames(45);key('KeyW',false);assert.ok(player.position.distanceTo(pos)>3,'Devastator walks');
tap('KeyS');frames(170);assert.equal(el('character-name').textContent,'SHOCKWAVE');assert.ok(visible(dev),'Devastator follows after switching');
click('pick-devastator');frames(170);assert.equal(el('character-name').textContent,'DEVASTATOR');
// Separate through the touch button and return to the initiating member.
click('combine');frames(230);assert.equal(el('character-name').textContent,'MIXMASTER');assert.equal(dev.parent.name,'Inactive characters');
for(const id of ids){assert.ok(visible(find(names[id])));assert.ok(!find(names[id]).parent.name.includes('combiner joint'));assert.ok(!el('roster-'+id).classList.contains('combined'));}
// Cancellation in either direction leaves no nested or missing Constructicons.
tap('KeyD');frames(40);tap('Digit1');frames(20);assert.equal(el('character-name').textContent,'OPTIMUS PRIME');tap('Digit2');frames(20);
for(const id of ids)assert.ok(visible(find(names[id])));cycleTo('Hook');tap('KeyD');frames(300);tap('KeyD');frames(50);tap('Digit1');frames(20);tap('Digit2');frames(20);
for(const id of ids)assert.ok(visible(find(names[id])),'faction reset restores '+id);
// A Constructicon's occupied hands prevent losing Megatron inside a combine.
cycleTo('Megatron');const scrapper=find('Scrapper');
for(const name of ['Blitzwing','Starscream','Thundercracker','Skywarp','Soundwave',...Object.values(names)])find(name).parent.position.copy(player.position).add(new T.Vector3(80,0,-80));
scrapper.parent.position.copy(player.position).add(new T.Vector3(3,0,0));click('gun-tab');frames(230);assert.equal(el('character-name').textContent,'SCRAPPER');tap('KeyD');frames(20);assert.equal(el('character-name').textContent,'SCRAPPER');assert.ok(el('notice').textContent.includes('Press G'));tap('KeyG');frames(180);tap('KeyD');frames(300);assert.equal(el('character-name').textContent,'DEVASTATOR');
console.log('PASS: six vehicle rigs, physical six-part assembly, Devastator movement, S cycling and following, separation, input locking, cancellation in both directions, and Megatron occupied-hand guard.');
