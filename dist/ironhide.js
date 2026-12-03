// Ironhide's red van body folds from the same chest, arms, and leg panels.
import {refitLegacyRig} from './g1-refit.js';
export function createIronhide(T,{raw=false}={}) {
  const group=new T.Group();group.name='Ironhide';const parts=[],P=Math.PI/2;
  const palette={red:'#b52d29',bright:'#db4938',darkRed:'#842523',black:'#242a30',silver:'#bdc6c9',glass:'#598fa0',shine:'#a0d4de',yellow:'#e2b357',light:'#fff0bf',tail:'#f25739',eye:'#9cf5ff'};
  const mats=Object.fromEntries(Object.entries(palette).map(([k,color])=>[k,new T.MeshStandardMaterial({color,metalness:k==='silver'?.6:.3,roughness:k==='glass'?.18:.43,...(k==='eye'?{emissive:'#54cfff',emissiveIntensity:1.4}:{})})]));
  const pose=(p,r=[0,0,0],s=[1,1,1])=>({p:new T.Vector3(...p),q:new T.Quaternion().setFromEuler(new T.Euler(...r)),s:new T.Vector3(...s)});
  function add(mesh,r,v,o={}){mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);parts.push({mesh,r:pose(r,o.rr,o.rs),v:pose(v,o.vr,o.vs),limb:o.limb,delay:o.delay||0,wheel:o.wheel});return mesh;}
  const box=(size,mat,r,v,o)=>add(new T.Mesh(new T.BoxGeometry(...size),mats[mat]),r,v,o);
  box([2.16,1.19,1.08],'red',[0,4.28,.02],[0,1.45,1.2],{vs:[1,1.18,1.6],delay:.12});
  box([2.27,.18,1.19],'bright',[0,4.94,0],[0,2.23,1.05],{vs:[1,1,1.85],delay:.12});
  box([1.91,.71,.09],'black',[0,4.4,.6],[0,1.87,2.105],{delay:.12});
  box([1.76,.59,.045],'glass',[0,4.42,.66],[0,1.89,2.16],{delay:.12});
  box([1.53,.055,.022],'shine',[0,4.62,.69],[0,2.09,2.19],{delay:.12});
  box([.06,.61,.06],'red',[0,4.41,.698],[0,1.88,2.196],{delay:.12});
  box([1.97,.3,.18],'red',[0,3.93,.63],[0,1.18,2.13],{delay:.15});
  box([1.13,.22,.07],'black',[0,3.94,.75],[0,1.13,2.24],{delay:.15});
  for(let k=0;k<3;k++)box([1.08,.025,.025],'silver',[0,3.87+k*.065,.8],[0,1.06+k*.065,2.29],{delay:.15});
  box([2.31,.19,.18],'silver',[0,3.69,.63],[0,.69,2.18],{delay:.16});
  box([1.3,.65,.81],'black',[0,3.31,0],[0,.71,.15],{vs:[1.5,.6,2.8],delay:.22});
  box([1.64,.34,.9],'red',[0,2.88,0],[0,.68,-.45],{vs:[1.2,.7,2],delay:.24});
  box([.52,.24,.11],'yellow',[0,2.9,.51],[0,.85,-.45],{delay:.24});
  for(let k=0;k<3;k++)box([1.07,.11,.12],'silver',[0,3.13+k*.17,.46],[0,.86,-.23+k*.1],{vr:[P,0,0],delay:.22});
  // A broad red helmet and a visible silver face distinguish him from Optimus.
  box([.92,.77,.83],'red',[0,5.39,.02],[0,1.5,.53],{vs:[.06,.06,.06]});
  box([1.03,.19,.87],'bright',[0,5.8,.01],[0,1.5,.53],{vs:[.06,.06,.06]});
  box([.66,.59,.13],'silver',[0,5.35,.49],[0,1.5,.53],{vs:[.06,.06,.06]});
  box([.61,.1,.08],'black',[0,5.51,.58],[0,1.5,.53],{vs:[.06,.06,.06]});
  box([.11,.16,.1],'silver',[0,5.3,.59],[0,1.5,.53],{vs:[.06,.06,.06]});
  box([.27,.04,.04],'black',[0,5.16,.58],[0,1.5,.53],{vs:[.06,.06,.06]});
  for(const s of [-1,1]){
    box([.21,.07,.05],'eye',[s*.19,5.51,.63],[0,1.5,.53],{vs:[.06,.06,.06]});
    box([.16,.57,.69],'darkRed',[s*.51,5.37,-.04],[s*.04,1.5,.53],{vs:[.06,.06,.06]});
    box([.3,.22,.08],'light',[s*.86,3.95,.77],[s*.86,1.1,2.23],{delay:.15});
    box([.05,.61,.71],'glass',[s*1.095,4.4,.01],[s*1.095,1.86,1.42],{vs:[1,1,1.4],delay:.12});
    box([.07,.1,.34],'silver',[s*1.15,4.3,.32],[s*1.15,1.78,1.99],{delay:.12});
    const arm=s<0?'leftArm':'rightArm',leg=s<0?'leftLeg':'rightLeg';
    box([.81,.78,.96],'bright',[s*1.47,4.39,0],[s*.87,1.43,-.12],{vs:[.6,1.75,1.4],limb:arm,delay:.06});
    box([.53,.55,.61],'black',[s*1.49,3.72,0],[s*.87,.97,-.47],{vr:[P,0,0],limb:arm,delay:.1});
    box([.71,.78,.81],'red',[s*1.51,3.18,.06],[s*.87,1.43,-1.19],{vs:[.6,1.75,1.5],limb:arm,delay:.15});
    box([.45,.13,.07],'silver',[s*1.51,3.2,.51],[s*1.1,1.23,-1.19],{vr:[0,P,0],limb:arm,delay:.15});
    box([.54,.4,.61],'black',[s*1.51,2.6,.15],[s*.86,.8,-1.9],{vr:[P,0,0],limb:arm,delay:.18});
    box([.65,1.0,.75],'silver',[s*.58,2.32,-.02],[s*.57,.68,-.49],{vr:[P,0,0],limb:leg,delay:.18});
    box([.77,.29,.91],'red',[s*.58,1.82,.03],[s*.57,.77,-.98],{vr:[P,0,0],limb:leg,delay:.2});
    box([.83,1.17,.94],'red',[s*.58,1.13,0],[s*.56,1.51,-1.37],{vs:[1.3,1.2,1.55],limb:leg,delay:.24});
    box([.61,.7,.07],'darkRed',[s*.58,1.19,.51],[s*.57,1.47,-2.12],{limb:leg,delay:.24});
    box([.61,.11,.07],'yellow',[s*.58,1.55,.53],[s*.91,.83,-2.2],{limb:leg,delay:.24});
    box([.94,.47,1.34],'black',[s*.58,.25,.22],[s*.56,.73,-1.83],{vs:[1.2,.65,.55],limb:leg,delay:.27});
    box([.8,.12,.17],'silver',[s*.58,.16,.93],[s*.56,.65,-2.18],{limb:leg,delay:.27});
    box([.18,.25,.08],'tail',[s*.58,.44,-.5],[s*.96,1.13,-2.16],{limb:leg,delay:.27});
    // Rear door glass unfolds with each shin to form the back of the van.
    box([.77,.52,.055],'glass',[s*.58,1.15,-.51],[s*.56,1.78,-2.17],{limb:leg,delay:.24});
    for(const [r,v,limbName] of [[[s*1.13,3.98,-.2],[s*1.13,.44,1.3],arm],[[s*1.1,.98,-.12],[s*1.13,.44,-1.32],leg]]){
      const wheel=new T.Group();for(const [radius,width,mat] of [[.43,.27,'black'],[.26,.29,'silver'],[.09,.31,'black']]){const geo=new T.CylinderGeometry(radius,radius,width,16);geo.rotateZ(P);const mesh=new T.Mesh(geo,mats[mat]);mesh.castShadow=true;wheel.add(mesh);}add(wheel,r,v,{limb:limbName,wheel:true,delay:.2});
    }
  }
  box([1.95,1.27,.27],'red',[0,4.24,-.8],[0,2.19,-.46],{vr:[P,0,0],vs:[1.1,2.4,1],delay:.18});
  box([2.14,.1,.24],'bright',[0,4.92,-.68],[0,2.36,-.43],{vs:[1,1,12],delay:.18});
  box([2.25,.17,.16],'silver',[0,2.79,-.55],[0,.67,-2.18],{delay:.25});
  const pivots={leftLeg:new T.Vector3(-.58,2.8,0),rightLeg:new T.Vector3(.58,2.8,0),leftArm:new T.Vector3(-1.47,4.6,0),rightArm:new T.Vector3(1.47,4.6,0)};
  const q=new T.Quaternion(),axis=new T.Vector3(1,0,0);
  function update(blend,phase,speed,wheelAngle){
    for(const p of parts){let f=T.MathUtils.clamp((blend-p.delay)/(1-p.delay),0,1);f=f*f*(3-2*f);p.mesh.position.lerpVectors(p.r.p,p.v.p,f);p.mesh.scale.lerpVectors(p.r.s,p.v.s,f);p.mesh.quaternion.slerpQuaternions(p.r.q,p.v.q,f);
      if(p.limb&&blend<1&&speed>.01){const a=Math.sin(phase+(p.limb.startsWith('left')?0:Math.PI))*Math.min(speed/5,1)*(1-blend)*(p.limb.endsWith('Leg')?.37:-.28);q.setFromAxisAngle(axis,a);p.mesh.position.sub(pivots[p.limb]).applyQuaternion(q).add(pivots[p.limb]);p.mesh.quaternion.premultiply(q);}
      if(p.wheel&&blend>.99){q.setFromAxisAngle(axis,wheelAngle);p.mesh.quaternion.multiply(q);}
    }
  }
  update(0,0,0,0);const rig={group,parts,update};return raw?rig:refitLegacyRig(T,'ironhide',rig);
}
