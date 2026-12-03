// Combined poses are attached to the component rigs themselves. The assembled
// group owns only joints; every visible mesh still belongs to one team member.
export function createClassicCombiner(T,team,rigs){
  const group=new T.Group();group.name=team.name;group.userData.combined=true;
  const anchors={},rest={},up=new T.Vector3(1,0,0),q=new T.Quaternion();
  const pose=(p,r=[0,0,0],s=[1,1,1])=>({p:new T.Vector3(...p),q:new T.Quaternion().setFromEuler(new T.Euler(...r)),s:new T.Vector3(...s)});
  const rootPos={torso:[0,6.1,0],rightArm:[3.5,6.3,0],leftArm:[-3.5,6.3,0],rightLeg:[1.4,0,0],leftLeg:[-1.4,0,0],cameraCenter:[0,0,0],cameraLeft:[-1.65,0,0],cameraRight:[1.65,0,0]};
  let hand=null;
  for(const id of team.members){
    const rig=rigs[id],role=team.roles[id],joint=new T.Group();joint.name=rig.def.name+' combiner joint';joint.position.fromArray(rootPos[role]);group.add(joint);anchors[id]=joint;rest[id]={p:joint.position.clone(),q:joint.quaternion.clone()};
    function extra(size,color,c,rot=[0,0,0],tag){
      const mesh=new T.Mesh(new T.BoxGeometry(...size),new T.MeshStandardMaterial({color,metalness:.34,roughness:.43}));mesh.castShadow=true;mesh.receiveShadow=true;mesh.position.set(0,3.4,0);mesh.scale.setScalar(.015);rig.group.add(mesh);
      const poses={c:pose(c,rot)};for(const key of Object.keys(rig.parts[0].poses).filter(key=>key!=='c'))poses[key]=pose([0,3.4,0],[0,0,0],[.015,.015,.015]);
      rig.parts.push({mesh,poses,tag:tag||'combinerArmor'});return mesh;
    }
    if(team.camera){
      for(const p of rig.parts)p.poses.c=p.poses[3]||p.poses[0];
      if(role==='cameraCenter'){extra([1.2,.5,.8],'#c4c7c1',[0,1.8,0]);const lens=new T.Mesh(new T.CylinderGeometry(.76,.76,1.1,18),new T.MeshStandardMaterial({color:'#333b48',metalness:.6,roughness:.22}));lens.geometry.rotateX(Math.PI/2);lens.castShadow=true;lens.position.set(0,3.4,0);lens.scale.setScalar(.015);rig.group.add(lens);const poses={c:pose([0,1.0,1.3])};for(const key of Object.keys(rig.parts[0].poses).filter(key=>key!=='c'))poses[key]=pose([0,3.4,0],[0,0,0],[.015,.015,.015]);rig.parts.push({mesh:lens,poses,tag:'combinedLens'});}
      continue;
    }
    if(role==='torso'){
      for(const p of rig.parts){const r=p.poses[0],tag=p.tag;let c;
        if(p.g1Retired&&Math.max(r.s.x,r.s.y,r.s.z)<.1)c=pose([0,4,0],[0,0,0],[.001,.001,.001]);
        else if(['head','face','eyes','mouth','ear','cone','beard'].includes(tag))c=pose([0,4,0],[0,0,0],[.015,.015,.015]);
        else if(p.limb)c=pose([Math.sign(r.p.x)*(p.limb.endsWith('Arm')?1.8:1.05),p.limb.endsWith('Arm')?3.6:.65,-.2],[0,0,0],[1.25,.45,1.25]);
        else c={p:new T.Vector3(r.p.x*1.7,(r.p.y-4.5)*1.7+4.2,r.p.z*1.5),q:r.q.clone(),s:r.s.clone().multiplyScalar(1.65)};
        p.poses.c=c;
        if(team.id==='predaking'&&p.tag==='beastHead'){const b=p.poses[5];if(b)c={p:new T.Vector3(0,4.1,1.6),q:b.q.clone(),s:new T.Vector3(1.8,1.8,1.8)};p.poses.c=c;}
      }
      extra([3.2,1.25,1.85],team.accent,[0,.72,0]);
      extra([3.0,1.7,.35],team.body,[0,4.15,1.2]);
      const helmet=team.id==='defensor'?'#407799':team.id==='abominus'?'#a75f83':'#30343e';
      extra([1.72,1.55,1.5],helmet,[0,6.85,.05]);extra([1.23,.93,.19],'#c4c9c8',[0,6.7,.9]);extra([1.12,.15,.09],'#ff7459',[0,7.02,1.05]);extra([.6,.07,.06],'#444955',[0,6.4,1.03]);
      if(team.id==='superion')for(const s of [-1,1])extra([.14,1.9,.17],'#f0e5cd',[s*.86,7.3,0]);
      if(team.id==='bruticus')for(const s of [-1,1])extra([.3,3.2,.4],'#4c5259',[s*.65,6.0,-1.35]);
      if(team.id==='menasor')extra([2.1,1.4,.2],'#a997bf',[0,3.4,1.47]);
    }else{
      const alt=rig.def.alts.find(x=>x.kind!=='battlestation')?.mode??rig.def.base,rot=new T.Quaternion().setFromEuler(new T.Euler(Math.PI/2,0,0));
      const folded=rig.parts.map(p=>{const b=p.poses[alt]||p.poses[0],s=b.s.clone();if(p.tag==='wingLeft'||p.tag==='wingRight')s.x*=.28;return{p:b.p.clone().applyQuaternion(rot),q:rot.clone().multiply(b.q),s};});
      const bounds=new T.Box3(),matrix=new T.Matrix4();for(const [i,p]of rig.parts.entries()){const b=folded[i];if(Math.max(b.s.x,b.s.y,b.s.z)<.1)continue;p.mesh.geometry.computeBoundingBox();matrix.compose(b.p,b.q,b.s);bounds.union(p.mesh.geometry.boundingBox.clone().applyMatrix4(matrix));}
      const center=bounds.getCenter(new T.Vector3()),extent=bounds.getSize(new T.Vector3()),leg=role.endsWith('Leg'),length=leg?5.7:4.8,scale=length/Math.max(.1,extent.y);
      for(const [i,p]of rig.parts.entries()){const b=folded[i];p.poses.c={p:b.p.clone().sub(center).multiplyScalar(scale).add(new T.Vector3(0,leg?3.7:2.9,0)),q:b.q.clone(),s:b.s.clone().multiplyScalar(scale)};
        if(team.id==='predaking'&&(p.tag==='wingLeft'||p.tag==='wingRight'))p.poses.c=pose([-rootPos[role][0]+(p.tag==='wingLeft'?-2.0:2.0),4.5,-1.2],[Math.PI/2,0,0],[1.35,1.35,1.35]);
      }
      if(leg){extra([2.12,.8,2.85],team.id==='predaking'?'#30343c':team.accent,[0,.42,.65]);extra([1.8,.7,1.7],team.body,[0,6.25,0]);}
      else {const fist=extra([1.5,1.0,1.6],team.id==='abominus'?'#8b5a94':'#30343c',[0,.35,.3]);extra([1.75,.65,1.7],team.body,[0,5.25,0]);if(role==='rightArm')hand=fist;}
    }
  }
  function resetAnchors(){for(const id of team.members){anchors[id].position.copy(rest[id].p);anchors[id].quaternion.copy(rest[id].q);}}
  function update(phase=0,speed=0){resetAnchors();for(const id of team.members)rigs[id].setPose('c');if(team.camera)return;for(const id of team.members){const role=team.roles[id];if(role==='torso')continue;const leg=role.endsWith('Leg'),left=role.startsWith('left'),angle=Math.sin(phase+(left?0:Math.PI))*Math.min(speed/7,1)*(leg?.2:-.18),pivot=new T.Vector3(rest[id].p.x,leg?6.3:11.5,0);q.setFromAxisAngle(up,angle);anchors[id].position.sub(pivot).applyQuaternion(q).add(pivot);anchors[id].quaternion.copy(q);}}
  return{group,anchors,rest,hand,update,resetAnchors,members:team.members,team};
}
