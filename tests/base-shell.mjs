import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createBaseBuilding} from '../dist/base-building.js';
import {createWorldLayout,createObstacleIndex} from '../dist/world-layout.js';
import {createWorldClearance} from '../dist/world-clearance.js';
import {STOREY_HEIGHT,roadSurface} from '../dist/base-shell.js';
import {createLaserCannon} from '../dist/laser-cannon.js';

const layout={...createWorldLayout(T),height:()=>0},scene=new T.Scene(),laserSurfaces=[],colliders=[],storageMap=new Map(),storage={getItem:k=>storageMap.get(k),setItem:(k,v)=>storageMap.set(k,v)};
const grass=new T.InstancedMesh(new T.BoxGeometry(.2,.5,.2),new T.MeshStandardMaterial(),3);grass.userData.clearable=true;const matrix=new T.Matrix4();for(const [i,p]of [[0,[0,0,0]],[1,[30,0,20]],[2,[1000,0,1000]]])grass.setMatrixAt(i,new T.Matrix4().makeTranslation(...p));scene.add(grass);
const tree=new T.Group();tree.userData.clearable=true;tree.userData.clearRadius=6;tree.position.set(20,0,20);tree.add(new T.Mesh(new T.BoxGeometry(2,12,2),new T.MeshStandardMaterial()));scene.add(tree);laserSurfaces.push(tree);const treeCollider={x:20,z:20,radius:2,height:12,kind:'tree',object:tree};colliders.push(treeCollider);
const terrain=new T.PlaneGeometry(300,300,24,24);terrain.rotateX(-Math.PI/2);const originalTerrain=terrain.attributes.position.array.slice(),clearance=createWorldClearance(T,{scene,colliders,laserSurfaces,terrainGeometry:terrain}),obstacles=createObstacleIndex(colliders);
let hidden=false;const b=createBaseBuilding(T,{scene,layout,laserSurfaces,storage,adapter:{clearPlot:p=>clearance.apply(p),hideActors:()=>{hidden=true;return()=>hidden=false;},playerPosition:()=>new T.Vector3()}});
assert.ok(b.begin());assert.ok(b.verify());assert.equal(b.stage,'place');assert.equal(b.credits,999999000);assert.equal(b.committedCredits,1000000000);assert.ok(hidden);assert.equal(b.floors,1);assert.equal(b.nextFloorCost,25000);
assert.equal(tree.visible,false);assert.ok(treeCollider.cleared);assert.equal(obstacles.resolve(new T.Vector3(20,0,20),1),false,'cleared tree trunks stop colliding');assert.ok(!laserSurfaces.includes(tree),'cleared trees stop intercepting lasers');grass.getMatrixAt(0,matrix);assert.equal(matrix.elements[0],0);grass.getMatrixAt(2,matrix);assert.equal(matrix.elements[0],1,'vegetation outside the base stays intact');
const walls=b.draft.filter(r=>r.auto&&r.type==='wall');assert.ok(walls.length>=30);assert.ok(walls.every(r=>r.health===5000));
for(const r of walls){const box=new T.Box3().setFromObject(b.draftModels.get(r.id).group);assert.ok(box.min.x>=b.bounds.minX-.0001&&box.max.x<=b.bounds.maxX+.0001&&box.min.z>=b.bounds.minZ-.0001&&box.max.z<=b.bounds.maxZ+.0001,'physical perimeter meshes sit inside the exact boundary');}
const road=b.plan.road,last=road.points.at(-1);assert.ok(layout.isRoad(last.x,last.z,.2)||layout.cityStreet(last.x,last.z),'the driveway meets an existing road');assert.equal(roadSurface(b.plan,road.points[0].x,road.points[0].z),b.plan.y);
const roadMesh=b.draftRoot.children.find(o=>o.name==='Base access road').children[0],normal=roadMesh.geometry.attributes.normal;for(let i=0;i<normal.count;i++)assert.ok(normal.getY(i)>.5,'the access road is an upward-facing solid surface');
assert.ok(b.addFloor());assert.equal(b.floors,2);assert.equal(b.credits,999974000);assert.equal(b.nextFloorCost,50000);assert.ok(b.draft.some(r=>r.type==='stairs'));assert.equal(b.draft.filter(r=>r.type==='floor').length,2);
assert.ok(b.addFloor());assert.equal(b.floors,3);assert.equal(b.credits,999924000);assert.equal(b.nextFloorCost,100000);assert.ok(b.undo());assert.equal(b.floors,2);assert.equal(b.credits,999974000);assert.equal(b.nextFloorCost,50000);
assert.ok(b.verify());assert.equal(hidden,false);assert.equal(b.records.filter(r=>r.type==='floor').length,2);

// Both physical door geometry and collision admit Omega Supreme as well as vehicles.
const gate=b.records.find(r=>r.id==='shell-entrance'),g=b.plan.gate;b.updateDoors(2,[{position:new T.Vector3(g.x,g.y??b.plan.y,g.z),faction:'autobot'}],'autobot');assert.equal(gate.open,1);const atGate=new T.Vector3(g.x,b.plan.y,g.z);assert.equal(b.resolve(atGate,6,35.4),false,'the hangar admits Omega Supreme in robot mode');
scene.updateMatrixWorld(true);for(const height of [3,35.4]){const origin=new T.Vector3(g.x+g.nx*10,b.plan.y+height,g.z+g.nz*10),ray=new T.Raycaster(origin,new T.Vector3(-g.nx,0,-g.nz),0,20);assert.equal(ray.intersectObject(b.models.get(gate.id).group,true).length,0,'an open hangar has a real clear opening');}
b.updateDoors(2,[{position:new T.Vector3(g.x,b.plan.y,g.z),faction:'decepticon'}],'autobot');assert.equal(gate.open,1,'an occupied doorway stays open safely');b.updateDoors(2,[],'autobot');assert.equal(gate.open,0);

