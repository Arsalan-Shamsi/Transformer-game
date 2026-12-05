import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {freezeWorldMatrices,createFramePacing} from '../dist/render-performance.js';
import {createActorLod} from '../dist/actor-lod.js';

const scene=new T.Scene(),world=new T.Group(),building=new T.Group(),car=new T.Group();scene.add(world);world.add(building,car);
const wall=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());wall.position.set(10,2,3);building.add(wall);
const tire=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());car.add(tire);
let staticUpdates=0,dynamicUpdates=0;const oldStatic=wall.updateMatrixWorld,oldDynamic=car.updateMatrixWorld;
wall.updateMatrixWorld=function(...args){staticUpdates++;return oldStatic.apply(this,args);};car.updateMatrixWorld=function(...args){dynamicUpdates++;return oldDynamic.apply(this,args);};
const freeze=freezeWorldMatrices(world,[car]);staticUpdates=0;dynamicUpdates=0;
for(let i=0;i<60;i++){car.position.x=i;scene.updateMatrixWorld(true);}
assert.equal(staticUpdates,0,'unchanged buildings do not recompute descendant matrices');assert.equal(dynamicUpdates,60);
assert.equal(tire.getWorldPosition(new T.Vector3()).x,59,'dynamic descendants still move');assert.deepEqual(wall.getWorldPosition(new T.Vector3()).toArray(),[10,2,3]);
freeze.restore();wall.position.x=20;scene.updateMatrixWorld(true);assert.equal(wall.getWorldPosition(new T.Vector3()).x,20);

const actorRoot=new T.Group(),model=new T.Group(),part=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());actorRoot.add(model);model.add(part);scene.add(actorRoot);
const lod=createActorLod(T,model);lod.prepare('0');lod.update(false,'0');let detailVisits=0;const original=part.updateMatrixWorld;part.updateMatrixWorld=function(...args){detailVisits++;return original.apply(this,args);};
actorRoot.position.set(100,5,3);scene.updateMatrixWorld(true);assert.equal(detailVisits,0,'proxy rendering bypasses hidden detail transforms');assert.equal(lod.proxy.getWorldPosition(new T.Vector3()).x,100);
part.position.x=4;assert.equal(part.getWorldPosition(new T.Vector3()).x,104,'explicit hidden sockets remain queryable');
lod.restore();scene.updateMatrixWorld(true);assert(detailVisits>0);assert(part.visible);assert.equal(part.getWorldPosition(new T.Vector3()).x,104);

const ratios=[],pacing=createFramePacing({renderer:{setPixelRatio:value=>ratios.push(value)},devicePixelRatio:2});
assert.equal(pacing.pixelRatio,1.7,'original high-DPI cap is restored');
for(let i=0;i<3000;i++)pacing.sample(i%2?.08:1/60);
assert.deepEqual(ratios,[1.7],'sustained slow frames must never reduce resolution');
assert.equal(pacing.detailNear,115);assert.equal(pacing.detailFar,115);assert(pacing.qualityLocked);
const single=createFramePacing({renderer:{setPixelRatio(){}},devicePixelRatio:1});assert.equal(single.pixelRatio,1);
console.log('PASS: static scenery work is skipped, traffic and hidden socket queries stay correct, detailed poses restore, and original resolution/detail remain fixed under load.');
