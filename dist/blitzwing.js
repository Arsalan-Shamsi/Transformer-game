// One articulated model, with a complete pose for each of its three forms.
export function createBlitzwing(T) {
  const group = new T.Group(); group.name = 'Blitzwing';
  const parts = [], cleats = [], rollers = [], P = Math.PI / 2;
  const colors = { tan:'#b49a62', tanLight:'#d3bc85', tanDark:'#88764f', purple:'#654782', purpleLight:'#8961a5', dark:'#252632', tread:'#343438', silver:'#c4c9cc', visor:'#ff5846', glass:'#8dc4d5', exhaust:'#ffb56a' };
  const mats = Object.fromEntries(Object.entries(colors).map(([name,color]) => [name,new T.MeshStandardMaterial({color,metalness:name==='silver'?.65:.3,roughness:name==='tread'?.9:.43,...(name==='visor'?{emissive:'#ff3020',emissiveIntensity:1.1}:name==='exhaust'?{emissive:'#ff8833',emissiveIntensity:1.3}:{})})]));
  const pose = (p,q=[0,0,0],s=[1,1,1]) => ({p:new T.Vector3(...p),q:new T.Quaternion().setFromEuler(new T.Euler(...q)),s:new T.Vector3(...s)});
  function add(mesh,r,t,j,opts={}) {
    mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
    parts.push({mesh,poses:[pose(r,opts.rr,opts.rs),pose(t,opts.tr,opts.ts),pose(j,opts.jr,opts.js)],limb:opts.limb,delay:opts.delay||0});return mesh;
  }
  const box=(size,mat,r,t,j,o)=>add(new T.Mesh(new T.BoxGeometry(...size),mats[mat]),r,t,j,o);
  const cylinder=(radius,length,mat,r,t,j,o)=>add(new T.Mesh(new T.CylinderGeometry(radius,radius,length,16),mats[mat]),r,t,j,o);
  // Tan turret becomes the robot chest and the center of the jet.
  box([2.18,1.22,1.25],'tan',[0,4.82,0],[0,1.49,-.28],[0,.56,-.46],{ts:[1.08,.7,1.55],js:[.73,.55,1.75],delay:.15});
  box([1.75,.25,.1],'tanLight',[0,5.24,.69],[0,1.94,.1],[0,.93,-.35],{tr:[P,0,0],jr:[P,0,0],js:[.8,1,3],delay:.15});
  box([1.44,.57,.15],'purple',[0,4.77,.72],[0,1.62,.75],[0,.78,.35],{ts:[.8,.65,1],jr:[P,0,0],js:[.8,1,1.7],delay:.15});
  box([.53,.35,.04],'tanLight',[0,4.79,.817],[0,1.66,.84],[0,.88,.37],{tr:[0,0,Math.PI/4],jr:[P,0,Math.PI/4],ts:[.7,.7,1],js:[.7,.7,1],delay:.15});
  box([1.35,.72,.87],'dark',[0,3.87,0],[0,.92,-.24],[0,.35,.1],{ts:[1.5,.5,1.8],js:[.75,.7,2],delay:.18});
  for(let k=0;k<3;k++)box([1.2,.1,.12],'silver',[0,3.64+k*.2,.48],[0,.98+k*.07,.84],[0,.72,.22+k*.12],{ts:[1,.7,1],jr:[P,0,0],delay:.18});
  box([1.78,.47,.96],'purple',[0,3.19,0],[0,.62,.1],[0,.35,-1.25],{ts:[1.55,.85,2.7],js:[.86,.7,1.5],delay:.23});
  // Turret roof / hull panels unfold from the back and belt.
  box([2.13,1.25,.28],'tan',[0,4.8,-.86],[0,1.12,0],[0,.48,-.3],{tr:[P,0,0],ts:[1.34,2.7,1],jr:[P,0,0],js:[.78,2,1],delay:.21});
  box([1.25,.2,.23],'tanLight',[0,3.24,.56],[0,1.12,1.54],[0,.57,2.01],{ts:[1.8,1,1],js:[.6,1,1],delay:.21});
  // Purple helmet, silver face, red visor: Blitzwing's G1 silhouette.
  box([.96,.87,.86],'purple',[0,6.04,0],[0,1.43,-.4],[0,.48,-.6],{ts:[.07,.07,.07],js:[.07,.07,.07]});
  box([1.07,.18,.92],'purpleLight',[0,6.48,-.03],[0,1.43,-.4],[0,.48,-.6],{ts:[.07,.07,.07],js:[.07,.07,.07]});
  box([.68,.56,.13],'silver',[0,5.98,.49],[0,1.44,-.4],[0,.48,-.6],{ts:[.07,.07,.07],js:[.07,.07,.07]});
  box([.65,.105,.06],'visor',[0,6.12,.58],[0,1.44,-.4],[0,.48,-.6],{ts:[.07,.07,.07],js:[.07,.07,.07]});
  box([.28,.045,.035],'dark',[0,5.83,.575],[0,1.44,-.4],[0,.48,-.6],{ts:[.07,.07,.07],js:[.07,.07,.07]});
  for(const s of [-1,1]) {
    box([.2,.72,.71],'purple',[s*.55,6.02,-.04],[s*.04,1.43,-.4],[s*.04,.48,-.6],{ts:[.07,.07,.07],js:[.07,.07,.07]});
    const arm=s<0?'leftArm':'rightArm',leg=s<0?'leftLeg':'rightLeg';
    box([.95,.89,1.12],'tanLight',[s*1.59,4.99,-.02],[s*1.15,1.04,.51],[s*.86,.39,.25],{ts:[.8,.7,1.45],js:[.55,.6,1.4],limb:arm,delay:.08});
    box([.8,.14,.94],'tanDark',[s*1.59,5.44,-.03],[s*1.15,1.38,.51],[s*.86,.73,.25],{ts:[.8,.7,1.45],js:[.55,.6,1.4],limb:arm,delay:.08});
    box([.58,.64,.65],'dark',[s*1.65,4.28,0],[s*1.15,.96,-.24],[s*.81,.35,-.52],{tr:[P,0,0],jr:[P,0,0],limb:arm,delay:.12});
    box([.77,.93,.88],'purple',[s*1.68,3.66,.04],[s*1.13,.88,-.92],[s*.77,.36,-1.21],{tr:[P,0,0],jr:[P,0,0],ts:[.85,1,.7],js:[.62,1,.75],limb:arm,delay:.15});
    box([.56,.41,.64],'dark',[s*1.68,2.98,.13],[s*1.13,.87,-1.56],[s*.7,.34,-1.84],{tr:[P,0,0],jr:[P,0,0],limb:arm,delay:.15});
    box([.73,1.13,.79],'tan',[s*.63,2.5,0],[s*.58,.72,.7],[s*.45,.48,-1.02],{tr:[P,0,0],jr:[P,0,0],limb:leg,delay:.18});
    box([.89,.32,1],'purpleLight',[s*.63,1.98,.06],[s*.61,.7,.04],[s*.46,.46,-1.6],{tr:[P,0,0],jr:[P,0,0],limb:leg,delay:.22});
    box([.91,1.25,1.04],'purple',[s*.63,1.21,-.01],[s*.61,.67,-.69],[s*.46,.41,-2.08],{tr:[P,0,0],jr:[P,0,0],ts:[1,1,.65],js:[.85,1.05,.8],limb:leg,delay:.25});
    box([.64,.76,.1],'tanLight',[s*.63,1.28,.56],[s*.61,1.01,-.69],[s*.46,.86,-2.08],{tr:[P,0,0],jr:[P,0,0],limb:leg,delay:.25});
    box([1.02,.5,1.44],'purple',[s*.63,.27,.23],[s*.61,.65,-1.48],[s*.46,.38,-2.82],{ts:[1,.6,.55],js:[.85,.7,.45],limb:leg,delay:.28});
    box([.83,.12,.2],'tanLight',[s*.63,.18,.99],[s*.61,.7,-1.88],[s*.46,.63,-3.13],{limb:leg,delay:.28});
    // Each continuous tread assembly rotates from a vertical calf into the tank side.
    const track=new T.Group();
    const trackMesh=new T.Mesh(new T.BoxGeometry(.43,.85,3.48),mats.tread);trackMesh.castShadow=true;track.add(trackMesh);
    for(let i=0;i<6;i++) {
      const geo=new T.CylinderGeometry(.33,.33,.47,12);geo.rotateZ(P);
      const wheel=new T.Mesh(geo,mats.tanDark);wheel.position.z=-1.4+i*.56;wheel.castShadow=true;track.add(wheel);rollers.push(wheel);
      for(const side of [-1,1]){const hubGeo=new T.CylinderGeometry(.13,.13,.025,8);hubGeo.rotateZ(P);const hub=new T.Mesh(hubGeo,mats.tanLight);hub.position.set(side*.245,0,wheel.position.z);track.add(hub);}
    }
    for(let k=0;k<14;k++)for(const y of [-.445,.445]){const cleat=new T.Mesh(new T.BoxGeometry(.47,.055,.105),mats.tanDark);cleat.position.set(0,y,-1.59+k*.245);track.add(cleat);cleats.push({mesh:cleat,z:cleat.position.z,direction:Math.sign(y)});}
    add(track,[s*1.14,1.59,-.23],[s*1.5,.47,0],[s*.85,.27,-.85],{rr:[P,0,0],rs:[1,1,.77],ts:[1.1,1,1],js:[.85,.75,.76],limb:leg,delay:.19});
    // Swept wings: folded along the backpack, spread in jet mode.
    const shape=new T.Shape();shape.moveTo(0,.7);shape.lineTo(s*3.36,-1.26);shape.lineTo(s*3.55,-1.96);shape.lineTo(s*.08,-1.36);shape.closePath();
    const wingGeo=new T.ExtrudeGeometry(shape,{depth:.13,bevelEnabled:false});wingGeo.rotateX(P);
    add(new T.Mesh(wingGeo,mats.tan),[s*.68,4.83,-.93],[s*1.01,1.05,-.13],[s*.64,.66,-.04],{rr:[0,0,-s*1.33],tr:[0,0,0],jr:[0,0,0],ts:[.26,.7,.8],delay:.12});
    // Purple leading-edge strips and wingtip markings.
    box([1.72,.08,.23],'purple',[s*.9,4.83,-1.05],[s*1.22,1.05,-.5],[s*2.75,.76,-1.45],{rr:[0,0,-s*1.33],tr:[0,0,-s*1.48],jr:[0,s*-.34,0],rs:[.7,1,1],ts:[.65,1,1],delay:.14});
    box([.48,.06,.48],'purpleLight',[s*.93,4.28,-1.03],[s*1.24,.97,-1.1],[s*3.29,.76,-1.58],{rr:[0,0,-s*1.33],tr:[0,0,-s*1.48],jr:[0,0,Math.PI/4],delay:.14});
    // Twin vertical tail fins and horizontal stabilizers emerge from the heels.
    box([.13,1.05,.86],'purple',[s*.4,3.86,-1.02],[s*.75,.94,-1.25],[s*.61,1.04,-2.52],{rs:[1,.6,1],ts:[1,.4,1],jr:[-.21,0,s*-.11],delay:.25});
    box([1.3,.1,.66],'tan',[s*.71,3.32,-.83],[s*.87,.96,-1.32],[s*1.05,.53,-2.67],{rr:[0,0,s*1.15],tr:[0,0,s*1.2],delay:.26});
    cylinder(.28,.22,'dark',[s*.48,3.13,-.62],[s*.55,.64,-1.8],[s*.43,.43,-3.11],{rr:[P,0,0],tr:[P,0,0],jr:[P,0,0],delay:.26});
    cylinder(.19,.025,'exhaust',[s*.48,3.13,-.75],[s*.55,.64,-1.92],[s*.43,.43,-3.24],{rr:[P,0,0],tr:[P,0,0],jr:[P,0,0],delay:.26});
  }
  // Long tank cannon stows along the robot's back and under the jet.
  cylinder(.17,2.75,'tanDark',[.66,5.12,-1.07],[0,1.65,1.94],[0,.18,-.45],{tr:[P,0,0],jr:[P,0,0],js:[.8,.75,.8],delay:.07});
  cylinder(.24,.44,'tan',[.66,6.51,-1.07],[0,1.65,3.33],[0,.18,.7],{tr:[P,0,0],jr:[P,0,0],js:[.7,.7,.7],delay:.07});
  cylinder(.135,.025,'dark',[.66,6.74,-1.07],[0,1.65,3.56],[0,.18,.88],{tr:[P,0,0],jr:[P,0,0],js:[.7,.7,.7],delay:.07});
  // Jet nosecone: a four-sided taper, parked upright behind the head in robot form.
  const noseGeo=new T.ConeGeometry(.69,2.3,4);noseGeo.rotateY(Math.PI/4);noseGeo.rotateX(P);
  add(new T.Mesh(noseGeo,mats.tanLight),[0,5.05,-1.3],[0,.95,.38],[0,.47,2.44],{rr:[-P,0,0],rs:[.8,.8,.8],tr:[P,0,0],ts:[.7,.55,.7],delay:.11});
  box([.86,.45,1.4],'tan',[0,4.06,-1.27],[0,1.08,.64],[0,.49,1.09],{rr:[-P,0,0],tr:[0,0,0],delay:.13});
  box([.62,.38,1.05],'dark',[0,4.1,-1.61],[0,1.12,.64],[0,.82,1.0],{rr:[-P,0,0],ts:[.5,.5,.6],delay:.13});
  box([.53,.25,.86],'glass',[0,4.12,-1.84],[0,1.14,.64],[0,1.04,1.08],{rr:[-P,0,0],ts:[.35,.35,.5],jr:[-.13,0,0],delay:.13});
  box([.07,.04,.91],'tanLight',[0,4.12,-1.99],[0,1.2,.64],[0,1.178,1.08],{rr:[-P,0,0],ts:[.35,.35,.5],jr:[-.13,0,0],delay:.13});
  let current=0,transition=null,trackPhase=0;
  const q=new T.Quaternion(),axis=new T.Vector3(1,0,0);
  const pivots={leftLeg:new T.Vector3(-.63,3,0),rightLeg:new T.Vector3(.63,3,0),leftArm:new T.Vector3(-1.59,5.1,0),rightArm:new T.Vector3(1.59,5.1,0)};
  function snap(form=0){current=form;transition=null;for(const p of parts){const pose=p.poses[form];p.mesh.position.copy(pose.p);p.mesh.quaternion.copy(pose.q);p.mesh.scale.copy(pose.s);}}
  function begin(form){transition={to:form,time:0,from:parts.map(p=>({p:p.mesh.position.clone(),q:p.mesh.quaternion.clone(),s:p.mesh.scale.clone()}))};}
  function update(dt,phase,speed){
    if(current===1&&!transition){trackPhase+=speed*dt;for(const r of rollers)r.rotation.x=trackPhase/.33;for(const c of cleats)c.mesh.position.z=((c.z+trackPhase*c.direction+1.715)%3.43+3.43)%3.43-1.715;}
    if(transition){transition.time=Math.min(1,transition.time+dt/1.75);for(let i=0;i<parts.length;i++){const p=parts[i],a=transition.from[i],b=p.poses[transition.to];let f=T.MathUtils.clamp((transition.time-p.delay)/(1-p.delay),0,1);f=f*f*(3-2*f);p.mesh.position.lerpVectors(a.p,b.p,f);p.mesh.quaternion.slerpQuaternions(a.q,b.q,f);p.mesh.scale.lerpVectors(a.s,b.s,f);}if(transition.time===1){current=transition.to;transition=null;return true;}}
    else{for(const p of parts){const pose=p.poses[current];p.mesh.position.copy(pose.p);p.mesh.quaternion.copy(pose.q);p.mesh.scale.copy(pose.s);if(current===0&&p.limb&&speed>.01){const angle=Math.sin(phase+(p.limb.startsWith('left')?0:Math.PI))*Math.min(speed/5,1)*(p.limb.endsWith('Leg')?.35:-.25);q.setFromAxisAngle(axis,angle);p.mesh.position.sub(pivots[p.limb]).applyQuaternion(q).add(pivots[p.limb]);p.mesh.quaternion.premultiply(q);}}}
    return false;
  }
  for(const p of parts)if(p.poses[0].p.x===.66&&p.mesh.geometry.type==='CylinderGeometry'){const h=p.mesh.geometry.parameters.height;p.combat={modes:[1,2],role:'barrel',pivot:[0,1.65,.3],...(h<.03?{muzzle:[0,h/2+.035,0]}:{})};}
  for(const p of parts.slice(0,4))p.combat={mode:1,role:'turret',pivot:[0,1.65,.3]};
  snap();return{group,parts,snap,begin,update,get current(){return current;}};
}
