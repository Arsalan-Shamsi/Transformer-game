export function createOptimusTrailer(T){
  const group=new T.Group();group.name='Optimus Prime trailer';group.visible=false;
  const mats={silver:new T.MeshStandardMaterial({color:'#c9cecb',metalness:.5,roughness:.43}),rib:new T.MeshStandardMaterial({color:'#aab4b7',metalness:.55,roughness:.4}),blue:new T.MeshStandardMaterial({color:'#315d92',metalness:.35,roughness:.4}),dark:new T.MeshStandardMaterial({color:'#202b31',roughness:.85}),white:new T.MeshStandardMaterial({color:'#ebe9da'}),red:new T.MeshStandardMaterial({color:'#bb3d36',emissive:'#7a1c18',emissiveIntensity:.3}),amber:new T.MeshStandardMaterial({color:'#e6af4f',emissive:'#b77c28',emissiveIntensity:.3})};
  const wheels=[],boxGeo=new T.BoxGeometry(1,1,1);
  function box(size,mat,p){const m=new T.Mesh(boxGeo,mats[mat]);m.scale.fromArray(size);m.position.fromArray(p);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;}
  box([2.95,2.5,9.8],'silver',[0,2.42,0]);box([2.8,.3,9.6],'dark',[0,1.04,0]);box([3.02,.14,9.92],'rib',[0,3.73,0]);box([3.04,.12,9.92],'rib',[0,1.18,0]);
  for(const s of [-1,1]){
    box([.035,.48,9.75],'blue',[s*1.493,1.75,0]);box([.04,.08,9.75],'white',[s*1.5,2.02,0]);
    for(let i=0;i<19;i++)box([.04,2.34,.065],'rib',[s*1.494,2.43,-4.65+i*.52]);
    box([.052,1.05,1.1],'red',[s*1.535,2.77,.25]);box([.06,.2,.7],'silver',[s*1.574,2.58,.25]);
    for(const z of [-3.5,-2.15]){
      const wheel=new T.Group();wheel.position.set(s*1.23,.52,z);const tire=new T.CylinderGeometry(.52,.52,.42,20);tire.rotateZ(Math.PI/2);wheel.add(new T.Mesh(tire,mats.dark));const hub=new T.CylinderGeometry(.31,.31,.45,16);hub.rotateZ(Math.PI/2);wheel.add(new T.Mesh(hub,mats.silver));
      for(let i=0;i<6;i++){const lug=new T.Mesh(new T.BoxGeometry(.03,.08,.05),mats.dark);lug.position.set(s*.24,Math.sin(i*Math.PI/3)*.23,Math.cos(i*Math.PI/3)*.23);wheel.add(lug);}group.add(wheel);wheels.push(wheel);
    }
    box([.3,.18,.06],'red',[s*.95,1.22,-4.96]);box([.12,.15,.05],'amber',[s*1.25,3.62,-4.96]);box([.09,.14,9.3],'rib',[s*1.5,3.59,0]);
  }
  for(const s of [-1,1]){box([1.35,2.3,.05],'rib',[s*.7,2.42,-4.94]);for(const y of [1.55,2.15,2.75,3.35])box([.12,.19,.09],'dark',[s*1.25,y,-4.98]);box([.05,1.5,.08],'dark',[s*.23,2.35,-4.99]);}
  box([2.8,.18,.35],'rib',[0,.82,-4.95]);box([.72,.2,.04],'white',[0,1.27,-4.99]);box([1.5,.14,1.6],'dark',[0,.9,3.65]);
  const hitchLocal=new T.Vector3(0,.95,-2.25),kingpin=new T.Vector3(0,.95,4.15),axleLocal=new T.Vector3(0,.52,-2.825);
  const hitch=new T.Vector3(),axis=new T.Vector3(1,0,0),q=new T.Quaternion(),previous=new T.Vector3(),axle=new T.Vector3(),direction=new T.Vector3(),stepHitch=new T.Vector3(),oldAxle=new T.Vector3(),offset=new T.Vector3();
  const drawbar=kingpin.z-axleLocal.z,drop=kingpin.y-axleLocal.y;
  let angle=0,distance=0,visibleBefore=false,previousScale=0;
  function update(dt,tractor,blend,groundAt){
    const f=T.MathUtils.smoothstep(blend,.72,1);group.visible=f>.001;
    if(!group.visible){visibleBefore=false;return;}
    tractor.updateWorldMatrix(true,false);hitch.copy(hitchLocal).applyMatrix4(tractor.matrixWorld);const forward=new T.Vector3(0,0,1).applyQuaternion(tractor.getWorldQuaternion(new T.Quaternion())),yaw=Math.atan2(forward.x,forward.z);
    const reset=!visibleBefore||previous.distanceTo(hitch)>60||Math.abs(f-previousScale)>.002;
    if(reset){angle=yaw;axle.set(hitch.x-Math.sin(angle)*drawbar*f,0,hitch.z-Math.cos(angle)*drawbar*f);previous.copy(hitch);}
    // Project each small kingpin movement onto a rigid drawbar. The axle can roll
    // along its tire direction, but cannot slide sideways or swivel while stopped.
    const steps=Math.max(1,Math.ceil(Math.hypot(hitch.x-previous.x,hitch.z-previous.z)/.15));
    let lateralSlip=0;
    for(let i=1;i<=steps;i++){
      stepHitch.lerpVectors(previous,hitch,i/steps);oldAxle.copy(axle);direction.set(stepHitch.x-axle.x,0,stepHitch.z-axle.z).normalize();
      if(direction.lengthSq()<.5)direction.set(Math.sin(angle),0,Math.cos(angle));
      angle=Math.atan2(direction.x,direction.z);axle.copy(stepHitch).addScaledVector(direction,-drawbar*f);
      const dx=axle.x-oldAxle.x,dz=axle.z-oldAxle.z;
      if(!reset)distance+=(dx*direction.x+dz*direction.z)/f;
      lateralSlip=Math.max(lateralSlip,Math.abs(dx*direction.z-dz*direction.x));
    }
    const rightX=Math.cos(angle),rightZ=-Math.sin(angle),ground=groundAt||(()=>hitch.y-.95*f);
    let leftGround=0,rightGround=0;
    for(const side of [-1,1])for(const z of [-.675,.675]){
      const y=ground(axle.x+side*1.23*f*rightX+Math.sin(angle)*z*f,axle.z+side*1.23*f*rightZ+Math.cos(angle)*z*f);
      if(side<0)leftGround+=y/2;else rightGround+=y/2;
    }
    const axleY=(leftGround+rightGround)/2+.52*f;
    const pitch=T.MathUtils.clamp(Math.atan2(drop,drawbar)-Math.asin(T.MathUtils.clamp((hitch.y-axleY)/(f*Math.hypot(drop,drawbar)),-1,1)),-.24,.24);
    const roll=T.MathUtils.clamp(Math.atan2(rightGround-leftGround,2.46*f),-.16,.16);
    group.rotation.set(pitch,angle,roll,'YXZ');group.scale.setScalar(f);
    group.position.copy(hitch).sub(offset.copy(kingpin).applyQuaternion(group.quaternion).multiplyScalar(f));
    for(const wheel of wheels){q.setFromAxisAngle(axis,distance/.52);wheel.quaternion.copy(q);}
    previous.copy(hitch);previousScale=f;visibleBefore=true;
    group.userData.hitch=hitch.toArray();group.userData.articulation=Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw));group.userData.distance=distance;
    group.userData.axle=axle.toArray();group.userData.lateralSlip=lateralSlip;
  }
  return{group,wheels,update,hitchLocal};
}
