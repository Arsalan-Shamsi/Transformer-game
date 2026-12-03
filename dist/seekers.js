// Shared Seeker engineering, distinct G1-inspired colors for each character.
export function createSeeker(T,id) {
  const variants={starscream:{name:'Starscream',body:'#c2c8ce',chest:'#bb3c36',limb:'#285483',stripe:'#dc4a43',wing:'#c5cbd1'},thundercracker:{name:'Thundercracker',body:'#356ea8',chest:'#3e80b8',limb:'#27558a',stripe:'#cfdfed',wing:'#3979b4'},skywarp:{name:'Skywarp',body:'#30313e',chest:'#685085',limb:'#776094',stripe:'#b58cd0',wing:'#30323e'}};
  const variant=variants[id];if(!variant)throw new Error('Unknown Seeker');
  const group=new T.Group();group.name=variant.name;const parts=[],P=Math.PI/2;
  const palette={...variant,silver:'#bdc8ce',dark:'#222733',black:'#1a1e27',gold:'#e3bd68',glass:'#efcf85',eye:'#ff5b50',purple:'#9267b6'};
  const mats={};for(const [k,color]of Object.entries(palette)){if(k==='name')continue;mats[k]=new T.MeshStandardMaterial({color,metalness:k==='silver'?.6:.35,roughness:k==='glass'?.2:.42,...(k==='eye'?{emissive:'#ff3020',emissiveIntensity:1.3}:{})});}
  const pose=(p,r=[0,0,0],s=[1,1,1])=>({p:new T.Vector3(...p),q:new T.Quaternion().setFromEuler(new T.Euler(...r)),s:new T.Vector3(...s)});
  function add(mesh,r,v,o={}){mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);parts.push({mesh,r:pose(r,o.rr,o.rs),v:pose(v,o.vr,o.vs),limb:o.limb,delay:o.delay||0});return mesh;}
  const box=(size,mat,r,v,o)=>add(new T.Mesh(new T.BoxGeometry(...size),mats[mat]),r,v,o);
  const cylinder=(radius,len,mat,r,v,o)=>add(new T.Mesh(new T.CylinderGeometry(radius,radius,len,12),mats[mat]),r,v,o);
  box([1.92,1.24,1.02],'chest',[0,4.72,0],[0,.57,.04],{vs:[.78,.52,2.1],delay:.13});
  box([.67,.98,.21],'dark',[0,4.75,.6],[0,.82,.98],{vr:[P,0,0],delay:.13});
  box([.53,.82,.12],'glass',[0,4.77,.77],[0,1.0,1.03],{rr:[-.12,0,0],vr:[P-.12,0,0],delay:.13});
  box([.055,.84,.03],'gold',[0,4.78,.84],[0,1.07,1.03],{rr:[-.12,0,0],vr:[P-.12,0,0],delay:.13});
  box([1.18,.66,.83],'dark',[0,3.76,0],[0,.41,-.48],{vs:[1,.7,1.6],delay:.19});
  box([1.61,.42,.91],'body',[0,3.14,0],[0,.43,-1.15],{vs:[.9,.7,1.7],delay:.22});
  box([.47,.28,.11],'silver',[0,3.16,.51],[0,.81,-1.17],{vr:[P,0,0],delay:.22});
  for(let k=0;k<3;k++)box([.95,.1,.1],'silver',[0,3.57+k*.17,.47],[0,.75,-.46+k*.12],{vr:[P,0,0],delay:.19});
  box([.93,.8,.83],'black',[0,5.88,0],[0,.46,-.15],{vs:[.06,.06,.06]});
  box([1.04,.18,.91],'dark',[0,6.31,-.02],[0,.46,-.15],{vs:[.06,.06,.06]});
  box([.66,.55,.13],'silver',[0,5.84,.48],[0,.46,-.15],{vs:[.06,.06,.06]});
  box([.62,.11,.06],'black',[0,6.01,.56],[0,.46,-.15],{vs:[.06,.06,.06]});
  box([.1,.16,.075],'silver',[0,5.8,.59],[0,.46,-.15],{vs:[.06,.06,.06]});
  box([.27,.04,.035],'dark',[0,5.66,.56],[0,.46,-.15],{vs:[.06,.06,.06]});
  for(const s of [-1,1]){
    const arm=s<0?'leftArm':'rightArm',leg=s<0?'leftLeg':'rightLeg';
    box([.22,.07,.04],'eye',[s*.18,6.01,.605],[0,.46,-.15],{vs:[.06,.06,.06]});
    box([.17,.65,.65],'dark',[s*.52,5.86,-.03],[s*.04,.46,-.15],{vs:[.06,.06,.06]});
    // Tall shoulder intakes become the two air intakes beside the cockpit.
    box([.48,1.3,.82],'body',[s*.93,5.02,-.02],[s*.75,.58,.61],{vr:[P,0,0],vs:[1,1,1],delay:.08});
    box([.38,.61,.07],'black',[s*.93,5.29,.43],[s*.75,.59,1.27],{delay:.08});
    box([.4,.085,.08],'silver',[s*.93,5.61,.45],[s*.75,.93,1.27],{delay:.08});
    box([.74,.73,.93],'body',[s*1.48,4.81,0],[s*1.03,.42,-.04],{vs:[.65,.8,1.4],limb:arm,delay:.08});
    box([.49,.63,.61],'dark',[s*1.52,4.13,0],[s*1.03,.4,-.73],{vr:[P,0,0],limb:arm,delay:.12});
    box([.68,.83,.78],'limb',[s*1.55,3.56,.05],[s*1.03,.4,-1.4],{vr:[P,0,0],vs:[.7,1,.8],limb:arm,delay:.16});
    box([.49,.4,.61],'dark',[s*1.55,2.95,.14],[s*1.03,.38,-2.03],{vr:[P,0,0],limb:arm,delay:.18});
    cylinder(.15,1.57,'silver',[s*1.96,4.0,.05],[s*1.39,.26,-.05],{vr:[P,0,0],limb:arm,delay:.1});
    cylinder(.22,.32,'limb',[s*1.96,3.18,.05],[s*1.39,.26,.82],{vr:[P,0,0],limb:arm,delay:.1});
    cylinder(.1,.025,'black',[s*1.96,3.0,.05],[s*1.39,.26,1.0],{vr:[P,0,0],limb:arm,delay:.1});
    box([.67,1.07,.77],'silver',[s*.59,2.5,0],[s*.43,.43,-1.04],{vr:[P,0,0],limb:leg,delay:.2});
    box([.79,.31,.96],'limb',[s*.59,1.98,.06],[s*.43,.42,-1.62],{vr:[P,0,0],limb:leg,delay:.23});
    box([.86,1.24,.98],'limb',[s*.59,1.22,0],[s*.43,.38,-2.11],{vr:[P,0,0],vs:[.9,1.05,.8],limb:leg,delay:.25});
    box([.62,.77,.07],'body',[s*.59,1.3,.54],[s*.43,.83,-2.11],{vr:[P,0,0],limb:leg,delay:.25});
    box([.95,.48,1.41],'limb',[s*.59,.26,.25],[s*.43,.36,-2.81],{vs:[.9,.7,.43],limb:leg,delay:.27});
    cylinder(.28,.23,'dark',[s*.59,.32,-.54],[s*.43,.39,-3.12],{rr:[P,0,0],vr:[P,0,0],limb:leg,delay:.27});
    cylinder(.18,.025,'gold',[s*.59,.32,-.67],[s*.43,.39,-3.25],{rr:[P,0,0],vr:[P,0,0],limb:leg,delay:.27});
    const wingShape=new T.Shape();wingShape.moveTo(0,.88);wingShape.lineTo(s*3.27,-1.0);wingShape.lineTo(s*3.49,-1.84);wingShape.lineTo(0,-1.38);wingShape.closePath();
    const wingGeo=new T.ExtrudeGeometry(wingShape,{depth:.12,bevelEnabled:false});wingGeo.rotateX(P);
    add(new T.Mesh(wingGeo,mats.wing),[s*.66,4.22,-.9],[s*.65,.63,-.12],{rr:[P,0,0],rs:[.65,.85,.9],delay:.1});
    box([1.65,.07,.25],'stripe',[s*2.04,5.19,-.75],[s*2.58,.73,-1.34],{rr:[P,0,0],vr:[0,-s*.3,0],rs:[.8,1,1],delay:.1});
    box([.43,.06,.43],'purple',[s*2.6,5.57,-.74],[s*3.13,.73,-1.58],{rr:[P,0,0],vr:[0,0,Math.PI/4],rs:[.7,1,.7],delay:.1});
    box([.13,1.15,.92],'body',[s*.37,4.0,-1.08],[s*.61,1.02,-2.58],{rs:[1,.7,1],vr:[-.16,0,-s*.1],delay:.24});
    box([1.34,.1,.64],'wing',[s*.62,3.39,-.86],[s*1.1,.51,-2.72],{rr:[0,0,s*1.1],delay:.26});
  }
  const noseGeo=new T.ConeGeometry(.62,2.25,4);noseGeo.rotateY(Math.PI/4);noseGeo.rotateX(P);
  add(new T.Mesh(noseGeo,mats.body),[0,4.99,-1.25],[0,.48,2.55],{rr:[-P,0,0],rs:[.8,.8,.8],delay:.1});
  box([.82,.41,1.31],'body',[0,4.0,-1.24],[0,.49,1.25],{rr:[-P,0,0],delay:.12});
  box([1.7,1.03,.24],'body',[0,4.52,-.72],[0,.5,-.28],{vr:[P,0,0],vs:[.8,2,1],delay:.16});
  const pivots={leftLeg:new T.Vector3(-.59,3,0),rightLeg:new T.Vector3(.59,3,0),leftArm:new T.Vector3(-1.48,5,0),rightArm:new T.Vector3(1.48,5,0)},q=new T.Quaternion(),axis=new T.Vector3(1,0,0);
  function update(blend,phase,speed){for(const p of parts){let f=T.MathUtils.clamp((blend-p.delay)/(1-p.delay),0,1);f=f*f*(3-2*f);p.mesh.position.lerpVectors(p.r.p,p.v.p,f);p.mesh.scale.lerpVectors(p.r.s,p.v.s,f);p.mesh.quaternion.slerpQuaternions(p.r.q,p.v.q,f);if(p.limb&&blend<1&&speed>.01){const a=Math.sin(phase+(p.limb.startsWith('left')?0:Math.PI))*Math.min(speed/5,1)*(1-blend)*(p.limb.endsWith('Leg')?.36:-.26);q.setFromAxisAngle(axis,a);p.mesh.position.sub(pivots[p.limb]).applyQuaternion(q).add(pivots[p.limb]);p.mesh.quaternion.premultiply(q);}}}
  for(const p of parts)if(Math.abs(p.r.p.x)===1.96&&p.mesh.geometry.type==='CylinderGeometry'){const h=p.mesh.geometry.parameters.height;p.combat={mode:2,role:'barrel',pivot:[p.v.p.x,p.v.p.y,-.9],...(h<.03?{muzzle:[0,h/2+.02,0]}:{})};}
  update(0,0,0);return{group,parts,update};
}
