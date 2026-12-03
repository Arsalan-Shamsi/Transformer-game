// Every panel has three poses: robot, construction vehicle, and combiner part.
// Devastator reuses these six rigs; no duplicate giant is swapped into the scene.
import {refitDedicatedHead} from './g1-dedicated-heads.js';
export const constructiconIds=['scrapper','hook','bonecrusher','longhaul','scavenger','mixmaster'];
const labels={scrapper:'Scrapper',hook:'Hook',bonecrusher:'Bonecrusher',longhaul:'Long Haul',scavenger:'Scavenger',mixmaster:'Mixmaster'};
export function createConstructicon(T,id){
  const group=new T.Group();group.name=labels[id];group.userData.constructicon=true;
  const parts=[],P=Math.PI/2,tiny=[.025,.025,.025],unit=[1,1,1];
  const colors={green:'#a4cb37',bright:'#bedf50',shade:'#719629',purple:'#693395',violet:'#8b4bb5',dark:'#24292c',steel:'#b4c1c5',glass:'#333b60',shine:'#a8c5d5',eye:'#ff485b',amber:'#ffd580'};
  const mats=Object.fromEntries(Object.entries(colors).map(([k,color])=>[k,new T.MeshStandardMaterial({color,metalness:k==='steel'?.65:.32,roughness:k==='glass'?.2:.47,...(k==='eye'?{emissive:color,emissiveIntensity:1.1}:{})})]));
  const pose=(p,r=[0,0,0],s=unit)=>({p:new T.Vector3(...p),q:new T.Quaternion().setFromEuler(new T.Euler(...r)),s:new T.Vector3(...s)});
  function add(mesh,r,v,o={}){mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);parts.push({mesh,r:pose(r,o.rr,o.rs),v:pose(v,o.vr,o.vs),limb:o.limb,wheel:o.wheel,tag:o.tag,delay:o.delay||0});return mesh;}
  const box=(size,mat,r,v,o)=>add(new T.Mesh(new T.BoxGeometry(...size),mats[mat]),r,v,o);
  const cylinder=(ra,rb,len,mat,r,v,o)=>add(new T.Mesh(new T.CylinderGeometry(ra,rb,len,14),mats[mat]),r,v,o);
  // Purple limbs and construction machinery carried on the green torso.
  box([1.85,1.25,1.05],'green',[0,4.3,0],[0,1.13,0],{vs:[1.3,.5,3.6],delay:.1});
  box([1.6,.65,.2],'purple',[0,4.36,.62],[0,1.48,-.55],{vs:[1.2,.5,4],delay:.13});
  box([1.35,.75,.86],'dark',[0,3.35,0],[0,.77,0],{vs:[1.3,.45,3.8],delay:.17});
  box([1.9,.42,1.03],'purple',[0,2.9,0],[0,.99,-.8],{vs:[1.25,.5,2],delay:.22});
  const headColor=id==='bonecrusher'?'green':'purple';
  box([.88,.77,.8],headColor,[0,5.4,0],[0,1.22,-.5],{vs:tiny,tag:'head'});
  box([.67,.5,.16],'steel',[0,5.32,.46],[0,1.22,-.5],{vs:tiny,tag:'face'});
  box([.64,.11,.07],'dark',[0,5.48,.57],[0,1.22,-.5],{vs:tiny,tag:'visor'});
  box([.55,.07,.035],'eye',[0,5.49,.616],[0,1.22,-.5],{vs:tiny,tag:'eyes'});
  box([.3,.045,.04],'dark',[0,5.17,.556],[0,1.22,-.5],{vs:tiny,tag:'mouth'});
  for(const s of [-1,1]){
    const arm=s<0?'leftArm':'rightArm',leg=s<0?'leftLeg':'rightLeg';
    box([.22,.78,.78],headColor,[s*.5,5.4,-.06],[s*.04,1.22,-.5],{vs:tiny,tag:'ear'});
    box([.83,.8,1.05],'green',[s*1.4,4.4,0],[s*.9,1.3,-1.1],{vs:[.7,.65,1.5],limb:arm,delay:.08});
    box([.56,.77,.64],'purple',[s*1.44,3.67,0],[s*.86,1.18,-.1],{vr:[P,0,0],vs:[.8,.6,1.5],limb:arm,delay:.14});
    box([.74,.73,.87],'green',[s*1.46,3.1,.06],[s*.9,1.2,1.2],{vs:[.75,.5,1.7],limb:arm,delay:.2});
    const fist=box([.58,.45,.67],'purple',[s*1.46,2.56,.13],[s*.85,.8,1.7],{vs:[.4,.6,.5],limb:arm,tag:s<0?'leftFist':'rightFist',delay:.24});
    if(s>0)group.userData.hand=fist;
    box([.7,1.05,.8],'purple',[s*.57,2.25,0],[s*.7,1.08,-1.3],{vr:[P,0,0],vs:[.8,.7,1.6],limb:leg,delay:.17});
    box([.85,1.37,1.0],'green',[s*.57,1.08,0],[s*.75,1.2,.6],{vr:[P,0,0],vs:[.8,.7,1.4],limb:leg,delay:.23});
    box([.64,.7,.1],'shade',[s*.57,1.25,.55],[s*1.02,1.07,.6],{vr:[0,P,0],limb:leg,delay:.23});
    box([.98,.47,1.45],'purple',[s*.57,.25,.24],[s*.7,.69,-.5],{vs:[.8,.5,1.2],limb:leg,tag:s<0?'leftFoot':'rightFoot',delay:.27});
    box([.65,.16,.12],'steel',[s*.57,1.82,.6],[s*1.05,.9,-.8],{limb:leg,delay:.23});
  }
  // Vehicle cab: an outlined windshield, roof, lamps and exhaust.
  const cabX=id==='hook'?-.68:id==='scavenger'?-.7:0;
  const cabZ=id==='mixmaster'?1.3:id==='longhaul'?1.45:-.3;
  const cabY=id==='longhaul'?1.9:2;
  box([1.54,1.1,1.4],'green',[0,4.3,-1.02],[cabX,cabY,cabZ],{rs:[1,.9,.5],delay:.13});
  box([1.28,.63,.075],'glass',[0,4.48,-1.39],[cabX,cabY+.13,cabZ+.743],{delay:.13});
  box([1.0,.045,.03],'shine',[0,4.67,-1.44],[cabX,cabY+.34,cabZ+.79],{delay:.13});
  box([1.72,.16,1.55],'bright',[0,4.9,-1.02],[cabX,cabY+.63,cabZ],{rs:[1,.7,.6],delay:.13});
  for(const s of [-1,1]){
    box([.055,.62,.8],'glass',[s*.8,4.4,-1.02],[cabX+s*.79,cabY+.14,cabZ+.1],{rs:[1,.7,.6],delay:.13});
    box([.22,.18,.11],'amber',[s*.66,4.02,-1.4],[s*1.02,1.07,2.18],{delay:.15});
  }
  cylinder(.07,.07,.82,'dark',[.8,4.75,-.9],[cabX+.91,cabY+.25,cabZ-.3],{delay:.15});
  const tracked=id==='bonecrusher'||id==='scavenger';
  if(tracked){
    for(const s of [-1,1]){
      box([.65,.8,4.35],'dark',[s*1.1,1.38,-.62],[s*1.3,.55,0],{rr:[P,0,0],rs:[1,1,.65],delay:.2});
      for(let z=-1.5;z<=1.5;z+=.75){
        cylinder(.31,.31,.69,'steel',[s*1.12,1.38-z*.65,-.65],[s*1.32,.57,z],{rr:[0,0,P],vr:[0,0,P],limb:s<0?'leftLeg':'rightLeg',delay:.2});
      }
      for(let z=-1.9;z<=1.9;z+=.38)box([.7,.07,.12],'shade',[s*1.1,1.4-z*.55,-1.06],[s*1.3,.98,z],{rr:[P,0,0],delay:.2});
    }
  }else{
    for(const s of [-1,1])for(const z of (id==='mixmaster'||id==='hook'?[-1.65,-.65,1.6]:[-1.55,1.5])){
      const wheel=new T.Group();
      for(const [radius,width,mat]of [[.58,.4,'dark'],[.34,.43,'steel'],[.13,.46,'purple']]){const geo=new T.CylinderGeometry(radius,radius,width,16);geo.rotateZ(P);const m=new T.Mesh(geo,mats[mat]);m.castShadow=true;wheel.add(m);}
      add(wheel,[s*1.05,z>0?4.17:1.14,z>0?-.42:-.25],[s*1.22,.61,z],{wheel:true,limb:z>0?(s<0?'leftArm':'rightArm'):(s<0?'leftLeg':'rightLeg'),delay:.22});
    }
  }
  if(id==='scrapper'){
    // Broad loader scoop, two lifting arms and hydraulic pistons.
    box([2.9,1.0,.4],'green',[0,4.12,-1.61],[0,.84,2.86],{rr:[.1,0,0],vr:[-.2,0,0],delay:.17});
    box([2.9,.14,1.05],'bright',[0,3.65,-1.72],[0,.36,2.6],{delay:.17});
    for(const s of [-1,1]){box([.16,.8,1.08],'shade',[s*1.43,4.1,-1.77],[s*1.43,.75,2.64],{delay:.17});box([.2,.26,2.5],'green',[s*.91,4.43,-1.43],[s*.9,1.06,1.55],{rr:[P,0,0],vr:[-.22,0,0],delay:.16});cylinder(.065,.065,1.65,'steel',[s*.94,4.2,-1.55],[s*.96,1.4,1.05],{rr:[P,0,0],vr:[P-.25,0,0],delay:.16});}
  }else if(id==='hook'){
    box([2.85,.44,4.8],'green',[0,4.3,-1.4],[0,1.23,-.1],{rs:[.7,1,.2],delay:.12});
    box([.7,.6,4.6],'green',[.8,4.66,-1.5],[.6,2.32,.45],{rr:[P,0,0],vr:[-.15,0,0],delay:.15,tag:'boom'});
    box([.35,.3,2.7],'steel',[.8,5.15,-1.55],[.6,2.75,2.2],{rr:[P,0,0],vr:[-.15,0,0],delay:.19,tag:'boomTip'});
    cylinder(.025,.025,1.3,'dark',[.8,6.28,-1.58],[.6,2.2,3.5],{delay:.22,tag:'cable'});
    box([.34,.4,.19],'dark',[.8,5.55,-1.58],[.6,1.5,3.5],{delay:.22,tag:'hook'});
    // The folded purple breastplate opens only in the combined form.
    box([.7,.7,.7],'dark',[0,4.1,-1.2],[0,1.2,-.5],{rs:tiny,vs:tiny,tag:'neck'});
    for(const s of [-1,1])box([2.36,.57,.46],'purple',[s*.2,4.1,-1.2],[s*.15,1.2,-.5],{rs:tiny,vs:tiny,tag:s<0?'vLeft':'vRight'});
    box([.56,.68,.2],'violet',[0,4.1,-1.2],[0,1.2,-.5],{rs:tiny,vs:tiny,tag:'crest'});
  }else if(id==='bonecrusher'){
    box([3.35,1.23,.38],'green',[0,4.05,-1.52],[0,.8,2.5],{rr:[.12,0,0],vr:[-.18,0,0],delay:.13});
    box([3.5,.18,.65],'steel',[0,3.42,-1.53],[0,.26,2.62],{delay:.13});
    for(const s of [-1,1])box([.25,.26,2.6],'purple',[s*1.05,4.1,-1.3],[s*1.2,.67,1.45],{rr:[P,0,0],delay:.16});
  }else if(id==='longhaul'){
    // Open dump bed: four walls leave the dark load floor visible.
    box([3.2,.22,3.2],'purple',[0,4.1,-1.12],[0,1.45,-.95],{rr:[P,0,0],rs:[.75,1,.6],delay:.14});
    box([2.8,.1,2.85],'dark',[0,4.1,-1.28],[0,1.61,-.95],{rr:[P,0,0],rs:[.75,1,.6],delay:.14});
    for(const s of [-1,1])box([.23,1.27,3.25],'green',[s*1.15,4.2,-1.05],[s*1.52,2.09,-.95],{rr:[P,0,0],rs:[1,.8,.5],delay:.14});
    for(const z of [-2.5,.6])box([3.2,1.25,.2],'green',[0,4.2+(z<0?-.7:.7),-1.05],[0,2.08,z],{rs:[.75,1,1],delay:.14});
    box([3.3,.2,1.25],'bright',[0,5.03,-1.05],[0,2.82,.62],{rs:[.75,1,.6],delay:.14});
  }else if(id==='scavenger'){
    box([.55,.6,3.2],'green',[.94,4.5,-1.3],[.65,3.2,1.03],{rr:[P,0,0],vr:[-.7,0,0],delay:.12,tag:'diggerBoom'});
    box([.4,.45,2.6],'green',[.94,5.2,-1.5],[.65,3.18,3.04],{rr:[P,0,0],vr:[.92,0,0],delay:.18,tag:'diggerStick'});
    box([1.2,.75,.95],'purple',[.94,6.1,-1.5],[.65,1.75,3.86],{rs:[.8,.8,.8],vr:[.3,0,0],delay:.23,tag:'diggerBucket'});
    cylinder(.075,.075,1.75,'steel',[.96,4.8,-1.7],[.65,2.79,1.54],{rr:[P,0,0],vr:[P-.65,0,0],delay:.15});
  }else if(id==='mixmaster'){
    cylinder(.9,.9,2.3,'purple',[0,4.5,-1.4],[0,2.05,-.86],{rr:[P,0,0],vr:[P-.12,0,0],rs:[.8,.85,.8],delay:.14,tag:'drum'});
    cylinder(.42,.9,.9,'green',[0,5.6,-1.4],[0,1.9,-2.39],{rr:[P,0,0],vr:[P-.12,0,0],rs:[.8,.8,.8],delay:.14});
    cylinder(.9,.55,.65,'green',[0,3.5,-1.4],[0,2.18,.56],{rr:[P,0,0],vr:[P-.12,0,0],rs:[.8,.8,.8],delay:.14});
    for(const z of [-1.6,-.85,-.1]){const mesh=new T.Mesh(new T.TorusGeometry(.92,.055,5,18),mats.green);add(mesh,[0,4.5+(z+.85)*.8,-1.4],[0,2.05+(z+.85)*.12,z],{rr:[P,0,0],vr:[-.12,0,0],rs:[.8,.8,.8],delay:.14});}
    box([.65,.13,1.4],'green',[0,3.1,-1.1],[0,1.06,-2.74],{vr:[.4,0,0],delay:.23});
  }
  // Convert the actual vehicle panels into an arm, leg or torso section.
  const transform=id==='scrapper'?pose([0,3.35,-.65],[P,0,0]):id==='mixmaster'?pose([0,3.25,1.1],[-P,0,0]):id==='longhaul'?pose([0,0,0],[0,P,0],[1.12,1,1]):id==='hook'?pose([0,.2,0],[0,0,0],[1.65,1,1.1]):pose([0,2.7,-.65],[P,0,0],[1,1,1]);
  for(const p of parts){
    p.c={p:p.v.p.clone().multiply(transform.s).applyQuaternion(transform.q).add(transform.p),q:transform.q.clone().multiply(p.v.q),s:p.v.s.clone().multiply(transform.s)};
    const tag=p.tag;
    if(['head','face','visor','eyes','mouth','ear'].includes(tag)){
      if(id==='hook'){p.c={p:new T.Vector3(p.r.p.x*1.8,(p.r.p.y-5.4)*1.8+4.66,p.r.p.z*1.8+.05),q:p.r.q.clone(),s:new T.Vector3(1.8,1.8,1.8)};if(tag==='visor'||tag==='eyes')p.c.s.x=1.8;}
      else p.c.s.setScalar(.015);
    }
    if((id==='scrapper'||id==='mixmaster')&&(tag==='leftFoot'||tag==='rightFoot'))p.c={p:new T.Vector3(tag==='leftFoot'?-.56:.56,.39,.9),q:new T.Quaternion(),s:new T.Vector3(1.36,1.65,1.7)};
    if((id==='bonecrusher'||id==='scavenger')&&(tag==='rightFist'||tag==='leftFist'))p.c={p:new T.Vector3(tag==='leftFist'?-.36:.36,-.32,.36),q:new T.Quaternion(),s:new T.Vector3(1.45,2.5,1.7)};
    if(tag==='vLeft'||tag==='vRight')p.c=pose([tag==='vLeft'?-1.02:1.02,2.87,1.19],[0,0,tag==='vLeft'?-.4:.4],[1,1,1]);
    if(tag==='crest')p.c=pose([0,2.48,1.46]);
    if(tag==='neck')p.c=pose([0,3.75,.05]);
    if(id==='hook'&&tag==='boom')p.c=pose([2.05,3,-1.15],[P,0,-.18],[1.1,1,1.15]);
    if(id==='hook'&&tag==='boomTip')p.c=pose([2.55,5.33,-1.15],[P,0,-.18],[1,1,1]);
    if(id==='hook'&&(tag==='cable'||tag==='hook'))p.c.s.setScalar(.02);
    if(id==='scavenger'&&tag==='diggerBoom')p.c=pose([.35,2.9,-1.05],[P,0,0],[1,1,.8]);
    if(id==='scavenger'&&tag==='diggerStick')p.c=pose([.35,1,-1.05],[P,0,0],[1,1,.65]);
    if(id==='scavenger'&&tag==='diggerBucket')p.c=pose([.35,.3,-.9],[.5,0,0],[.8,.8,.8]);
  }
  const pivots={leftLeg:new T.Vector3(-.57,2.8,0),rightLeg:new T.Vector3(.57,2.8,0),leftArm:new T.Vector3(-1.4,4.65,0),rightArm:new T.Vector3(1.4,4.65,0)};
  const q=new T.Quaternion(),axis=new T.Vector3(1,0,0);
  function apply(p,a,b,f){p.mesh.position.lerpVectors(a.p,b.p,f);p.mesh.quaternion.slerpQuaternions(a.q,b.q,f);p.mesh.scale.lerpVectors(a.s,b.s,f);}
  function update(blend,phase=0,speed=0,wheelAngle=0){
    for(const p of parts){let f=T.MathUtils.clamp((blend-p.delay)/(1-p.delay),0,1);f=f*f*(3-2*f);apply(p,p.r,p.v,f);
      if(p.limb&&blend<1&&speed>.01){const a=Math.sin(phase+(p.limb.startsWith('left')?0:Math.PI))*Math.min(speed/5,1)*(1-blend)*(p.limb.endsWith('Leg')?.36:-.28);q.setFromAxisAngle(axis,a);p.mesh.position.sub(pivots[p.limb]).applyQuaternion(q).add(pivots[p.limb]);p.mesh.quaternion.premultiply(q);}
      if(p.wheel&&blend>.99){q.setFromAxisAngle(axis,wheelAngle);p.mesh.quaternion.multiply(q);}
    }
  }
  const capture=()=>parts.map(p=>({p:p.mesh.position.clone(),q:p.mesh.quaternion.clone(),s:p.mesh.scale.clone()}));
  function poseFrom(snapshot,mode,amount){for(const [i,p]of parts.entries())apply(p,snapshot[i],p[mode],amount);}
  function setPose(mode){for(const p of parts)apply(p,p[mode],p[mode],1);}
  update(0);return refitDedicatedHead(T,id,{group,parts,update,capture,poseFrom,setPose,hand:group.userData.hand});
}

