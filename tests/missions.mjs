import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createMissionSystem} from '../dist/missions.js';
import {createTransformerVitals} from '../dist/transformer-vitals.js';
import {createWorldLayout} from '../dist/world-layout.js';
import {CLASSIC_ROSTER,COMBINERS} from '../dist/g1-catalog.js';
import {createRosterPresets} from '../dist/roster-modes.js';
const legacyA=['optimus','ironhide','wheeljack','ratchet','bumblebee','omega','jazz','sideswipe','mirage','bluestreak','sunstreaker','brawn'],constructors=['scrapper','hook','bonecrusher','longhaul','scavenger','mixmaster'],legacyD=['blitzwing','megatron','starscream','thundercracker','skywarp','soundwave','ravage','laserbeak','rumble','frenzy',...constructors];
const teams=[{id:'devastator',members:constructors},...COMBINERS],defs=[...legacyA,...legacyD].map(id=>({id,name:id})).concat(CLASSIC_ROSTER,teams);
const stats=createTransformerVitals(defs);
assert.equal(stats.stats.size,193,'every existing Transformer and combined form has vitals');
assert.ok(new Set([...stats.stats.values()].map(s=>s.maxHealth)).size>35,'health capacities vary by character');
assert.ok(stats.get('omega').maxHealth>stats.get('optimus').maxHealth*5);
assert.ok(stats.get('metroplex').maxHealth>stats.get('omega').maxHealth*4);
assert.ok(stats.get('devastator').maxHealth>stats.get('scrapper').maxHealth*5);
stats.tick(60,[{id:'optimus',moving:true}]);assert.ok(stats.get('optimus').energy/stats.get('optimus').maxEnergy>.96,'a full minute of movement uses less than four percent');
for(const id of constructors){const v=stats.get(id);v.energy=v.maxEnergy*.5;}stats.syncCombination('devastator',true);assert.equal(stats.get('devastator').energy/stats.get('devastator').maxEnergy,.5);stats.get('devastator').energy=0;stats.syncCombination('devastator',false);assert.ok(constructors.every(id=>stats.isExhausted(id)),'combining and separating preserve energy instead of refilling it');
for(const p of Object.values(createRosterPresets([...legacyA,...CLASSIC_ROSTER.filter(d=>d.faction==='autobot').map(d=>d.id)],[...legacyD,...CLASSIC_ROSTER.filter(d=>d.faction==='decepticon').map(d=>d.id)],teams)))for(const id of p.ids)assert.ok(stats.get(id),'vitals cover both roster presets');

const scene=new T.Scene(),layout=createWorldLayout(T),roots=new Map(),forms=new Map();
const ids=['optimus','ironhide','wheeljack','jazz','hound','mirage','bluestreak','omega','ratchet','megatron'];
for(const [i,id]of ids.entries()){const r=new T.Group();r.position.set(i*3,0,-10);roots.set(id,r);forms.set(id,0);scene.add(r);}
const person={model:new T.Group()};person.model.position.set(940,0,100);let current='optimus',faction='autobot',temporaryMedic=false;
const m=createMissionSystem(T,{scene,layout,definitions:defs,people:[person],adapter:{
  current:()=>current,name:id=>id,faction:()=>faction,rootFor:id=>roots.get(id),baseForm:()=>0,form:id=>forms.get(id)||0,ready:()=>true,
  actors:()=>[...roots.keys()].map(id=>({id,moving:m?.jobs?.has(id)})),roster:()=>[...roots.keys()],canAssign:id=>roots.has(id)&&id!==current,
  ensureMedic:depot=>{if(roots.has('ratchet'))return false;const r=new T.Group();r.position.copy(depot);roots.set('ratchet',r);scene.add(r);temporaryMedic=true;return true;},
  dismissMedic:()=>{roots.get('ratchet')?.removeFromParent();roots.delete('ratchet');},takeControl:id=>current=id,clearRoute(){},notice(){}
}});
function step(dt=.2){for(const [id]of m.jobs){const d=m.directive(id),r=roots.get(id);if(!d||!r)continue;const delta=d.goal.clone().sub(r.position).setY(0),len=delta.length();forms.set(id,d.form??(len>18?1:0));if(!d.stop&&!m.isExhausted(id)&&len>1.7)r.position.addScaledVector(delta,Math.min(len-1.6,40*dt)/len);r.position.y=layout.height(r.position.x,r.position.z);}m.update(dt);}
function until(predicate,limit=3000){for(let i=0;i<limit&&!predicate();i++)step();assert.ok(predicate(),'operation completes within its route and work duration');}
assert.equal(m.assign('metal',['optimus']).ok,false,'controlled actor cannot be dispatched');
assert.equal(m.assign('metal',['ironhide','wheeljack','jazz']).ok,true);
until(()=>m.jobs.size===0);assert.equal(m.resources.stock.metal,9,'three workers physically collect and unload three loads each');
assert.equal(m.assign('pieces',['ironhide']).ok,true);until(()=>m.jobs.size===0);assert.ok(m.bagFor('ironhide').pieces>=3,'pieces stay in their collector’s inventory');assert.equal(m.resources.stock.pieces,0);
for(const id of ['hound','mirage','bluestreak'])m.bagFor(id).pieces=1;
const beforeCrew=Object.fromEntries(['hound','mirage','bluestreak'].map(id=>[id,m.bagFor(id).cubes]));
assert.ok(m.assign('energon',[]).ok);until(()=>!m.production);
for(const id of Object.keys(beforeCrew))assert.equal(m.resources.nodes.filter(n=>n.source==='refinery'&&n.contributor===id).length,1,'each producer supplies exactly one physical output cube');
assert.equal(m.resources.stock.cubes,0,'Energon is not deposited in a shared stockpile');

