// Animate the original civilian rigs, then submit their repeated opaque parts
// as instances of the same geometry/material. This changes draw submission only.
export function createCivilianBatches(T,{root,models,minimum=3}){
  const groups=new Map();
  for(const model of models)model.traverse(object=>{
    if(!object.isMesh||object.isInstancedMesh||object.isSkinnedMesh||!object.material||Array.isArray(object.material)||object.material.transparent||!object.material.depthWrite||object.material.blending!==T.NormalBlending||object.customDepthMaterial||object.customDistanceMaterial||Object.keys(object.geometry.morphAttributes||{}).length||object.onBeforeRender!==T.Object3D.prototype.onBeforeRender)return;
    const key=[object.geometry.id,object.material.id,object.castShadow,object.receiveShadow,object.renderOrder,object.layers.mask].join('/');
    if(!groups.has(key))groups.set(key,[]);groups.get(key).push(object);
  });
  const plans=[];let sources=0;
  for(const objects of groups.values()){
    if(objects.length<minimum)continue;
    const first=objects[0],mesh=new T.InstancedMesh(first.geometry,first.material,objects.length);
    mesh.name='Original-material civilian batch';mesh.userData.civilianBatch=true;mesh.castShadow=first.castShadow;mesh.receiveShadow=first.receiveShadow;mesh.layers.mask=first.layers.mask;mesh.renderOrder=first.renderOrder;
    // Every instance still renders its exact geometry. Let clip space reject
    // offscreen instances without recalculating a moving crowd's bounds.
    mesh.frustumCulled=false;mesh.visible=false;mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(mesh);
    plans.push({mesh,objects,saved:new Uint8Array(objects.length),hide:new Uint8Array(objects.length)});sources+=objects.length;
  }
  const identity=new T.Matrix4(),inverse=new T.Matrix4(),matrix=new T.Matrix4(),stats={sources,batches:plans.length,savedDraws:sources-plans.length,visibleInstances:0};
  let installed=null,busy=false;
  const inWorld=object=>{for(let p=object;p;p=p.parent){if(!p.visible)return false;if(p===root)return true;}return false;};
  function begin(){
    inverse.copy(root.matrixWorld).invert();const worldSpace=inverse.equals(identity);stats.visibleInstances=0;
    // Capture visibility before hiding any original parent or child.
    for(const {mesh,objects,saved,hide}of plans){let count=0;
      for(let i=0;i<objects.length;i++){
        const object=objects[i];saved[i]=object.visible?1:0;
        const eligible=object.material===mesh.material&&object.geometry===mesh.geometry&&!mesh.material.transparent&&object.castShadow===mesh.castShadow&&object.receiveShadow===mesh.receiveShadow&&object.layers.mask===mesh.layers.mask&&object.renderOrder===mesh.renderOrder;
        hide[i]=eligible?1:0;if(!eligible||!inWorld(object))continue;
        const transform=worldSpace?object.matrixWorld:matrix.multiplyMatrices(inverse,object.matrixWorld),e=transform.elements;
        const nx=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],ny=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],nz=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];
        const xy=e[0]*e[4]+e[1]*e[5]+e[2]*e[6],xz=e[0]*e[8]+e[1]*e[9]+e[2]*e[10],yz=e[4]*e[8]+e[5]*e[9]+e[6]*e[10];
        const det=e[0]*(e[5]*e[10]-e[6]*e[9])-e[4]*(e[1]*e[10]-e[2]*e[9])+e[8]*(e[1]*e[6]-e[2]*e[5]);
        // Three's instance normal transform requires perpendicular axes.
        // Mirrored, degenerate or sheared parts retain their original draw.
        if(det<=0||xy*xy>nx*ny*1e-12||xz*xz>nx*nz*1e-12||yz*yz>ny*nz*1e-12){hide[i]=0;continue;}
        mesh.instanceMatrix.array.set(e,count++*16);
      }
      mesh.count=count;mesh.visible=count>0;if(count)mesh.instanceMatrix.needsUpdate=true;stats.visibleInstances+=count;
    }
    for(const {objects,hide}of plans)for(let i=0;i<objects.length;i++)if(hide[i])objects[i].visible=false;
  }
  function end(){for(const {mesh,objects,saved}of plans){mesh.visible=false;for(let i=0;i<objects.length;i++)objects[i].visible=!!saved[i];}}
  function install(renderer,worldScene){
    if(installed)throw Error('Civilian renderer already installed');
    const render=renderer.render;
    const wrapped=function(scene,camera){
      if(busy||scene!==worldScene)return render.call(this,scene,camera);
      busy=true;const auto=scene.matrixWorldAutoUpdate;
      try{
        // Same single scene update as WebGLRenderer, before deriving instances.
        if(auto)scene.updateMatrixWorld();begin();scene.matrixWorldAutoUpdate=false;
        return render.call(this,scene,camera);
      }finally{end();scene.matrixWorldAutoUpdate=auto;busy=false;}
    };
    renderer.render=wrapped;installed={renderer,render,wrapped};
  }
  function dispose(){if(installed){if(installed.renderer.render===installed.wrapped)installed.renderer.render=installed.render;installed=null;}for(const {mesh}of plans){mesh.removeFromParent();mesh.dispose();}plans.length=0;}
  return{stats,plans,install,dispose};
}
