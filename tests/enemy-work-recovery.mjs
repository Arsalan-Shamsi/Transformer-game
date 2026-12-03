import assert from 'node:assert/strict';
import {setup} from './enemy-operations-fixture.mjs';

// A low-energy search must not cancel a crossing when no supplies exist.
const empty=setup({count:1}),traveller=[...empty.battle.actors.values()][0];
const crossing=empty.battle.operations.plans.get(traveller.id).job;
const departure=traveller.root.position.clone();
empty.vitals.get(traveller.id).energy=empty.vitals.get(traveller.id).maxEnergy*.2;
empty.advance(45);
assert.equal(empty.battle.operations.plans.get(traveller.id).job,crossing);
assert.equal(crossing.region,'desert');
assert(traveller.root.position.distanceTo(departure)>200,'no-supply searches preserve actual bridge travel');

// A stationary cassette/weapon alternate form must fall back to mobile robot mode.
const stationary=setup({count:1}),walker=[...stationary.battle.actors.values()][0];
stationary.adapter.travelForm=()=>3;
stationary.adapter.mobile=(id,form)=>form===0;
walker.root.position.set(100,stationary.layout.height(100,20),20);
stationary.battle.operations.assign(walker,'patrol','clearing');
const start=walker.root.position.clone();stationary.advance(5);
assert(walker.root.position.distanceTo(start)>5);
assert.equal(stationary.forms.get(walker.id).current,0);

// A blocked resource is released for others; the worker chooses another target.
const blocked=setup({count:1}),worker=[...blocked.battle.actors.values()][0];
const nodes=[200,500].map((x,i)=>({id:'blocked-metal-'+i,type:'metal',position:new blocked.T.Vector3(x,blocked.layout.height(x,30)+.72,30),available:true,reservedBy:null}));
blocked.resources.nodes.push(...nodes);
worker.root.position.set(100,blocked.layout.height(100,20),20);
const first=blocked.battle.operations.assign(worker,'metal','clearing');
assert.equal(first.node,nodes[0]);
const barrier=worker.root.position.clone();blocked.world.resolve=p=>p.copy(barrier);
blocked.advance(40);
assert.equal(nodes[0].reservedBy,null);
assert.equal(nodes[1].reservedBy,worker.id);
assert.equal(blocked.battle.operations.plans.get(worker.id).job.node,nodes[1]);
assert(blocked.battle.operations.history.some(e=>e.event==='rerouting'));

// Real low-energy supplies preempt work, but don't grant energy before pickup.
const before=blocked.vitals.get(worker.id).energy;
blocked.resources.nodes.push({id:'recharge',type:'cubes',position:new blocked.T.Vector3(130,blocked.layout.height(130,20)+.72,20),available:true,reservedBy:null});
blocked.vitals.get(worker.id).energy=before*.2;
const energy=blocked.vitals.get(worker.id).energy;
blocked.battle.operations.directive(worker,.1,[worker]);
assert.equal(blocked.battle.operations.plans.get(worker.id).job.type,'energon');
assert.equal(blocked.vitals.get(worker.id).energy,energy);
assert.equal(blocked.bags.get(worker.id).cubes,0);

blocked.battle.operations.stocks.set('decepticon:mainland',7);
blocked.battle.reset();
assert.equal(blocked.battle.operations.stocks.get('decepticon:mainland'),7,'redeployment preserves the current battle supplies');
assert.equal(nodes[1].reservedBy,null,'redeployment releases stale reservations');
blocked.battle.setEnabled(false);
assert.equal(blocked.battle.operations.stocks.size,0,'a fresh experience resets field stocks');
console.log('PASS: long-route preservation with no Energon, stationary-alt movement, blocked-resource recovery, real-supply energy priority and field-stock lifetime.');
