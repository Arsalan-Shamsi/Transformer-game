import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createWorldLayout, createObstacleIndex} from '../dist/world-layout.js';
import {createRoadConvoy} from '../dist/road-convoy.js';
import {createNeighborhood} from '../dist/neighborhood.js';
import {createCityLife} from '../dist/city-life.js';

const layout=createWorldLayout(T),scene=new T.Scene(),colliders=[],laserSurfaces=[],lamps=[],windowMats=[0,1,2].map(()=>new T.MeshStandardMaterial({color:'#648d99'}));
const neighborhood=createNeighborhood(T,{root:scene,layout,colliders,laserSurfaces,lamps,windowMats,sign(parent,text,w,h,at){const mesh=new T.Mesh(new T.PlaneGeometry(w,h),windowMats[0]);mesh.position.fromArray(at);mesh.userData.label=text;parent.add(mesh);return mesh;}});
const index=createObstacleIndex(colliders),road=layout.routes.find(r=>r.id===layout.neighborhood.routeId);
assert(road?.paved);assert.deepEqual(road.points[0],[1510,570]);
for(const p of road.samples){assert(!layout.isWater(p.x,p.z));assert(layout.isRoad(p.x,p.z));const q=p.clone();assert(!index.resolve(q,2),'the entire avenue stays open to vehicles and robots');}
const roads=createRoadConvoy(T,layout),route=roads.path(new T.Vector3(1320,0,380),new T.Vector3(1510,0,1110));
assert(route.length>60);assert(route.some(p=>p.z>1000));
for(const p of route)assert(layout.cityStreet(p.x,p.z)||layout.isRoad(p.x,p.z,1),'neighborhood joins the actual city road graph');
assert.equal(layout.regionAt(1510,900),'WILLOWBROOK NEIGHBORHOOD');
assert.equal(neighborhood.houses.length,10);assert.equal(neighborhood.houses.filter(h=>h.large).length,5);assert.equal(neighborhood.houses.filter(h=>!h.large).length,5);
neighborhood.root.updateMatrixWorld(true);
const mansionSize=new T.Box3().setFromObject(neighborhood.mansion).getSize(new T.Vector3());
assert(mansionSize.x>170&&mansionSize.y>20,'mansion has a distinct, larger silhouette');
assert.equal(neighborhood.mansion.getObjectByName('Whitehaven central mansion').material.color.getHexString(),'f2f0e8');
for(const h of neighborhood.houses){const inside=new T.Vector3(h.x,0,h.z);assert(index.resolve(inside,1));assert(Math.abs(inside.x-h.x)>h.width/2||Math.abs(inside.z-h.z)>h.depth/2);}
for(let t=0;t<=1;t+=.025){const p=new T.Vector3(1510+20*t,0,1110+29*t);assert(!index.resolve(p,2),'the resident is reachable from the end of the street');}
assert(lamps.length>=12);assert(neighborhood.sidewalks.length===2);
const life=createCityLife(T,{root:scene,neighborhoodRoot:neighborhood.root,layout,random:()=>.47,signals:[],headlights:windowMats[0],tailLights:windowMats[1]});
const walkers=life.people.filter(p=>p.role==='resident'),vendor=life.people.find(p=>p.role==='workshop');
assert.equal(walkers.length,24);assert.equal(life.people.length,225);assert(vendor&&vendor.essential);
const starts=walkers.map(p=>p.model.position.clone());
let swing=0;
for(let i=0;i<600;i++){
 life.update(.05,i*.05,new T.Vector3(-2000,0,0),2);
 swing=Math.max(swing,...walkers.flatMap(p=>p.limbs.map(l=>Math.abs(l.joint.rotation.x))));
 for(const person of walkers){const offset=Math.abs(person.model.position.x-layout.neighborhood.centerX);assert(offset>=14-1e-8&&offset<=18+1e-8,'residents walk on the sidewalks rather than the road');assert(!index.resolve(person.model.position.clone(),.3),'pedestrians stay clear of houses');}
}
assert(walkers.every((p,i)=>p.model.position.distanceTo(starts[i])>10));
assert(vendor.model.position.distanceTo(vendor.home)<.001);assert(swing>.25,'walking moves the actual arm and leg joints');
scene.updateMatrixWorld(true);scene.traverse(o=>assert([...o.position,...o.quaternion,...o.scale,...o.matrixWorld.elements].every(Number.isFinite)));
console.log('PASS: paved city connection, open avenue and resident approach, mixed solid houses, larger white mansion, street lighting, 24 animated sidewalk walkers and workshop resident.');