const v=m.vitals.get('optimus'),health=v.health;v.energy=v.maxEnergy*.4;m.bagFor('optimus').cubes=1;assert.equal(m.drink().ok,true);assert.ok(Math.abs(v.energy/v.maxEnergy-.65)<1e-9);assert.equal(v.health,health,'drinking refills energy, not health');
v.energy=0;v.state='exhausted';roots.get('ratchet').position.set(280,0,0);step();assert.equal(m.jobs.get('ratchet')?.type,'rescue');assert.equal(v.energy,0,'Ratchet must travel before stabilizing');until(()=>v.energy>0);assert.ok(v.energy/v.maxEnergy>=.349,'Ratchet restores enough energy to move again');until(()=>!m.jobs.has('ratchet'));
m.vitals.get('ironhide').energy=0;m.vitals.get('ratchet').energy=0;step();until(()=>!m.isExhausted('ratchet')&&!m.isExhausted('ironhide'));until(()=>!m.jobs.has('ratchet'));
roots.delete('ratchet');faction='decepticon';current='megatron';m.vitals.get('megatron').energy=0;step();assert.ok(temporaryMedic,'Ratchet can respond to an exhausted Decepticon');until(()=>!m.isExhausted('megatron'));until(()=>!m.jobs.has('ratchet'));assert.ok(!roots.has('ratchet'),'temporary medical support returns after rescue');
assert.equal(m.assign('energon',[]).ok,false,'Decepticons retain their own resource missions without spawning the Autobot factory crew');
current='optimus';faction='autobot';roots.get('optimus').position.copy(person.model.position);const gift=m.bagFor('optimus').pieces;assert.equal(m.interact().ok,true);assert.equal(m.bagFor('optimus').pieces,gift+1);assert.ok(m.resources.helpers[0].cooldown>0);
roots.get('optimus').position.copy(m.resources.depot);m.interact();assert.equal(m.bagFor('optimus').pieces,gift+1,'depositing metal does not remove personal Energon');
m.assign('patrol',['jazz'],'city');until(()=>!m.jobs.has('jazz'));assert.ok(m.history.some(h=>h.title.includes('city patrol')));
m.assign('metal',['wheeljack']);until(()=>!!m.jobs.get('wheeljack')?.cargo);const recalledStock=m.resources.stock.metal;m.recall('wheeljack');assert.equal(m.resources.stock.metal,recalledStock,'recall does not teleport carried supplies to storage');assert.equal(m.bagFor('wheeljack').metal,1,'recalled supplies stay physically with their carrier');
m.assign('metal',['wheeljack']);step();const reserved=m.jobs.get('wheeljack').node;m.cancelAll();assert.equal(reserved.reservedBy,null,'cancelling safely releases resource reservations');assert.equal(m.jobs.size,0);
assert.ok([...m.vitals.stats.values()].every(s=>s.health===s.maxHealth),'combat damage remains reserved for the later update');
console.log('PASS: all 193 vitals, slow energy drain, independent gather/patrol, one-for-one named production crew, owned cube drinking, Ratchet rescue including depleted medic and Decepticons, civilian gifts, deposits and cancellation.');
