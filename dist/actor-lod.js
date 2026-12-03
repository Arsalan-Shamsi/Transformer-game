// Distant actors remain in the world. A baked pose reduces their draw calls.
export function createActorLod(T,group){
  const originals=new Map(),cache=new Map(),proxy=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial({vertexColors:true,metalness:.25,roughness:.58}));
  proxy.name=group.name+' distant pose';proxy.userData.lodProxy=true;proxy.visible=false;proxy.castShadow=false;group.add(proxy);let detailed=true,key=null;
  const empty=proxy.geometry;group.userData.lodDetailed=true;
  function restore(){for(const [mesh,visible]of originals)mesh.visible=mesh.userData.g1PoseVisible??visible;originals.clear();proxy.visible=false;proxy.geometry=empty;key=null;detailed=true;group.userData.lodDetailed=true;}
  function bake(){
    const positions=[],colors=[],matrix=new T.Matrix4(),v=new T.Vector3();
    function visit(node,parent){if(node===proxy||node.userData.lodProxy)return;const wasVisible=node.userData.g1PoseVisible??(originals.has(node)?originals.get(node):node.visible);if(!wasVisible)return;node.updateMatrix();const local=parent.clone().multiply(node.matrix);
      if(node.isMesh&&node.geometry?.attributes.position){const geo=node.geometry,pos=geo.attributes.position,index=geo.index,mat=Array.isArray(node.material)?node.material[0]:node.material,col=mat.color||new T.Color('#9aa6aa');for(let i=0;i<(index?index.count:pos.count);i++){v.fromBufferAttribute(pos,index?index.getX(i):i).applyMatrix4(local);positions.push(v.x,v.y,v.z);colors.push(col.r,col.g,col.b);}}
      for(const child of node.children)visit(child,local);
    }
    for(const child of group.children)visit(child,matrix);
    const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
  }
  function update(showDetail,poseKey){
    if(showDetail){if(!detailed)restore();return;}
    if(!cache.has(poseKey)){const geometry=bake();cache.set(poseKey,geometry);if(cache.size>4){const oldest=cache.keys().next().value;if(oldest!==poseKey){cache.get(oldest).dispose();cache.delete(oldest);}}}
    if(key!==poseKey){proxy.geometry=cache.get(poseKey);key=poseKey;}
    group.traverse(node=>{if(node.isMesh&&node!==proxy&&!node.userData.lodProxy){if(!originals.has(node))originals.set(node,node.visible);node.visible=false;}});proxy.visible=true;detailed=false;group.userData.lodDetailed=false;
  }
  return{update,restore,proxy,cache};
}