// Walk every step, both flights, the landing and the exit using actual support and collision.
const s=b.plan.stairs,p=new T.Vector3(s.minX+s.flightWidth/2,b.plan.y,s.minZ+3),steps=[];
function move(x,z){p.x=x;p.z=z;const support=b.surfaceAt(x,z,p.y+.65);p.y=support.y;b.resolve(p,.8,6.5);steps.push(p.clone());assert.ok(Math.abs(p.x-x)<.01&&Math.abs(p.z-z)<.01,'solid stair risers do not block normal climbing');}
for(let z=s.minZ+3;z<s.minZ+60.6;z+=.23)move(s.minX+s.flightWidth/2,z);
assert.ok(Math.abs(p.y-b.plan.y-STOREY_HEIGHT/2)<.01);
for(let x=p.x;x<s.minX+s.width-s.flightWidth/2;x+=.23)move(x,s.minZ+60.6);move(s.minX+s.width-s.flightWidth/2,s.minZ+60.6);
for(let z=s.minZ+60.6;z>s.minZ+1;z-=.23)move(s.minX+s.width-s.flightWidth/2,z);move(p.x,s.minZ-2);assert.ok(Math.abs(p.y-b.plan.y-STOREY_HEIGHT)<.01,'stairs reach the second floor without teleporting');
for(const step of steps.reverse()){const support=b.surfaceAt(step.x,step.z,p.y+.65);p.set(step.x,support.y,step.z);b.resolve(p,.8,6.5);}assert.ok(Math.abs(p.y-b.plan.y)<.01,'the same stairwell is usable downward');
const holeRay=new T.Raycaster(new T.Vector3(s.minX+4,b.plan.y+STOREY_HEIGHT+3,s.minZ+30),new T.Vector3(0,-1,0),0,100),floorModel=b.models.get('shell-floor-1').group;assert.equal(holeRay.intersectObject(floorModel,true).length,0,'the actual upper slab has an open stairwell');
const slabRay=new T.Raycaster(new T.Vector3(0,b.plan.y+STOREY_HEIGHT+3,0),new T.Vector3(0,-1,0),0,10);assert.ok(slabRay.intersectObject(floorModel,true).length>0,'the rest of the upper metal slab is solid');
const laser=createLaserCannon(T,{scene,surfaces:laserSurfaces,terrainHeight:(x,z)=>b.groundHeight(x,z)}),floorHit=laser.aim(new T.Vector3(0,b.plan.y+10,0),new T.Vector3(0,-1,0));assert.equal(floorHit.object?.userData.baseStructureId,'shell-floor-0','the metal slab intercepts real laser rays before cleared terrain');
const outside=new T.Vector3(0,b.plan.y,b.bounds.maxZ+8);b.resolve(outside,1,6.5);outside.z=b.bounds.maxZ-8;assert.ok(b.resolve(outside,1,6.5));assert.ok(outside.z>b.bounds.maxZ,'a fast ground vehicle cannot tunnel through the perimeter');
const wall=walls.find(r=>r.x<0);b.damage(wall.id,1200);const before=b.credits;b.begin();b.verify();assert.equal(b.credits,before,'re-verifying the same footprint is free');assert.equal(b.draft.find(r=>r.id===wall.id).health,3800);b.cancel();
const loaded=createBaseBuilding(T,{scene:new T.Scene(),layout,storage});assert.equal(loaded.floors,2);assert.equal(loaded.credits,b.credits);assert.equal(loaded.records.find(r=>r.id===wall.id).health,3800);assert.equal(loaded.nextFloorCost,50000);assert.equal(JSON.parse(storageMap.get('transformers-base-v1')).version,4);
const poorData={...JSON.parse(storageMap.get('transformers-base-v1')),credits:49999},poor=createBaseBuilding(T,{scene:new T.Scene(),layout,storage:{getItem:()=>JSON.stringify(poorData),setItem(){}}});poor.begin();poor.verify();const beforePoor=poor.draft.length;assert.equal(poor.addFloor(),false);assert.equal(poor.floors,2);assert.equal(poor.credits,49999);assert.equal(poor.draft.length,beforePoor,'an unaffordable floor creates no partial structure');poor.cancel();

// Cancel restores a previously untouched landscape and all draft spending.
const freshScene=new T.Scene(),freshTree=new T.Group();freshTree.position.set(0,0,0);freshTree.userData.clearable=true;freshScene.add(freshTree);const freshClear=createWorldClearance(T,{scene:freshScene,colliders:[],laserSurfaces:[],terrainGeometry:terrain}),fresh=createBaseBuilding(T,{scene:freshScene,layout,adapter:{clearPlot:p=>freshClear.apply(p)}});fresh.begin();fresh.verify();fresh.addFloor();assert.equal(freshTree.visible,false);fresh.cancel();assert.equal(freshTree.visible,true);assert.equal(fresh.credits,1000000000);assert.equal(fresh.records.length,0);
clearance.apply(null);assert.equal(tree.visible,true);assert.equal(treeCollider.cleared,false);assert.deepEqual(terrain.attributes.position.array,originalTerrain);grass.getMatrixAt(0,matrix);assert.equal(matrix.elements[0],1);
console.log('PASS: 1,000 EC automatic clearing, exact solid enclosure and floor, 5,000 HP walls, large physical hangar, connected driveway, doubling floor costs, real stair ascent/descent and openings, fast collision, undo/cancel, damage and persistent multi-storey saves.');
