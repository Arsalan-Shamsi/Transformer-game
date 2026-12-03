export function createMegatron(T) {
  const group=new T.Group();group.name='Megatron';const parts=[],P=Math.PI/2;
  const palette={silver:'#aeb7bf',light:'#d1d7dc',dark:'#252832',black:'#171a20',red:'#a72f3c',eye:'#ff4d53',purple:'#8c65b3'};
  const mats=Object.fromEntries(Object.entries(palette).map(([k,color])=>[k,new T.MeshStandardMaterial({color,metalness:k==='silver'||k==='light'?.65:.35,roughness:k==='black'?.7:.37,...(k==='eye'?{emissive:'#ff2030',emissiveIntensity:1.4}:{})})]));
  const pose=(p,r=[0,0,0],s=[1,1,1])=>({p:new T.Vector3(...p),q:new T.Quaternion().setFromEuler(new T.Euler(...r)),s:new T.Vector3(...s)});
  function add(mesh,r,v,o={}){mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);parts.push({mesh,r:pose(r,o.rr,o.rs),v:pose(v,o.vr,o.vs),limb:o.limb,delay:o.delay||0});return mesh;}
  const box=(size,mat,r,v,o)=>add(new T.Mesh(new T.BoxGeometry(...size),mats[mat]),r,v,o);
  const cylinder=(radius,len,mat,r,v,o)=>add(new T.Mesh(new T.CylinderGeometry(radius,radius,len,16),mats[mat]),r,v,o);
  // Broad silver chest folds into a low, angular turret.
  box([2.32,1.22,1.05],'silver',[0,4.9,0],[0,1.42,-.14],{vs:[1.06,.67,1.75],delay:.14});
  box([2.43,.18,1.15],'light',[0,5.6,0],[0,1.9,-.14],{vs:[1.06,1,1.75],delay:.14});
  box([2.08,.16,.11],'dark',[0,4.36,.59],[0,1.17,.91],{delay:.14});
  box([.55,.42,.08],'purple',[0,4.96,.58],[0,1.53,.85],{rr:[0,0,Math.PI/4],vr:[0,0,Math.PI/4],vs:[.75,.75,1],delay:.14});
  box([.08,.27,.025],'silver',[0,4.98,.63],[0,1.55,.9],{delay:.14});
  box([1.33,.72,.88],'black',[0,3.84,0],[0,.89,-.19],{vs:[1.5,.6,2],delay:.2});
  for(let k=0;k<3;k++)box([1.15,.12,.1],'silver',[0,3.63+k*.2,.49],[0,.97,.64-k*.17],{vr:[P,0,0],delay:.2});
  box([1.85,.43,1],'red',[0,3.19,0],[0,.7,0],{vs:[1.52,.7,3.4],delay:.24});
  box([.64,.29,.11],'silver',[0,3.2,.57],[0,1.06,1.57],{delay:.24});
  box([2.08,1.3,.26],'silver',[0,4.82,-.75],[0,1.11,0],{vr:[P,0,0],vs:[1.38,2.9,1],delay:.21});
  box([2.4,.21,.2],'light',[0,4.18,.04],[0,.88,1.94],{delay:.21});
  // Silver helmet, dark ear panels, stern face and two red eyes.
  box([1.04,.95,.88],'silver',[0,6.16,-.02],[0,1.43,-.24],{vs:[.06,.06,.06]});
  box([1.15,.19,.97],'light',[0,6.68,-.02],[0,1.43,-.24],{vs:[.06,.06,.06]});
  box([.75,.64,.14],'light',[0,6.1,.48],[0,1.43,-.24],{vs:[.06,.06,.06]});
  box([.76,.12,.09],'dark',[0,6.34,.57],[0,1.43,-.24],{vs:[.06,.06,.06]});
  box([.11,.2,.09],'silver',[0,6.07,.6],[0,1.43,-.24],{vs:[.06,.06,.06]});
  box([.31,.045,.04],'black',[0,5.94,.59],[0,1.43,-.24],{vs:[.06,.06,.06]});
  for(const s of [-1,1]){
    box([.25,.075,.04],'eye',[s*.205,6.3,.63],[0,1.43,-.24],{rr:[0,0,s*.08],vs:[.06,.06,.06]});
    box([.18,.78,.75],'dark',[s*.59,6.14,-.04],[s*.04,1.43,-.24],{vs:[.06,.06,.06]});
    box([.12,.54,.12],'silver',[s*.52,6.02,.42],[s*.04,1.43,-.24],{vs:[.06,.06,.06]});
    const arm=s<0?'leftArm':'rightArm',leg=s<0?'leftLeg':'rightLeg';
    box([.88,.88,1.02],'silver',[s*1.65,5.04,0],[s*1.12,1.04,.67],{vs:[.8,.7,1.4],limb:arm,delay:.07});
    box([.92,.13,1.07],'light',[s*1.65,5.51,0],[s*1.12,1.38,.67],{vs:[.8,.8,1.4],limb:arm,delay:.07});
    box([.59,.62,.67],'black',[s*1.69,4.3,0],[s*1.12,.96,-.1],{vr:[P,0,0],limb:arm,delay:.1});
    box([.78,.92,.86],'silver',[s*1.72,3.66,.04],[s*1.12,.92,-.79],{vr:[P,0,0],vs:[.8,1,.7],limb:arm,delay:.14});
    box([.57,.42,.66],'black',[s*1.72,2.97,.12],[s*1.12,.87,-1.45],{vr:[P,0,0],limb:arm,delay:.17});
    box([.74,1.16,.8],'silver',[s*.65,2.51,0],[s*.59,.79,.6],{vr:[P,0,0],limb:leg,delay:.19});
    box([.89,.32,.99],'dark',[s*.65,1.97,.06],[s*.59,.75,-.03],{vr:[P,0,0],limb:leg,delay:.23});
    box([.96,1.28,1.03],'black',[s*.65,1.2,0],[s*.59,.71,-.79],{vr:[P,0,0],vs:[1,1,.7],limb:leg,delay:.25});
    box([.69,.87,.09],'silver',[s*.65,1.27,.56],[s*.59,1.11,-.79],{vr:[P,0,0],limb:leg,delay:.25});
    box([1.06,.5,1.47],'dark',[s*.65,.27,.25],[s*.59,.73,-1.58],{vs:[1,.7,.5],limb:leg,delay:.27});
    box([.9,.13,.17],'silver',[s*.65,.17,1.04],[s*.59,.66,-1.98],{limb:leg,delay:.27});
    const track=new T.Group();const belt=new T.Mesh(new T.BoxGeometry(.48,.91,3.8),mats.black);belt.castShadow=true;track.add(belt);
    for(let i=0;i<7;i++){const geo=new T.CylinderGeometry(.35,.35,.51,14);geo.rotateZ(P);const wheel=new T.Mesh(geo,mats.dark);wheel.position.z=-1.57+i*.525;track.add(wheel);for(const side of [-1,1]){const hubGeo=new T.CylinderGeometry(.17,.17,.025,10);hubGeo.rotateZ(P);const hub=new T.Mesh(hubGeo,mats.silver);hub.position.set(side*.27,0,wheel.position.z);track.add(hub);}}
    for(let k=0;k<16;k++)for(const y of [-.475,.475]){const cleat=new T.Mesh(new T.BoxGeometry(.52,.05,.1),mats.silver);cleat.position.set(0,y,-1.76+k*.235);track.add(cleat);}
    add(track,[s*1.18,1.64,-.24],[s*1.59,.49,0],{rr:[P,0,0],rs:[1,1,.73],limb:leg,delay:.2});
    box([.19,.13,.07],'red',[s*.9,3.18,-.57],[s*1.02,.83,-1.99],{limb:leg,delay:.23});
  }
  // The right-arm fusion cannon becomes the tank's main barrel.
  cylinder(.32,1.85,'black',[2.2,3.94,.15],[0,1.55,1.69],{vr:[P,0,0],limb:'rightArm',delay:.06});
  cylinder(.41,.36,'dark',[2.2,3.02,.15],[0,1.55,2.64],{vr:[P,0,0],limb:'rightArm',delay:.06});
  cylinder(.24,.025,'black',[2.2,2.82,.15],[0,1.55,2.84],{vr:[P,0,0],limb:'rightArm',delay:.06});
  cylinder(.38,.58,'dark',[2.2,4.98,.15],[0,1.55,.48],{vr:[P,0,0],limb:'rightArm',delay:.06});
  box([.17,.14,.21],'silver',[2.2,5.34,.15],[0,1.94,.61],{limb:'rightArm',delay:.06});
  const pivots={leftLeg:new T.Vector3(-.65,3,0),rightLeg:new T.Vector3(.65,3,0),leftArm:new T.Vector3(-1.65,5.2,0),rightArm:new T.Vector3(1.65,5.2,0)};
  const q=new T.Quaternion(),axis=new T.Vector3(1,0,0);
  function update(blend,phase,speed){if(special||group.userData.form==='gun')return;for(const p of parts){let f=T.MathUtils.clamp((blend-p.delay)/(1-p.delay),0,1);f=f*f*(3-2*f);p.mesh.position.lerpVectors(p.r.p,p.v.p,f);p.mesh.scale.lerpVectors(p.r.s,p.v.s,f);p.mesh.quaternion.slerpQuaternions(p.r.q,p.v.q,f);if(p.limb&&blend<1&&speed>.01){const a=Math.sin(phase+(p.limb.startsWith('left')?0:Math.PI))*Math.min(speed/5,1)*(1-blend)*(p.limb.endsWith('Leg')?.35:-.25);q.setFromAxisAngle(axis,a);p.mesh.position.sub(pivots[p.limb]).applyQuaternion(q).add(pivots[p.limb]);p.mesh.quaternion.premultiply(q);}}}
  // Receiver, grip and barrel fold from the same robot/tank components.
  for(const [i,p]of parts.entries()){
    p.g=pose([T.MathUtils.clamp(p.r.p.x,-.3,.3),1.35,-.18],[0,0,0],[.05,.05,.05]);
    if(i===0)p.g=pose([0,1.42,.1],[0,0,0],[.62,.43,.54]);
    else if(i===1)p.g=pose([0,1.78,.08],[0,0,0],[.63,.5,.6]);
    else if(i===5)p.g=pose([0,1.1,-.22],[0,0,0],[.7,.4,.6]);
    else if(i===9)p.g=pose([0,1.05,-.25],[0,0,0],[.4,.4,.45]);
    else if(i===11)p.g=pose([0,1.5,-.43],[0,0,0],[.62,.5,1]);
    else if(p.limb?.endsWith('Leg')&&p.mesh.isMesh){const x=Math.sign(p.r.p.x)*.13;if(Math.abs(p.r.p.y-1.2)<.02)p.g=pose([x,.7,-.45],[-.28,0,0],[.36,.85,.4]);else if(Math.abs(p.r.p.y-.27)<.02)p.g=pose([x,.15,-.63],[0,0,0],[.36,.45,.34]);else if(Math.abs(p.r.p.y-2.51)<.02)p.g=pose([x,1.18,-.28],[-.28,0,0],[.36,.45,.35]);}
    if(Math.abs(p.r.p.x-2.2)<.01){const y=p.r.p.y,z=Math.abs(y-3.94)<.02?1.15:Math.abs(y-3.02)<.02?2.12:Math.abs(y-2.82)<.02?2.33:Math.abs(y-4.98)<.02?-.01:.02;p.g=pose([0,y>5.2?1.98:1.58,z],y>5.2?[0,0,0]:[P,0,0],[.65,1.15,.65]);}
  }
  function gunDetail(geometry,mat,p,r=[0,0,0]){const mesh=new T.Mesh(geometry,mats[mat]);mesh.castShadow=true;group.add(mesh);parts.push({mesh,r:pose([0,3.8,0],[0,0,0],[.001,.001,.001]),v:pose([0,1.4,0],[0,0,0],[.001,.001,.001]),g:pose(p,r),delay:0});}
  gunDetail(new T.CylinderGeometry(.13,.13,1.45,12),'black',[0,2.03,.44],[P,0,0]);
  gunDetail(new T.BoxGeometry(.12,.08,.6),'silver',[0,.65,.12]);
  gunDetail(new T.BoxGeometry(.12,.49,.08),'silver',[0,.88,.42]);
  gunDetail(new T.BoxGeometry(.12,.08,.46),'silver',[0,1.12,.19]);
  let special=null;
  function beginSpecial(mode){special={mode,time:0,scale:group.scale.x,from:parts.map(p=>({p:p.mesh.position.clone(),q:p.mesh.quaternion.clone(),s:p.mesh.scale.clone()}))};}
  function stepSpecial(dt){if(!special)return false;special.time=Math.min(1,special.time+dt/1.75);for(let i=0;i<parts.length;i++){const p=parts[i],a=special.from[i],b=special.mode===4?p.g:p.r;let f=T.MathUtils.clamp((special.time-p.delay)/(1-p.delay),0,1);f=f*f*(3-2*f);p.mesh.position.lerpVectors(a.p,b.p,f);p.mesh.quaternion.slerpQuaternions(a.q,b.q,f);p.mesh.scale.lerpVectors(a.s,b.s,f);}const e=special.time*special.time*(3-2*special.time);group.scale.setScalar(T.MathUtils.lerp(special.scale,special.mode===4?.38:1,e));if(special.time===1){group.userData.form=special.mode===4?'gun':'robot';special=null;return true;}return false;}
  function reset(){special=null;group.userData.form='robot';group.position.set(0,0,0);group.rotation.set(0,0,0);group.scale.setScalar(1);update(0,0,0);}
  for(const p of parts)if(p.r.p.x===2.2){const h=p.mesh.geometry.parameters.height;p.combat={modes:[1,4],role:'barrel',pivot:[0,1.55,.48],...(h<.03?{muzzle:[0,h/2+.035,0]}:{})};}
  for(const p of parts.slice(0,5))p.combat={mode:1,role:'turret',pivot:[0,1.55,.48]};
  update(0,0,0);return{group,parts,update,beginSpecial,stepSpecial,reset,get specialActive(){return !!special;}};
}
