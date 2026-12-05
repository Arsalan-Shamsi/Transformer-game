// Repeated opaque scenery keeps its exact geometry, material and transforms.
// Originals remain available to collision, raycasts, inspection and clearing.
export function createSceneryBatches(T,{root,dynamicRoots=[],minimum=4,cellSize=192}){
  const excluded=new Set(dynamicRoots.filter(Boolean)),groups=new Map(),position=new T.Vector3();
  root.updateWorldMatrix(true,true);
  function visit(object){
    if(excluded.has(object)||object.userData.clearable)return;
    if(object.isMesh&&!object.isInstancedMesh&&!object.isSkinnedMesh&&object.visible&&object.frustumCulled&&
      object.material&&!Array.isArray(object.material)&&!object.material.transparent&&object.material.depthWrite&&
      object.material.blending===T.NormalBlending&&!object.customDepthMaterial&&!object.customDistanceMaterial&&
      !Object.keys(object.geometry.morphAttributes||{}).length&&object.matrix.determinant()>0&&
      object.onBeforeRender===T.Object3D.prototype.onBeforeRender){
      position.setFromMatrixPosition(object.matrixWorld);
      const key=[object.parent.id,object.geometry.id,object.material.id,object.castShadow,object.receiveShadow,object.renderOrder,object.layers.mask,Math.floor(position.x/cellSize),Math.floor(position.z/cellSize)].join('/');
      if(!groups.has(key))groups.set(key,[]);groups.get(key).push(object);
    }
    for(const child of object.children)visit(child);
  }
  visit(root);
  const plans=[];let sources=0;
  for(const objects of groups.values()){
    if(objects.length<minimum)continue;
    const first=objects[0],mesh=new T.InstancedMesh(first.geometry,first.material,objects.length);
    mesh.name='Original-material scenery batch';mesh.castShadow=first.castShadow;mesh.receiveShadow=first.receiveShadow;mesh.renderOrder=first.renderOrder;mesh.layers.mask=first.layers.mask;
    mesh.visible=false;mesh.userData.sceneryBatch=true;
    const matrices=objects.map(object=>object.matrix.clone()),saved=new Uint8Array(objects.length),visible=new Uint8Array(objects.length).fill(1);
    for(let i=0;i<objects.length;i++)mesh.setMatrixAt(i,matrices[i]);
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();first.parent.add(mesh);mesh.updateWorldMatrix(true,false);
    plans.push({mesh,objects,matrices,saved,visible,parent:first.parent});sources+=objects.length;
  }
  const stats={sources,batches:plans.length,savedDraws:sources-plans.length};
  let installed=null,busy=false;
  function begin(){
    for(const plan of plans){const {mesh,objects,saved,visible}=plan;let changed=false,count=0;
      for(let i=0;i<objects.length;i++){const object=objects[i];saved[i]=object.visible?1:0;const show=saved[i]&&object.parent===plan.parent?1:0;if(visible[i]!==show){visible[i]=show;changed=true;}count+=show;object.visible=false;}
      if(changed){let index=0;for(let i=0;i<objects.length;i++)if(visible[i])mesh.setMatrixAt(index++,plan.matrices[i]);mesh.instanceMatrix.needsUpdate=true;}
      mesh.count=count;mesh.visible=count>0;
    }
  }
  function end(){for(const {mesh,objects,saved}of plans){mesh.visible=false;for(let i=0;i<objects.length;i++)objects[i].visible=!!saved[i];}}
  function install(renderer){
    if(installed)throw Error('Scenery renderer already installed');
    const render=renderer.render;
    const wrapped=function(scene,camera){if(busy)return render.call(this,scene,camera);busy=true;try{begin();return render.call(this,scene,camera);}finally{end();busy=false;}};
    renderer.render=wrapped;installed={renderer,render,wrapped};
  }
  function dispose(){if(installed){if(installed.renderer.render===installed.wrapped)installed.renderer.render=installed.render;installed=null;}for(const {mesh}of plans){mesh.removeFromParent();mesh.dispose();}plans.length=0;}
  return{stats,plans,install,dispose};
}
