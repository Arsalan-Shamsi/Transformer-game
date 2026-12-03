import {createIronhide} from './ironhide.js';
import {createReinforcement,reinforcementIds} from './autobot-reinforcements.js';
import {refitLegacyRig} from './g1-refit.js';

export function createAutobot(T,id){
  return refitLegacyRig(T,id,createOriginalAutobot(T,id));
}
function createOriginalAutobot(T,id){
  if(reinforcementIds.includes(id))return createReinforcement(T,id);
  if(id==='ratchet')return createRatchet(T);
  if(id!=='wheeljack'&&id!=='bumblebee')throw new Error('Unknown Autobot');
  const bee=id==='bumblebee',group=new T.Group();group.name=bee?'Bumblebee':'Wheeljack';
  if(bee)group.scale.setScalar(.79);
  const parts=[],P=Math.PI/2,palette={body:bee?'#e0ad25':'#e4e5de',bright:bee?'#f6cd44':'#f3f2e9',accent:bee?'#b87b20':'#33855c',stripe:bee?'#e9bd39':'#c63a36',dark:'#252c33',silver:'#b7c2c6',glass:'#508795',eye:'#8ee8f2',light:'#fff1c5',tail:'#dd4e37'};
  const mats=Object.fromEntries(Object.entries(palette).map(([key,color])=>[key,new T.MeshStandardMaterial({color,metalness:key==='silver'?.6:.3,roughness:key==='glass'?.18:.43,...(key==='eye'?{emissive:'#60d4ee',emissiveIntensity:1.5}:{})})]));
  const pose=(p,r=[0,0,0],s=[1,1,1])=>({p:new T.Vector3(...p),q:new T.Quaternion().setFromEuler(new T.Euler(...r)),s:new T.Vector3(...s)});
  function add(mesh,r,v,o={}){mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);parts.push({mesh,r:pose(r,o.rr,o.rs),v:pose(v,o.vr,o.vs),limb:o.limb,wheel:o.wheel,delay:o.delay||0});return mesh;}
  const box=(size,mat,r,v,o)=>add(new T.Mesh(new T.BoxGeometry(...size),mats[mat]),r,v,o);
  box([2.0,1.16,1.01],'body',[0,4.35,0],[0,.65,.11],{vs:[1,.68,2.48],delay:.12});
  box([2.12,.17,1.11],'bright',[0,4.99,0],[0,bee?1.5:1.39,-.14],{vs:[1,1,.91],delay:.12});
  box([1.75,.65,.08],'dark',[0,4.52,.565],[0,bee?1.22:1.13,bee?.87:.48],{vr:[-.72,0,0],delay:.13});
  box([1.59,.53,.04],'glass',[0,4.54,.619],[0,bee?1.26:1.17,bee?.91:.52],{vr:[-.72,0,0],delay:.13});
  box([1.3,.05,.02],'silver',[0,4.73,.648],[0,bee?1.4:1.32,bee?.76:.39],{vr:[-.72,0,0],delay:.13});
  box([1.96,.33,.12],'accent',[0,3.94,.58],[0,.66,1.43],{vs:[1,.65,1],delay:.15});
  box([1.08,.17,.065],'dark',[0,3.97,.67],[0,.43,1.99],{delay:.16});
  box([2.08,.15,.19],'silver',[0,3.72,.61],[0,.28,2.01],{delay:.17});
  box([1.24,.67,.82],'dark',[0,3.36,0],[0,.36,-.07],{vs:[1.4,.6,2.5],delay:.2});
  for(let k=0;k<3;k++)box([1.03,.1,.11],'silver',[0,3.18+k*.17,.46],[0,.57,-.15+k*.15],{vr:[P,0,0],delay:.2});
  box([1.66,.35,.91],'body',[0,2.93,0],[0,.36,-.71],{vs:[1.1,.6,2],delay:.23});
  box([.51,.23,.1],'accent',[0,2.95,.51],[0,.58,-.66],{delay:.23});
  // Helmets use different silhouettes, including Bumblebee's short horns.
  box([.92,.81,.84],'body',[0,5.47,0],[0,.77,-.1],{vs:[.06,.06,.06]});
  box([.66,.54,.13],'silver',[0,5.4,.49],[0,.77,-.1],{vs:[.06,.06,.06]});
  box([.61,.1,.07],'dark',[0,5.57,.57],[0,.77,-.1],{vs:[.06,.06,.06]});
  box([.11,.14,.09],'silver',[0,5.37,.59],[0,.77,-.1],{vs:[.06,.06,.06]});
  box([.27,.04,.035],'dark',[0,5.23,.57],[0,.77,-.1],{vs:[.06,.06,.06]});
  if(!bee){
    box([.69,.26,.1],'dark',[0,5.23,.58],[0,.76,-.1],{vs:[.06,.06,.06]});
    for(let k=0;k<3;k++)box([.54,.035,.025],'silver',[0,5.15+k*.07,.646],[0,.76,-.1],{vs:[.06,.06,.06]});
    box([2.4,.14,.49],'bright',[0,4.55,-.85],[0,1.14,-1.91],{delay:.18});
    for(const s of [-1,1])box([.13,.45,.37],'accent',[s*1.08,4.32,-.85],[s*1.08,.89,-1.91],{delay:.18});
  }else{
    add(new T.Mesh(new T.SphereGeometry(1,16,10),mats.body),[0,4.38,-.68],[0,1.02,-.41],{rs:[.82,.52,.26],vs:[1.02,.64,1.14],delay:.16});
  }
  for(const s of [-1,1]){
    const arm=s<0?'leftArm':'rightArm',leg=s<0?'leftLeg':'rightLeg';
    box([.21,.07,.04],'eye',[s*.18,5.57,.615],[0,.77,-.1],{vs:[.06,.06,.06]});
    if(bee)box([.16,.4,.21],'bright',[s*.48,5.88,.01],[s*.04,.77,-.1],{rr:[0,0,-s*.3],vs:[.06,.06,.06]});
    else{
      box([.19,.74,.53],'silver',[s*.55,5.45,-.02],[s*.04,.77,-.1],{vs:[.06,.06,.06]});
      box([.1,.43,.34],'eye',[s*.69,5.47,.02],[s*.04,.77,-.1],{vs:[.06,.06,.06]});
    }
    box([.79,.77,.93],'body',[s*1.41,4.42,0],[s*.88,.57,.48],{vs:[.7,.65,1.4],limb:arm,delay:.07});
    box([.49,.55,.61],'dark',[s*1.45,3.76,0],[s*.89,.48,-.13],{vr:[P,0,0],limb:arm,delay:.11});
    box([.69,.79,.78],'body',[s*1.48,3.23,.04],[s*.88,.58,-.79],{vr:[P,0,0],vs:[.7,1,.7],limb:arm,delay:.15});
    box([.45,.14,.08],'accent',[s*1.48,3.26,.48],[s*1.01,.53,-.79],{vr:[0,P,0],limb:arm,delay:.15});
    box([.52,.4,.61],'dark',[s*1.48,2.62,.14],[s*.87,.47,-1.41],{vr:[P,0,0],limb:arm,delay:.18});
    box([.65,1.01,.75],'silver',[s*.57,2.37,0],[s*.55,.5,.53],{vr:[P,0,0],limb:leg,delay:.19});
    box([.79,.3,.92],'accent',[s*.57,1.87,.06],[s*.55,.51,1.08],{vr:[P,0,0],limb:leg,delay:.22});
    box([.85,1.18,.96],'body',[s*.57,1.17,0],[s*.55,.57,1.38],{vr:[P,0,0],vs:[1.1,.8,.65],limb:leg,delay:.24});
    box([.61,.73,.07],'accent',[s*.57,1.25,.53],[s*.55,.91,1.38],{vr:[P,0,0],limb:leg,delay:.24});
    if(!bee)box([.13,.73,.035],'stripe',[s*.57,1.25,.58],[s*.55,.94,1.38],{vr:[P,0,0],limb:leg,delay:.24});
    box([.95,.47,1.39],bee?'dark':'body',[s*.57,.25,.25],[s*.55,.49,1.85],{vs:[1.1,.65,.35],limb:leg,delay:.27});
    box([.34,.2,.08],'light',[s*.57,.35,.99],[s*.78,.69,2.02],{limb:leg,delay:.27});
    box([.21,.16,.07],'tail',[s*.57,.31,-.5],[s*.84,.63,-1.93],{limb:leg,delay:.27});
    box([.05,.45,.64],'glass',[s*1.02,4.46,.01],[s*1.02,1.02,-.2],{vs:[1,1,1.3],limb:arm,delay:.1});
    for(const [r,v,limbName]of [[[s*1.09,4.04,-.17],[s*1.02,.35,1.27],arm],[[s*1.06,.96,-.13],[s*1.02,.35,-1.22],leg]]){
      const wheel=new T.Group();for(const [radius,width,mat]of [[.35,.24,'dark'],[.21,.26,'silver'],[.075,.28,'dark']]){const geo=new T.CylinderGeometry(radius,radius,width,14);geo.rotateZ(P);const mesh=new T.Mesh(geo,mats[mat]);mesh.castShadow=true;wheel.add(mesh);}add(wheel,r,v,{limb:limbName,wheel:true,delay:.2});
    }
  }
  box([1.76,.73,.24],'body',[0,4.29,-.73],[0,1.15,-.49],{vr:[P,0,0],vs:[1,.9,1],delay:.17});
  box([1.86,.62,.74],'body',[0,4.18,-.8],[0,.62,-1.48],{rs:[.7,1,.3],vs:[1,.9,1.3],delay:.18});
  box([1.63,.46,.07],'glass',[0,4.31,-.9],[0,1.03,-.98],{vr:[.68,0,0],delay:.17});
  box([2.07,.14,.17],'silver',[0,2.8,-.54],[0,.28,-1.96],{delay:.25});
  const pivots={leftLeg:new T.Vector3(-.57,2.85,0),rightLeg:new T.Vector3(.57,2.85,0),leftArm:new T.Vector3(-1.41,4.6,0),rightArm:new T.Vector3(1.41,4.6,0)},q=new T.Quaternion(),axis=new T.Vector3(1,0,0);
  function update(blend,phase,speed,wheelAngle=0){for(const p of parts){let f=T.MathUtils.clamp((blend-p.delay)/(1-p.delay),0,1);f=f*f*(3-2*f);p.mesh.position.lerpVectors(p.r.p,p.v.p,f);p.mesh.scale.lerpVectors(p.r.s,p.v.s,f);p.mesh.quaternion.slerpQuaternions(p.r.q,p.v.q,f);if(p.limb&&blend<1&&speed>.01){const a=Math.sin(phase+(p.limb.startsWith('left')?0:Math.PI))*Math.min(speed/5,1)*(1-blend)*(p.limb.endsWith('Leg')?.38:-.28);q.setFromAxisAngle(axis,a);p.mesh.position.sub(pivots[p.limb]).applyQuaternion(q).add(pivots[p.limb]);p.mesh.quaternion.premultiply(q);}if(p.wheel&&blend>.99){q.setFromAxisAngle(axis,wheelAngle);p.mesh.quaternion.multiply(q);}}}
  update(0,0,0);return{group,parts,update};
}

