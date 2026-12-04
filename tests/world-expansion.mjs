import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {frames,key,getScene,getElement as el} from './startup.mjs';

const scene=getScene(),world=scene.userData.expandedWorld,layout=scene.userData.layout,cycle=scene.userData.dayNight,player=scene.children.find(o=>o.name==='Player'),camera=scene.userData.testCamera;
assert.ok(layout.bounds.maxX-layout.bounds.minX>5000,'region spans over five kilometres');
assert.equal(layout.regionAt(0,0),'GRASSLAND CLEARING');assert.equal(layout.regionAt(600,0),'EASTGATE TUNNEL');assert.equal(layout.regionAt(-600,0),'NORTHWOOD TUNNEL');assert.equal(layout.regionAt(1500,0),'EASTGATE CITY');assert.equal(layout.regionAt(-1400,0),'NORTHWOOD FOREST');
assert.equal(world.forestTrees.length,6200);assert.ok(world.forestTrees.every(t=>t.height>=28&&t.height<=72),'forest trees are much taller than grassland trees');
assert.ok(world.buildings.length>=120&&world.labels.some(l=>l.userData.label==='CITY HOSPITAL'),'detailed city includes storefronts and civic buildings');
assert.equal(world.life.cars.filter(c=>!c.role).length,96);assert.equal(world.life.people.filter(p=>!p.role).length,200);assert.equal(world.life.people.length,313);assert.equal(world.signals.length,220);
assert.ok(world.lamps.length>250,'street and tunnel lights exist');
for(const route of layout.routes)for(const p of route.samples){const q=p.clone();assert.ok(layout.isRoad(p.x,p.z));assert.equal(world.resolve(q,1),false,route.name+' has a continuous open driving centerline');}
for(const tree of world.forestTrees){const road=layout.distanceToRoad(tree.x,tree.z);assert.ok(road.distance>road.width/2+10,'forest trunks leave the trail open');}
for(const building of world.buildings)for(const x of [building.x-building.width/2,building.x+building.width/2])for(const z of [building.z-building.depth/2,building.z+building.depth/2])assert.equal(layout.cityStreet(x,z),false,'buildings leave streets clear');
for(const road of world.roadMeshes){const normal=road.geometry.attributes.normal;for(let i=0;i<normal.count;i+=23)assert.ok(normal.getY(i)>.85,'road faces upward and follows its terrain');}
scene.updateMatrixWorld(true);
for(const tunnel of layout.tunnels){
  const side=tunnel.id==='east'?1:-1,origin=new T.Vector3(side*400,8,0),ray=new T.Raycaster(origin,new T.Vector3(side,0,0),0,360);
  assert.equal(ray.intersectObjects(world.groups.Tunnels.children,true).length,0,'actual tunnel mesh has a drivable open bore');
  const roof=new T.Raycaster(new T.Vector3((tunnel.start+tunnel.end)/2,8,0),new T.Vector3(0,1,0),0,130);assert.ok(roof.intersectObjects(world.groups.Tunnels.children,true).length>0,'tunnel has a real roof');
}
const wall=new T.Vector3(0,0,530);assert.equal(world.resolve(wall,2),true);assert.ok(wall.z<420,'mountain band funnels ground travel through the portals');
const b=world.buildings[0],inside=new T.Vector3(b.x,0,b.z);assert.equal(world.resolve(inside,1),true);assert.ok(Math.abs(inside.x-b.x)>b.width/2||Math.abs(inside.z-b.z)>b.depth/2,'buildings are solid');
for(const car of world.life.cars)assert.ok((layout.cityStreet(car.model.position.x,car.model.position.z)||layout.isRoad(car.model.position.x,car.model.position.z)),'traffic starts on the road network');
const starts=world.life.cars.map(c=>c.model.position.clone()),personStarts=world.life.people.map(p=>p.model.position.clone());
for(let i=0;i<2280;i++)world.life.update(1/30,i/30,new T.Vector3(-2500,0,1300),4);
assert.ok(world.life.cars.filter((c,i)=>c.model.position.distanceTo(starts[i])>15).length>70,'civilian traffic moves through the city');
assert.ok(world.life.people.filter((p,i)=>p.model.position.distanceTo(personStarts[i])>2).length>180,'pedestrians walk sidewalks and crossings');
for(const car of world.life.cars)assert.ok((layout.cityStreet(car.model.position.x,car.model.position.z)||layout.isRoad(car.model.position.x,car.model.position.z)),'turning traffic stays on the paved streets');
assert.equal(world.life.signalState(0).ew,'green');assert.equal(world.life.signalState(43).ns,'green');
for(let t=0;t<76;t++)assert.ok(!(world.life.signalState(t).ew==='green'&&world.life.signalState(t).ns==='green'),'cross traffic never has simultaneous green');
const crossing=world.life.people.find(p=>p.route.crossing);crossing.segment=0;crossing.t=0;world.life.update(1/30,43,new T.Vector3(-2500,0,1300),4);assert.equal(crossing.waiting,true,'pedestrians wait for crossing traffic');world.life.update(1/30,1,new T.Vector3(-2500,0,1300),4);assert.equal(crossing.waiting,false);
const car=world.life.cars[0],direction=car.route.curve.getTangentAt(car.u),near=car.model.position.clone().addScaledVector(direction,12);car.speed=10;for(let i=0;i<40;i++)world.life.update(1/30,1,near,16);assert.ok(car.speed<1,'civilian drivers brake for nearby Transformers');
car.speed=10;const buddy=car.model.position.clone().addScaledVector(car.route.curve.getTangentAt(car.u),12);for(let i=0;i<40;i++)world.life.update(1/30,1,new T.Vector3(-2500,0,1300),4,[{position:buddy,radius:16}]);assert.ok(car.speed<1,'civilian drivers also yield to squad followers');
console.log('PASS: connected roads, physical tunnel bores, 6,200 tall forest trees, detailed solid city blocks, 96 city traffic vehicles plus 16 shopping vehicles, 200 city pedestrians plus 25 neighborhood civilians and 48 shoppers plus 40 transport passengers, traffic lights and crossings.');

