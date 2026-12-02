import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {frames,key,getScene,getElement as el} from './startup.mjs';
const scene=getScene(),player=scene.children.find(o=>o.name==='Player');
const find=name=>{let result;scene.traverse(o=>{if(o.name===name)result=o;});return result;};
const tap=code=>{key(code);key(code,false);};
const click=id=>el(id).events.get('click')();
const ids=['ravage','laserbeak','rumble','frenzy'],names=['Ravage','Laserbeak','Rumble','Frenzy'];
function cycleToSound(){click('pick-soundwave');frames(180);assert.equal(el('character-name').textContent,'SOUNDWAVE');}
function fresh(){click('choose-optimus');frames(5);click('choose-blitzwing');frames(10);cycleToSound();}
fresh();const sound=find('Soundwave'),door=find('Soundwave chest door');
for(const name of names){const model=find(name);assert.equal(model.parent,sound,'cassette begins inside Soundwave');assert.equal(model.userData.stored,true);assert.ok(model.scale.x<.4);}
tap('KeyS');frames(10);assert.equal(el('character-name').textContent,'SCRAPPER','S skips stored cassettes and reaches the Constructicons');cycleToSound();
const position=player.position.clone();key('KeyR');frames(4);assert.equal(find('Ravage').userData.stored,true,'R waits briefly to disambiguate the 2+R chord');key('KeyR',false);frames(20);assert.equal(find('Ravage').userData.ejecting,true);assert.notEqual(find('Ravage').parent,sound);assert.ok(door.rotation.y<-.1,'chest door opens');assert.ok(find('Ravage').parent.position.y>2,'tape launches from chest height');assert.ok(player.position.distanceTo(position)<.1,'R does not reset Soundwave');frames(160);assert.equal(find('Ravage').userData.ejecting,false);assert.equal(find('Ravage').scale.x,1);assert.equal(el('cassette-state-ravage').textContent,'DEPLOYED');assert.equal(find('Rumble').userData.stored,true);tap('KeyS');frames(10);assert.equal(el('character-name').textContent,'RAVAGE','ejected cassette joins the S cycle');
fresh();key('Digit2');frames(2);assert.equal(el('character-name').textContent,'SOUNDWAVE','2 modifier does not switch factions');key('KeyR');key('KeyR',true,true);key('KeyR',false);key('Digit2',false);frames(180);assert.equal(find('Rumble').userData.stored,false);assert.equal(find('Ravage').userData.stored,true,'2 first ejects only Rumble');assert.equal(el('character-name').textContent,'SOUNDWAVE');
fresh();key('KeyR');frames(4);key('Digit2');key('KeyR',false);key('Digit2',false);frames(180);assert.equal(find('Rumble').userData.stored,false);assert.equal(find('Ravage').userData.stored,true,'R first then 2 also ejects only Rumble');
fresh();tap('KeyL');tap('KeyF');frames(180);assert.equal(find('Laserbeak').userData.stored,false);assert.ok(find('Laserbeak').parent.position.y>4,'Laserbeak takes flight');assert.equal(find('Frenzy').userData.stored,false);assert.equal(find('Ravage').userData.stored,true);assert.equal(find('Rumble').userData.stored,true);
let count=0;scene.traverse(o=>{if(o.name==='Frenzy')count++;});tap('KeyF');frames(10);let repeated=0;scene.traverse(o=>{if(o.name==='Frenzy')repeated++;});assert.equal(count,repeated,'repeat ejection does not duplicate a cassette');
fresh();for(const id of ids)click('eject-'+id);frames(200);for(const name of names){assert.equal(find(name).userData.stored,false);assert.equal(find(name).userData.ejecting,false);}frames(200);assert.ok(Math.abs(door.rotation.y)<.02,'door closes after ejection');
const beforeHome=player.position.clone();key('KeyW');frames(70);key('KeyW',false);frames(40);assert.ok(player.position.distanceTo(beforeHome)>4);tap('Home');frames(5);assert.ok(player.position.length()<.05,'Home retains reset behavior');
fresh();tap('KeyL');frames(10);click('choose-optimus');frames(200);assert.equal(el('character-name').textContent,'OPTIMUS PRIME');for(const name of names){assert.equal(find(name).userData.stored,true);assert.equal(find(name).userData.ejecting,false);assert.equal(find(name).parent,sound);}assert.equal(el('ejection-panel').hidden,true);
console.log('PASS: chest storage, door open/close, R/L/F mapping, both 2+R press orders, chord exclusivity, no reset/faction conflict, animated launch/deployment, deployed-only S cycling, repeat guard, Home reset, touch buttons, and cancellation during faction changes.');
