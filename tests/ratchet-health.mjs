import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createMissionSystem} from '../dist/missions.js';
import {createWorldLayout} from '../dist/world-layout.js';
import {createTransformerVitals} from '../dist/transformer-vitals.js';

const definitions=[
  {id:'optimus',name:'Optimus',faction:'autobot'},{id:'ironhide',name:'Ironhide',faction:'autobot'},
  {id:'ratchet',name:'Ratchet',faction:'autobot'},{id:'omega',name:'Omega Supreme',faction:'autobot'},
  {id:'megatron',name:'Megatron',faction:'decepticon'}
];
const scene=new T.Scene(),layout=createWorldLayout(T),roots=new Map(),forms=new Map();
for(const [i,d]of definitions.entries()){const r=new T.Group();r.position.set(100+i*15,0,-100);roots.set(d.id,r);forms.set(d.id,0);scene.add(r);}
let current='optimus',clear=true,accessible=true;
const faction=id=>definitions.find(d=>d.id===id).faction;
const m=createMissionSystem(T,{scene,layout,definitions,people:[],adapter:{
  current:()=>current,faction:()=>faction(current),actorFaction:faction,name:id=>id,baseForm:()=>0,
  form:id=>forms.get(id),ready:()=>true,
  rootFor:id=>faction(id)===faction(current)?roots.get(id):undefined,
  repairAccessible:id=>id!=='optimus'||accessible,repairRootFor:id=>roots.get(id),repairActors:()=>[...roots.keys()].map(id=>({id})),repairReachable:()=>clear,
  actors:()=>[...roots.keys()].filter(id=>faction(id)===faction(current)).map(id=>({id})),
  roster:()=>[...roots.keys()].filter(id=>faction(id)===faction(current)),
  canAssign:id=>id!==current&&roots.get(id)?.visible,
  isDestroyed:id=>m.vitals.get(id).health<=0,ensureMedic:()=>false,clearRoute(){},notice(){}
}});
const beam=scene.getObjectByName('Ratchet stabilization beam');
function step(dt=.2){
  for(const [id]of m.jobs){
    if(id===current)continue;
    const d=m.directive(id),r=roots.get(id);if(!d||!r)continue;
    const delta=d.goal.clone().sub(r.position),length=delta.length();forms.set(id,d.form??(length>18?1:0));
    if(!d.stop&&length>1.6)r.position.addScaledVector(delta,Math.min(length-1.6,32*dt)/length);
  }
  m.update(dt);
}
function until(predicate,limit=600){for(let i=0;i<limit&&!predicate();i++)step();assert(predicate(),'repair completes through physical travel and timed work');}
const patient=m.vitals.get('optimus'),medic=m.vitals.get('ratchet'),enemy=m.vitals.get('megatron');
patient.health=patient.maxHealth*.4;enemy.health=enemy.maxHealth*.1;
roots.get('ratchet').position.set(-150,0,-100);
accessible=false;step();assert(!m.jobs.has('ratchet'),'automatic triage skips an aircraft still out of reach');accessible=true;
step();assert.equal(m.jobs.get('ratchet')?.type,'repair');assert.equal(m.jobs.get('ratchet').target,'optimus','Ratchet chooses an Autobot rather than a more damaged Decepticon');
assert.equal(patient.health,patient.maxHealth*.4,'no remote health refill');
until(()=>patient.health>patient.maxHealth*.4);
assert(roots.get('ratchet').position.distanceTo(roots.get('optimus').position)<=10);
assert(patient.health<patient.maxHealth*.45,'repair progresses gradually');assert(beam.visible);
assert.equal(enemy.health,enemy.maxHealth*.1,'enemy health stays unchanged');
const energy=patient.energy,health=patient.health;step(1);
assert(Math.abs(patient.health-health-patient.maxHealth*.04)<.001,'repair rate is four percent maximum health per second');
assert(patient.energy<energy,'health repair does not refill energy');
until(()=>!m.jobs.has('ratchet'));assert.equal(patient.health,patient.maxHealth);assert(!beam.visible);
// Automatic repairs respect a mission explicitly assigned to Ratchet.
assert(m.assign('metal',['ratchet']).ok);patient.health=patient.maxHealth*.5;step();assert.equal(m.jobs.get('ratchet').type,'metal');
m.recall('ratchet');step();assert.equal(m.jobs.get('ratchet').type,'repair');
patient.health=0;patient.state='destroyed';step();assert(!m.jobs.has('ratchet'));assert(!beam.visible);assert.equal(patient.health,0,'Ratchet cannot resurrect destroyed units');
// Manual repair uses the existing E interaction and stops when out of reach or transformed.
patient.health=patient.maxHealth*.5;patient.state='ready';current='ratchet';forms.set('ratchet',0);
roots.get('ratchet').position.copy(roots.get('optimus').position).add(new T.Vector3(6,0,0));
assert.equal(m.context().kind,'repair');assert(m.interact().ok);assert(m.jobs.get('ratchet').manual);
step(1);assert(patient.health>patient.maxHealth*.5);assert(beam.visible);assert.equal(m.context().kind,'stop-repair');
assert(m.interact().ok);assert(!m.jobs.has('ratchet'));assert(!beam.visible);
m.interact();const before=patient.health;roots.get('ratchet').position.y+=30;step(1);
assert.equal(patient.health,before,'different floors count as out of reach');assert(!m.jobs.has('ratchet'));
roots.get('ratchet').position.y-=30;m.interact();forms.set('ratchet',1);step();assert(!m.jobs.has('ratchet'),'manual repair stops when Ratchet transforms');
forms.set('ratchet',0);m.interact();clear=false;const blockedHP=patient.health;step(1);assert.equal(patient.health,blockedHP,'solid walls block repair beams');assert(!beam.visible);clear=true;m.cancelAll();
// Ratchet also travels and repairs fellow Autobots while they are the opposing faction.
current='megatron';roots.get('ratchet').position.set(-100,0,-100);step();assert.equal(m.jobs.get('ratchet')?.target,'optimus');
until(()=>patient.health===patient.maxHealth);assert.equal(enemy.health,enemy.maxHealth*.1);
// Existing energy stabilization preempts a health job.
current='optimus';patient.health=patient.maxHealth*.5;step();assert.equal(m.jobs.get('ratchet').type,'repair');
patient.energy=0;patient.state='exhausted';step();assert.equal(m.jobs.get('ratchet').type,'rescue');assert.equal(m.medicTarget,'optimus');
m.cancelAll();assert.equal(m.jobs.size,0);assert(!beam.visible);
// Damage and subsequent repairs survive combining and separating.
const combined=createTransformerVitals([{id:'a'},{id:'b'},{id:'combined',members:['a','b']}]);
for(const id of ['a','b'])combined.get(id).health=combined.get(id).maxHealth*.5;
combined.syncCombination('combined',true);const cv=combined.get('combined');assert.equal(cv.health/cv.maxHealth,.5);
combined.repair('combined',cv.maxHealth*.1);combined.syncCombination('combined',false);
for(const id of ['a','b'])assert(Math.abs(combined.get(id).health/combined.get(id).maxHealth-.6)<1e-9);
console.log('PASS: Ratchet travels, triages allies, repairs health over time, respects assignments, supports opposing Autobots, manual E repair/range/robot/LOS limits, rescue priority, cancellation and combiner health continuity.');
