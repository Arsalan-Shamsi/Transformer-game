import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createWorldLayout,createObstacleIndex} from '../dist/world-layout.js';
import {createRoadConvoy} from '../dist/road-convoy.js';
import {createShoppingDistrict} from '../dist/shopping-district.js';
import {createCityLife} from '../dist/city-life.js';

const layout=createWorldLayout(T),scene=new T.Scene(),colliders=[],laserSurfaces=[],lamps=[],signals=[],windowMats=[0,1,2].map(()=>new T.MeshStandardMaterial({color:'#668d98'}));
const shopping=createShoppingDistrict(T,{root:scene,layout,colliders,laserSurfaces,lamps,signals,windowMats,sign(parent,text,w,h,at){const mesh=new T.Mesh(new T.PlaneGeometry(w,h),windowMats[0]);mesh.position.fromArray(at);mesh.userData.label=text;parent.add(mesh);return mesh;}});
const area=b=>(b.maxX-b.minX)*(b.maxZ-b.minZ);
assert(area(layout.shopping.bounds)>area(layout.neighborhood.bounds));
assert(area(layout.shopping.bounds)<area(layout.city),'district is larger than Willowbrook and smaller than Eastgate');
assert.equal(layout.regionAt(1510,-945),'EASTGATE SHOPPING DISTRICT');
assert.equal(layout.regionAt(1510,900),'WILLOWBROOK NEIGHBORHOOD');
assert.equal(shopping.malls.length,3);assert.equal(shopping.groceries.length,3);assert.equal(shopping.parkingLots.length,6);assert(shopping.parkedCars.length>25);
assert(shopping.malls.every(b=>b.width>280&&b.height>=20));assert(lamps.length>35);assert.equal(signals.length,24);
const index=createObstacleIndex(colliders),routes=layout.routes.filter(r=>r.id.startsWith('shopping-'));
assert.equal(routes.length,5);
for(const route of routes)for(const p of route.samples){assert(!layout.isWater(p.x,p.z));assert.equal(layout.height(p.x,p.z),0);assert(layout.isRoad(p.x,p.z));assert(!index.resolve(p.clone(),3),'new road centerlines are physically clear');}
for(const b of shopping.buildings){assert(index.resolve(new T.Vector3(b.x,0,b.z),1),b.name+' has solid walls');assert(laserSurfaces.some(m=>m.name===b.name+' walls'));}
for(const lot of shopping.parkingLots)for(let z=Math.min(lot.z,layout.shopping.aisle);z<=Math.max(lot.z,layout.shopping.aisle);z+=2)assert(!index.resolve(new T.Vector3(lot.x,0,z),3),'open parking driveways lead to Centre Drive');
const roads=createRoadConvoy(T,layout);
for(const goal of [[940,-1180],[2080,-945],[1510,-945]]){
 const route=roads.path(new T.Vector3(1320,0,380),new T.Vector3(goal[0],0,goal[1]));
 assert(route.length>70);assert(route.at(-1).distanceTo(new T.Vector3(goal[0],0,goal[1]))<.1);
 for(const p of route)assert(layout.cityStreet(p.x,p.z)||layout.isRoad(p.x,p.z,1),'followers can use real connected streets');
 for(let i=1;i<route.length;i++)assert(route[i].distanceTo(route[i-1])<16,'no road-path jumps through blocks');
}
const life=createCityLife(T,{root:scene,layout,random:()=>.47,signals,headlights:windowMats[0],tailLights:windowMats[1],shopping});
const people=life.people.filter(p=>p.role==='shopper'),cars=life.cars.filter(c=>c.role==='shopping');
assert.equal(people.length,48);assert.equal(cars.length,16);assert.equal(life.cars.filter(c=>!c.role).length,96);
const starts=people.map(p=>p.model.position.clone()),carStarts=cars.map(c=>c.model.position.clone());let swing=0;
for(let frame=0;frame<1600;frame++){
 life.update(.05,frame*.05,new T.Vector3(-2500,0,0),2);
 for(const p of people){assert(!index.resolve(p.model.position.clone(),.3),'shoppers stay clear of buildings and cars');const b=shopping.buildings.find(b=>b.id===p.route.store),front=b.z+b.facing*b.depth/2;assert(Math.abs(p.model.position.z-(front+b.facing*8))<=2.0001,'shoppers stay on raised store promenades');}
 swing=Math.max(swing,...people.flatMap(p=>p.limbs.map(l=>Math.abs(l.joint.rotation.x))));
 for(const c of cars){assert(layout.isRoad(c.model.position.x,c.model.position.z,1)||layout.cityStreet(c.model.position.x,c.model.position.z),'district traffic stays on its connected paved streets');assert(!index.resolve(c.model.position.clone(),1.3),'moving traffic avoids static buildings and parked cars');}
}
assert(people.every((p,i)=>p.model.position.distanceTo(starts[i])>8));assert(swing>.3);
assert(cars.filter((c,i)=>c.model.position.distanceTo(carStarts[i])>50).length>=12,'district traffic really travels');
assert(cars.some(c=>c.distance>200));assert(cars.some(c=>c.wheels.some(w=>Math.abs(w.quaternion.x)>.1)),'moving car wheels rotate');
scene.updateMatrixWorld(true);scene.traverse(o=>assert([...o.position,...o.quaternion,...o.scale,...o.matrixWorld.elements].every(Number.isFinite)));
console.log('PASS: district scale, three malls, three grocers, parking access, solid walls, dry connected streets, convoy routes, 48 animated shoppers and 16 moving civilian vehicles.');
