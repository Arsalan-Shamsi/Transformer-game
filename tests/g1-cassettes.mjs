import assert from 'node:assert/strict';
import {frames,key,getScene,getElement as el} from './startup.mjs';
const scene=getScene(),tap=code=>{key(code);key(code,false);},click=id=>el(id).events.get('click')();
const find=name=>{let model;scene.traverse(o=>{if(o.name===name)model=o;});return model;};
click('pick-soundwave');frames(20);for(const name of ['Buzzsaw','Ratbat','Slugfest','Overkill']){assert.equal(find(name).parent.name,'Soundwave');assert.equal(find(name).userData.stored,true);}
for(const code of ['Digit3','Digit4','Digit5','Digit6'])tap(code);frames(180);for(const name of ['Buzzsaw','Ratbat','Slugfest','Overkill']){assert.equal(find(name).userData.stored,false);assert.equal(find(name).userData.ejecting,false);}assert.ok(find('Ratbat').parent.position.y>3);
click('pick-blaster');frames(20);for(const name of ['Eject','Rewind','Steeljaw','Ramhorn']){assert.equal(find(name).parent.name,'Blaster');assert.equal(find(name).userData.stored,true);}assert.equal(el('ejection-panel').hidden,false);tap('KeyR');frames(20);tap('KeyL');key('Digit2');tap('KeyR');key('Digit2',false);tap('KeyF');frames(180);for(const name of ['Eject','Rewind','Steeljaw','Ramhorn']){assert.equal(find(name).userData.stored,false);assert.equal(find(name).userData.ejecting,false);}assert.ok(find('Blaster chest door'));
click('pick-megatron');frames(20);click('pick-blaster');frames(20);for(const name of ['Eject','Rewind','Steeljaw','Ramhorn'])assert.equal(find(name).userData.stored,true,'side changes restore chest storage');
click('pick-eject');frames(180);assert.equal(el('character-name').textContent,'EJECT','choosing a stored cassette opens its owner and deploys it');console.log('PASS: expanded Soundwave cassettes, Blaster chest storage, R/L/2+R/F ejection, deploy controls and faction reset.');
