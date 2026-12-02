import {roadSurface} from './base-shell.js';

// A reversible clearing keeps drafts, Cancel, moved bases and browser reloads consistent.
export function createWorldClearance(T,{scene,colliders,laserSurfaces,terrainGeometry,terrainGeometries=[]}){
  const instances=[],objects=[],matrix=new T.Matrix4(),position=new T.Vector3();
  scene.updateMatrixWorld(true);
  scene.traverse(object=>{
    if(!object.userData.clearable)return;
    if(object.isInstancedMesh){const matrices=new Float32Array(object.instanceMatrix.array),centers=[];for(let i=0;i<object.count;i++){object.getMatrixAt(i,matrix);position.setFromMatrixPosition(matrix).applyMatrix4(object.matrixWorld);centers.push({x:position.x,z:position.z});}instances.push({object,matrices,centers,radius:object.userData.clearRadius||.5});}
    else{const p=object.userData.clearCenter||object.getWorldPosition(new T.Vector3());objects.push({object,visible:object.visible,x:p.x,z:p.z,radius:object.userData.clearRadius||1,laser:laserSurfaces.includes(object)});}
  });
  const terrains=[...new Set([terrainGeometry,...terrainGeometries].filter(Boolean))].map(geometry=>({geometry,positions:geometry.attributes.position,original:new Float32Array(geometry.attributes.position.array)}));
  let current=null,stats={instances:0,objects:0,colliders:0};
  function cleared(x,z,radius,plan){if(!plan)return false;if(Array.isArray(plan))return plan.some(p=>cleared(x,z,radius,p));const b=plan.bounds;if(x>=b.minX-radius&&x<=b.maxX+radius&&z>=b.minZ-radius&&z<=b.maxZ+radius)return true;return roadSurface({...plan,road:{...plan.road,width:plan.road.width+radius*2+2}},x,z)!==null;}
  function apply(plan){
    current=plan;stats={instances:0,objects:0,colliders:0};
    for(const entry of instances){const a=entry.object.instanceMatrix.array;a.set(entry.matrices);for(let i=0;i<entry.centers.length;i++){const p=entry.centers[i];if(!cleared(p.x,p.z,entry.radius,plan))continue;for(const j of [0,1,2,4,5,6,8,9,10])a[i*16+j]=0;stats.instances++;}entry.object.instanceMatrix.needsUpdate=true;}
    for(const entry of objects){const hide=cleared(entry.x,entry.z,entry.radius,plan);entry.object.visible=entry.visible&&!hide;if(hide)stats.objects++;const at=laserSurfaces.indexOf(entry.object);if(hide&&at>=0)laserSurfaces.splice(at,1);else if(!hide&&entry.laser&&at<0)laserSurfaces.push(entry.object);}
    for(const o of colliders){if(!['tree','guardrail','rock'].includes(o.kind))continue;o.cleared=cleared(o.x,o.z,o.clearRadius??o.object?.userData.clearRadius??(o.kind==='tree'?8:o.radius??2),plan);if(o.cleared)stats.colliders++;}
    for(const {geometry,positions:terrain,original}of terrains){terrain.array.set(original);for(const p of (Array.isArray(plan)?plan:[plan]).filter(Boolean)){const b=p.bounds;for(let i=0;i<terrain.count;i++){const x=terrain.getX(i),z=terrain.getZ(i);if(x>=b.minX-13&&x<=b.maxX+13&&z>=b.minZ-13&&z<=b.maxZ+13)terrain.setY(i,p.y-.08);else{const y=roadSurface({...p,road:{...p.road,width:p.road.width+26}},x,z);if(y!==null)terrain.setY(i,y-.06);}}}terrain.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere();}
    return{...stats};
  }
  return{apply,get current(){return current;},get stats(){return{...stats};},isCleared:(x,z,radius=0)=>cleared(x,z,radius,current)};
}
