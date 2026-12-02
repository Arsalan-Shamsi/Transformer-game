import assert from 'node:assert/strict';
import {createTransformerVitals} from '../dist/transformer-vitals.js';
const defs=[{id:'a'},{id:'b',scale:1.4},{id:'c',scale:.8},{id:'giant',members:['a','b','c']}];
const v=createTransformerVitals(defs),a=v.get('a'),b=v.get('b'),c=v.get('c'),giant=v.get('giant');
a.health*=.65;b.health*=.8;
const original=new Map(['a','b','c'].map(id=>[id,v.get(id).health]));
assert(v.syncCombination('giant',true));v.syncCombination('giant',false);
for(const [id,hp]of original)assert.equal(v.get(id).health,hp,'manual separation preserves each member’s own health');
v.syncCombination('giant',true);const bonus=giant.maxHealth/[a,b,c].reduce((n,s)=>n+s.maxHealth,0);
let result=v.damage('giant',100,{component:'b'});assert(!result.broken);assert.equal(a.health,original.get('a'));assert(Math.abs(b.health-(original.get('b')-100/bonus))<1e-6);
const before=[a.health,c.health];result=v.damage('giant',b.health*bonus+1,{component:'b'});
assert(result.broken);assert.deepEqual(result.destroyed,['b']);assert.equal(b.health,0);assert.equal(giant.state,'broken');
v.syncCombination('giant',false);assert.equal(a.health,before[0]);assert.equal(c.health,before[1]);assert.equal(b.health,0);
assert.equal(v.repair('b',1e9),0,'medical repairs cannot revive the failed component');assert.equal(v.syncCombination('giant',true),false,'an incomplete team cannot reassemble');
// Direct component damage also reports the active combination.
b.health=b.maxHealth;b.state='ready';v.syncCombination('giant',true);result=v.damage('a',a.health+1);
assert.equal(result.combination,'giant');assert(result.broken);assert.equal(c.health,before[1]);v.syncCombination('giant',false);
// A combined repair is apportioned to living members without erasing unequal injuries.
for(const id of ['a','b','c']){v.get(id).health=v.get(id).maxHealth*.5;v.get(id).state='ready';}
v.syncCombination('giant',true);v.repair('giant',giant.maxHealth*.1);v.syncCombination('giant',false);
for(const id of ['a','b','c'])assert(Math.abs(v.get(id).health/v.get(id).maxHealth-.6)<1e-9);
console.log('PASS: targeted component HP, broken-combiner report, independent survivors, no resurrection/reassembly, direct component damage and combined medical repair.');
