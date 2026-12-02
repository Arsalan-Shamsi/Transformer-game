import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {COMBINERS,CLASSIC_BY_ID} from '../dist/g1-catalog.js';
import {frames,key,getScene,getElement as el} from './startup.mjs';
const scene=getScene(),tap=code=>{key(code);key(code,false);},click=id=>{const fn=el(id)?.events.get('click');assert.ok(fn,id+' exists');fn();};
const find=name=>{let value;scene.traverse(o=>{if(o.name===name)value=o;});return value;};
for(const team of COMBINERS){
  click('pick-'+team.members[0]);frames(10);assert.equal(el('character-name').textContent,CLASSIC_BY_ID[team.members[0]].name.toUpperCase());
  tap('KeyD');frames(40);assert.equal(el('combine-label').textContent,'COMBINING…');const uuids=team.members.map(id=>find(CLASSIC_BY_ID[id].name)?.uuid);assert.ok(uuids.every(Boolean),'all '+team.name+' components gather');
  tap('KeyS');tap('KeyT');key('KeyD',true,true);key('KeyD',false);frames(270);assert.equal(el('character-name').textContent,team.name.toUpperCase());
  const giant=find(team.name);assert.equal(giant.parent.name,'Player');
  for(const [i,id]of team.members.entries()){const component=find(CLASSIC_BY_ID[id].name);assert.equal(component.uuid,uuids[i],'same component model is reused');assert.equal(component.parent.parent,giant,'component attaches to real combined joint');assert.ok(el('roster-'+id).classList.contains('combined'));}
  const box=new T.Box3().setFromObject(giant);assert.ok(box.getSize(new T.Vector3()).y>(team.camera?1:12),team.name+' has proper combined height');
  if(!team.camera){const before=giant.parent.position.clone();key('KeyW');frames(30);key('KeyW',false);assert.ok(giant.parent.position.distanceTo(before)>2,'combined giant walks');}
  const member=team.members[team.members.length-1];click('pick-'+member);frames(230);assert.equal(el('character-name').textContent,CLASSIC_BY_ID[member].name.toUpperCase(),'selecting component separates and restores it');
  for(const id of team.members){const component=find(CLASSIC_BY_ID[id].name);assert.ok(component);assert.ok(!component.parent.name.includes('combiner joint'));assert.ok(!el('roster-'+id).classList.contains('combined'));}
  console.log('PASS:',team.name,'physical parts, combine, move, and separate.');
}
console.log('PASS: all eight new combination teams use their original individual Transformers.');
