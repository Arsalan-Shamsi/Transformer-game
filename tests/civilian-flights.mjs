import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createWorldLayout} from '../dist/world-layout.js';
import {createTransportWorld} from '../dist/transport-world.js';
import {AIRLINER_HP} from '../dist/civilian-flights.js';

const scene=new T.Scene(),layout=createWorldLayout(T),colliders=[],world=createTransportWorld(T,{root:scene,layout,colliders,laserSurfaces:[],lamps:[],windowMats:[0,1,2].map(()=>new T.MeshStandardMaterial()),sign(parent,text,w,h,p){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial());m.position.fromArray(p);parent.add(m);return m;}}),ops=world.flights;
assert.equal(ops.flights.length,3);assert(ops.flights.every(f=>f.health===1000&&f.maxHealth===AIRLINER_HP));assert(!colliders.some(c=>c.kind==='aircraft'),'departing airliners leave no static invisible gate obstacle');
const states=ops.flights.map(()=>new Set()),rootCount=ops.root.children.length;
for(let i=0;i<18000;i++){
 ops.update(.1,new T.Vector3(0,0,0));
 for(const [n,f]of ops.flights.entries()){states[n].add(f.state);assert([...f.model.position,...f.model.quaternion,...f.velocity].every(Number.isFinite));if(f.state==='cruise')assert(Math.abs(f.model.position.y-1000)<1e-6,'cruise stays at 1,000 metres');if(['line-up','takeoff','approach','landing','taxi-in'].includes(f.state))assert.equal(ops.runwayOwner,f.id,'one service owns the runway through each operation');}
}
assert(ops.flights.every(f=>f.cycles>=1),'every airliner returns to its gate');
for(const seen of states)for(const name of ['taxi-out','takeoff','climb','cruise','descent','approach','landing','taxi-in','parked'])assert(seen.has(name),'full scheduled flight includes '+name);

function isolated(x,y,z,velocity=new T.Vector3(0,-12,25)){
 ops.reset();for(const f of ops.flights.slice(1)){f.state='gone';f.model.visible=false;f.cooldown=1e6;}
 const f=ops.flights[0];f.state='parked';f.model.position.set(x,y,z);f.model.rotation.set(0,0,0);f.velocity.copy(velocity);f.yaw=0;f.pitch=0;return f;
}
let f=isolated(100,150,100);
scene.updateMatrixWorld(true);const from=new T.Vector3(100,155,200),hit=ops.raycast(from,new T.Vector3(0,0,-1),200);
assert.equal(hit.id,f.id);assert(hit.distance>60&&hit.distance<100);assert.equal(hit.kind,'aircraft');
assert.equal(ops.damage(f.id,250).damage,250);assert.equal(f.health,750);assert.equal(ops.damage(f.id,-1).damage,0);assert.equal(ops.damage(f.id,NaN).damage,0);
ops.update(0,new T.Vector3(100,150,150));assert(f.healthRoot.visible);assert.equal(f.bar.scale.x,7.5);

f=isolated(0,1000,0,new T.Vector3(0,-8,25));assert(ops.damage(f.id,1000).destroyed);assert.equal(f.state,'crashing');const roll=f.model.rotation.z;ops.update(1);assert(f.model.visible);assert(f.model.position.y<1000);assert(Math.abs(f.model.rotation.z-roll-.4)<.001,'disabled plane starts a slow barrel roll');assert.equal(ops.damage(f.id,999).damage,0);
for(let i=0;i<600&&f.state!=='gone';i++)ops.update(.05);
assert.equal(f.state,'gone');assert(!f.model.visible);assert.equal(ops.history.filter(e=>e.id===f.id&&e.event==='explosion').length,1);assert(!ops.history.some(e=>e.id===f.id&&e.event==='splash'));assert(ops.effects.some(e=>e.root.visible&&e.kind==='ground'&&e.core.material.color.getHexString()==='ff6332'));
for(let i=0;i<90;i++)ops.update(.1);assert(ops.effects.every(e=>!e.root.visible));assert(!f.model.visible,'the airplane is gone after the ground effect');

f=isolated(5000,250,1000,new T.Vector3(25,-12,0));ops.damage(f.id,1000);for(let i=0;i<600&&f.state!=='gone';i++)ops.update(.05);
const splash=ops.history.find(e=>e.id===f.id&&e.event==='splash');assert(splash);assert.equal(splash.point[1],layout.seaLevel);assert(!f.model.visible);assert(ops.effects.some(e=>e.root.visible&&e.kind==='water'&&e.core.material.color.getHexString()==='63c5ed'));for(let i=0;i<80;i++)ops.update(.1);assert(ops.effects.every(e=>!e.root.visible),'blue splash and expanding rings settle completely');assert(!ops.raycast(new T.Vector3(5000,10,1000),new T.Vector3(0,-1,0),100));

for(const x of [5000,2390,8240]){
 f=isolated(x,layout.bridgeHeight(x)+2,190,new T.Vector3(0,-12,0));ops.damage(f.id,1000);
 for(let i=0;i<100&&f.state==='crashing';i++)ops.update(.025);
 assert.equal(f.state,'bridge-fall','bridge impact starts a distinct tumbling stage');assert(f.model.visible);assert(layout.isWater(f.bridgeEnd.x,f.bridgeEnd.z),'even either shore end chooses real open water');assert(!ops.history.some(e=>e.id===f.id&&e.event==='explosion'));
 for(let i=0;i<350&&f.state!=='gone';i++)ops.update(.025);assert(!f.model.visible);assert.equal(ops.history.filter(e=>e.id===f.id&&e.event==='bridge-impact').length,1);assert.equal(ops.history.filter(e=>e.id===f.id&&e.event==='splash').length,1);assert(!ops.history.some(e=>e.id===f.id&&e.event==='explosion'));
}
for(let i=0;i<80;i++)ops.update(.1);assert.equal(ops.root.children.length,rootCount,'reused impact and smoke pools do not accumulate objects');assert(ops.smoke.every(p=>!p.mesh.visible));
ops.reset();assert(ops.flights.every(f=>f.health===1000&&f.model.visible));assert.equal(ops.runwayOwner,null);assert(ops.effects.every(e=>!e.root.visible));
const gate=ops.flights[0].model.position.clone();assert(ops.resolve(gate,1));assert(!ops.resolve(new T.Vector3(2100,0,948),1),'vacant gate is physically clear');
console.log('PASS: three complete takeoff/1,000 m cruise/landing cycles, runway exclusion, actual mesh laser hits, 1,000 HP, slow rolling falls, ground explosion, water cleanup, bridge tumbling at both shore ends and bounded reusable effects.');
