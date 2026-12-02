const designs={
  jazz:{name:'Jazz',kind:'coupe',body:'#e6e7e2',bright:'#faf8ed',accent:'#264b7b',helmet:'#252c34',forearm:'#e1e5e4',shin:'#e4e7e3',thigh:'#b7c3c8'},
  sideswipe:{name:'Sideswipe',kind:'wedge',body:'#be322c',bright:'#e4513b',accent:'#252b32',helmet:'#242b33',forearm:'#c1c9cb',shin:'#bd322d',thigh:'#b5c0c6'},
  mirage:{name:'Mirage',kind:'formula',body:'#2b69a5',bright:'#528fbb',accent:'#efeee5',helmet:'#2e679f',forearm:'#e3e6e2',shin:'#e3e6e2',thigh:'#a6b4bd'},
  bluestreak:{name:'Bluestreak',kind:'coupe',body:'#abb5ba',bright:'#d2d9d9',accent:'#2b3139',helmet:'#3b424b',forearm:'#ac3e36',shin:'#aeb8bd',thigh:'#ad4138'},
  sunstreaker:{name:'Sunstreaker',kind:'wedge',body:'#dcaf27',bright:'#f3d04d',accent:'#262f36',helmet:'#e3b933',forearm:'#aebbc1',shin:'#dfb431',thigh:'#b8c2c6'},
  brawn:{name:'Brawn',kind:'jeep',body:'#476a3e',bright:'#66864b',accent:'#dcac32',helmet:'#4a5739',forearm:'#a7b2b6',shin:'#4c7042',thigh:'#acb6b8',scale:.74}
};
export const reinforcementIds=Object.keys(designs);

