// Distant actors remain in the world. A baked pose reduces their draw calls.
export function createActorLod(T,group){
  const originals=new Map(),cache=new Map(),proxy=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial({vertexColors:true,metalness:.25,roughness:.58}));
  proxy.name=group.name+' distant pose';proxy.userData.lodProxy=true;proxy.visible=false;proxy.castShadow=false;group.add(proxy);let detailed=true,key=null;const stats={bakes:0,hides:0,cacheHits:0};
  const empty=proxy.geometry;group.userData.lodDetailed=true;
  // Rendering a baked pose needs its root and proxy matrices only. Hidden
  // fingers, wheels and folded panels still support explicit world queries.
  const updateMatrices=group.updateMatrixWorld;
  group.updateMatrixWorld=function(force){
    if(detailed)return updateMatrices.call(this,force);
    if(this.matrixAutoUpdate)this.updateMatrix();
    if(this.matrixWorldNeedsUpdate||force){
      if(this.matrixWorldAutoUpdate){if(this.parent)this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix);else this.matrixWorld.copy(this.matrix);}
      this.matrixWorldNeedsUpdate=false;force=true;
    }
    proxy.updateMatrixWorld(force);
  };
  function restore(){for(const [mesh,visible]of originals)mesh.visible=mesh.userData.g1PoseVisible??visible;originals.clear();proxy.visible=false;proxy.geometry=empty;key=null;detailed=true;group.userData.lodDetailed=true;}
  function bake(){
    stats.bakes++;
    const positions=[],colors=[],matrix=new T.Matrix4(),v=new T.Vector3();
    function visit(node,parent){if(node===proxy||node.userData.lodProxy)return;const wasVisible=node.userData.g1PoseVisible??(originals.has(node)?originals.get(node):node.visible);if(!wasVisible)return;node.updateMatrix();const local=parent.clone().multiply(node.matrix);
      if(node.isMesh&&node.geometry?.attributes.position){const geo=node.geometry,pos=geo.attributes.position,index=geo.index,mat=Array.isArray(node.material)?node.material[0]:node.material,col=mat.color||new T.Color('#9aa6aa');for(let i=0;i<(index?index.count:pos.count);i++){v.fromBufferAttribute(pos,index?index.getX(i):i).applyMatrix4(local);positions.push(v.x,v.y,v.z);colors.push(col.r,col.g,col.b);}}
      for(const child of node.children)visit(child,local);
    }
    for(const child of group.children)visit(child,matrix);
    const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
  }
  const bytes=geometry=>Object.values(geometry.attributes).reduce((sum,a)=>sum+a.array.byteLength,0);
  function prepare(poseKey){
    if(cache.has(poseKey)){stats.cacheHits++;return 0;}
    const geometry=bake();cache.set(poseKey,geometry);
    if(cache.size>4){const oldest=cache.keys().next().value;if(oldest!==poseKey){cache.get(oldest).dispose();cache.delete(oldest);}}
    return bytes(geometry);
  }
  function update(showDetail,poseKey,allowBake=true){
    if(showDetail){if(!detailed)restore();return false;}
    if(!cache.has(poseKey)&&!allowBake)return false;
    const cold=!cache.has(poseKey);prepare(poseKey);
    if(!detailed&&key===poseKey)return cold;
    proxy.geometry=cache.get(poseKey);key=poseKey;
    // Only traverse when entering distant mode or changing its form.
    stats.hides++;
    group.traverse(node=>{if(node.isMesh&&node!==proxy&&!node.userData.lodProxy){if(!originals.has(node))originals.set(node,node.visible);node.visible=false;}});
    proxy.visible=true;detailed=false;group.userData.lodDetailed=false;return cold;
  }
  return{update,prepare,restore,proxy,cache,stats,get bytes(){return [...cache.values()].reduce((sum,g)=>sum+bytes(g),0);}};
}
