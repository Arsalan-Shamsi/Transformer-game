import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createSceneryBatches} from '../dist/scenery-batches.js';

const scene=new T.Scene(),world=new T.Group(),building=new T.Group(),traffic=new T.Group();scene.add(world);world.add(building,traffic);building.position.set(12,3,-8);building.rotation.y=.45;
const geometry=new T.BoxGeometry(2,3,4),material=new T.MeshStandardMaterial({color:'#c53128',metalness:.67,roughness:.23,emissive:'#173567',emissiveIntensity:.8}),originals=[];
for(let i=0;i<8;i++){const mesh=new T.Mesh(geometry,material);mesh.name='Original wall '+i;mesh.position.set((i<4?0:500)+i*4,2,i*2);mesh.rotation.y=i*.15;mesh.scale.set(1+i*.1,.8,1.2);mesh.castShadow=mesh.receiveShadow=true;building.add(mesh);originals.push(mesh);}
const moving=new T.Mesh(geometry,material);traffic.add(moving);
const clearable=new T.Group();clearable.userData.clearable=true;world.add(clearable);for(let i=0;i<5;i++)clearable.add(new T.Mesh(geometry,material));
const glassMaterial=new T.MeshStandardMaterial({color:'#aaccee',transparent:true,opacity:.4});for(let i=0;i<5;i++)building.add(new T.Mesh(geometry,glassMaterial));
const signal=new T.Mesh(geometry,material);building.add(signal);
const batches=createSceneryBatches(T,{root:world,dynamicRoots:[traffic,signal]});
assert.equal(batches.stats.sources,8);assert.equal(batches.stats.batches,2);assert.equal(batches.stats.savedDraws,6,'spatially separate repeated walls collapse to fewer draws');
assert(originals.every(o=>o.visible&&o.parent===building));
const drawMatrix=new T.Matrix4(),a=new T.Vector3(),b=new T.Vector3(),normal=new T.Vector3(.2,.7,.4).normalize(),normalA=new T.Vector3(),normalB=new T.Vector3();
let draws=0;
const renderer={render(){draws++;assert(moving.visible&&signal.visible);for(const plan of batches.plans){assert.equal(plan.mesh.material,material,'batch reuses the original shader material, not baked colors');assert.equal(plan.mesh.geometry,geometry);assert(plan.mesh.castShadow&&plan.mesh.receiveShadow);assert(plan.objects.every(o=>!o.visible));let at=0;for(let i=0;i<plan.objects.length;i++){if(!plan.visible[i])continue;plan.mesh.getMatrixAt(at++,drawMatrix);drawMatrix.premultiply(plan.mesh.matrixWorld);const source=plan.objects[i];a.set(.6,.3,-.2).applyMatrix4(source.matrixWorld);b.set(.6,.3,-.2).applyMatrix4(drawMatrix);assert(a.distanceTo(b)<.0001,'each vertex retains its world transform');normalA.copy(normal).applyNormalMatrix(new T.Matrix3().getNormalMatrix(source.matrixWorld));normalB.copy(normal).applyNormalMatrix(new T.Matrix3().getNormalMatrix(drawMatrix));assert(normalA.distanceTo(normalB)<.000001,'surface normals preserve lighting and reflections');}}}};
batches.install(renderer);renderer.render(scene,new T.PerspectiveCamera());assert.equal(draws,1);
assert(originals.every(o=>o.visible),'original objects are restored before gameplay resumes');assert(batches.plans.every(p=>!p.mesh.visible));
material.color.set('#2468ae');material.emissiveIntensity=1.4;renderer.render(scene,new T.PerspectiveCamera());assert(batches.plans.every(p=>p.mesh.material.color.getHex()===0x2468ae&&p.mesh.material.emissiveIntensity===1.4));
originals[1].visible=false;renderer.render(scene,new T.PerspectiveCamera());assert.equal(batches.plans.reduce((n,p)=>n+p.mesh.count,0),7,'hidden walls do not remain as ghost instances');assert(!originals[1].visible);
originals[1].visible=true;renderer.render(scene,new T.PerspectiveCamera());assert.equal(batches.plans.reduce((n,p)=>n+p.mesh.count,0),8);
const brokenRenderer={render(){throw Error('test renderer error');}};const other=createSceneryBatches(T,{root:world,dynamicRoots:[traffic,signal]});other.install(brokenRenderer);assert.throws(()=>brokenRenderer.render(scene,null),/test renderer error/);assert(originals.every(o=>o.visible));assert(other.plans.every(p=>!p.mesh.visible));other.dispose();
let disposals=0;geometry.addEventListener('dispose',()=>disposals++);material.addEventListener('dispose',()=>disposals++);batches.dispose();assert.equal(disposals,0,'cleanup never disposes shared scenery resources');
console.log('PASS: scenery batching preserves original materials, emissive colors, vertex transforms, normals, shadows, visibility and gameplay objects; moving/clearable/transparent objects remain separate; render failures clean up.');
