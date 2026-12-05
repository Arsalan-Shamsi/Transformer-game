import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createStartupWarmup,createGpuWarmup} from '../dist/startup-warmup.js';
import {createActorLod} from '../dist/actor-lod.js';

let time=0,work=0,ready=0,resolveJob;const progress=[];
const startup=createStartupWarmup({now:()=>time,minimumMs:3000,settleMs:0,budgetMs:8,maxJobsPerFrame:2,jobs:[
  {label:'first',run(){work++;time+=9;}},
  {label:'async shaders',run(){work++;return new Promise(resolve=>{resolveJob=resolve;});}},
  {label:'last',run(){work++;}},
],onReady:()=>ready++,onProgress:p=>progress.push(p)});
startup.step();assert.equal(work,1,'time budget yields to the next animation frame');
startup.step();assert(startup.pending);startup.step();assert.equal(work,2,'pending graphics work blocks play');
time=5000;startup.step();assert(!startup.ready,'elapsed time cannot bypass unfinished work');
resolveJob();await Promise.resolve();startup.step();assert.equal(ready,1);assert.equal(work,3);startup.step();assert.equal(ready,1);
assert(progress.every((p,i)=>!i||p.completed>=progress[i-1].completed),'progress never moves backward');
let fastTime=0;const fast=createStartupWarmup({now:()=>fastTime,jobs:[],onReady(){},minimumMs:3000,settleMs:0});fast.step();assert(!fast.ready);fastTime=3000;fast.step();assert(fast.ready);
let extendedTime=0,releaseLate;
const extended=createStartupWarmup({now:()=>extendedTime,jobs:[{label:'late upload',run:()=>new Promise(resolve=>releaseLate=resolve)}]});
extended.step();extendedTime=15000;extended.step();assert(!extended.ready);
releaseLate();await Promise.resolve();extended.step();assert(!extended.ready,'late uploads still receive a settling interval');
extendedTime=16999;extended.step();assert(!extended.ready);extendedTime=17000;extended.step();assert(extended.ready);
let minimumTime=0,lastProgress=0;
const minimum=createStartupWarmup({now:()=>minimumTime,jobs:[],onProgress:p=>lastProgress=p.progress});minimum.step();
minimumTime=11999;minimum.step();assert(!minimum.ready);assert(lastProgress<1,'loading never reports 100% before readiness');
minimumTime=12000;minimum.step();assert(minimum.ready);assert.equal(lastProgress,1);
let failure;const broken=createStartupWarmup({now:()=>0,jobs:[{run(){throw Error('shader failure');}}],onError:e=>failure=e});broken.step();assert.equal(failure.message,'shader failure');assert(!broken.ready);

const model=new T.Group(),mesh=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({color:'#a00'}));model.add(mesh);mesh.position.set(1,2,3);
const lod=createActorLod(T,model);
const bytes=lod.prepare('robot');assert(bytes>0);assert(mesh.visible);assert(!lod.proxy.visible);assert.equal(model.userData.lodDetailed,true);
lod.update(false,'robot');assert(lod.proxy.visible);assert(!mesh.visible);const hides=lod.stats.hides,bakes=lod.stats.bakes;
for(let i=0;i<1000;i++)lod.update(false,'robot');assert.equal(lod.stats.hides,hides,'unchanged distant actors never traverse their detailed meshes again');assert.equal(lod.stats.bakes,bakes);
assert.equal(lod.update(false,'cold',false),false);assert.equal(lod.stats.bakes,bakes,'spent runtime bake budget keeps the previous proxy until the next frame');
lod.restore();assert(mesh.visible);assert(!lod.proxy.visible);assert.equal(model.userData.lodDetailed,true);
for(const key of ['car','tank','jet','beast'])lod.prepare(key);assert.equal(lod.cache.size,4,'per-actor cached geometry stays bounded');assert.equal(lod.bytes,[...lod.cache.values()].reduce((n,g)=>n+Object.values(g.attributes).reduce((s,a)=>s+a.array.byteLength,0),0));
mesh.userData.g1PoseVisible=false;lod.update(false,'beast');lod.restore();assert.equal(mesh.visible,false,'native form visibility survives detail changes');

// A WebGL API spy verifies offscreen setup and cleanup; this is not a GPU FPS test.
const scene=new T.Scene(),camera=new T.PerspectiveCamera(),hidden=new T.Group();hidden.visible=false;scene.add(hidden);hidden.add(model);mesh.visible=false;
const oldTarget={name:'previous target'},calls=[];let target=oldTarget,disposeCount=0;
const renderer={shadowMap:{autoUpdate:true},getRenderTarget:()=>target,setRenderTarget:value=>{target=value;},compileAsync(root,view,targetScene){assert.equal(targetScene,scene);calls.push(['compile',root]);return Promise.resolve();},render(s,view){assert.equal(s,scene);assert(target?.isWebGLRenderTarget);calls.push(['draw',view]);if(view.position.y===25000){const holder=s.children.find(o=>o.name==='Temporary launch preparation');assert(holder);assert(holder.children.every(o=>o.visible&&!o.frustumCulled));assert.equal(renderer.shadowMap.autoUpdate,false);}}};
model.traverse(o=>{o.geometry?.addEventListener('dispose',()=>disposeCount++);o.material?.addEventListener('dispose',()=>disposeCount++);});
const cameraPosition=camera.position.clone(),cameraRotation=camera.quaternion.clone();
const gpu=createGpuWarmup(T,{renderer,scene,camera});assert(gpu.supported);await gpu.world();await gpu.actor(model,lod);gpu.view(new T.Vector3(1500,60,900),new T.Vector3(1510,8,900));
assert(camera.position.equals(cameraPosition));assert(camera.quaternion.equals(cameraRotation));assert(calls.some(([kind,view])=>kind==='draw'&&view.position.x===1500),'offscreen district view is rendered');
assert.equal(target,oldTarget);assert.equal(renderer.shadowMap.autoUpdate,true);assert(!scene.getObjectByName('Temporary launch preparation'));assert(!hidden.visible);assert(!mesh.visible);
assert.equal(disposeCount,0,'preparation never disposes shared character geometry or materials');gpu.finish();gpu.finish();assert.equal(disposeCount,0);
const fallback=createGpuWarmup(T,{renderer:{shadowMap:{}},scene,camera});assert(!fallback.supported);fallback.world();fallback.actor(model,lod);fallback.finish();
console.log('PASS: real work gates loading; frame budgets, async completion, errors, monotonic progress, bounded pose caches, unchanged distant-pose reuse, native visibility, offscreen graphics preparation and cleanup.');
