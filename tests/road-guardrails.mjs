import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createWorldLayout,createObstacleIndex} from '../dist/world-layout.js';
import {createRoadGuardrails} from '../dist/road-guardrails.js';

const scene=new T.Scene(),layout=createWorldLayout(T),colliders=[],laserSurfaces=[],rails=createRoadGuardrails(T,{root:scene,layout,colliders,laserSurfaces}),index=createObstacleIndex(colliders);
const mainlandRails=rails.segments.filter(r=>['east-road','west-road','forest-trail'].includes(r.route));
assert.ok(mainlandRails.length>50&&mainlandRails.length<500,'original mainland hazard protection keeps its detail budget');
assert.ok(rails.segments.length>mainlandRails.length&&rails.segments.length<1500,'island hazard protection scales to the expanded road network with bounded detail');
assert.equal(colliders.length,rails.segments.length);assert.equal(laserSurfaces.length,rails.segments.length);
assert.ok(rails.segments.some(r=>r.route==='forest-trail'));assert.ok(rails.segments.some(r=>r.route==='east-road'));assert.ok(rails.segments.some(r=>r.route==='west-road'));
assert.ok(rails.segments.some(r=>r.reason==='outer bend'));assert.ok(rails.segments.some(r=>r.reason==='tunnel approach'));assert.ok(rails.segments.some(r=>r.reason==='exposed shoulder'));
for(const route of layout.routes){
  for(const p of route.samples){const q=p.clone();assert.equal(index.resolve(q,1.8),false,'every driving centerline stays open');}
  for(const r of rails.segments.filter(r=>r.route===route.id)){
    assert.ok(r.group.userData.clearable&&r.group.userData.roadGuardrail);assert.equal(r.collider.object,r.group);assert.equal(r.collider.kind,'guardrail');assert.ok(Math.abs(r.start.y-layout.height(r.start.x,r.start.z))<1e-7);assert.ok(Math.abs(r.end.y-layout.height(r.end.x,r.end.z))<1e-7);
    for(const p of [r.start,r.end]){
      assert.ok(!layout.tunnels.some(t=>p.x>=t.start&&p.x<=t.end&&Math.abs(p.z)<t.width/2),'tunnel bores have no added barriers');
      assert.ok(p.distanceTo(route.samples[0])>30&&p.distanceTo(route.samples.at(-1))>30,'junction approaches stay open');
    }
    assert.equal(r.group.children.filter(m=>m.name==='Corrugated steel guardrail beam').length,2);assert.equal(r.group.children.filter(m=>m.name==='Anchored steel guardrail post').length,2);assert.ok(r.group.children.every(m=>m.userData.laserSurface==='metal'));
  }
}
for(const r of rails.segments){const p=new T.Vector3(r.collider.x,layout.height(r.collider.x,r.collider.z),r.collider.z);assert.equal(index.resolve(p,1),true,'guardrail collisions are solid');}
scene.traverse(o=>{for(const value of [...o.position,...o.quaternion,...o.scale,...o.matrixWorld.elements])assert.ok(Number.isFinite(value));});
console.log('PASS: '+rails.segments.length+' metal guardrail sections protect bends, exposed shoulders and portal approaches; road centerlines, junctions and bores remain open.');
