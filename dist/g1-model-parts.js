import {g1Design,vehicleFamily,isProtectedKind} from './g1-designs.js';

// A panel has a physical robot pose and an engineered alternate pose. The mesh
// stays attached to its owner throughout the conversion and combiner assembly.
export function buildCartoonParts(T,def){
 const d=g1Design(def),parts=[],half=Math.PI/2,tiny=[.001,.001,.001],materials=new Map();
 const color={...d,dark:'#242936',silver:'#b9c3cb',glass:d.redGlass?'#af353c':d.orangeGlass?'#ce893d':'#487a9e',light:'#f7e9af',red:'#bc343b',gold:'#d9b54b',white:'#e2e5e3'};
 const pose=(p,r=[0,0,0],s=[1,1,1])=>({p:new T.Vector3(...p),q:new T.Quaternion().setFromEuler(new T.Euler(...r)),s:new T.Vector3(...s)});
 const mat=key=>{const c=color[key]||key;if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,metalness:key==='silver'?.38:.13,roughness:key==='glass'?.24:.68,...(key==='eye'?{emissive:c,emissiveIntensity:.75}:{})}));return materials.get(c);};
 function add(geo,c,r,opts={}){const mesh=new T.Mesh(geo,mat(c));mesh.castShadow=mesh.receiveShadow=true;mesh.name=def.name+' · '+(opts.tag||opts.stage||'panel');const p={mesh,poses:{0:pose(r,opts.rotation,opts.scale)},tag:opts.tag,limb:opts.limb,stage:opts.stage||'shell',g1:true};parts.push(p);return p;}
 const box=(size,c,r,o={})=>add(new T.BoxGeometry(...size),c,r,o);
 function cylinder(radius,length,c,r,o={}){const g=new T.CylinderGeometry(radius,radius,length,12);if(o.axle)g.rotateZ(half);return add(g,c,r,o);}
 function slab(width,height,length,c,r,o={}){
  // A shallow wedge gives the hood, cheek plates and aerodynamic deck real edges.
  const g=new T.BufferGeometry(),w=width/2,z=length/2,h=height/2;
  g.setAttribute('position',new T.Float32BufferAttribute([-w,-h,-z,w,-h,-z,w,-h,z,-w,-h,z,-w,h,-z,w,h,-z,w,h*.15,z,-w,h*.15,z],3));
  g.setIndex([0,1,2,0,2,3,4,6,5,4,7,6,0,5,1,0,4,5,3,6,7,3,2,6,0,7,4,0,3,7,1,6,2,1,5,6]);g.computeVertexNormals();return add(g,c,r,o);
 }
 const modes=[...(def.alts||[])];if(def.base&& !modes.some(a=>a.mode===def.base))modes.push({mode:def.base,kind:def.kind});
 const roadKinds=new Set(['car','coupe','wedge','jeep','buggy','truck','van','firetruck','crane','tow','dump','formula','motorcycle','train']);
 const b=d.bulk||1,n=d.narrow?.82:1,aw=(d.mini?1.35:1.46)*b,legX=.59*b;
 const chest=box([2.04*b*n,1.15,1.08],'chest',[0,4.52,0],{tag:'chest',stage:'chest'});
 box([1.13*n,.7,.82],'dark',[0,3.5,0],{tag:'abdomen',stage:'chest'});
 box([1.78*b*n,.39,1.03],'forearm',[0,2.96,0],{tag:'hips',stage:'legs'});
 for(let i=0;i<3;i++)box([.94,.085,.08],'silver',[0,3.27+i*.18,.455],{tag:'vent',stage:'chest'});
 box([.42,.19,.09],'gold',[0,2.99,.56],{stage:'legs'});
 // A helmet frames a recessed face; a brow, cheeks, nose and mouth make the
 // silhouette readable at game distance without a texture or external model.
 box([.92,.86,.78],'helmet',[0,5.73,-.035],{tag:'head',stage:'head'});
 slab(.94,.2,.82,'helmet',[0,6.12,.035],{tag:'head',stage:'head'});
 box([.59,.62,.11],'face',[0,5.68,.418],{tag:'face',stage:'head'});
 for(const s of [-1,1]){
  slab(.17,.66,.25,'helmet',[s*.405,5.67,.38],{tag:'ear',stage:'head',rotation:[0,0,-s*.08]});
  box([.16,.12,.54],'helmet',[s*.46,5.99,.02],{tag:'ear',stage:'head'});
 }
 if(d.visor)box([.62,.105,.06],'eye',[0,5.87,.5],{tag:'eyes',stage:'head'});
 else for(const s of [-1,1])slab(.235,.105,.06,'eye',[s*.175,5.87,.5],{tag:'eyes',stage:'head',rotation:[0,0,s*.08]});
 if(def.cyclops){for(const p of parts.filter(p=>p.tag==='eyes'))p.poses[0].s.setScalar(.001);cylinder(.12,.065,'eye',[0,5.85,.53],{rotation:[half,0,0],tag:'eyes',stage:'head'});}
 box([.105,.19,.085],'face',[0,5.7,.516],{tag:'face',stage:'head'});
 if(d.mouthplate)slab(.54,.29,.15,'silver',[0,5.52,.49],{tag:'mouth',stage:'head'});
 else {box([.25,.026,.025],'dark',[0,5.49,.491],{tag:'mouth',stage:'head'});box([.33,.065,.055],'face',[0,5.41,.467],{tag:'face',stage:'head'});}
 const crest=d.crest||d.helmet;
 if(['crest','v-crest','antenna','sidefins'].includes(d.head)){
  box([.18,.35,.22],crest,[0,6.12,.34],{tag:'head',stage:'head'});
  for(const s of [-1,1])box([.15,d.head==='antenna'?.88:.49,.18],crest,[s*.44,6.04,.16],{tag:'ear',stage:'head',rotation:[0,0,d.head==='v-crest'?-s*.46:0]});
 }
 if(['horns','ears'].includes(d.head))for(const s of [-1,1])slab(.2,.47,.24,'helmet',[s*.45,6.18,.02],{tag:'ear',stage:'head',rotation:[0,0,-s*.35]});
 if(['ear-intakes','ear-lights','rounded-ears'].includes(d.head))for(const s of [-1,1]){
  const p=box([.3,.55,.54],d.head==='ear-lights'?'silver':'helmet',[s*.6,5.87,-.02],{tag:'ear',stage:'head'});
  for(let i=0;i<3;i++)box([.25,.055,.025],d.head==='ear-lights'?'eye':'dark',[s*.6,5.72+i*.13,.267],{tag:'ear',stage:'head'});
 }
 if(d.headBox)for(const s of [-1,1])box([.26,1.18,.92],d.id==='motormaster'?'dark':'chest',[s*.67,5.72,-.09],{tag:'head',stage:'head'});
 if(d.head==='beard'||d.head==='goatee')slab(.5,.61,.2,'silver',[0,5.23,.48],{tag:'beard',stage:'head',rotation:[0,0,Math.PI]});
 let hand;
 for(const s of [-1,1]){
  const arm=s<0?'leftArm':'rightArm',leg=s<0?'leftLeg':'rightLeg',o={limb:arm,stage:'arms'};
  box([.77*b,.78,1.0],'arms',[s*aw,4.63,0],{...o,tag:'shoulder'});
  cylinder(.27,.55,'dark',[s*aw,3.95,0],{...o,axle:true,tag:'elbow'});
  box([.66*b,.82,.79],'forearm',[s*aw,3.41,.02],{...o,tag:'forearm'});
  box([.46,.1,.05],'silver',[s*aw,3.48,.44],o);
  cylinder(.19,.18,'dark',[s*aw,2.92,.04],{...o,tag:'wrist'});
  const fist=box([.49,.4,.56],'hand',[s*aw,2.66,.1],{...o,tag:'fist'});if(s>0)hand=fist.mesh;
  if(d.leftCannon&&s<0){fist.poses[0].s.setScalar(.001);cylinder(.21,.8,'silver',[s*aw,2.55,.19],{...o,tag:'armCannon'});}
  for(let i=0;i<3;i++)box([.025,.23,.035],'forearm',[s*aw-.14+i*.14,2.67,.398],o);
  const l={limb:leg,stage:'legs'};
  box([.66*b,1.04,.74],'thigh',[s*legX,2.3,0],{...l,tag:'thigh'});
  box([.86*b,.31,.91],'forearm',[s*legX,1.77,.055],{...l,tag:'knee'});
  box([.88*b,1.18,.94],'shin',[s*legX,1.08,0],{...l,tag:'shin'});
  slab(.63*b,.76,.09,'shin',[s*legX,1.16,.52],{...l,tag:'shinPlate'});
  box([.48,.09,.04],'silver',[s*legX,1.43,.582],l);
  slab(.98*b,.45,1.38,'foot',[s*legX,.26,.25],{...l,tag:'foot'});
  if(d.cabFeet){box([.88,.82,.2],'dark',[s*legX,.73,.56],{...l,tag:'cabFoot'});box([.67,.26,.065],'glass',[s*legX,.94,.685],l);for(let i=0;i<3;i++)box([.61,.035,.04],'silver',[s*legX,.5+i*.09,.694],l);}
  if(d.speakerLegs){cylinder(.33,.08,'dark',[s*legX,1.14,.57],{...l,rotation:[half,0,0]});cylinder(.21,.1,'silver',[s*legX,1.14,.6],{...l,rotation:[half,0,0]});}
 }
 const style=d.chestStyle;
 if(['windscreen','windows','cockpit'].includes(style)){
  for(const s of [-1,1])box([.81*b*n,.58,.065],'glass',[s*.46*b*n,4.67,.583],{stage:'chest',tag:'chestGlass'});
  box([.065,.65,.09],'chest',[0,4.68,.6],{stage:'chest'});
 }else if(['cassette','tape','insect'].includes(style)){
  box([1.67,.87,.1],d.yellowTrim?'gold':'dark',[0,4.55,.59],{stage:'chest',tag:'chestPlate'});
  box([1.44,.65,.065],style==='insect'?'gold':'glass',[0,4.56,.66],{stage:'chest',tag:'chestGlass'});
  if(style==='tape')for(const s of [-1,1])cylinder(.21,.08,'silver',[s*.4,4.57,.75],{rotation:[half,0,0],stage:'chest'});
 }else if(style==='nose'){slab(.78,1.5,.18,'chest',[0,4.3,.63],{stage:'chest'});box([.22,.85,.04],'white',[0,4.38,.76],{stage:'chest'});}
 else if(style==='flame'){for(const s of [-1,1]){slab(.5,.72,.065,'gold',[s*.38,4.57,.59],{stage:'chest',rotation:[0,0,s*.38]});}slab(.26,.94,.06,'gold',[0,4.69,.62],{stage:'chest'});}
 else if(style==='gold')box([1.88,1.03,.1],'gold',[0,4.55,.6],{stage:'chest',tag:'chestPlate'});
 else if(style==='scope'){box([1.46,.78,.14],def.id==='shockwave'?'#a69cbb':'dark',[0,4.57,.62],{tag:'chestPlate',stage:'chest'});}
 else if(style==='lens'){cylinder(.5,.5,'dark',[0,4.5,.7],{rotation:[half,0,0],stage:'chest'});cylinder(.35,.08,'glass',[0,4.5,.99],{rotation:[half,0,0],stage:'chest'});}
 else if(style==='beast-face'){
  slab(1.25,.8,.28,'gold',[0,4.51,.64],{stage:'chest',tag:'beastHead'});
  for(const s of [-1,1])box([.19,.11,.06],'eye',[s*.36,4.69,.81],{stage:'chest'});
  box([.44,.23,.2],'dark',[0,4.39,.88],{stage:'chest'});
 }else if(['hood','grille'].includes(style)){
  box([1.7,.22,.075],'dark',[0,4.28,.6],{stage:'chest',tag:'grille'});
  for(let i=0;i<(d.grille==='slots'?7:5);i++)box(d.grille==='slots'?[.075,.42,.035]:[.24,.025,.035],'silver',[d.grille==='slots'?-.57+i*.19:-.62+i*.31,d.grille==='slots'?4.36:4.27,.65],{stage:'chest'});
  for(const s of [-1,1])box([.31,.18,.075],'light',[s*.79,4.52,.6],{stage:'chest',tag:'lamp'});
 }
 // Recognizable character-specific machinery also becomes the real vehicle part.
 if(d.doors)for(const s of [-1,1]){box([.74,1.28,.1],'chest',[s*1.36,4.8,-.68],{tag:'doorWing',stage:'arms',rotation:[0,-s*.52,s*.18]});box([.61,.49,.055],'glass',[s*1.42,5.17,-.69],{tag:'doorGlass',stage:'arms',rotation:[0,-s*.52,s*.18]});}
 if(d.spoiler)for(const s of [-1,1])box([1.17,.22,.23],d.id==='hotrod'||d.id==='rodimus'?'gold':'chest',[s*.88,4.83,-.78],{tag:'spoiler',stage:'shell',rotation:[0,0,-s*.1]});
 if(d.turbos)for(const s of [-1,1])box([.53,.48,.75],'silver',[s*.66,5.21,-.73],{tag:'intake',stage:'shell'});
 if(d.cabHood){box([2.05,1.52,.42],'chest',[0,5.02,-.79],{tag:'cabHood',stage:'shell'});box([1.68,.57,.06],'glass',[0,5.36,-1.02],{tag:'cabWindow',stage:'shell'});}
 if(d.shoulderRocket||d.launchers||d.shoulderScope){const xs=d.launchers?[-1.27,1.27]:[-1.35];for(const x of xs){cylinder(.19,1.53,d.shoulderScope?'silver':'dark',[x,5.27,.06],{rotation:[half,0,0],stage:'arms',tag:'shoulderLauncher'});cylinder(.13,.16,'silver',[x,5.27,.89],{rotation:[half,0,0],stage:'arms'});}}
 if(d.armPipes)for(const s of [-1,1])for(let i=0;i<2;i++)cylinder(.055,.95,'silver',[s*(aw+.32),3.55,-.16+i*.25],{limb:s<0?'leftArm':'rightArm',stage:'arms'});
 if(d.wingBack||d.flightWings)for(const s of [-1,1])slab(1.8,2.3,.12,'forearm',[s*1.52,4.4,-.77],{stage:'shell',tag:s<0?'wingLeft':'wingRight',rotation:[0,s*.1,-s*.45]});
 if(d.mandibles)for(const s of [-1,1])slab(.25,1.45,.26,'silver',[s*1.16,5.55,-.3],{tag:'ear',stage:'head',rotation:[0,0,-s*.25]});
 if(d.cerebro)cylinder(.12,1.45,'silver',[0,5.95,.3],{tag:'head',stage:'head',rotation:[.45,0,0]});
 if(d.insectWings)for(const s of [-1,1])slab(.8,2.4,.1,'silver',[s*.9,5.1,-.7],{tag:s<0?'wingLeft':'wingRight',stage:'shell',rotation:[0,0,-s*.25]});
 if(d.backCannons)for(const s of [-1,1])cylinder(.19,3,'dark',[s*.64,5.2,-.85],{tag:'backCannon',stage:'shell'});
 if(d.carrierShoulders||d.cityShoulders)for(const s of [-1,1])box([.65,1.9,.97],'white',[s*1.96,4.9,-.32],{stage:'arms',limb:s<0?'leftArm':'rightArm',tag:'shoulderTower'});
 if(d.backDinoHead)slab(.8,1.3,.85,'silver',[0,5.14,-.94],{stage:'shell',tag:'dinoHood'});
 if(d.dorsalBack)for(let i=0;i<5;i++)slab(.18,.75,.55,'gold',[0,4.1+i*.4,-.9],{stage:'shell'});
 if(def.cyclops){for(const p of parts)if(p.tag==='face'||p.tag==='mouth')p.poses[0].s.setScalar(.001);box([.66,.62,.085],'dark',[0,5.73,.485],{stage:'head',tag:'face'});}
 const robotParts=[...parts];
 function hidden(mode){for(const p of robotParts)p.poses[mode]=pose([0,.7,0],[0,0,0],tiny);}
 function place(p,mode,pos,rot=[0,0,0],scale=[1,1,1]){p.poses[mode]=pose(pos,rot,scale);return p;}
 function vehicleBox(m,size,c,v,r=[0,4.4,-.85],o={}){const p=box(size,c==='chest'?'paint':c,r,{stage:o.stage||'shell',scale:o.foldedScale||[.14,.14,.14],rotation:o.rr,tag:o.tag,limb:o.limb});place(p,m,v,o.rotation,o.scale);return p;}
 function vehicleCyl(m,ra,len,c,v,r,o={}){const p=cylinder(ra,len,c,r||[0,4.4,-.8],{stage:'shell',scale:[.15,.15,.15],...o});place(p,m,v,o.rotation);return p;}
 function wheel(m,x,y,z,robot,s=1){
  const p=vehicleCyl(m,y,.27,'dark',[x,y+.025,z],robot,{axle:true,tag:'wheel',stage:z>0?'arms':'legs',limb:x<0?(z>0?'leftArm':'leftLeg'):(z>0?'rightArm':'rightLeg')});
  p.poses[0].s.setScalar(s);p.wheel=true;p.wheelMode=m;p.wheelRadius=y;p.mesh.userData={wheel:true,radius:y,mode:m};
  const g=new T.CylinderGeometry(y*.62,y*.62,.3,12);g.rotateZ(half);const hub=new T.Mesh(g,mat('silver'));p.mesh.add(hub);
  const centerGeometry=new T.CylinderGeometry(y*.22,y*.22,.33,12);centerGeometry.rotateZ(half);p.mesh.add(new T.Mesh(centerGeometry,mat('dark')));
  for(let i=0;i<6;i++){const bolt=new T.Mesh(new T.BoxGeometry(.025,y*.12,y*.12),mat('silver'));bolt.position.set(x<0?-.18:.18,Math.cos(i*Math.PI/3)*y*.39,Math.sin(i*Math.PI/3)*y*.39);p.mesh.add(bolt);}
  for(const side of [-1,1])for(let i=0;i<5;i++){const spoke=new T.Mesh(new T.BoxGeometry(.025,y*.55,.06),mat('dark'));spoke.position.set(side*.162,Math.cos(i*2*Math.PI/5)*y*.29,Math.sin(i*2*Math.PI/5)*y*.29);spoke.rotation.x=i*2*Math.PI/5;p.mesh.add(spoke);}return p;
 }
 function road(m,f){
  hidden(m);
  const formula=f==='formula'||f==='six-wheel-formula',bike=['motorcycle','attack-bike','scrambler'].includes(f),semi=['semi','carrier','tanker','campertruck'].includes(f),van=['onebox','ambulance','cityvan','minicab'].includes(f),utility=['pickup','cyberpickup','armored-pickup','ladder','crane','tow','dump','missile-truck'].includes(f),jeep=['willys','landrover','military-jeep','dunebuggy','camper'].includes(f);
  const train=f==='steamtrain',isWedge=['countach','supercountach','esprit','stratos','cyberspeed','armored-wedge'].includes(f),length=semi?10:utility?6.4:van?4.9:train?7.7:formula?6.3:jeep?4.5:f==='beetle'?4.35:isWedge?5.45:5.0,width=bike?.78:semi?2.6:utility?2.5:jeep?2.12:formula?2.55:f==='beetle'?2.24:isWedge?2.57:2.35;
  const wheelR=train?.49:semi?.55:utility||van?.48:jeep?.49:formula?.48:bike?.7:.43,cabY=semi?2.2:van?1.9:utility?1.8:jeep?1.65:formula?.8:f==='beetle'?1.65:1.35;
  const ratio=width/(2.04*b*n),hoodZ=semi?3.25:utility?1.95:van?1.45:formula?1.9:1.48;
  place(chest,m,[0,bike?1.25:formula?.62:van?1.35:semi||utility?1.03:isWedge?.62:.8,hoodZ],[half,0,0],[bike?.4:ratio,formula?1.8:van?1.2:1.45,bike?.6:.46]);
  if(jeep)place(chest,m,[0,1.0,2.1],[0,0,0],[ratio,.52,.16]);
  for(const p of robotParts){if(p===chest||['head','face','eyes','mouth','ear','beard'].includes(p.tag))continue;
   const s=Math.sign(p.poses[0].p.x)||1;
   if(p.tag==='shin'||p.tag==='foot')place(p,m,[s*width*.23,.65,-length*.29],[half,0,0],[width*.42/(.98*b),.9,1.05]);
   else if(p.tag==='forearm'||p.tag==='shoulder')place(p,m,[s*(width*.43),1.0,van?-.6:0],[half,0,0],[.55,1.15,.8]);
   else if(p.tag==='doorWing')place(p,m,[s*(width*.49),cabY-.12,-.22],[0,s*half,0],[1.15,.62,1]);
   else if(p.tag==='doorGlass')place(p,m,[s*(width*.49+.01),cabY+.2,-.2],[0,s*half,0],[1.2,.75,1]);
   else if(f!=='beetle'&&p.tag==='chestGlass'&&['windscreen','windows','cockpit'].includes(style))place(p,m,[s*width*.225,cabY+.04,van?2.37:utility?1.15:.43],[-.23,0,0],[width*.43/(.81*b*n),.9,1]);
   else if(p.tag==='spoiler')place(p,m,[s*width*.26,cabY+.28,-length*.45],[0,0,0],[1,.65,1.3]);
   else if(p.tag==='intake')place(p,m,[s*.5,cabY+.23,-1.1]);
   else if(p.tag==='backCannon')place(p,m,[s*.48,2.27,-.95],[half,0,0]);
  }
  if(bike){
   for(const z of [-1.45,1.45])wheel(m,0,wheelR,z,[z<0?-.78:.78,1.2,-.5],.8);
   vehicleBox(m,[.55,.6,1.55],'chest',[0,1.01,0],[0,4.5,-.7]);
   vehicleBox(m,[.62,.16,.86],'dark',[0,1.58,-.55],[0,3.9,-.6]);
   for(const s of [-1,1]){vehicleBox(m,[.09,1.12,.1],'silver',[s*.18,1.1,1.18],[s*1.7,3.9,-.2],{rotation:[-.34,0,0]});vehicleBox(m,[.08,.13,1.25],'silver',[s*.22,.69,-.35],[s*.7,1.3,-.6]);}
   vehicleBox(m,[1.03,.08,.1],'silver',[0,1.92,1.03],[0,4.55,-.9]);vehicleBox(m,[.38,.3,.12],'light',[0,1.71,1.28]);return;
  }
  vehicleBox(m,[width*.88,.27,length*.94],'dark',[0,.49,0],[0,3.5,-.64],{foldedScale:[.45,.7,.25]});
  const axleX=width*.5+.045,axles=train?[-2.8,-1.65,-.5,.65,1.8,2.7]:semi?[-3.7,-2.55,.65,3.35]:f==='six-wheel-formula'?[-1.9,1.05,1.95]:d.sixWheels?[-1.65,0,1.65]:[-length*.33,length*.33];
  for(const s of [-1,1])for(const z of axles)wheel(m,s*axleX,wheelR,z,[s*(z>0?1.22:1.02),z>0?4.15:1.05,-.33],axles.length>2?.8:1);
  if(train){
   vehicleCyl(m,.84,3.75,'dark',[0,1.52,1.35],[0,4.5,-.86],{rotation:[half,0,0]});
   vehicleBox(m,[2.05,1.9,2],'helmet',[0,1.55,-1.74],[0,4.8,-.9]);vehicleBox(m,[2.29,.18,2.18],'helmet',[0,2.58,-1.75]);
   vehicleCyl(m,.24,.81,'dark',[0,2.59,2.14],[0,5.05,-.9]);vehicleCyl(m,.34,.27,'silver',[0,1.52,3.32],undefined,{rotation:[half,0,0]});
   for(const s of [-1,1]){vehicleBox(m,[.05,.68,.9],'glass',[s*1.05,1.85,-1.5]);vehicleBox(m,[.06,.12,4.4],'silver',[s*(axleX+.17),.65,.15],[s*1.16,1.2,-.5]);}return;
  }
  if(formula){
   const nose=slab(.72,.55,3.3,'chest',[0,4.7,.65],{stage:'chest',scale:[.65,.6,.12]});place(nose,m,[0,.74,1.2]);
   vehicleBox(m,[width,.15,.54],'chest',[0,.52,2.67],[0,4.12,.67],{foldedScale:[.7,1,.5]});vehicleBox(m,[width,.18,.7],'chest',[0,1.08,-2.51],[0,4.8,-.7]);
   vehicleBox(m,[.94,.53,1.3],'dark',[0,.93,-.37],[0,4.15,-.6]);vehicleBox(m,[.68,.22,.2],'glass',[0,1.2,.22]);
   for(const s of [-1,1])vehicleBox(m,[.61,.5,1.64],'chest',[s*.8,.7,-.8],[s*1.45,3.43,-.15]);
  }else if(semi){
   const z=3.1;vehicleBox(m,[width,1.5,2.12],'chest',[0,1.54,z],[0,4.5,-.83],{foldedScale:[.65,.75,.28]});
   vehicleBox(m,[width*.91,.63,.07],'glass',[0,2.03,z+1.075],[0,4.75,.61],{foldedScale:[.7,.7,1]});vehicleBox(m,[.085,.68,.085],'chest',[0,2.03,z+1.12]);
   vehicleBox(m,[1.28,.64,.1],'silver',[0,1.07,z+1.1],[0,3.7,-.7]);
   if(f==='tanker'){vehicleCyl(m,1.17,5.3,'silver',[0,1.78,-1.35],[0,4.45,-1.1],{rotation:[half,0,0],scale:[1,1,1]});for(const z of [-3.45,.6])vehicleBox(m,[2.45,.12,.14],'forearm',[0,2.8,z]);}
   else if(f==='carrier'){
    for(const s of [-1,1]){vehicleBox(m,[.2,.32,6.3],'white',[s*1.13,1.1,-1.48],[s*1.93,4.7,-.4],{foldedScale:[1,.8,.31]});vehicleBox(m,[.18,.3,6.3],'white',[s*1.13,2.81,-1.48],[s*1.93,4.7,-.4]);for(const z of [-4,-1,1])vehicleBox(m,[.18,1.5,.2],'white',[s*1.13,1.98,z]);}
    vehicleBox(m,[2.2,.12,6.3],'forearm',[0,2.66,-1.48]);
   }else {vehicleBox(m,[width,2.01,6.0],f==='semi'?'#777682':'chest',[0,1.88,-1.6],[0,4.48,-.95],{foldedScale:[.74,.62,.25]});for(const s of [-1,1])vehicleBox(m,[.045,.16,5.7],f==='semi'?'forearm':'gold',[s*(width*.5+.03),1.73,-1.6]);}
   for(const s of [-1,1])vehicleCyl(m,.075,1.85,'silver',[s*1.26,2.22,2.18],[s*1.6,4.68,-.56]);
  }else if(van||utility){
   const cabZ=van?1.07:1.72,cabL=van?2.7:2.35;
   vehicleBox(m,[width,1.29,cabL],'chest',[0,1.36,cabZ],[0,4.45,-.8],{foldedScale:[.6,.62,.2]});
   vehicleBox(m,[width*.98,.16,cabL+.06],'chest',[0,2.1,cabZ],[0,5.15,-.5],{foldedScale:[.8,1,.32]});
   vehicleBox(m,[width*.85,.61,.07],'glass',[0,1.76,cabZ+cabL*.5+.04],[0,4.7,.59],{foldedScale:[.7,.7,.6]});
   vehicleBox(m,[.08,.65,.08],'chest',[0,1.76,cabZ+cabL*.5+.08]);
   for(const s of [-1,1]){vehicleBox(m,[.05,.61,cabL*.59],'glass',[s*(width*.5+.025),1.76,cabZ-.1]);vehicleBox(m,[.15,.12,.25],'dark',[s*(width*.5+.15),1.65,cabZ+.65]);}
   if(van&&f!=='minicab'){vehicleBox(m,[width,1.49,2.42],'chest',[0,1.38,-1.42],[0,4.4,-.9],{foldedScale:[.67,.7,.2]});vehicleBox(m,[width*.86,.54,.06],'glass',[0,1.7,-2.66],[0,3.7,-.6]);}
   else if(['pickup','cyberpickup','armored-pickup','tow','dump'].includes(f)){
    vehicleBox(m,[width,.19,3.2],'chest',[0,1.01,-1.35],[0,4.6,-.88]);for(const s of [-1,1])vehicleBox(m,[.15,f==='dump'?.93:.55,3.2],'chest',[s*(width*.5-.06),f==='dump'?1.5:1.24,-1.35],[s*.78,1.18,-.55]);vehicleBox(m,[width,.62,.14],'chest',[0,1.3,-2.91]);
   }
   if(['ladder','crane','tow'].includes(f)){
    if(f==='ladder'){for(const s of [-1,1])vehicleBox(m,[.11,.15,5.1],'silver',[s*.39,2.42,-.35],[s*.48,4.75,-.91],{rr:[half,0,0],foldedScale:[1,.8,.58]});for(let i=0;i<11;i++)vehicleBox(m,[.83,.09,.09],'silver',[0,2.42,-2.7+i*.47]);}
    else {vehicleBox(m,[.45,.43,4.3],f==='tow'?'gold':'chest',[0,2.19,-.5],[0,4.65,-.95],{rotation:[-.1,0,0],rr:[half,0,0],foldedScale:[.8,.7,.65]});vehicleCyl(m,.08,.78,'dark',[0,1.85,-2.7],[0,4.7,-1.05]);}
   }
   if(f==='missile-truck')for(const s of [-1,1])vehicleCyl(m,.18,3.9,'dark',[s*.46,2.35,-.88],[s*.64,5.2,-.85],{rotation:[half,0,0]}).combat={mode:m,role:'barrel',muzzle:[0,1.98,0],pivot:[s*.46,2.35,-2.83]};
  }else if(jeep){
   const open=d.openTop||f==='willys'||f==='dunebuggy'||f==='military-jeep';
   vehicleBox(m,[width,.53,4.4],'chest',[0,.99,-.08],[0,4.45,-.84],{foldedScale:[.7,.7,.2]});
   vehicleBox(m,[width*.9,.15,1.38],'chest',[0,1.3,1.34],[0,4.5,.65],{foldedScale:[.7,.7,.25]});
   vehicleBox(m,[width*.91,.78,.09],'glass',[0,1.79,.51],[0,5.17,-.81],{rotation:[-.12,0,0],rr:[.15,0,0],foldedScale:[.74,.7,.6]});
   for(const s of [-1,1]){vehicleBox(m,[.1,.97,.12],'chest',[s*width*.46,1.73,.42],[s*1.1,4.75,-.66]);vehicleBox(m,[.09,.1,2.1],'dark',[s*.77,2.2,-.42]);vehicleBox(m,[.6,.5,.6],'dark',[s*.48,1.38,-.44],[s*.6,2.1,-.5]);}
   if(!open){vehicleBox(m,[width*.95,.15,2.78],'chest',[0,2.25,-.7],[0,4.8,-.8]);for(const s of [-1,1])vehicleBox(m,[.055,.66,2.35],'glass',[s*width*.47,1.88,-.67]);}
   vehicleBox(m,[width*.82,.62,.09],'chest',[0,1.01,2.19]);
   for(let i=0;i<7;i++)vehicleBox(m,[.09,.44,.04],'dark',[-.6+i*.2,1.05,2.25]);
   if(d.spare)vehicleCyl(m,wheelR,.25,'dark',[0,1.36,-2.24],[0,4.4,-1.0],{rotation:[half,0,0],scale:[1,1,1]});
  }else if(f==='beetle'){
   place(chest,m,[0,.95,-.24],[0,0,0],[1,.55,1.65]);
   vehicleBox(m,[width*.92,.43,3.55],'chest',[0,.73,-.05],[0,4.4,-.85],{foldedScale:[.65,.7,.2]});
   const bubble=add(new T.SphereGeometry(1,16,10,0,Math.PI*2,0,half),'glass',[0,4.55,-.78],{stage:'chest',scale:[.7,.35,.12]});place(bubble,m,[0,1.05,-.27],[0,0,0],[.99,.94,1.35]);
   const cap=add(new T.SphereGeometry(1,16,6,0,Math.PI*2,0,.82),'chest',[0,4.5,-.85],{stage:'shell',scale:[.79,.36,.12]});place(cap,m,[0,1.05,-.27],[0,0,0],[1.015,.965,1.38]);
   for(const z of [-1.53,1.43]){const bonnet=add(new T.SphereGeometry(1,14,8,0,Math.PI*2,0,half),'chest',[0,4.5,-.78],{stage:z>0?'chest':'legs',scale:[.6,.3,.1]});place(bonnet,m,[0,.87,z],[0,0,0],[.97,.48,.77]);}
   for(const s of [-1,1])for(const z of [-length*.33,length*.33]){
    const fender=add(new T.TorusGeometry(.49,.135,6,16,Math.PI),'chest',[s*1.1,z>0?4.1:1.1,-.35],{stage:z>0?'arms':'legs',scale:[.8,.8,.8]});place(fender,m,[s*(width*.5-.07),.47,z],[0,half,0]);
   }
   for(const s of [-1,1]){vehicleBox(m,[.065,.75,.08],'chest',[s*.82,1.48,.3],[s*.86,4.66,.59],{stage:'chest',rotation:[-.29,0,0],foldedScale:[1,.8,.5]});vehicleCyl(m,.245,.09,'light',[s*.75,1.05,2.02],[s*.8,4.23,-.6],{rotation:[half,0,0]});}
  }else{
   const round=f==='beetle',long=f==='corvette'||f==='porsche928',wedge=['countach','supercountach','esprit','stratos','cyberspeed','armored-wedge'].includes(f),rearEngine=['countach','supercountach','stratos','porsche935','porsche924'].includes(f);
   const body=slab(width,wedge?.4:.49,length*.9,'chest',[0,4.4,-.85],{stage:'shell',scale:[.65,.7,.25]});place(body,m,[0,wedge?.69:.77,0]);
   const hoodChest=style==='hood'||style==='grille',deck=slab(width*.96,wedge?.29:.31,wedge?2.15:1.75,d.blackHood?'dark':'chest',hoodChest?[0,4.62,.56]:[0,4.4,-.9],{stage:'chest',rotation:hoodChest?[half,0,0]:[0,0,0],scale:hoodChest?[.9,.18,.56]:[.7,.6,.15]});place(deck,m,[0,wedge?.89:1.02,wedge?1.48:1.39]);
   const cabin=slab(width*.81,wedge?.53:.6,rearEngine?1.35:1.7,'glass',[0,4.68,-.63],{stage:'shell',scale:[.65,.6,.18]});place(cabin,m,[0,wedge?1.18:1.28,long?-.35:-.15],[Math.PI,0,0]);
   const roof=slab(width*.74,.13,wedge?.86:1.17,'chest',[0,5.08,-.58],{stage:'shell',scale:[.85,.8,.25]});place(roof,m,[0,wedge?1.49:1.61,long?-.37:-.31]);
   for(const s of [-1,1]){
    vehicleBox(m,[.12,.65,.14],'chest',[s*width*.395,round?1.56:1.35,.49],[s*.97,4.71,-.58],{rotation:[-.5,0,0]});
    vehicleBox(m,[.12,.57,.14],'chest',[s*width*.395,1.35,-.99],[s*.97,4.71,-.58],{rotation:[.48,0,0]});
    vehicleBox(m,[.18,.11,.27],'dark',[s*(width*.5+.11),1.17,.28],[s*1.58,3.43,-.2]);
    if(round)cylinder(.27,.07,'light',[s*.78,4.48,.64],{stage:'chest',rotation:[half,0,0]}).poses[m]=pose([s*.8,1.03,2.34],[half,0,0]);
   }
   vehicleBox(m,[width*.96,.13,1.3],'chest',[0,1.09,-1.82],[0,4.26,-.78]);
   if(rearEngine)for(let i=0;i<4;i++)vehicleBox(m,[width*.63,.035,.075],'dark',[0,1.19,-1.2-i*.19]);
   if(wedge)for(const s of [-1,1])vehicleBox(m,[.48,.08,.34],'chest',[s*.7,1.16,1.83]);
   if(f==='porsche935'){
    for(const s of [-1,1])vehicleBox(m,[.32,.36,1.8],'white',[s*1.13,.97,-1.43],[s*.76,1.25,-.57]);
    vehicleBox(m,[2.58,.16,.62],'white',[0,1.46,-2.3],[0,4.8,-.84],{foldedScale:[.7,.8,.7]});
   }
  }
  // Grilles, lights, bumper and identity markings are physically placed on each chassis.
  const front=length*.49;vehicleBox(m,[width,.16,.16],'silver',[0,.57,front],[0,3.94,.63],{stage:'chest',foldedScale:[.8,.8,1]});
  for(const s of [-1,1]){vehicleBox(m,[.32,.18,.07],'light',[s*width*.34,.95,front+.045],[s*.76,4.5,.63],{stage:'chest',foldedScale:[1,1,.7]});vehicleBox(m,[.25,.14,.065],'red',[s*width*.35,.89,-front-.045],[s*.59,.62,-.51],{stage:'legs',foldedScale:[1,1,.7]});}
  if(d.police||d.rescue||d.medical){for(const s of [-1,1])vehicleBox(m,[.45,.19,.32],s<0?'red':'glass',[s*.4,van||utility?2.33:1.8,-.15],[s*.44,5.18,-.64],{foldedScale:[.5,.6,.5]});}
  if(d.medical)for(const s of [-1,1]){vehicleBox(m,[.065,.59,.17],'red',[s*(width*.5+.045),1.66,-1.2],[s*1.89,4.6,.02],{foldedScale:[1,.8,2]});vehicleBox(m,[.07,.18,.62],'red',[s*(width*.5+.05),1.66,-1.2],[s*1.9,4.6,.02],{foldedScale:[1,1,.7]});}
  if(d.hoodStripe||d.martini||d.alitalia){for(const s of [-1,1])vehicleBox(m,[d.martini?.18:.14,.025,1.38],d.alitalia?(s<0?'#388259':'red'):d.martini?(s<0?'#265889':'red'):'white',[s*.23,1.21,1.37],[s*.23,4.61,.57],{stage:'chest',foldedScale:[1,1,1],rr:[half,0,0]});}
  if(d.flameHood)for(const s of [-1,1]){const p=slab(.32,.08,.9,'gold',[s*.3,4.56,.6],{stage:'chest',scale:[1,1,.2]});place(p,m,[s*.3,1.23,1.37],[0,s*.3,0]);}
  if(d.racing){
   const glyphs={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afedcg',7:'abc',8:'abcdefg',9:'abfgcd'},bars={a:[0,.23,.24,.045],b:[.12,.12,.045,.2],c:[.12,-.12,.045,.2],d:[0,-.23,.24,.045],e:[-.12,-.12,.045,.2],f:[-.12,.12,.045,.2],g:[0,0,.24,.045]},text=String(d.racing);
   for(let j=0;j<text.length;j++)for(const code of glyphs[text[j]]||''){
    const [x,y,w,h]=bars[code],cx=(j-(text.length-1)/2)*.34,p=box([w,h,.018],'dark',[cx+x,4.65+y,.688],{tag:'racingNumber',stage:'chest'});place(p,m,[cx+x,isWedge?1.065:formula?1.04:1.195,1.37+y],[half,0,0]);
   }
  }
 }
 for(const a of modes){if(isProtectedKind(a.kind))continue;if(roadKinds.has(a.kind))road(a.mode,vehicleFamily(def,a.kind));}
 // Mini-bots have shorter legs and a larger helmet-to-body ratio, rather
 // than being scaled adult silhouettes. Their vehicle dimensions stay intact.
 if(d.mini)for(const p of parts){const r=p.poses[0];r.p.y=r.p.y>=2.96?r.p.y-.65:r.p.y*.78;if(p.stage==='head'){const pivot=new T.Vector3(0,5.05,0);r.p.sub(pivot).multiplyScalar(1.1).add(pivot);r.s.multiplyScalar(1.1);}else if(p.stage==='legs'&&!p.wheel)r.s.y*=.78;}
 // Missing poses mean a part is stowed inside the chassis, never left floating.
 for(const p of parts)for(const a of [{mode:0},...modes])if(!p.poses[a.mode])p.poses[a.mode]=pose([0,a.mode===0?4.35:.9,-.2],[0,0,0],tiny);
 const joints={armX:aw,legX,shoulder:4.7-(d.mini?.65:0),hip:2.83*(d.mini?.78:1),knee:1.7*(d.mini?.78:1),ankle:.45*(d.mini?.78:1),neck:5.25-(d.mini?.65:0),waist:3.2-(d.mini?.65:0)};
 return{parts,hand,design:d,pose,joints,roadModes:modes.filter(a=>roadKinds.has(a.kind)&&!isProtectedKind(a.kind)).map(a=>a.mode)};
}
