// A single rig unfolds from Omega Supreme into his tank, rocket and track base.
export {createLaserCannon} from './laser-cannon.js';
export function createOmegaSupreme(T){
  const group=new T.Group();group.name='Omega Supreme';group.userData.titan=true;
  group.scale.setScalar(2.5);
  const parts=[],P=Math.PI/2,tiny=[.025,.025,.025];
  const colors={gray:'#a3a9ad',light:'#c5cacb',shade:'#6f787e',dark:'#292e34',red:'#b3352b',bright:'#db5141',yellow:'#d9b43d',gold:'#f0ce64',glass:'#8c522b',shine:'#ffc678',eye:'#99e6ff',steel:'#c7cdd0'};
  const mats=Object.fromEntries(Object.entries(colors).map(([k,color])=>[k,new T.MeshStandardMaterial({color,metalness:k==='steel'?.65:.32,roughness:k==='glass'?.23:.47,...(k==='eye'?{emissive:color,emissiveIntensity:.6}:{})})]));
  const pose=(p,r=[0,0,0],s=[1,1,1])=>({p:new T.Vector3(...p),q:new T.Quaternion().setFromEuler(new T.Euler(...r)),s:new T.Vector3(...s)});
  function add(mesh,r,v,o={}){mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);parts.push({mesh,r:pose(r,o.rr,o.rs),v:pose(v,o.vr,o.vs),limb:o.limb,delay:o.delay||0});return mesh;}
  const box=(size,mat,r,v,o)=>add(new T.Mesh(new T.BoxGeometry(...size),mats[mat]),r,v,o);
  const cylinder=(ra,rb,len,mat,r,v,o)=>add(new T.Mesh(new T.CylinderGeometry(ra,rb,len,18),mats[mat]),r,v,o);
  // The tank body forms his broad armored chest, with its amber command window.
  box([4.4,2.85,2.8],'gray',[0,9.6,0],[0,1.76,.15],{vs:[1,.48,1.3],delay:.15});
  box([4.68,.4,3.02],'light',[0,11.15,0],[0,2.5,.15],{delay:.15});
  box([3.12,1.8,.5],'yellow',[0,9.74,1.64],[0,2.43,.4],{vr:[-P,0,0],delay:.18});
  box([2.55,1.03,.13],'dark',[0,10,1.95],[0,2.74,1.1],{vr:[-.25,0,0],delay:.18});
  box([2.28,.82,.07],'glass',[0,10.02,2.04],[0,2.76,1.21],{vr:[-.25,0,0],delay:.18});
  box([1.83,.065,.025],'shine',[0,10.3,2.09],[0,3.02,1.16],{vr:[-.25,0,0],delay:.18});
  box([.14,.92,.16],'gold',[0,10,2.14],[0,2.76,1.28],{vr:[-.25,0,0],delay:.18});
  box([2.25,1.38,2.2],'shade',[0,7.57,0],[0,1.29,-1.4],{vs:[1.2,.6,1],delay:.24});
  box([3.8,.88,2.5],'red',[0,6.5,0],[0,.75,-1.1],{vs:[1.6,.6,1.3],delay:.26});
  box([1.25,.55,.25],'gold',[0,6.5,1.4],[0,1.06,2],{delay:.26});
  box([1.8,.48,1.6],'gray',[0,9.5,-.6],[0,3.02,-.15],{rs:tiny,delay:.2});
  cylinder(.2,.27,2.3,'shade',[0,9.5,-.6],[0,3.27,1.45],{rs:tiny,vr:[P,0,0],delay:.22});
  for(let i=0;i<4;i++)box([2.6,.14,.18],'dark',[0,8.13+i*.22,1.48],[0,1.69+i*.18,2.01],{delay:.18});
  // Armored helmet and rounded amber visor, with a face inside the dome.
  box([2.28,1.72,1.9],'gray',[0,12.58,-.15],[0,2.68,-.85],{vs:[1,.4,1],delay:.06});
  box([1.44,1.21,.3],'yellow',[0,12.53,.94],[0,2.7,-.7],{vs:tiny,delay:.04});
  box([1.18,.2,.13],'dark',[0,12.78,1.12],[0,2.7,-.7],{vs:tiny,delay:.04});
  for(const s of [-1,1])box([.38,.1,.08],'eye',[s*.31,12.78,1.21],[0,2.7,-.7],{vs:tiny,delay:.04});
  box([.4,.13,.13],'shade',[0,12.19,1.12],[0,2.7,-.7],{vs:tiny,delay:.04});
  const visorMaterial=new T.MeshStandardMaterial({color:'#e4a445',transparent:true,opacity:.28,depthWrite:false,metalness:.12,roughness:.15});
  const dome=new T.Mesh(new T.SphereGeometry(1.38,20,12,0,Math.PI*2,0,P),visorMaterial);
  add(dome,[0,11.95,.22],[0,2.7,-.85],{rs:[1,1.02,.98],vs:tiny,delay:.04});dome.name='Omega Supreme amber visor';
  box([2.6,.27,2.55],'shade',[0,11.92,.18],[0,2.61,-.85],{vs:[1,.7,.65],delay:.06});
  // Red wing panels open into the rocket's launch ramp.
  for(const s of [-1,1]){
    box([1.4,5.5,.45],'red',[s*2.4,10.35,-1.85],[s*2.15,.46,-2.9],{rr:[0,0,s*-.26],vr:[P,0,0],delay:.3});
    box([.3,4.75,.52],'bright',[s*2.97,10.5,-1.84],[s*2.75,.5,-2.9],{rr:[0,0,s*-.26],vr:[P,0,0],delay:.3});
    const leg=s<0?'leftLeg':'rightLeg',arm=s<0?'leftArm':'rightArm';
    cylinder(.66,.66,1.35,'dark',[s*1.14,5.67,0],[s*2.3,.83,-2.1],{rr:[0,0,P],vr:[0,0,P],limb:leg,delay:.2});
    box([1.45,2.16,1.7],'gray',[s*1.2,4.62,-.04],[s*2.6,.77,-.15],{vr:[P,0,0],vs:[1.25,.6,.8],limb:leg,delay:.22});
    box([1.76,.73,1.94],'yellow',[s*1.2,3.33,.12],[s*3.1,.6,-1.5],{vr:[P,0,0],vs:[1,1,.45],limb:leg,delay:.25});
    box([1.95,2.31,2.02],'red',[s*1.2,1.98,.02],[s*2.15,.82,.25],{vr:[P,0,0],vs:[.6,.82,.65],limb:leg,delay:.29});
    box([1.51,1.55,.2],'shade',[s*1.2,2.16,1.13],[s*2.2,1.13,.25],{vr:[P,0,0],limb:leg,delay:.29});
    for(let i=0;i<4;i++)box([1.48,.13,.16],'gray',[s*1.2,1.57+i*.4,1.27],[s*2.2,1.22,-.4+i*.4],{vr:[P,0,0],limb:leg,delay:.29});
    box([2.29,.87,3.1],'yellow',[s*1.22,.49,.58],[s*3.9,.43,-2.1],{vs:[1.2,.65,1],limb:leg,delay:.33});
    box([2.34,.26,.8],'red',[s*1.22,.24,1.97],[s*3.9,.59,-.9],{limb:leg,delay:.33});
    // The same shin tread housings become the tank's tracks.
    box([.68,2.28,2.16],'dark',[s*2.05,2.04,-.05],[s*1.8,.82,.25],{vr:[P,0,0],vs:[1,1.7,.52],limb:leg,delay:.28});
    for(let k=0;k<5;k++)cylinder(.3,.3,.73,'shade',[s*2.08,1.14+k*.45,.02],[s*1.82,.78,-1.1+k*.67],{rr:[0,0,P],vr:[0,0,P],limb:leg,delay:.28});
    box([1.84,1.89,2.15],'gray',[s*3.28,10.18,0],[s*1.26,1.12,-1.9],{vs:[.7,.7,1],limb:arm,delay:.09});
    box([1.75,.45,2.3],'light',[s*3.28,11.17,0],[s*1.26,1.94,-1.9],{limb:arm,delay:.09});
    box([1.24,1.84,1.45],'yellow',[s*3.57,8.36,0],[s*1.2,.82,2.8],{vr:[P,0,0],vs:[1.2,1.1,.7],limb:arm,delay:.14});
    cylinder(.7,.7,1.42,'dark',[s*3.6,7.29,.1],[s*1.2,.85,1.9],{rr:[0,0,P],vr:[0,0,P],limb:arm,delay:.2});
  }
  // Broad outer rails are carried vertically behind his shoulders in robot mode.
  for(const s of [-1,1]){
    for(const dx of [-.19,.19])box([.17,.22,8.15],dx<0?'shade':'light',[s*(3.4+dx),10.15,-1.76],[s*(6.2+dx),.19,0],{rr:[P,0,0],delay:.35});
    for(let k=0;k<14;k++)box([.72,.1,.16],'shade',[s*3.4,6.4+k*.56,-1.76],[s*6.2,.16,-3.66+k*.56],{rr:[P,0,0],delay:.35});
    for(const dz of [-.19,.19])box([12.4,.22,.17],dz<0?'shade':'light',[0,8.3+s*2.1,-2.05+dz],[0,.19,s*4.13+dz],{rs:[.52,1,1],delay:.37});
    for(let k=0;k<20;k++)box([.16,.1,.72],'shade',[-3.02+k*.32,8.3+s*2.1,-2.05],[-5.89+k*.62,.16,s*4.13],{delay:.37});
  }
  // Right forearm: an unmistakable, dark-bored red laser cannon.
  const cannon=new T.Group();cannon.name='Omega Supreme laser cannon';cannon.userData.weapon='laser cannon';cannon.userData.enabled=false;
  function detail(parent,geometry,mat,p,r=[0,0,0],scale=[1,1,1]){const mesh=new T.Mesh(geometry,mats[mat]);mesh.position.fromArray(p);mesh.rotation.set(...r);mesh.scale.fromArray(scale);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
  detail(cannon,new T.CylinderGeometry(.78,.94,1.85,18),'red',[0,.75,0]);
  detail(cannon,new T.CylinderGeometry(.86,.86,.32,18),'yellow',[0,1.55,0]);
  detail(cannon,new T.CylinderGeometry(.43,.55,1.65,18),'bright',[0,2.37,0]);
  detail(cannon,new T.TorusGeometry(.43,.12,7,18),'red',[0,3.18,0],[-P,0,0]);
  detail(cannon,new T.CylinderGeometry(.34,.34,.12,18),'dark',[0,3.13,0]);
  for(const s of [-1,1])detail(cannon,new T.BoxGeometry(.19,1.25,.52),'shade',[s*.78,.77,0]);
  add(cannon,[3.62,6.87,.22],[4.1,.68,-1.85],{rr:[P+.55,0,0],limb:'rightArm',delay:.27});
  const muzzle=new T.Object3D();muzzle.name='Omega cannon muzzle';muzzle.position.set(0,3.34,0);cannon.add(muzzle);
  // Left forearm: an open three-pronged claw, closing around the rocket nose.
  const claw=new T.Group();claw.name='Omega Supreme claw';
  detail(claw,new T.CylinderGeometry(.89,.98,1.52,16),'red',[0,.7,0]);
  detail(claw,new T.CylinderGeometry(.93,.93,.26,16),'yellow',[0,1.5,0]);
  const fingers=[];
  for(let i=0;i<3;i++){const a=i*Math.PI*2/3,grip=new T.Group();grip.rotation.y=a;claw.add(grip);detail(grip,new T.BoxGeometry(.38,1.55,.5),'bright',[0,2.23,.86],[-.3,0,0]);detail(grip,new T.BoxGeometry(.4,.75,.5),'red',[0,3.23,.84],[.55,0,0]);fingers.push(grip);}
  const nose=detail(claw,new T.ConeGeometry(.85,2.42,18),'red',[0,2.64,0]);
  add(claw,[-3.62,6.87,.22],[4.1,3.96,-1.85],{rr:[Math.PI,0,0],limb:'leftArm',delay:.3});
  const pivots={leftLeg:new T.Vector3(-1.2,6.1,0),rightLeg:new T.Vector3(1.2,6.1,0),leftArm:new T.Vector3(-3.3,10.7,0),rightArm:new T.Vector3(3.3,10.7,0)};
  const q=new T.Quaternion(),axis=new T.Vector3(1,0,0);
  const rocketTurn=new T.Quaternion().setFromAxisAngle(axis,P),rocketCenter=new T.Vector3(4.1,3.9,-1.85);
  const flightPoses=parts.map(p=>{
    if(p.mesh===cannon||p.mesh===claw)return{p:p.v.p.clone().sub(rocketCenter).applyQuaternion(rocketTurn),q:rocketTurn.clone().multiply(p.v.q),s:p.v.s.clone()};
    const rail=p.v.p.y<.35;
    return{p:new T.Vector3(p.v.p.x*(rail?.22:.42),(p.v.p.y-1.7)*.42,p.v.p.z*.5-5.3),q:p.v.q.clone(),s:p.v.s.clone().multiplyScalar(rail?.19:.48)};
  });
  function applyFlight(amount){
    const f=T.MathUtils.smoothstep(amount,0,1);if(f<=0)return;
    for(const [i,p]of parts.entries()){p.mesh.position.lerp(flightPoses[i].p,f);p.mesh.quaternion.slerp(flightPoses[i].q,f);p.mesh.scale.lerp(flightPoses[i].s,f);}
    group.userData.form=f>.999?'rocket flight':'transforming';
  }
  function update(blend,phase=0,speed=0){
    for(const p of parts){let f=T.MathUtils.clamp((blend-p.delay)/(1-p.delay),0,1);f=f*f*(3-2*f);p.mesh.position.lerpVectors(p.r.p,p.v.p,f);p.mesh.scale.lerpVectors(p.r.s,p.v.s,f);p.mesh.quaternion.slerpQuaternions(p.r.q,p.v.q,f);
      if(p.limb&&blend<1&&speed>.01){const a=Math.sin(phase*.52+(p.limb.startsWith('left')?0:Math.PI))*Math.min(speed/7,1)*(1-blend)*(p.limb.endsWith('Leg')?.22:-.17);q.setFromAxisAngle(axis,a);p.mesh.position.sub(pivots[p.limb]).applyQuaternion(q).add(pivots[p.limb]);p.mesh.quaternion.premultiply(q);}
    }
    const close=T.MathUtils.smoothstep(blend,.15,.85);for(const finger of fingers)finger.scale.setScalar(1-close*.94);nose.scale.setScalar(.025+close*.975);
    group.userData.form=blend>.999?'rocket base':blend<.001?'robot':'transforming';
  }
  function aimCannon(worldDirection,recoil=0){
    if(group.userData.form!=='robot'||worldDirection.lengthSq()<1e-10)return false;
    group.updateWorldMatrix(true,false);const local=worldDirection.clone().normalize().applyQuaternion(group.getWorldQuaternion(new T.Quaternion()).invert());
    cannon.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),local);cannon.position.addScaledVector(local,-.18*recoil);cannon.updateWorldMatrix(false,true);return true;
  }
  update(0);return{group,parts,update,cannon,claw,muzzle,aimCannon,applyFlight};
}