function createRatchet(T){
  const rig=createIronhide(T,{raw:true});rig.group.name='Ratchet';
  const replacements={'b52d29':'e6e8e5','db4938':'faf9ee','842523':'b4443b','e2b357':'c44b42'},seen=new Set();
  rig.group.traverse(mesh=>{if(!mesh.isMesh||seen.has(mesh.material))return;seen.add(mesh.material);const color=replacements[mesh.material.color.getHexString()];if(color)mesh.material.color.set('#'+color);});
  const red=new T.MeshStandardMaterial({color:'#ca403b',metalness:.25,roughness:.4}),white=new T.MeshStandardMaterial({color:'#f1f1e8',metalness:.2,roughness:.5}),silver=new T.MeshStandardMaterial({color:'#b8c5ca',metalness:.6,roughness:.3});
  const pose=(p,r=[0,0,0],s=[1,1,1])=>({p:new T.Vector3(...p),q:new T.Quaternion().setFromEuler(new T.Euler(...r)),s:new T.Vector3(...s)});
  function part(size,mat,r,v,o={}){const mesh=new T.Mesh(new T.BoxGeometry(...size),mat);mesh.castShadow=true;rig.group.add(mesh);rig.parts.push({mesh,r:pose(r,o.rr),v:pose(v,o.vr,o.vs),limb:o.limb,delay:o.delay||0});}
  for(const s of [-1,1]){
    const limb=s<0?'leftArm':'rightArm';
    part([.64,.64,.06],white,[s*1.9,4.39,.02],[s*1.125,1.52,-.66],{rr:[0,Math.PI/2,0],vr:[0,Math.PI/2,0],limb,delay:.1});
    part([.16,.47,.035],red,[s*1.94,4.39,.02],[s*1.165,1.52,-.66],{rr:[0,Math.PI/2,0],vr:[0,Math.PI/2,0],limb,delay:.1});
    part([.47,.16,.035],red,[s*1.96,4.39,.02],[s*1.185,1.52,-.66],{rr:[0,Math.PI/2,0],vr:[0,Math.PI/2,0],limb,delay:.1});
    part([.38,.21,.3],red,[s*.51,4.92,-.94],[s*.51,2.57,.26],{delay:.17});
  }
  part([1.49,.12,.33],silver,[0,4.77,-.94],[0,2.42,.26],{delay:.17});
  part([.23,.17,.11],red,[0,5.83,.23],[0,1.51,.54],{vs:[.06,.06,.06]});
  rig.update(0,0,0,0);return rig;
}
