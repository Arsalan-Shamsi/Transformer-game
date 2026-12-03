import {isFlightKind,isBeastKind} from './g1-catalog.js';
import {refitClassicRig} from './g1-refit.js';

// Panel rigs share joint conventions, while each alternate body is built for its
// actual vehicle or creature family. No separate replacement model is swapped in.
export function createClassicRig(T,def){
  const group=new T.Group();group.name=def.name;group.userData.classic=true;group.userData.actor=def.id;
  const P=Math.PI/2,parts=[],tiny=[.025,.025,.025],up=new T.Vector3(0,1,0),axis=new T.Vector3(1,0,0),spin=new T.Quaternion();
  const palette={body:def.body,accent:def.accent,silver:'#bbc5c8',dark:'#283039',black:'#171e25',white:'#e7e7dc',glass:'#48788c',gold:'#d3b357',eye:def.faction==='autobot'?'#9beaff':'#ff624e',red:'#c64c40',yellow:'#e6c163'};
  const mats=Object.fromEntries(Object.entries(palette).map(([k,color])=>[k,new T.MeshStandardMaterial({color,metalness:k==='silver'?.6:.3,roughness:k==='glass'?.2:.46,...(k==='eye'?{emissive:color,emissiveIntensity:1.1}:{})})]));
  const pose=(p,r=[0,0,0],s=[1,1,1])=>({p:new T.Vector3(...p),q:new T.Quaternion().setFromEuler(new T.Euler(...r)),s:new T.Vector3(...s)});
  function part(geometry,mat,r,o={}){const mesh=new T.Mesh(geometry,mats[mat]||mats.body);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);const p={mesh,poses:{0:pose(r,o.rr,o.rs)},tag:o.tag,limb:o.limb,wheel:o.wheel,rotor:o.rotor};parts.push(p);return p;}
  const box=(size,mat,r,o)=>part(new T.BoxGeometry(...size),mat,r,o);
  const cyl=(ra,rb,h,mat,r,o)=>part(new T.CylinderGeometry(ra,rb,h,14),mat,r,o);
  const modes=[{mode:0,kind:'robot'},...def.alts];if(def.base!==0&&!modes.some(x=>x.mode===def.base))modes.push({mode:def.base,kind:def.kind});
  const primary=def.alts[0]?.kind||def.kind,flight=isFlightKind(primary),beast=isBeastKind(primary);
  const core=[];
  function coreBox(size,mat,r,tag,limb){const p=box(size,mat,r,{tag,limb});core.push(p);return p;}
  coreBox([2.08,1.25,1.12],'body',[0,4.5,0],'chest');
  coreBox([1.72,.78,.16],'accent',[0,4.5,.66],'chestPlate');
  coreBox([2.2,.2,1.23],'body',[0,5.2,0],'roof');
  coreBox([1.24,.82,.91],'dark',[0,3.4,0],'abdomen');
  coreBox([1.8,.46,1.04],'accent',[0,2.91,0],'hips');
  for(let i=0;i<3;i++)coreBox([1.05,.11,.12],'silver',[0,3.18+i*.19,.52],'vent');
  coreBox([.96,.85,.85],'body',[0,5.68,0],'head');
  coreBox([.69,.58,.13],'silver',[0,5.61,.49],'face');
  coreBox([def.cyclops?.28:.62,.1,.07],'eye',[0,5.8,.59],'eyes');
  if(!def.cyclops)coreBox([.3,.04,.04],'dark',[0,5.39,.58],'mouth');
  let hand;
  for(const s of [-1,1]){
    const arm=s<0?'leftArm':'rightArm',leg=s<0?'leftLeg':'rightLeg';
    coreBox([.18,.66,.67],'accent',[s*.54,5.69,-.05],'ear');
    coreBox([.83,.82,1.02],'body',[s*1.44,4.54,0],'shoulder',arm);
    coreBox([.53,.67,.66],'dark',[s*1.48,3.79,0],'elbow',arm);
    coreBox([.73,.86,.83],'accent',[s*1.49,3.13,.05],'forearm',arm);
    const fist=coreBox([.55,.43,.64],'dark',[s*1.49,2.5,.14],'fist',arm);if(s>0)hand=fist.mesh;
    coreBox([.73,1.04,.83],'silver',[s*.59,2.3,0],'thigh',leg);
    coreBox([.88,.34,.98],'accent',[s*.59,1.78,.04],'knee',leg);
    coreBox([.92,1.17,1.05],'body',[s*.59,1.1,0],'shin',leg);
    coreBox([.67,.7,.1],'accent',[s*.59,1.19,.58],'shinPlate',leg);
    coreBox([1.04,.46,1.5],'dark',[s*.59,.25,.28],'foot',leg);
  }
  function bodyPose(p,kind){
    const r=p.poses[0],s=Math.sign(r.p.x)||1,tag=p.tag;
    if(['head','face','eyes','mouth','ear'].includes(tag))return pose([r.p.x*.1,.9,0],[0,0,0],tiny);
    const air=isFlightKind(kind),animal=isBeastKind(kind),portable=['cassette','boombox','camera','microscope','gun'].includes(kind),city=['base','battlestation','boat'].includes(kind);
    if(portable){const x=r.p.x*.5,y=tag==='chest'||tag==='chestPlate'?.9:tag==='roof'?1.48:tag==='hips'?.3:r.p.y*.17;return pose([x,y,tag==='chestPlate'?.65:0],[0,0,0],tag==='chest'?[1.3,.9,.7]:tag==='chestPlate'?[1.4,1,.5]:[.65,.3,.35]);}
    if(city){const x=p.limb?s*(p.limb.endsWith('Leg')?3:5):0,z=p.limb?(p.limb.endsWith('Leg')?-2.4:1.8):0;return pose([x,tag==='chest'?1.4:tag==='roof'?2.2:.65,z],[P,0,0],tag==='chest'?[2.4,.8,2]:[1.4,.55,1.5]);}
    if(animal){
      const tall=['trex','dinosaur','gorilla','monster','dragon'].includes(kind),low=['beetle','stagbeetle','grasshopper','scorpion','crocodile'].includes(kind),y=tall?2.8:low?1.2:1.85;
      if(['chest','chestPlate','roof'].includes(tag))return pose([0,y+(tag==='roof'?.65:0),tag==='chestPlate'?.65:0],tag==='chestPlate'?[P,0,0]:[0,0,0],tag==='chest'?[.95,tall?1.7:.9,tall?1.7:2.8]:[1,.65,1.5]);
      if(!p.limb)return pose([0,y-.2,-.6],[P,0,0],[1,.55,1.7]);
      const leg=p.limb.endsWith('Leg'),z=tall?(leg?-.15:1.0):leg?-1.05:1.05;
      const py=tag==='shoulder'||tag==='thigh'?y-.55:tag==='elbow'||tag==='knee'?y-1.0:tag==='foot'||tag==='fist'?.22:y-1.25;
      return pose([s*(tall?1.0:.79),Math.max(.24,py),z+(tag==='foot'||tag==='fist'?.28:0)],tall&&!leg?[P*.45,0,0]:[0,0,0],[tall&&!leg?.55:.8,tall&&!leg?.6:.85,.8]);
    }
    if(tag==='chest')return pose([0,air?.64:1.0,air?.15:1.05],[0,0,0],air?[.74,.52,2.3]:[1,.55,1.95]);
    if(tag==='chestPlate')return pose([0,air?.9:1.3,air?.25:1.02],[P,0,0],air?[.6,2,.5]:[1,1.65,.6]);
    if(tag==='roof')return pose([0,air?.93:1.65,air?-.5:-.5],[0,0,0],air?[.8,.65,1.9]:[1,1,1.3]);
    if(!p.limb)return pose([0,.48,-.4],[0,0,0],[1.2,.55,2.5]);
    const leg=p.limb.endsWith('Leg'),y=tag==='foot'||tag==='fist'?.35:air?.45:.75;
    return pose([s*(air?(leg?.45:.95):leg?.6:.91),y,leg?-1.35:.1],[P,0,0],[air?.7:.8,.65,air?.7:.65]);
  }
  for(const mode of modes.filter(m=>m.mode!==0))for(const p of core)p.poses[mode.mode]=bodyPose(p,mode.kind);
  function extra(mode,geometry,mat,v,o={}){
    const r=o.r||[v[0]*.45,4.4+v[1]*.15,-.85-Math.abs(v[2])*.12],p=part(geometry,mat,r,{rs:o.rs||tiny,rr:o.rr,tag:o.tag,limb:o.limb,wheel:o.wheel,rotor:o.rotor});
    p.poses[mode]=pose(v,o.vr,o.vs);return p;
  }
  const eb=(m,size,mat,v,o)=>extra(m,new T.BoxGeometry(...size),mat,v,o);
  function ec(m,ra,rb,h,mat,v,o={}){
    const geometry=new T.CylinderGeometry(ra,rb,h,o.wheel?20:14);
    // Match Optimus: the axle is local X, so rolling never tilts the wheel.
    if(o.wheel)geometry.rotateZ(P);
    const p=extra(m,geometry,mat,v,o.wheel?{...o,vr:[0,0,0]}:o);
    if(o.wheel){
      p.wheelRadius=ra;p.wheelMode=m;p.mesh.name=def.name+' wheel';
      Object.assign(p.mesh.userData,{wheel:true,radius:ra,mode:m});
      for(const [radius,width,material]of [[ra*.64,h+.026,'silver'],[ra*.23,h+.046,'dark']]){
        const g=new T.CylinderGeometry(radius,radius,width,16);g.rotateZ(P);
        const hub=new T.Mesh(g,mats[material]);hub.castShadow=true;p.mesh.add(hub);
      }
      for(const side of [-1,1])for(let i=0;i<6;i++){
        const lug=new T.Mesh(new T.BoxGeometry(.025,ra*.18,ra*.11),mats.dark);
        lug.position.set(side*(h*.5+.022),Math.sin(i*Math.PI/3)*ra*.45,Math.cos(i*Math.PI/3)*ra*.45);
        lug.rotation.x=-i*Math.PI/3;lug.castShadow=true;p.mesh.add(lug);
      }
    }
    return p;
  }
  function wing(m,s,w,z,mat='body',o={}){const shape=new T.Shape();shape.moveTo(0,1);shape.lineTo(s*w,-.65);shape.lineTo(s*(w+.15),-1.3);shape.lineTo(0,-1.45);shape.closePath();const geo=new T.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:false});geo.rotateX(P);return extra(m,geo,mat,[s*.6,.75,z],{r:[s*.65,4.4,-.9],rr:[P,0,0],rs:[.65,.85,.8],tag:s<0?'wingLeft':'wingRight',...o});}
  function build(kind,m){
    const air=isFlightKind(kind),animal=isBeastKind(kind);
    if(air){
      if(['eagle','bat','pterodactyl'].includes(kind)){
        for(const s of [-1,1])wing(m,s,kind==='bat'?3.8:3.2,-.2,'accent',{vs:[1.1,1,1.2]});
        eb(m,[.65,.65,1.2],'body',[0,1.25,1.6],{r:[0,4.4,-1.2],rs:[.7,.7,.6],tag:'beastHead'});
        const beak=new T.ConeGeometry(.3,1.1,4);beak.rotateX(P);extra(m,beak,'gold',[0,1.22,2.6],{tag:'beak'});
        for(const s of [-1,1])eb(m,[.09,.12,.14],'eye',[s*.35,1.44,1.98]);
      }else if(kind==='helicopter'){
        eb(m,[1.7,.95,2.8],'body',[0,1.1,.1],{r:[0,4.5,-.85],rs:[.9,.8,.35]});eb(m,[1.4,.6,.1],'glass',[0,1.25,1.53],{vr:[-.3,0,0]});
        eb(m,[.38,.38,3.4],'accent',[0,1.05,-2.6],{r:[0,4.3,-1.2],rr:[P,0,0],rs:[1,.8,.8]});
        eb(m,[7,.1,.26],'dark',[0,2.0,.05],{r:[0,5.1,-1.1],rs:[.72,1,1],rotor:true});eb(m,[.26,.1,7],'dark',[0,2.0,.05],{rs:tiny,rotor:true});
        ec(m,.65,.65,.08,'dark',[.05,1.2,-4.05],{vr:[0,0,P]});for(const s of [-1,1])eb(m,[.12,.15,3.3],'silver',[s*1.1,.35,-.2]);
      }else if(kind==='saucer'){
        ec(m,2.3,2.7,.75,'body',[0,.9,0],{r:[0,4.5,-1],rs:[.5,.8,.5]});ec(m,1.05,1.6,.95,'accent',[0,1.6,0],{r:[0,5,-1],rs:[.6,.5,.4]});
        for(let i=0;i<8;i++){const a=i*Math.PI/4;eb(m,[.38,.15,.12],'yellow',[Math.sin(a)*2.35,1.03,Math.cos(a)*2.35],{vr:[0,a,0]});}
      }else{
        for(const s of [-1,1])wing(m,s,kind==='concorde'?2.1:kind==='shuttle'?3.4:2.8,-.2);
        const nose=new T.ConeGeometry(kind==='concorde'?.38:.62,kind==='concorde'?3.6:2.4,6);nose.rotateX(P);extra(m,nose,def.id==='skyfire'?'dark':'body',[0,.6,kind==='concorde'?3.3:2.55],{r:[0,4.8,-1.3],rr:[-P,0,0],rs:[.7,.7,.7]});
        eb(m,[.65,.43,1.5],'glass',[0,1.05,1.0],{r:[0,4.6,.67],rs:[.8,1,.3]});
        for(const s of [-1,1]){eb(m,[.13,1.1,.8],'accent',[s*.5,1.05,-2.3],{r:[s*.5,4.0,-1.05],rs:[1,.8,1]});ec(m,.3,.3,.3,'dark',[s*.5,.6,-2.7],{vr:[P,0,0]});}
        if(def.twinNose)for(const s of [-1,1])ec(m,.15,.32,2.7,'accent',[s*.65,.65,2.3],{vr:[P,0,0]});
        if(def.vtol)for(const s of [-1,1])ec(m,.7,.7,.16,'dark',[s*2.5,.87,-.6]);
      }
      return;
    }
    if(animal){
      const tall=['trex','dinosaur','gorilla','monster','dragon'].includes(kind),insect=['beetle','stagbeetle','grasshopper','scorpion'].includes(kind),bodyY=tall?2.9:insect?1.2:1.85;
      const headY=kind==='bronto'?4.7:tall?4.25:insect?1.25:2.1,headZ=kind==='bronto'?2.45:tall?1.7:2.0;
      eb(m,[kind==='lion'||kind==='gorilla'?1.2:.9,.75,1.05],'accent',[0,headY,headZ],{r:[0,4.35,-1.0],rs:[.8,.8,.5],tag:'beastHead'});
      eb(m,[.8,.33,1.0],'body',[0,headY-.26,headZ+.55],{tag:'jaw'});
      if(kind==='bronto'){eb(m,[.7,3,.8],'body',[0,3.3,1.75],{vr:[-.23,0,0],r:[0,4.8,-1.2],rs:[1,.65,.5]});}
      if(kind==='lion')for(let i=0;i<8;i++){const a=i*Math.PI/4;eb(m,[.46,.46,.45],'gold',[Math.sin(a)*.67,headY+Math.cos(a)*.67,headZ-.22],{tag:'mane'});}
      if(kind==='twohead')for(const s of [-1,1]){eb(m,[.55,1.0,1.2],'accent',[s*.65,2.0,2],{vr:[-.3,0,0],tag:'beastHead'});eb(m,[.63,.5,.9],'body',[s*.65,2.55,2.6],{tag:'jaw'});}
      for(const s of [-1,1]){
        eb(m,[.1,.12,.14],'eye',[s*.47,headY+.12,headZ+.4]);
        if(['rhino','triceratops','buffalo','stagbeetle'].includes(kind))ec(m,.02,.18,.88,'gold',[s*(kind==='rhino'?.14:.45),headY+.6,headZ+.5],{vr:[-.5,0,-s*.3],tag:'horn'});
        if(insect)for(let j=0;j<3;j++)eb(m,[1.65,.15,.18],'dark',[s*1.12,.55,-.9+j*.9],{vr:[0,s*.25,s*.25],r:[s*1.2,4.5+j*.2,-.9],rs:[.6,1,1],tag:'beastLeg'});
        if(kind==='tiger')for(let j=0;j<4;j++)eb(m,[.04,.7,.12],'dark',[s*1.04,bodyY,-.9+j*.55],{vr:[0,0,-s*.3]});
        if(kind==='wolf'||kind==='buffalo')eb(m,[.23,.5,.25],'body',[s*.37,headY+.6,headZ-.05],{vr:[0,0,-s*.3]});
      }
      if(kind==='triceratops')eb(m,[1.95,1.4,.22],'gold',[0,headY+.3,headZ-.45],{vr:[-.25,0,0],r:[0,4.5,-1.1],rs:[.8,.8,1]});
      const tail=new T.ConeGeometry(kind==='scorpion'?.25:.45,kind==='bronto'?4.0:2.5,5);tail.rotateX(-P);extra(m,tail,'body',[0,bodyY-.15,-2.5],{r:[0,4.5,-1.3],rr:[-P,0,0],rs:[.7,.9,.7],tag:'tail'});
      if(kind==='stego'||kind==='dinosaur')for(let j=0;j<6;j++){const geo=new T.ConeGeometry(.55,.95,3);extra(m,geo,'gold',[0,bodyY+.9,-1.7+j*.65],{vr:[0,P,0],tag:'plate'});}
      if(kind==='scorpion'){for(const s of [-1,1]){eb(m,[.55,.35,2.1],'accent',[s*1.4,.95,1.3]);eb(m,[.8,.5,.8],'body',[s*1.5,1,2.4],{vr:[0,s*.3,0]});}eb(m,[.35,3,.4],'accent',[0,2.4,-2],{vr:[-.4,0,0]});}
      if(kind==='grasshopper')for(const s of [-1,1])eb(m,[.35,2.2,.3],'gold',[s*1.1,1.3,-1.1],{vr:[-.7,0,0],r:[s*1.2,4.8,-1],rs:[1,.7,1]});
      if(kind==='beetle'||kind==='stagbeetle')for(const s of [-1,1])eb(m,[.7,1.0,2.5],'accent',[s*.48,1.6,-.2],{r:[s*.6,4.6,-1],rs:[1,.8,.6]});
      return;
    }
    if(['boombox','cassette','camera','microscope','gun'].includes(kind)){
      if(kind==='boombox'||kind==='cassette'){
        eb(m,[kind==='boombox'?4.5:2.6,2.0,.8],'body',[0,1.05,0],{r:[0,4.45,.62],rs:kind==='boombox'?[.45,.62,.2]:tiny});
        for(const s of [-1,1]){ec(m,kind==='boombox'?.75:.36,kind==='boombox'?.75:.36,.12,'dark',[s*(kind==='boombox'?1.35:.68),1.12,.48],{vr:[P,0,0]});ec(m,.26,.26,.14,'silver',[s*(kind==='boombox'?1.35:.68),1.12,.57],{vr:[P,0,0]});}
        eb(m,[.85,.65,.12],'glass',[0,1.23,.49]);if(kind==='boombox')eb(m,[2.5,.16,.3],'dark',[0,2.3,0],{r:[0,5.1,-.8],rs:[.7,1,1]});
      }else if(kind==='camera'){
        eb(m,[1.9,1.4,1.1],'accent',[0,.9,0]);ec(m,.52,.52,.95,'dark',[0,.95,.9],{vr:[P,0,0],r:[0,4.5,.75],rs:[.7,.7,.3],tag:'lens'});
      }else if(kind==='microscope'){
        eb(m,[2.5,.3,2.1],'dark',[0,.2,0]);eb(m,[.55,2.8,.55],'body',[0,1.7,-.6],{vr:[-.3,0,0],r:[0,4.8,-.95],rs:[1,.7,1]});ec(m,.32,.32,1.8,'dark',[0,3.15,.2],{vr:[P-.3,0,0],r:[.95,5,-.9],rs:[1,.7,1]});eb(m,[1.9,.18,1.4],'accent',[0,1.3,.55]);
      }else{
        eb(m,[1.2,1.7,2.5],'body',[0,1.2,0]);ec(m,.38,.5,3.3,'accent',[0,1.6,2.4],{vr:[P,0,0],r:[-1.6,3.1,.3],rr:[P,0,0],rs:[.8,.8,.55]}).combat={mode:m,role:'barrel',muzzle:[0,1.81,0],pivot:[0,1.6,0]};eb(m,[.65,1.5,.7],'dark',[0,.6,-.7],{vr:[-.3,0,0]});ec(m,.65,.65,.15,'glass',[0,1.6,4.1],{vr:[P,0,0]});
      }
      return;
    }
    if(['base','battlestation','boat'].includes(kind)){
      eb(m,[8,.3,6],'accent',[0,.25,0],{r:[0,4.4,-1.2],rs:[.28,1,.25]});
      for(const s of [-1,1]){eb(m,[1.4,4,1.6],'body',[s*2.7,2.1,-.4],{r:[s*1.1,4.6,-1],rs:[.5,.6,.4]});ec(m,.22,.3,2.7,'dark',[s*2.7,3.7,1.5],{vr:[P,0,0]}).combat={mode:m,role:'barrel',muzzle:[0,1.4,0],pivot:[s*2.7,3.7,.15]};}
      eb(m,[2.5,1,3.2],'body',[0,1.0,.7]);if(kind==='boat')eb(m,[4.5,.3,10.5],'dark',[0,.8,0],{r:[0,4.5,-1.3],rs:[.3,.8,.45]});
      return;
    }
    // Ground vehicles: wheels and a distinct cab, track, drill or rail chassis.
    if(kind==='formula'){
      eb(m,[.9,.4,4.5],'body',[0,.7,.4]);eb(m,[2.9,.16,.65],'accent',[0,.35,2.8]);eb(m,[2.9,.2,.7],'accent',[0,1.2,-2.3]);eb(m,[.7,.18,1.0],'dark',[0,1.12,-.6]);
      for(const s of [-1,1])for(const z of [-1.7,.9,1.9])ec(m,.46,.46,.42,'dark',[s*1.22,.49,z],{vr:[0,0,P],r:[s*1.1,z<0?1.1:4.2,-.3],rs:[1,1,1],wheel:true});
    }else if(kind==='hovercraft'){
      eb(m,[3.4,.65,5.0],'dark',[0,.4,0],{r:[0,4.4,-1],rs:[.6,.8,.3]});eb(m,[2.4,1.25,2.2],'body',[0,1.2,.6]);eb(m,[2,.6,.1],'glass',[0,1.55,1.75]);
      for(const side of [-1,1])ec(m,.85,.85,.35,'accent',[side*.95,1.8,-1.6],{vr:[P,0,0],r:[side*.7,4.8,-1],rs:[.6,.6,.6]});
    }else if(kind==='motorcycle'){
      for(const z of [-1.7,1.7])ec(m,.7,.7,.48,'dark',[0,.73,z],{vr:[0,0,P],r:[0,z>0?4.5:1.1,-.8],rs:[.8,.8,1],wheel:true});
      eb(m,[.75,.5,2.2],'body',[0,1.15,0],{r:[0,4.4,-1],rs:[1,.7,.4]});eb(m,[.8,.15,1.0],'dark',[0,1.57,-.6]);eb(m,[1.8,.12,.16],'silver',[0,1.9,1.2]);
    }else if(kind==='tank'||kind==='drill'){
      for(const s of [-1,1]){eb(m,[.62,.75,4.8],'dark',[s*1.22,.48,0],{r:[s*1.05,1.45,-.6],rr:[P,0,0],rs:[1,1,.7]});for(let i=0;i<6;i++)ec(m,.28,.28,.66,'silver',[s*1.25,.5,-1.75+i*.7],{vr:[0,0,P]});}
      eb(m,[1.5,.75,1.7],'accent',[0,1.65,0],{r:[0,4.5,-.8],rs:[1,1,.5]}).combat={mode:m,role:'turret',pivot:[0,1.65,0]};
      if(kind==='drill'){const geo=new T.ConeGeometry(.72,2.7,12);geo.rotateX(P);extra(m,geo,'gold',[0,1.05,2.9],{r:[0,4.5,-1.2],rr:[-P,0,0],rs:[.8,.8,.7]});}
      else ec(m,.19,.25,3.6,'dark',[0,1.8,2.0],{vr:[P,0,0],r: def.id==='warpath'?[0,4.45,1]:[0,4.5,-1.25],rr:[P,0,0],rs:[.8,.8,.7]}).combat={mode:m,role:'barrel',muzzle:[0,1.84,0],pivot:[0,1.65,0]};
    }else if(kind==='train'){
      eb(m,[2.3,1.5,4.8],'body',[0,1.1,0],{r:[0,4.5,-.9],rs:[.8,.8,.3]});ec(m,.8,.8,3.5,'accent',[0,1.6,1],{vr:[P,0,0]});ec(m,.22,.28,.8,'dark',[0,2.5,1.3]);for(const s of [-1,1])for(let i=0;i<5;i++)ec(m,.42,.42,.2,'dark',[s*1.17,.45,-1.6+i*.8],{vr:[0,0,P],wheel:true});
    }else{
      const truck=['truck','firetruck','crane','tow','dump','van'].includes(kind),jeep=kind==='jeep'||kind==='buggy',y=truck?2.0:jeep?1.8:1.5;
      eb(m,[truck?2.25:1.9,truck?1.4:.8,1.5],'body',[0,y-.5,-.25],{r:[0,4.45,-.95],rs:[.8,.8,.5]});eb(m,[1.7,.58,.08],'glass',[0,y-.25,.55],{vr:[truck?-.1:-.6,0,0]});eb(m,[2.13,.16,1.6],'body',[0,y+.05,-.25]);
      for(const s of [-1,1]){eb(m,[.04,.55,1.0],'glass',[s*1.08,y-.25,-.3]);for(const z of [-1.5,1.5])ec(m,truck?.52:.4,truck?.52:.4,.3,'dark',[s*1.15,truck?.55:.43,z],{vr:[0,0,P],r:[s*1.11,z>0?4.15:1.05,-.3],rs:[1,1,1],wheel:true});eb(m,[.36,.2,.1],'yellow',[s*.8,.86,2.17]);}
      eb(m,[2.35,.2,.2],'silver',[0,.5,2.2]);
      if(kind==='buggy')for(const s of [-1,1])eb(m,[.12,1.0,1.8],'dark',[s*.85,1.4,-.4],{r:[s*.85,4.6,-1],rs:[1,.6,.4]});
      if(def.police||def.rescue){for(const s of [-1,1])eb(m,[.5,.2,.35],s<0?'red':'glass',[s*.45,y+.3,-.15],{r:[s*.45,5.2,-.9],rs:[1,1,1]});}
      if(['firetruck','crane','tow'].includes(kind)){eb(m,[.55,.35,4.5],kind==='crane'?'gold':'silver',[.3,y+.35,-.5],{r:[.7,4.9,-1.15],rr:[P,0,0],rs:[1,1,1]});if(kind==='firetruck')for(let i=0;i<9;i++)eb(m,[1.2,.07,.12],'silver',[.3,y+.58,-2.2+i*.45]);}
      if(kind==='dump'){eb(m,[2.5,.25,3.0],'accent',[0,1.4,-1.2]);for(const s of [-1,1])eb(m,[.2,1.2,3],'body',[s*1.2,1.9,-1.2]);}
      if(def.flames)for(const s of [-1,1])eb(m,[.22,.08,1.3],'yellow',[s*.4,1.43,1.1],{r:[s*.4,4.5,.76],rr:[P,0,0],rs:[1,.7,1]});
      if(def.artillery)for(const s of [-1,1])ec(m,.18,.22,3.7,'dark',[s*.4,y+.5,-.3],{vr:[P,0,0],r:[s*.6,5.4,-1.1],rr:[0,0,0],rs:[1,1,1]}).combat={mode:m,role:'barrel',muzzle:[0,1.9,0],pivot:[s*.4,y+.5,-2.15]};
    }
  }
  for(const mode of modes.filter(m=>m.mode!==0))build(mode.kind,mode.mode);
  if(def.id==='alphatrion'){box([.6,.65,.2],'silver',[0,5.32,.56],{rr:[0,0,Math.PI/4],tag:'beard'});for(const s of [-1,1])box([.3,1.5,.9],'accent',[s*1.2,4.9,-.35],{rr:[0,0,-s*.45]});}
  if(def.id==='cyclonus')for(const s of [-1,1])box([.2,.72,.2],'accent',[s*.47,6.13,0],{rr:[0,0,-s*.4]});
  if(def.cone){const p=part(new T.ConeGeometry(.58,1.1,6),'body',[0,6.25,0],{tag:'cone'});for(const mode of modes.filter(m=>m.mode!==0))p.poses[mode.mode]=pose([0,.6,3.6],[P,0,0],[.9,.9,.9]);}
  if(def.headmaster)box([.12,.4,.05],'gold',[0,5.7,.68],{tag:'headEmblem'});
  // Extra folded machinery defaults to the backpack in every other mode.
  for(const p of parts)for(const mode of modes)if(!p.poses[mode.mode])p.poses[mode.mode]=pose([0,mode.mode===0?4.3:1,-.5],[0,0,0],tiny);
  // Folded chassis and tread panels must not dip beneath the terrain plane.
  const groundMatrix=new T.Matrix4();for(const p of parts){p.mesh.geometry.computeBoundingBox();for(const b of Object.values(p.poses)){groundMatrix.compose(b.p,b.q,b.s);const bounds=p.mesh.geometry.boundingBox.clone().applyMatrix4(groundMatrix);if(bounds.min.y<.02)b.p.y+=.02-bounds.min.y;}}
  let door=null,doorAmount=0;
  if(def.id==='blaster'){
    const panel=parts.find(p=>p.tag==='chestPlate'),poses={};door=new T.Group();door.name='Blaster chest door';group.add(door);door.add(panel.mesh);
    for(const [mode,b]of Object.entries(panel.poses)){const pivot=b.p.clone().add(new T.Vector3(-.86*b.s.x,0,-.06));poses[mode]=pose(pivot.toArray());b.p.sub(pivot);}
    parts.push({mesh:door,poses,tag:'door'});
  }
  const scaleFor=mode=>mode==='c'?1:def.scale*(mode===3?.3:1),pivots={leftLeg:new T.Vector3(-.59,2.83,0),rightLeg:new T.Vector3(.59,2.83,0),leftArm:new T.Vector3(-1.44,4.7,0),rightArm:new T.Vector3(1.44,4.7,0)};
  let current=def.base,target=current,transitioning=false,time=1,snapshot=null,rotorPhase=0;
  const capture=()=>({parts:parts.map(p=>({p:p.mesh.position.clone(),q:p.mesh.quaternion.clone(),s:p.mesh.scale.clone()})),scale:group.scale.clone()});
  function poseFrom(state,mode,f){for(const [i,p]of parts.entries()){const a=state.parts[i],b=p.poses[mode]||p.poses[0];p.mesh.position.lerpVectors(a.p,b.p,f);p.mesh.quaternion.slerpQuaternions(a.q,b.q,f);p.mesh.scale.lerpVectors(a.s,b.s,f);}group.scale.lerpVectors(state.scale,new T.Vector3().setScalar(scaleFor(mode)),f);}
  function setPose(mode){for(const p of parts){const b=p.poses[mode]||p.poses[0];p.mesh.position.copy(b.p);p.mesh.quaternion.copy(b.q);p.mesh.scale.copy(b.s);}group.scale.setScalar(scaleFor(mode));}
  function snap(mode=def.base){current=target=mode;transitioning=false;time=1;setPose(mode);group.userData.form=mode;}
  function begin(mode){if(def.titan||!modes.some(x=>x.mode===mode)||target===mode)return false;snapshot=capture();target=mode;time=0;transitioning=true;return true;}
  function step(dt,phase=0,speed=0,wheels=0){
    rotorPhase+=dt*23;let finished=false;
    if(transitioning){time=Math.min(1,time+dt/(def.titan?2.8:1.4));const f=time*time*(3-2*time);poseFrom(snapshot,target,f);if(time===1){current=target;transitioning=false;finished=true;}}
    else setPose(current);
    if(!transitioning&&current===0&&speed>.01)for(const p of parts)if(p.limb){const a=Math.sin(phase+(p.limb.startsWith('left')?0:Math.PI))*Math.min(speed/5,1)*(p.limb.endsWith('Leg')?(def.titan?.48:.36):-.25);spin.setFromAxisAngle(axis,a);p.mesh.position.sub(pivots[p.limb]).applyQuaternion(spin).add(pivots[p.limb]);p.mesh.quaternion.premultiply(spin);}
    const activeKind=modes.find(m=>m.mode===current)?.kind;
    if(!transitioning)for(const p of parts){if(p.wheel&&current===p.wheelMode){spin.setFromAxisAngle(axis,wheels*.5/(p.wheelRadius*scaleFor(current)));p.mesh.quaternion.multiply(spin);}if(p.rotor&&activeKind==='helicopter'){spin.setFromAxisAngle(up,rotorPhase);p.mesh.quaternion.multiply(spin);}if((p.tag==='wingLeft'||p.tag==='wingRight')&&['bat','eagle','pterodactyl'].includes(activeKind)){p.mesh.rotation.z+=Math.sin(phase*.6+rotorPhase*.15)*(p.tag==='wingLeft'?-.15:.15);}}
    if(!transitioning&&isBeastKind(activeKind)&&speed>.01)for(const p of parts){if(p.limb){const base=p.poses[current],left=p.limb.startsWith('left'),front=p.limb.endsWith('Arm'),angle=Math.sin(phase*.75+(left!==front?0:Math.PI))*.22*Math.min(speed/6,1),pivot=new T.Vector3(base.p.x,1.45,front?1.05:-1.05);spin.setFromAxisAngle(axis,angle);p.mesh.position.sub(pivot).applyQuaternion(spin).add(pivot);p.mesh.quaternion.premultiply(spin);}else if(p.tag==='tail')p.mesh.rotation.y+=Math.sin(phase*.6)*.12;}
    if(door)door.rotation.y-=doorAmount*1.18;
    group.userData.form=current;return finished;
  }
  snap();
  if(def.titan){const bounds=new T.Box3().setFromObject(group);group.userData.focus=bounds.getCenter(new T.Vector3());group.userData.height=bounds.max.y-bounds.min.y;group.userData.groundRadius=Math.max(Math.abs(bounds.min.x),Math.abs(bounds.max.x),Math.abs(bounds.min.z),Math.abs(bounds.max.z));}
  return refitClassicRig(T,{group,parts,hand,def,capture,poseFrom,setPose,snap,begin,step,scaleFor,setDoor(amount){doorAmount=T.MathUtils.clamp(amount,0,1);},get current(){return current;},get target(){return target;},get transitioning(){return transitioning;}});
}
