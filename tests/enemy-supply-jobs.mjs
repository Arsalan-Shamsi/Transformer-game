import assert from 'node:assert/strict';
import {setup} from './enemy-operations-fixture.mjs';
import {createEnergonInventory} from '../dist/energon-inventory.js';

const f=setup({count:3}),{battle,resources,bags,forms,layout}=f,units=[...battle.actors.values()],worker=units[0],other=units[1];
function node(id,type,x,z){return{id,type,position:new f.T.Vector3(x,layout.height(x,z)+.72,z),available:true,reservedBy:null,model:new f.T.Group()};}
resources.nodes.push(node('metal-a','metal',160,30),node('metal-b','metal',220,40),node('metal-c','metal',300,10),node('piece','pieces',200,80),node('cube','cubes',240,90));
for(const a of units){battle.operations.release(a.id);a.root.position.set(100,layout.height(100,20),20);forms.get(a.id).current=forms.get(a.id).target=0;}
const job=battle.operations.assign(worker,'metal','clearing'),second=battle.operations.assign(other,'metal','clearing');
assert.notEqual(job.node,second.node,'jobs reserve different physical pickups');assert.equal(job.node.reservedBy,worker.id);
battle.operations.release(other.id);
function collect(job){worker.root.position.copy(job.goal);for(let i=0;i<18;i++)battle.operations.directive(worker,.1,units);}
for(let i=0;i<3;i++)collect(job);
assert.equal(bags.get(worker.id).metal,3);assert.equal(bags.get('player').metal,0,'enemy cargo never enters the player inventory');assert.equal(job.phase,'return');assert(resources.nodes.filter(n=>n.type==='metal').every(n=>!n.available));
worker.root.position.copy(job.goal);for(let i=0;i<24;i++)battle.operations.directive(worker,.1,units);
assert.equal(bags.get(worker.id).metal,0);assert.equal([...battle.operations.stocks.values()].reduce((a,b)=>a+b,0),3,'collected metal reaches the enemy field depot');
assert(battle.operations.history.some(e=>e.event==='deposited-metal'));
const energon=battle.operations.assign(worker,'energon','clearing');collect(energon);assert.equal(bags.get(worker.id).pieces+bags.get(worker.id).cubes,1,'real Energon goes to the collecting enemy inventory');assert.equal(bags.get('player').pieces+bags.get('player').cubes,0);

// The ordinary proximity collector also sees enemies, without allowing dead or
// high-flying actors to take supplies and without double-counting job pickups.
const p=node('auto','pieces',300,30),c=node('auto-cube','cubes',310,30);resources.nodes.push(p,c);
worker.root.position.set(300,layout.height(300,30),30);other.root.position.copy(worker.root.position);f.vitals.get(other.id).health=0;
const inventory=createEnergonInventory({vitals:f.vitals,resources,bagFor:id=>bags.get(id),adapter:{actors:()=>[{id:'player'}],extraPickupActors:()=>units.map(a=>({id:a.id,root:a.root})),rootFor:id=>id==='player'?f.player:null,current:()=> 'player',ready:()=>true,form:()=>0}});
const before=bags.get(worker.id).pieces;inventory.collectNearby();assert.equal(p.collectedBy,worker.id);assert.equal(bags.get(worker.id).pieces,before+1);assert.equal(bags.get(other.id).pieces,0);inventory.collectNearby();assert.equal(bags.get(worker.id).pieces,before+1,'the same resource is never counted twice');
worker.root.position.set(310,layout.height(310,30)+65,30);inventory.collectNearby();assert(c.available,'aircraft cannot collect through the sky');worker.root.position.y=layout.height(310,30);inventory.collectNearby();assert.equal(c.collectedBy,worker.id);
const vital=f.vitals.get(worker.id);vital.energy=vital.maxEnergy*.2;const health=vital.health,count=bags.get(worker.id).cubes;inventory.update(.1);assert.equal(bags.get(worker.id).cubes,count-1);assert(Math.abs(vital.energy-vital.maxEnergy*.45)<1e-7);assert.equal(vital.health,health,'drinking restores energy, not health');

// A living courier can deliver a real cube to an exhausted teammate. A dead
// teammate is never revived by the resource or support director.
other.root.visible=true;f.vitals.get(other.id).health=f.vitals.get(other.id).maxHealth;f.vitals.get(other.id).energy=0;bags.get(other.id).cubes=0;
worker.root.position.set(300,layout.height(300,30),30);other.root.position.copy(worker.root.position).add(new f.T.Vector3(2,0,0));vital.energy=vital.maxEnergy;bags.get(worker.id).cubes=1;
for(const a of units)battle.operations.release(a.id);
battle.operations.directive(worker,.1,units);assert(f.vitals.get(other.id).energy>0,'a courier restores an exhausted living unit');assert.equal(bags.get(worker.id).cubes,0);assert.equal(bags.get(other.id).cubes,0,'the recipient uses its delivered cube');
battle.damage(other.id,1e9);const dead=f.vitals.get(other.id),deadEnergy=dead.energy;bags.get(other.id).cubes=1;battle.operations.maintain(other);assert.equal(dead.health,0);assert.equal(dead.energy,deadEnergy);assert.equal(bags.get(other.id).cubes,1);
console.log('PASS: physical resource claims, collection and depot delivery, private enemy inventory, single ownership, height/death checks, 25% energy drinking and real-cube courier recovery without resurrection.');
