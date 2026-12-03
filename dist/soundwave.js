// Mass-shifting cassette forms share their robot/animal components.
import {refitDedicatedHead} from './g1-dedicated-heads.js';
export function createCassetteCharacter(T,id){
  const sound=id==='soundwave',bird=id==='laserbeak',cat=id==='ravage';
  const names={soundwave:'Soundwave',ravage:'Ravage',laserbeak:'Laserbeak',rumble:'Rumble',frenzy:'Frenzy'};
  if(!names[id])throw new Error('Unknown cassette character');
  const group=new T.Group();group.name=names[id];const parts=[],P=Math.PI/2;
  const baseScale=sound||cat||bird?1:.62,smallScale=sound?.32:.28;
  const palette={body:sound?'#294e89':id==='rumble'?'#517eae':id==='frenzy'?'#a84748':bird?'#b53d38':'#252a34',bright:sound?'#4169a1':bird?'#df5146':cat?'#444952':'#9ba9bc',silver:'#bbc6ce',dark:'#222834',black:'#151b25',gold:'#dfbc62',eye:'#f75d57',glass:'#47758d',purple:'#a580bf'};
  const mats=Object.fromEntries(Object.entries(palette).map(([k,color])=>[k,new T.MeshStandardMaterial({color,metalness:k==='silver'?.6:.3,roughness:.43,...(k==='eye'?{emissive:'#e83840',emissiveIntensity:1.2}:{})})]));
  const pose=(p,r=[0,0,0],s=[1,1,1])=>({p:new T.Vector3(...p),q:new T.Quaternion().setFromEuler(new T.Euler(...r)),s:new T.Vector3(...s)});
  function add(mesh,r,v,o={}){mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);parts.push({mesh,r:pose(r,o.rr,o.rs),v:pose(v,o.vr,o.vs),limb:o.limb,delay:o.delay||0});return mesh;}
  const box=(size,mat,r,v,o)=>add(new T.Mesh(new T.BoxGeometry(...size),mats[mat]),r,v,o);
  const cyl=(radius,length,mat,r,v,o)=>add(new T.Mesh(new T.CylinderGeometry(radius,radius,length,12),mats[mat]),r,v,o);
  let hand=null;
  if(!cat&&!bird){
    box([2.15,1.28,1.05],'body',[0,4.85,0],[0,.69,0],{vs:sound?[1,.95,.64]:[.77,.76,.25],delay:.12});
    box([1.82,.99,.1],sound?'gold':'dark',[0,4.85,.59],[0,.7,.35],{vs:sound?[1,.9,.6]:[.8,.75,.5],delay:.13});
    box([1.58,.79,.07],sound?'dark':'body',[0,4.87,.66],[0,.7,.39],{vs:sound?[1,.85,.5]:[.9,.8,.5],delay:.13});
    box([.42,.33,.045],'purple',[0,4.91,.72],[0,.76,.43],{rr:[0,0,Math.PI/4],vs:[.7,.7,.7],delay:.13});
    box([1.25,.69,.85],'dark',[0,3.79,0],[0,.34,0],{vs:[1,.35,.3],delay:.19});
    box([1.73,.43,.93],'body',[0,3.14,0],[0,.15,0],{vs:[1,.35,.4],delay:.22});
    for(let k=0;k<3;k++)box([1.15,.1,.1],'silver',[0,3.58+k*.2,.48],[0,.12,.4+k*.03],{vs:[1,.5,.6],delay:.19});
    box([.99,.86,.85],'body',[0,6.09,-.01],[0,.7,-.04],{vs:[.08,.08,.08]});
    box([1.09,.17,.92],'bright',[0,6.55,-.02],[0,.7,-.04],{vs:[.08,.08,.08]});
    box([.7,.57,.14],'silver',[0,6.03,.48],[0,.7,-.04],{vs:[.08,.08,.08]});
    box([.66,.12,.07],sound?'gold':'eye',[0,6.18,.58],[0,.7,-.04],{vs:[.08,.08,.08]});
    box([.67,.3,.12],'silver',[0,5.88,.56],[0,.7,-.04],{vs:[.08,.08,.08]});
    for(const s of [-1,1]){
      const arm=s<0?'leftArm':'rightArm',leg=s<0?'leftLeg':'rightLeg';
      box([.18,.67,.7],'body',[s*.56,6.07,-.02],[s*.1,.7,-.04],{vs:[.08,.08,.08]});
      box([.89,.87,1.01],'body',[s*1.61,4.99,0],[s*.95,.94,0],{vs:[.2,.3,.4],limb:arm,delay:.06});
      box([.56,.62,.64],'dark',[s*1.66,4.25,0],[s*.95,.64,0],{vs:[.2,.3,.4],limb:arm,delay:.1});
      box([.76,.9,.82],'silver',[s*1.68,3.62,.06],[s*.95,.4,0],{vs:[.2,.3,.4],limb:arm,delay:.14});
      const fist=box([.56,.42,.65],sound?'silver':'dark',[s*1.68,2.96,.13],[s*.95,.2,0],{vs:[.2,.3,.4],limb:arm,delay:.17});if(s===1)hand=fist;
      box([.73,1.12,.78],'silver',[s*.62,2.48,0],[s*.52,.32,-.07],{vr:[P,0,0],vs:[.8,.4,.3],limb:leg,delay:.2});
      box([.85,.32,.96],'body',[s*.62,1.96,.05],[s*.52,.2,-.07],{vs:[.9,.4,.3],limb:leg,delay:.22});
      box([.92,1.28,1.01],'body',[s*.62,1.2,0],[s*.52,.37,-.08],{vr:[P,0,0],vs:[.9,.5,.25],limb:leg,delay:.24});
      box([.66,.85,.08],sound?'silver':'dark',[s*.62,1.29,.55],[s*.52,.39,.16],{vr:[P,0,0],vs:[.9,.5,.3],limb:leg,delay:.24});
      box([1.02,.49,1.45],'body',[s*.62,.26,.24],[s*.52,.17,-.09],{vr:[P,0,0],vs:[.9,.4,.25],limb:leg,delay:.27});
      box([.77,.13,.14],sound?'silver':'bright',[s*.62,.19,1.0],[s*.52,.1,.15],{vs:[.9,.5,.3],limb:leg,delay:.27});
    }
    if(sound){
      cyl(.22,1.42,'body',[-1.27,5.69,-.24],[-.98,.77,0],{vs:[.3,.4,.3],delay:.1});
      cyl(.27,.3,'silver',[-1.27,6.39,-.24],[-.98,1.08,0],{vs:[.3,.4,.3],delay:.1});
      for(let i=0;i<4;i++)box([.26,.16,.11],'silver',[-.55+i*.37,4.08,.6],[-.55+i*.37,.19,.38],{delay:.16});
    }
  }else if(cat){
    box([.83,.65,2.18],'black',[0,1.06,0],[0,.56,0],{vs:[1.9,1.45,.12],delay:.12});
    box([.66,.55,.63],'body',[0,1.13,1.32],[0,.57,.09],{vs:[.25,.25,.25]});
    box([.51,.22,.4],'silver',[0,.97,1.68],[0,.38,.12],{vs:[.25,.25,.25]});
    for(const s of [-1,1]){
      box([.14,.31,.2],'body',[s*.23,1.52,1.31],[s*.5,.92,.03],{rr:[0,0,s*.2],vs:[.25,.25,.25]});
      box([.045,.09,.18],'gold',[s*.35,1.25,1.52],[s*.56,.7,.15],{vs:[.4,.4,.4]});
      cyl(.12,1.42,'silver',[s*.56,1.39,-.05],[s*.56,.56,.15],{rr:[P,0,0],vr:[P,0,0],vs:[.7,.45,.3],delay:.16});
      for(const z of [-.77,.74]){
        const limb=(s<0?'left':'right')+(z<0?'Rear':'Front');
        box([.22,.73,.29],'body',[s*.42,.53,z],[s*.64,.5,z*.3],{vs:[.6,.6,.3],limb,delay:.18});
        box([.32,.17,.47],'black',[s*.42,.16,z+.13],[s*.64,.15,z*.3],{vs:[.7,.6,.3],limb,delay:.2});
      }
    }
    box([.13,.13,1.16],'body',[0,1.19,-1.49],[0,.14,-.06],{rr:[-.3,0,0],vs:[1,1,.15],delay:.19});
  }else{
    box([.54,.49,1.3],'body',[0,.83,0],[0,.56,0],{vs:[2.8,1.9,.18],delay:.12});
    box([.42,.43,.45],'bright',[0,1.0,.76],[0,.63,.1],{vs:[.2,.2,.2]});
    const beak=new T.ConeGeometry(.19,.51,4);beak.rotateX(P);
    add(new T.Mesh(beak,mats.gold),[0,.98,1.16],[0,.6,.1],{vs:[.2,.2,.2]});
    for(const s of [-1,1]){
      box([.05,.1,.16],'gold',[s*.23,1.08,.84],[s*.55,.7,.13],{vs:[.4,.4,.4]});
      box([1.61,.11,.72],'black',[s*.99,.88,-.09],[s*.45,.53,.03],{rr:[0,s*.17,s*.06],vs:[.5,1,.25],limb:s<0?'wingLeft':'wingRight',delay:.15});
      box([1.34,.12,.25],'body',[s*1.12,.9,.3],[s*.45,.89,.03],{vs:[.5,1,.4],limb:s<0?'wingLeft':'wingRight',delay:.15});
      box([.13,.42,.21],'silver',[s*.2,.4,.17],[s*.65,.36,0],{vs:[.4,.5,.4],delay:.19});
      box([.3,.1,.4],'dark',[s*.2,.2,.27],[s*.58,.14,0],{vs:[.4,.5,.3],delay:.2});
    }
    box([.51,.13,.84],'black',[0,.83,-.93],[0,.13,0],{vs:[1,1,.25],delay:.2});
  }
  // Tape spools and the central label fold out of the cassette window.
  for(const s of [-1,1])cyl(.21,.05,'silver',[s*.42,sound?4.85:.65,sound?.74:.1],[s*.43,.64,sound?.44:.16],{rr:[P,0,0],rs:[.06,.06,.06],vr:[P,0,0],delay:.16});
  box([.34,.12,.03],'gold',[0,sound?4.5:.55,sound?.75:.1],[0,.38,sound?.43:.16],{rs:[.1,.1,.1],delay:.16});
  let door=null,doorOpen=0;
  if(sound){
    const panels=parts.slice(1,4),rPivot=new T.Vector3(-.91,4.85,.56),vPivot=new T.Vector3(-.91,.7,.34);
    door=new T.Group();door.name='Soundwave chest door';add(door,rPivot.toArray(),vPivot.toArray(),{delay:.12});
    for(const panel of panels){door.add(panel.mesh);panel.r.p.sub(rPivot);panel.v.p.sub(vPivot);}
  }
  const pivots={leftLeg:new T.Vector3(-.62,3,0),rightLeg:new T.Vector3(.62,3,0),leftArm:new T.Vector3(-1.61,5.16,0),rightArm:new T.Vector3(1.61,5.16,0)},axis=new T.Vector3(1,0,0),q=new T.Quaternion();
  function update(blend,phase,speed){const fscale=blend*blend*(3-2*blend);group.scale.setScalar(T.MathUtils.lerp(baseScale,smallScale,fscale));
    for(const p of parts){let f=T.MathUtils.clamp((blend-p.delay)/(1-p.delay),0,1);f=f*f*(3-2*f);p.mesh.position.lerpVectors(p.r.p,p.v.p,f);p.mesh.scale.lerpVectors(p.r.s,p.v.s,f);p.mesh.quaternion.slerpQuaternions(p.r.q,p.v.q,f);
      if(p.limb&&blend<1){if(bird){p.mesh.rotation.z+=Math.sin(phase*1.3)*(p.limb==='wingLeft'?-1:1)*.12*(1-blend);}else if(speed>.01){const a=Math.sin(phase+(p.limb.startsWith('left')?0:Math.PI))*Math.min(speed/5,1)*(1-blend)*.3;q.setFromAxisAngle(axis,a);if(pivots[p.limb])p.mesh.position.sub(pivots[p.limb]).applyQuaternion(q).add(pivots[p.limb]);p.mesh.quaternion.premultiply(q);}}
    }
    if(door)door.rotation.y-=doorOpen*1.35*(1-blend);
  }
  function setDoor(amount){doorOpen=T.MathUtils.clamp(amount,0,1);}
  update(0,0,0);return refitDedicatedHead(T,id,{group,parts,update,hand,baseScale,smallScale,setDoor});
}