// Shared panel rig, with distinct coupe, wedge, Formula racer and off-road bodies.
export function createReinforcement(T,id){
  const d=designs[id];if(!d)throw new Error('Unknown Autobot reinforcement: '+id);
  const group=new T.Group();group.name=d.name;group.userData.vehicle=d.kind;
  group.scale.setScalar(d.scale||1);
  const P=Math.PI/2,tiny=[.035,.035,.035],parts=[],formula=d.kind==='formula',jeep=d.kind==='jeep',wedge=d.kind==='wedge';
  const palette={...d,dark:'#252c32',silver:'#bcc8cc',glass:'#3e7083',shine:'#a5cfda',eye:'#9ff4ff',light:'#fff0c3',tail:'#e7593e',stripe:'#d24b3b',white:'#eeeede',blue:'#2864a2'};
  const materials={};for(const key of ['body','bright','accent','helmet','forearm','shin','thigh','dark','silver','glass','shine','eye','light','tail','stripe','white','blue'])materials[key]=new T.MeshStandardMaterial({color:palette[key],metalness:key==='silver'?.62:.32,roughness:key==='glass'?.18:.43,...(key==='eye'?{emissive:palette.eye,emissiveIntensity:1.1}:{})});
  const pose=(p,r=[0,0,0],s=[1,1,1])=>({p:new T.Vector3(...p),q:new T.Quaternion().setFromEuler(new T.Euler(...r)),s:new T.Vector3(...s)});
  function add(mesh,r,v,o={}){mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);parts.push({mesh,r:pose(r,o.rr,o.rs),v:pose(v,o.vr,o.vs),limb:o.limb,wheel:o.wheel,delay:o.delay||0});return mesh;}
  const box=(size,mat,r,v,o)=>add(new T.Mesh(new T.BoxGeometry(...size),materials[mat]),r,v,o);
  const cyl=(ra,rb,h,mat,r,v,o)=>add(new T.Mesh(new T.CylinderGeometry(ra,rb,h,16),materials[mat]),r,v,o);
  const width=formula?1.6:jeep?2.13:2.2,front=formula?2.9:jeep?2.18:2.24,rear=formula?-2.4:jeep?-1.72:-2.12;
  // The hood becomes the chest; the waist folds into the central chassis.
  box([2.06,1.13,1.04],'body',[0,4.47,0],[0,jeep?1.01:.64,formula?1.16:1.25],{vs:formula?[.45,.35,3.3]:jeep?[1,.66,1.65]:[1,.45,1.8],delay:.12});
  box([2.18,.2,1.12],'bright',[0,5.1,0],[0,jeep?1.48:.95,1.29],{vs:formula?[.4,.65,2.7]:jeep?[1,.8,1.5]:[1,.55,1.6],vr:wedge?[.1,0,0]:[0,0,0],delay:.12});
  box([1.25,.8,.9],'dark',[0,3.42,0],[0,.43,0],{vs:[width/1.25,.6,formula?3.3:3.8],delay:.2});
  box([1.68,.42,.96],jeep?'accent':'body',[0,2.91,0],[0,.48,-.7],{vs:[1.18,.65,2],delay:.23});
  for(let i=0;i<3;i++)box([1.04,.11,.13],'silver',[0,3.18+i*.18,.51],[0,.6,-.48+i*.14],{vr:[P,0,0],delay:.2});
  if(jeep)box([1.92,.98,.15],'accent',[0,4.39,.62],[0,.63,-.12],{vr:[P,0,0],vs:[.9,.65,1],delay:.15});
  if(!formula){
    // Windscreen, roof and rear glass remain one recognizable cabin.
    const roofY=jeep?2.2:wedge?1.31:1.52,glassY=jeep?1.8:wedge?1.13:1.24;
    box([1.85,.18,1.4],'body',[0,4.57,-1.03],[0,roofY,-.34],{rs:[1,.8,.5],delay:.16});
    box([1.7,.71,.09],'dark',[0,wedge?4.49:4.52,wedge?.62:-1.33],[0,glassY,.38],{vr:jeep?[-.11,0,0]:[-.7,0,0],delay:.14});
    box([1.54,.59,.045],'glass',[0,wedge?4.51:4.54,wedge?.684:-1.39],[0,glassY+.02,.45],{vr:jeep?[-.11,0,0]:[-.7,0,0],delay:.14});
    box([1.26,.045,.02],'shine',[0,wedge?4.72:4.75,wedge?.722:-1.42],[0,glassY+.2,jeep?.47:.27],{vr:jeep?[-.11,0,0]:[-.7,0,0],delay:.14});
    box([1.58,.58,.07],'glass',[0,4.24,-1.12],[0,glassY-.04,-1.12],{vr:jeep?[.07,0,0]:[.7,0,0],delay:.18});
    box([1.94,.48,1.0],'body',[0,4.1,-.87],[0,jeep?1.1:.69,-1.54],{rs:[1,1,.5],delay:.2});
  }else{
    box([1.2,.65,1.9],'body',[0,4.29,-.8],[0,.74,-.65],{rs:[1,1,.3],delay:.15});
    box([.7,.15,.96],'dark',[0,4.51,-.94],[0,1.04,-.68],{rs:[1,1,.3],delay:.15});
    box([.45,.23,.5],'dark',[0,4.53,-1.02],[0,1.12,-.96],{rs:[1,1,.3],delay:.15});
    box([.68,.37,.08],'glass',[0,4.35,.65],[0,1.07,.01],{vr:[-.55,0,0],delay:.14});
    box([.26,1.0,.04],'white',[0,4.46,.55],[0,1.045,1.3],{vr:[-P,0,0],vs:[1,2.8,1],delay:.12});
    box([2.74,.14,.52],'white',[0,4.3,-1.08],[0,.31,2.87],{rs:[.7,1,1],delay:.23});
    box([2.65,.18,.62],'body',[0,4.9,-1.03],[0,1.14,-2.42],{delay:.18});
    for(const s of [-1,1])box([.17,.9,.42],'white',[s*1.13,4.4,-1.1],[s*1.19,.73,-2.42],{delay:.18});
    for(const s of [-1,1])box([.15,.35,.23],'body',[s*.3,4.1,-1],[s*.27,.43,2.85],{rs:tiny,delay:.23});
  }
  // Individual helmet silhouettes and faces.
  box([.94,.83,.83],'helmet',[0,5.57,0],[0,.72,-.5],{vs:tiny});
  box([.28,.88,.89],id==='jazz'?'dark':'bright',[0,5.63,.01],[0,.72,-.5],{vs:tiny});
  box([.67,.54,.14],'silver',[0,5.49,.49],[0,.72,-.5],{vs:tiny});
  box([.63,.13,.09],'dark',[0,5.68,.59],[0,.72,-.5],{vs:tiny});
  if(id==='jazz')box([.6,.085,.055],'eye',[0,5.68,.65],[0,.72,-.5],{vs:tiny});
  else for(const s of [-1,1])box([.21,.065,.045],'eye',[s*.19,5.68,.65],[0,.72,-.5],{vs:tiny});
  box([.12,.18,.1],'silver',[0,5.48,.61],[0,.72,-.5],{vs:tiny});
  box([.31,.045,.035],'dark',[0,5.3,.58],[0,.72,-.5],{vs:tiny});
  for(const s of [-1,1]){
    box([id==='sunstreaker'?.31:.18,id==='jazz'?.53:.65,.66],id==='sunstreaker'?'silver':'helmet',[s*(id==='sunstreaker'?.61:.52),5.58,-.04],[0,.72,-.5],{rr:id==='jazz'?[0,0,-s*.2]:[0,0,0],vs:tiny});
    const arm=s<0?'leftArm':'rightArm',leg=s<0?'leftLeg':'rightLeg';
    box([.82,.8,.99],'body',[s*1.43,4.49,0],[s*(formula?.6:.9),jeep?.93:.61,.18],{vs:formula?[.7,.6,1.8]:[.7,.65,1.7],limb:arm,delay:.07});
    box([.51,.61,.66],'dark',[s*1.48,3.77,0],[s*(formula?.58:.89),jeep?.77:.45,.35],{vr:[P,0,0],limb:arm,delay:.12});
    box([.73,.86,.82],'forearm',[s*1.5,3.18,.06],[s*(formula?.64:.9),jeep?.89:.63,-.65],{vr:[P,0,0],vs:formula?[.8,.8,.6]:[.8,1,.65],limb:arm,delay:.17});
    const fist=box([.55,.42,.62],'dark',[s*1.5,2.56,.14],[s*(formula?.64:.86),.45,-1.34],{vr:[P,0,0],vs:[.7,.8,.7],limb:arm,delay:.21});
    if(s>0)group.userData.hand=fist;
    box([.72,1.03,.81],'thigh',[s*.57,2.34,0],[s*.54,.48,1.03],{vr:[P,0,0],vs:[1,.8,.6],limb:leg,delay:.2});
    box([.87,.33,.96],'body',[s*.57,1.82,.04],[s*.56,.53,-.7],{vr:[P,0,0],vs:[1,1,.7],limb:leg,delay:.23});
    box([.9,1.18,1.03],'shin',[s*.57,1.13,0],[s*.56,jeep?.91:.64,-1.38],{vr:[P,0,0],vs:[1.12,1,.56],limb:leg,delay:.26});
    box([.64,.68,.09],'accent',[s*.57,1.25,.57],[s*.56,.86,-1.45],{vr:[P,0,0],limb:leg,delay:.26});
    box([1.02,.46,1.48],formula?'body':jeep?'dark':'body',[s*.57,.25,.27],[s*.56,.4,-1.97],{vs:[1.12,.6,.37],limb:leg,delay:.29});
    box([.2,.14,.07],'tail',[s*.57,.35,-.52],[s*.88,jeep?.99:.66,rear-.03],{limb:leg,delay:.29});
    if(!formula){
      const doorWing=id==='bluestreak'||id==='jazz';
      box([.13,.87,1.14],'body',[s*(doorWing?1.34:1.13),4.61,doorWing?-.72:-.66],[s*1.03,jeep?1.54:1.0,-.33],{rr:doorWing?[0,-s*.48,-s*.18]:[0,0,0],rs:[1,1,doorWing?.9:.5],delay:.12});
      box([.04,.5,.88],'glass',[s*(doorWing?1.43:1.16),4.84,doorWing?-.72:-.67],[s*1.108,jeep?1.78:1.19,-.32],{rr:doorWing?[0,-s*.48,-s*.18]:[0,0,0],delay:.12});
    }
    for(const [rz,vz,limb]of [[4.08,formula?1.55:1.34,arm],[1.07,formula?-1.75:-1.28,leg]]){
      const wheel=new T.Group(),radius=jeep?.48:formula?.48:.37;
      for(const [ra,w,mat]of [[radius,formula?.52:jeep?.38:.28,'dark'],[radius*.59,formula?.55:jeep?.41:.31,'silver'],[radius*.22,formula?.57:jeep?.43:.33,'dark']]){const geo=new T.CylinderGeometry(ra,ra,w,16);geo.rotateZ(P);const mesh=new T.Mesh(geo,materials[mat]);mesh.castShadow=true;wheel.add(mesh);}
      add(wheel,[s*1.13,rz,-.3],[s*(formula?1.25:1.13),radius+.025,vz],{limb,wheel:true,delay:.23});
    }
    if(jeep||id==='bluestreak'){
      const count=id==='bluestreak'?2:1;for(let i=0;i<count;i++)cyl(jeep?.19:.125,jeep?.19:.125,.1,'light',[s*(.65+i*.26),4.23,.64],[s*(.7+i*.25),jeep?1.09:.62,front],{rr:[P,0,0],vr:[P,0,0],delay:.14});
    }else if(!formula)box([.56,.19,.1],'light',[s*.74,4.24,.64],[s*.77,.61,front],{delay:.14});
  }
  if(!formula){
    box([width,.16,.19],'silver',[0,3.87,.63],[0,jeep?.65:.31,front+.02],{delay:.17});
    box([1.0,.2,.08],'dark',[0,4.19,.65],[0,jeep?1.02:.55,front+.02],{delay:.14});
    if(jeep)for(let i=0;i<7;i++)box([.045,.25,.045],'silver',[-.42+i*.14,4.19,.71],[-.42+i*.14,1.02,front+.08],{delay:.14});
    if(wedge){
      box([1.75,.12,1.3],'accent',[0,4.02,-1.12],[0,.94,-1.25],{rs:[1,1,.5],delay:.2});
      for(let i=0;i<5;i++)box([1.64,.05,.09],'silver',[0,3.86+i*.15,-1.2],[0,1.02,-1.68+i*.23],{delay:.2});
    }
    if(id==='jazz'){
      box([.3,1.03,.035],'accent',[0,4.48,.55],[0,1.028,1.26],{vr:[-P,0,0],vs:[1,1.65,1],delay:.12});
      for(const s of [-1,1])box([.1,1.03,.035],'stripe',[s*.25,4.48,.57],[s*.25,1.03,1.26],{vr:[-P,0,0],vs:[1,1.65,1],delay:.12});
      box([2.5,.14,.65],'body',[0,4.67,-1.2],[0,1.05,-2.03],{delay:.2});
      for(const s of [-1,1])box([.16,.48,.46],'dark',[s*1.08,4.4,-1.2],[s*1.08,.83,-2.03],{delay:.2});
      // His racing number 4 uses actual panel geometry rather than a texture.
      box([.065,.38,.025],'dark',[.67,4.58,.563],[.67,1.035,1.26],{vr:[-P,0,0],delay:.12});
      box([.31,.065,.025],'dark',[.55,4.48,.565],[.55,1.035,1.16],{vr:[-P,0,0],delay:.12});
      box([.065,.24,.025],'dark',[.42,4.63,.563],[.42,1.035,1.31],{vr:[-P,0,0],delay:.12});
    }
    if(id==='sunstreaker')for(const s of [-1,1]){
      box([.52,.88,.63],'silver',[s*.53,5.28,-.92],[s*.5,1.12,-1.19],{delay:.18});
      cyl(.15,.15,1.1,'silver',[s*.62,5.8,-.93],[s*.65,1.2,-1.25],{vr:[P,0,0],delay:.18});
    }
    if(id==='bluestreak'){
      box([1.55,.86,.04],'accent',[0,4.5,.56],[0,1.03,1.26],{vr:[-P,0,0],vs:[1,1.7,1],delay:.12});
      for(const s of [-1,1])cyl(.12,.2,1.25,'silver',[s*1.15,5.33,-.51],[s*.8,.67,-1.1],{rr:[.6,0,0],vr:[P,0,0],delay:.18});
    }
    if(jeep){
      const spare=new T.Group();for(const [ra,h,mat]of [[.48,.31,'dark'],[.27,.34,'silver']]){const mesh=new T.Mesh(new T.CylinderGeometry(ra,ra,h,16),materials[mat]);mesh.geometry.rotateX(P);mesh.castShadow=true;spare.add(mesh);}add(spare,[0,4.35,-1.41],[0,1.36,-1.97],{delay:.19});
      box([1.8,.1,1.1],'dark',[0,4.18,-1.18],[0,2.32,-.45],{rs:[1,1,.5],delay:.17});
      for(const s of [-1,1])box([.13,.12,1.65],'silver',[s*.75,4.5,-1.18],[s*.75,2.41,-.45],{rr:[P,0,0],delay:.17});
    }
  }
  const pivots={leftLeg:new T.Vector3(-.57,2.82,0),rightLeg:new T.Vector3(.57,2.82,0),leftArm:new T.Vector3(-1.43,4.68,0),rightArm:new T.Vector3(1.43,4.68,0)},axis=new T.Vector3(1,0,0),q=new T.Quaternion();
  function update(blend,phase=0,speed=0,wheelAngle=0){for(const p of parts){let f=T.MathUtils.clamp((blend-p.delay)/(1-p.delay),0,1);f=f*f*(3-2*f);p.mesh.position.lerpVectors(p.r.p,p.v.p,f);p.mesh.quaternion.slerpQuaternions(p.r.q,p.v.q,f);p.mesh.scale.lerpVectors(p.r.s,p.v.s,f);if(p.limb&&blend<1&&speed>.01){const a=Math.sin(phase+(p.limb.startsWith('left')?0:Math.PI))*Math.min(speed/5,1)*(1-blend)*(p.limb.endsWith('Leg')?.38:-.28);q.setFromAxisAngle(axis,a);p.mesh.position.sub(pivots[p.limb]).applyQuaternion(q).add(pivots[p.limb]);p.mesh.quaternion.premultiply(q);}if(p.wheel&&blend>.99){q.setFromAxisAngle(axis,wheelAngle);p.mesh.quaternion.multiply(q);}}group.userData.form=blend>.999?'vehicle':blend<.001?'robot':'transforming';}
  update(0);return{group,parts,update,hand:group.userData.hand};
}
