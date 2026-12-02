import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createMissionSystem} from '../dist/missions.js';
import {createWorldLayout} from '../dist/world-layout.js';
const ids=['optimus','omega','hound','mirage','bluestreak','ironhide','ratchet'],roots=new Map(),forms=new Map(),layout=createWorldLayout(T),scene=new T.Scene();
for(const [i,id]of ids.entries()){const r=new T.Group();r.position.set(i*4,0,id==='omega'?-80:-20);roots.set(id,r);forms.set(id,0);scene.add(r);}
const m=createMissionSystem(T,{scene,layout,definitions:ids.map(id=>({id,name:id})),people:[],adapter:{current:()=> 'optimus',faction:()=> 'autobot',rootFor:id=>roots.get(id),name:id=>id,baseForm:()=>0,form:id=>forms.get(id),ready:()=>true,actors:()=>ids.map(id=>({id})),roster:()=>ids,canAssign:id=>id!=='optimus',ensureMedic:()=>false,clearRoute(){},notice(){}}});
for(const n of m.resources.nodes)if(n.type!=='metal'){n.available=false;n.cooldown=Infinity;}
function step(dt=.2){for(const [id]of m.jobs){const d=m.directive(id),r=roots.get(id);if(!d)continue;const delta=d.goal.clone().sub(r.position).setY(0),len=delta.length();forms.set(id,d.form??(len>18?1:0));if(!d.stop&&len>1.7)r.position.addScaledVector(delta,Math.min(len-1.6,14*dt)/len);r.position.y=layout.height(r.position.x,r.position.z);}m.update(dt);}
function until(predicate,n=1500){for(let i=0;i<n&&!predicate();i++)step();assert.ok(predicate(),'refinery operation completes');}
const output=()=>m.resources.nodes.filter(n=>n.source==='refinery');
m.bagFor('hound').pieces=3;m.bagFor('mirage').pieces=2;m.bagFor('ironhide').pieces=2;m.assign('patrol',['ironhide'],'forest');assert.ok(m.toggleOmegaBase().ok);
until(()=>m.jobs.get('hound')?.type==='refinery');assert.equal(m.jobs.get('ironhide').type,'patrol','volunteer work never interrupts an assigned mission');
until(()=>output().length===5&&![...m.jobs.values()].some(j=>j.type==='refinery'));
assert.equal(m.bagFor('hound').pieces,0);assert.equal(m.bagFor('mirage').pieces,0);assert.equal(m.bagFor('optimus').cubes,0);assert.equal(m.bagFor('hound').cubes,0);assert.equal(m.resources.stock.cubes,0);assert.ok(output().every(n=>n.available));
assert.ok([...roots.values()].every(r=>r.children.length===0),'workers store supplies as inventory data, without held models');
m.bagFor('hound').pieces=1;until(()=>m.inventory.refining.has('hound'));assert.ok(m.toggleOmegaBase().ok);until(()=>!m.jobs.has('hound'));assert.equal(m.bagFor('hound').pieces,1,'recalling the base safely returns an unfinished input');assert.equal(output().length,5);assert.ok(output().every(n=>n.available),'finished stacks remain in the world when Omega returns to robot mode');
until(()=>!m.jobs.has('omega'));m.toggleOmegaBase();m.vitals.get('bluestreak').energy=m.vitals.get('bluestreak').maxEnergy*.5;
until(()=>m.jobs.get('bluestreak')?.type==='supply');until(()=>m.bagFor('bluestreak').cubes===1);assert.equal(output().filter(n=>n.available).length,4,'a free teammate collects a share when they need a reserve');
const share=output().find(n=>n.available);roots.get('optimus').position.copy(share.position);roots.get('optimus').position.y=share.floor;m.inventory.collectNearby();assert.equal(m.bagFor('optimus').cubes,1,'the player can collect a share from the same physical output');
console.log('PASS: autonomous idle delivery, busy-worker exclusion, input consumption, shared physical outputs, no held inventory models, base recall refund, persistent stacks and separate player/teammate pickup.');