export function createDevastator(T,rigs){
  const group=new T.Group();group.name='Devastator';group.userData.combined=true;
  const anchors={},rest={},spec={mixmaster:[-1.47,0,0],scrapper:[1.47,0,0],longhaul:[0,6.1,0],hook:[0,8.35,0],bonecrusher:[-3.45,7.05,0],scavenger:[3.45,7.05,0]};
  for(const id of constructiconIds){const anchor=new T.Group();anchor.name=labels[id]+' combiner joint';anchor.position.fromArray(spec[id]);group.add(anchor);anchors[id]=anchor;rest[id]={p:anchor.position.clone(),q:anchor.quaternion.clone()};}
  const axis=new T.Vector3(1,0,0),q=new T.Quaternion();
  function resetAnchors(){for(const id of constructiconIds){anchors[id].position.copy(rest[id].p);anchors[id].quaternion.copy(rest[id].q);}}
  function update(phase=0,speed=0){
    resetAnchors();for(const rig of Object.values(rigs))rig.setPose('c');
    for(const id of ['mixmaster','scrapper','bonecrusher','scavenger']){
      const leg=id==='mixmaster'||id==='scrapper',left=id==='mixmaster'||id==='bonecrusher';
      const a=Math.sin(phase+(left?0:Math.PI))*Math.min(speed/7,1)*(leg?.2:-.2);
      const pivot=new T.Vector3(rest[id].p.x,leg?6.1:11.3,0);q.setFromAxisAngle(axis,a);
      anchors[id].position.sub(pivot).applyQuaternion(q).add(pivot);anchors[id].quaternion.copy(q);
    }
  }
  return{group,anchors,rest,update,resetAnchors,hand:rigs.scavenger.hand};
}
