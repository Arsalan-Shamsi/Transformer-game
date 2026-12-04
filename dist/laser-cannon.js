// Reusable beam, flash and impact pool. All distances here are world-space metres.
export function createLaserCannon(T,{scene,surfaces,terrainHeight,maxRange=360}){
  const group=new T.Group();group.name='Omega laser effects';group.visible=false;group.userData.shots=0;scene.add(group);
  const up=new T.Vector3(0,1,0),ray=new T.Raycaster(),direction=new T.Vector3();
  const basic=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending});
  const core=new T.Mesh(new T.CylinderGeometry(.34,.34,1,10),basic('#fffbe5'));
  const halo=new T.Mesh(new T.CylinderGeometry(.95,.95,1,12),basic('#59ddff',.45));
  core.name='Omega laser core';halo.name='Omega laser glow';group.add(core,halo);
  const flash=new T.Mesh(new T.IcosahedronGeometry(1,1),basic('#b9faff'));
  flash.name='Omega muzzle flash';group.add(flash);
  const impact=new T.Mesh(new T.IcosahedronGeometry(1,1),basic('#ffe5ae'));
  impact.name='Omega laser impact';group.add(impact);
  const ring=new T.Mesh(new T.TorusGeometry(1,.09,6,24),basic('#73e8ff'));
  ring.name='Omega impact shockwave';group.add(ring);
  const muzzleLight=new T.PointLight('#90ecff',0,28,2),impactLight=new T.PointLight('#ffc478',0,28,2);group.add(muzzleLight,impactLight);
  const sparkGeometry=new T.IcosahedronGeometry(.13,0),sparks=[];
  for(let i=0;i<22;i++){const mesh=new T.Mesh(sparkGeometry,basic(i%3?'#ffd57f':'#80ecff'));group.add(mesh);sparks.push({mesh,velocity:new T.Vector3()});}
  let cooldown=0,age=Infinity,lastHit=null;
  const shotStart=new T.Vector3(),shotEnd=new T.Vector3(),shotNormal=new T.Vector3(0,1,0),sparkBasis=new T.Quaternion();
  function terrainHit(origin,vector){
    if(!terrainHeight)return null;
    const point=new T.Vector3();let previous=.15;
    for(let t=.15;t<=maxRange+4;t+=4){
      const distance=Math.min(t,maxRange);point.copy(origin).addScaledVector(vector,distance);
      if(point.y<=terrainHeight(point.x,point.z)){
        let low=previous,high=distance;for(let i=0;i<12;i++){const mid=(low+high)/2;point.copy(origin).addScaledVector(vector,mid);if(point.y>terrainHeight(point.x,point.z))low=mid;else high=mid;}
        point.copy(origin).addScaledVector(vector,high);const h=.3;
        const normal=new T.Vector3((terrainHeight(point.x-h,point.z)-terrainHeight(point.x+h,point.z))/(2*h),1,(terrainHeight(point.x,point.z-h)-terrainHeight(point.x,point.z+h))/(2*h)).normalize();
        return{point,normal,kind:'grass',distance:high};
      }
      previous=distance;if(distance===maxRange)break;
    }
    return null;
  }
  function aim(origin,vector){
    if(![...origin,...vector].every(Number.isFinite)||vector.lengthSq()<1e-10)return null;
    direction.copy(vector).normalize();ray.set(origin,direction);ray.near=.15;ray.far=maxRange;
    const terrain=terrainHit(origin,direction),intersection=ray.intersectObjects(surfaces,true)[0];
    if(terrain&&(!intersection||terrain.distance<intersection.distance))return terrain;
    if(!intersection)return{point:origin.clone().addScaledVector(direction,maxRange),normal:direction.clone().negate(),kind:'air',distance:maxRange};
    const normal=intersection.face?intersection.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(intersection.object.matrixWorld)):direction.clone().negate();
    let kind='surface';for(let node=intersection.object;node;node=node.parent)if(node.userData.laserSurface){kind=node.userData.laserSurface;break;}
    return{point:intersection.point.clone(),normal,kind,distance:intersection.distance,object:intersection.object};
  }
  function placeBeam(mesh){const delta=shotEnd.clone().sub(shotStart);mesh.position.copy(shotStart).add(shotEnd).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(up,delta.clone().normalize());mesh.scale.set(1,Math.max(.01,delta.length()),1);}
  function fire(origin,vector,hitOverride=null){
    if(cooldown>0)return false;const hit=hitOverride||aim(origin,vector);if(!hit)return false;
    lastHit=hit;cooldown=1.2;age=0;group.visible=true;group.userData.shots++;
    shotStart.copy(origin);shotEnd.copy(hit.point);shotNormal.copy(hit.normal);
    group.userData.lastShot={origin:origin.toArray(),end:shotEnd.toArray(),surface:hit.kind,distance:hit.distance};
    placeBeam(core);placeBeam(halo);flash.position.copy(origin);muzzleLight.position.copy(origin);
    impact.position.copy(shotEnd).addScaledVector(shotNormal,.08);impactLight.position.copy(impact.position);ring.position.copy(impact.position);
    ring.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),shotNormal);sparkBasis.setFromUnitVectors(up,shotNormal);
    for(const [i,spark]of sparks.entries()){
      const angle=i*2.39996,speed=5+(i%7)*1.35;spark.velocity.set(Math.cos(angle)*speed,5+(i%5)*2,Math.sin(angle)*speed).applyQuaternion(sparkBasis);
      spark.mesh.position.copy(impact.position);spark.mesh.visible=hit.kind!=='air';
    }
    update(0);return true;
  }
  function update(dt,muzzle){
    cooldown=Math.max(0,cooldown-dt);if(!Number.isFinite(age))return;
    age+=dt;if(age>=1.05){group.visible=false;age=Infinity;return;}
    core.visible=halo.visible=age<.25;core.material.opacity=Math.max(0,1-age/.25);halo.material.opacity=Math.max(0,.48*(1-age/.25));
    flash.visible=age<.18;flash.scale.setScalar(.8+Math.sin(Math.min(1,age/.18)*Math.PI)*1.4);flash.material.opacity=Math.max(0,1-age/.18);
    if(muzzle&&flash.visible){flash.position.copy(muzzle);muzzleLight.position.copy(muzzle);}
    muzzleLight.intensity=Math.max(0,25*(1-age/.18));impactLight.intensity=lastHit.kind==='air'?0:Math.max(0,20*(1-age/.65));
    impact.visible=ring.visible=lastHit.kind!=='air';impact.scale.setScalar(.5+age*3.5);impact.material.opacity=Math.max(0,.85*(1-age/.6));
    ring.scale.setScalar(.5+age*12);ring.material.opacity=Math.max(0,.7*(1-age/.8));
    for(const [i,spark]of sparks.entries()){
      spark.mesh.position.copy(shotEnd).addScaledVector(shotNormal,.12).addScaledVector(spark.velocity,age);spark.mesh.position.y-=7*age*age;
      spark.mesh.scale.setScalar(Math.max(.1,1-age));spark.mesh.material.opacity=Math.max(0,1-age/(.65+(i%4)*.1));
    }
  }
  function clear(){group.visible=false;age=Infinity;cooldown=0;muzzleLight.intensity=impactLight.intensity=0;}
  return{group,aim,fire,update,clear,get cooldown(){return cooldown;},get recoil(){return Number.isFinite(age)?Math.exp(-age*18):0;},get lastHit(){return lastHit;}};
}
