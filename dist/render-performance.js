// Static scenery never needs its model matrices recomposed for each video frame.
// Dynamic roots, their descendants, and every ancestor on their path stay live.
export function freezeWorldMatrices(root,dynamicRoots=[]){
  const dynamic=new Set(dynamicRoots.filter(Boolean)),paths=new Set(),frozen=[];
  for(const object of dynamic)for(let p=object.parent;p&&p!==root.parent;p=p.parent)paths.add(p);
  root.updateWorldMatrix(true,true);
  let objects=0;
  function visit(object){
    if(dynamic.has(object))return;
    if(paths.has(object)){for(const child of object.children)visit(child);return;}
    object.traverse(()=>objects++);
    const update=object.updateMatrixWorld;frozen.push({object,update});
    object.updateMatrixWorld=function(){};
  }
  visit(root);
  return{objects,branches:frozen.length,restore(){for(const {object,update}of frozen)object.updateMatrixWorld=update;frozen.length=0;root.updateWorldMatrix(true,true);}};
}

// Keep the earlier build's resolution and detail range fixed. Performance work
// must not silently change image quality when a frame takes longer.
export function createFramePacing({renderer,devicePixelRatio=1}){
  const pixelRatio=Math.min(devicePixelRatio||1,1.7);
  renderer.setPixelRatio(pixelRatio);
  return{sample(){},pixelRatio,changes:0,detailNear:115,detailFar:115,qualityLocked:true};
}