const frameActorCount=()=>scene.children.filter(o=>(o.name==='Companion'||o.name.startsWith('Formation'))&&o.visible).length;
assert.equal(frameActorCount(),105,'full Autobot faction is deployed');assert.ok(scene.getObjectByName('Prowl'),'the complete roster is loaded at startup');
for(const [x,z,region]of [[350,15,'GRASSLAND CLEARING'],[580,0,'EASTGATE TUNNEL'],[940,0,'EASTGATE CITY'],[-580,0,'NORTHWOOD TUNNEL'],[-1090,145,'NORTHWOOD FOREST']]){
  player.position.set(x,layout.height(x,z),z);frames(4);assert.ok(Math.abs(player.position.x-x)<.1,'player can leave the old clearing boundary');assert.equal(el('world-location').textContent,region);
}
const midnight=cycle.update(((21-cycle.hours+24)%24)/24*cycle.duration,{player,camera,region:'EASTGATE CITY'});world.update(.1,20,player.position,4,midnight.night);
assert.ok(midnight.night>.95&&cycle.objects.stars.visible&&cycle.objects.moon.visible,'night has moon and stars');assert.ok(world.root.children.some(o=>o.isPointLight&&o.intensity>0),'night activates nearby street/tunnel lights');
const dawn=cycle.update(12/24*cycle.duration,{player,camera,region:'GRASSLAND CLEARING'});assert.ok(dawn.daylight>.95&&!cycle.objects.stars.visible,'daylight returns continuously');assert.equal(cycle.duration,480);
const hour=cycle.hours;cycle.update(cycle.duration,{player,camera});assert.ok(Math.abs(cycle.hours-hour)<1e-6,'day/night clock loops');
key('Home');key('Home',false);frames(4);assert.ok(player.position.length()<2,'Home still returns to the starting clearing');
console.log('PASS: world travel beyond old bounds, region/map HUD, complete Transformer loading, civilian yielding, night lighting, stars, and the repeating eight-minute day/night cycle.');
