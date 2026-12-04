import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createWorldLayout} from '../dist/world-layout.js';
import {createRailTraffic} from '../dist/rail-traffic.js';
import {createRoadConvoy} from '../dist/road-convoy.js';
import {createClassicRig} from '../dist/g1-rigs.js';
import {CLASSIC_BY_ID} from '../dist/g1-catalog.js';

const layout=createWorldLayout(T),course=layout.railway,scene=new T.Scene(),rail=createRailTraffic(T,{root:scene,layout,windowMats:[0,1,2].map(()=>new T.MeshStandardMaterial({color:'#608999'}))});
const astro=createClassicRig(T,CLASSIC_BY_ID.astrotrain);astro.snap(1);
const trainWheels=astro.parts.filter(p=>p.g1&&p.wheel&&p.wheelMode===1);assert.equal(trainWheels.length,12);
for(const p of trainWheels)assert(Math.abs(Math.abs(p.poses[1].p.x*astro.group.scale.x)-course.spec.gauge/2)<1e-8,'track gauge matches the existing approved Astrotrain wheel axles');
assert(course.length>7500&&course.length<9000,'railway is a continuous mainland loop');
const roads=createRoadConvoy(T,layout);
for(const [x,z]of [[2320,775],[1100,1000]]){const path=roads.path(new T.Vector3(1320,0,-190),new T.Vector3(x,0,z));assert(path.length>70);assert(path.at(-1).distanceTo(new T.Vector3(x,0,z))<.1);for(const p of path)assert(layout.cityStreet(p.x,p.z)||layout.isRoad(p.x,p.z,1),'both transport hubs join the real convoy road graph');}
const a=course.at(0),b=course.at(course.length-.001);assert(a.position.distanceTo(b.position)<.01);assert(a.tangent.dot(b.tangent)>.999);
for(let s=0;s<course.length;s+=12)for(const lane of [0,1]){const p=course.at(s,lane);assert(!layout.isWater(p.position.x,p.position.z));assert(Math.hypot(p.position.x,p.position.z)>755,'rails stay outside the mountain band');assert(course.near(p.position.x,p.position.z));}
const root=new T.Group();root.position.set(layout.station.bay.x,0,layout.station.bay.z);
assert(!rail.board('optimus',root));root.position.y=80;assert(!rail.board('astrotrain',root),'airborne transformations do not teleport to the station');root.position.set(0,0,0);assert(!rail.board('astrotrain',root));
root.position.set(layout.station.bay.x,0,layout.station.bay.z);assert(rail.board('astrotrain',root));assert(rail.attached('astrotrain'));
const start=rail.stateFor('astrotrain').s;
let travel=0,prev=root.position.clone(),turn=0;
for(let frame=0;frame<1700;frame++){
 const state=rail.control('astrotrain',root,.1,{throttle:1,boost:true});assert(state.speed<=64);travel+=root.position.distanceTo(prev);prev.copy(root.position);turn=Math.max(turn,Math.abs(Math.cos(state.yaw)));
 assert(root.position.distanceTo(course.at(rail.stateFor('astrotrain').s).position)<1e-8);assert(!layout.isWater(root.position.x,root.position.z));
}
assert(travel>course.length,'Astrotrain drives a complete loop and crosses the seam');assert(turn>.99,'the same drive traverses the bends');
for(let i=0;i<30;i++)rail.control('astrotrain',root,.1,{brake:true});assert.equal(rail.stateFor('astrotrain').speed,0);
const before=rail.stateFor('astrotrain').s;for(let i=0;i<30;i++)rail.control('astrotrain',root,.1,{throttle:-1});assert(rail.stateFor('astrotrain').speed<0);assert(course.wrap(before-rail.stateFor('astrotrain').s)>20);
const wheel=rail.stateFor('astrotrain').wheelAngle;assert(Math.abs(wheel)>100);
rail.control('astrotrain',root,.1,{throttle:1,enabled:false});assert.equal(rail.stateFor('astrotrain').speed,0);
root.position.set(0,0,0);assert(rail.park('astrotrain',root));assert(root.position.distanceTo(course.at(rail.stateFor('astrotrain').s).position)<1e-8);
rail.detach('astrotrain');assert(!rail.attached('astrotrain'));

assert.equal(rail.trains.length,3);assert.equal(rail.trains.reduce((n,t)=>n+t.cars.length,0),10);
for(let i=0;i<5200;i++){
 rail.update(.1);
 for(const train of rail.trains){assert(Number.isFinite(train.s)&&train.speed>=0&&train.speed<=train.cruise+.001);for(const [j,car]of train.cars.entries())assert(car.model.position.distanceTo(course.at(train.s+j*15,1).position)<1e-8);}
}
assert(rail.trains.every(t=>t.travel>course.length),'all civilian services complete a loop');assert(rail.trains.every(t=>t.stops>=1),'passenger and freight services stop and leave the station');assert(rail.trains.every(t=>t.cars[0].wheels.some(w=>Math.abs(w.rotation.x)>1)));
for(const train of rail.trains)for(const other of rail.trains)if(train!==other){const ahead=course.wrap(train.s-other.s);assert(ahead>other.length+10,'civilian services maintain a gap');}
const train=rail.trains[0],blocker={position:course.at(train.s-90,1).position,radius:3};train.speed=20;const startHead=train.cars[0].model.position.clone();
for(let i=0;i<100;i++)rail.update(.1,[blocker]);assert.equal(train.speed,0,'train yields to an occupied crossing');assert(train.cars[0].model.position.distanceTo(blocker.position)>10);
for(let i=0;i<100;i++)rail.update(.1);assert(train.speed>0,'train resumes when the crossing is clear');
const collision=train.cars[0].model.position.clone();assert(rail.resolve(collision,1));assert(collision.distanceTo(train.cars[0].model.position)>2);
const fly=train.cars[0].model.position.clone().add(new T.Vector3(0,30,0));assert(!rail.resolve(fly,1),'aircraft can fly above civilian trains');
rail.reset();assert.equal(rail.attachments.size,0);
console.log('PASS: closed dry mainland railway, bay-only Astrotrain boarding, complete rail-bound driving loop, braking/reverse, three moving NPC services with station dwell/departure, safe spacing, crossing yielding and train collision.');
