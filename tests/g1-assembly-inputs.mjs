import assert from 'node:assert/strict';
import {COMBINERS,CLASSIC_BY_ID} from '../dist/g1-catalog.js';
import {frames,key,getScene,getElement as el} from './startup.mjs';
const scene=getScene(),click=id=>el(id).events.get('click')(),tap=code=>{key(code);key(code,false);};
const find=name=>{let value;scene.traverse(o=>{if(o.name===name)value=o;});return value;};
click('pick-silverbolt');frames(130);click('jet-tab');frames(150);
key('Space');frames(45);key('Space',false);
assert.equal(el('mode-label').textContent,'JET MODE');
assert.ok(Number(el('altitude-value').textContent)>6,'component is airborne');
tap('KeyD');frames(500);
assert.equal(el('character-name').textContent,'SUPERION','D lands the flying component before assembling');
click('pick-swoop');frames(150);click('jet-tab');frames(150);
key('Space');frames(35);key('Space',false);
click('pick-fireflight');frames(480);
assert.equal(el('character-name').textContent,'FIREFLIGHT','landing preserves the selected component and separates its team');
for(const id of COMBINERS.find(t=>t.id==='superion').members){
  assert.ok(find(CLASSIC_BY_ID[id].name),'separation restores '+id);
  assert.ok(!el('roster-'+id).classList.contains('combined'));
}
tap('KeyD');frames(50);tap('Digit2');frames(10);tap('Digit1');frames(10);
click('pick-superion');frames(330);assert.equal(el('character-name').textContent,'SUPERION','assembly works after faction cancellation');
tap('KeyD');frames(40);tap('Digit2');frames(10);tap('Digit1');frames(10);
click('pick-silverbolt');frames(140);tap('KeyD');frames(320);
assert.equal(el('character-name').textContent,'SUPERION','separation cancellation leaves reusable original parts');
console.log('PASS: airborne D, component selection after landing, and cancellation during both assembly directions.');
