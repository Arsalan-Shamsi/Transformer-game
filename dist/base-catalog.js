import {floorRectangles,stairTreads} from './base-shell.js';
export const STARTING_CREDITS=1000000000;
export const BASE_PARTS={
  wall:{name:'Normal wall',cost:500,health:5000,width:12,height:8,depth:1.5,description:'Metal panels with reinforced ribs',color:'#84979d'},
  defense:{name:'Defense wall',cost:5000,health:50000,width:12,height:10,depth:3,description:'Brick core and Cybertronian steel',color:'#a07969'},
  mega:{name:'Mega wall',cost:100000000,health:5000000,width:30,height:28,depth:6,description:'Heavy brick and armored Cybertronian steel',color:'#69758e'},
  big:{name:'Big wall',cost:2500,health:25000,width:60,height:40,depth:7.5,description:'Five times the normal wall’s dimensions',color:'#99adb4'},
  door:{name:'Sliding door',cost:7500,health:40000,width:20,height:14,depth:3,description:'Cybertronian steel · opens for your faction',color:'#70b8c1'}
};

export function basePartDefinition(record){
  const type=typeof record==='string'?record:record.type,base=BASE_PARTS[type]||({floor:{name:'Metal floor',health:50000,cost:0,width:1,height:.8,depth:1},stairs:{name:'Stairs',health:25000,cost:0,width:22,height:44,depth:64.6}})[type];
  if(!base)return null;if(typeof record==='string')return base;
  return{...base,width:record.width??base.width,height:record.height??base.height,depth:record.depth??base.depth,cost:record.auto?0:base.cost,name:record.roof?'Solid metal roof':record.auto?(type==='wall'?'Perimeter wall':base.name)+' · Floor '+((record.level||0)+1):base.name};
}

export function createBaseModels(T){
  const geometry=new T.BoxGeometry(1,1,1),panelGeo=new T.PlaneGeometry(1,1);
  const mats={steel:new T.MeshStandardMaterial({color:'#81959d',metalness:.7,roughness:.4}),dark:new T.MeshStandardMaterial({color:'#263a44',metalness:.65,roughness:.6}),edge:new T.MeshStandardMaterial({color:'#bfd0d3',metalness:.75,roughness:.3}),brick:new T.MeshStandardMaterial({color:'#956b59',roughness:.94}),joint:new T.MeshStandardMaterial({color:'#504d4b',roughness:1}),mega:new T.MeshStandardMaterial({color:'#5c687e',metalness:.8,roughness:.32}),glow:new T.MeshStandardMaterial({color:'#7adbd5',emissive:'#247c89',emissiveIntensity:.6}),autobot:new T.MeshBasicMaterial({color:'#83efce'}),decepticon:new T.MeshBasicMaterial({color:'#c594f4'}),back:new T.MeshBasicMaterial({color:'#0d2028',depthTest:false}),health:new T.MeshBasicMaterial({color:'#83dc9d',depthTest:false})};
  function create(record,preview=false){
    const d=basePartDefinition(record),group=new T.Group();group.name=d.name;group.userData.baseStructureId=record.id;
    function box(size,mat,p){if(record.auto&&record.type==='door'){size=[...size];p=[...p];size[2]=Math.min(3,size[2]);p[0]=T.MathUtils.clamp(p[0],-10+size[0]/2,10-size[0]/2);}const m=new T.Mesh(geometry,mats[mat]);m.scale.fromArray(size);m.position.fromArray(p);m.castShadow=true;m.receiveShadow=true;m.userData.baseStructureId=record.id;m.userData.laserSurface=mat==='brick'?'brick':'metal';group.add(m);return m;}
    let leaves=null,indicator=null;
    if(record.type==='floor'){
      for(const r of floorRectangles(record)){box([r.width,.8,r.depth],'steel',[r.x-record.x,-.4,r.z-record.z]);for(let x=-r.width/2+12;x<r.width/2;x+=12)box([.045,.025,r.depth],'edge',[r.x-record.x+x,.015,r.z-record.z]);for(let z=-r.depth/2+12;z<r.depth/2;z+=12)box([r.width,.025,.045],'edge',[r.x-record.x,.015,r.z-record.z+z]);}
    }else if(record.type==='stairs'){
      for(const t of stairTreads(record)){const h=t.y-t.bottom;box([t.width,h,t.depth],'steel',[t.x-record.x,t.bottom-record.y+h/2,t.z-record.z]);box([t.width,.035,.09],'edge',[t.x-record.x,t.y-record.y+.015,t.z-record.z-t.depth/2+.05]);}
    }else if(record.type==='door'){
      for(const s of [-1,1]){box([2,14,3],'dark',[s*9,7,0]);box([.25,12,3.1],'edge',[s*9.9,6.5,0]);}
      box([16,2,3],'steel',[0,13,0]);box([18,.3,3.2],'edge',[0,14.1,0]);
      leaves=[-1,1].map(s=>{const leaf=new T.Group();leaf.position.set(s*4,6,0);group.add(leaf);const m=new T.Mesh(geometry,mats.mega);m.scale.set(8,12,1.8);m.castShadow=true;m.receiveShadow=true;m.userData.baseStructureId=record.id;m.userData.laserSurface='metal';leaf.add(m);for(const y of [-4,0,4]){const rib=new T.Mesh(geometry,mats.edge);rib.scale.set(7.8,.15,1.95);rib.position.y=y;rib.userData.baseStructureId=record.id;rib.userData.laserSurface='metal';leaf.add(rib);}return leaf;});
      indicator=box([3,.38,3.15],'autobot',[0,13.1,0]);group.scale.set(d.width/20,d.height/14,d.depth/3);
    }else{
      const big=record.type==='big',w=big?12:d.width,h=big?8:d.height,depth=big?1.5:d.depth;
      box([w,h,record.auto?depth-.18:depth],record.type==='mega'?'mega':record.type==='defense'?'brick':'steel',[0,h/2,0]);
      box([w+(record.auto?0:.4),.45,depth+(record.auto?0:.3)],'dark',[0,.22,0]);box([w+(record.auto?0:.4),.4,depth+(record.auto?0:.3)],'edge',[0,h,0]);
      if(record.type==='mega')for(const x of [-w*.23,w*.23])for(const y of [h*.2,h*.5,h*.8])for(const side of [-1,1])box([w*.34,h*.24,.14],'brick',[x,y,side*(depth/2+.08)]);
      if(record.type==='defense'||record.type==='mega'){
        for(const y of [h*.2,h*.4,h*.6,h*.8])box([w+.1,.12,depth+.1],'joint',[0,y,0]);
        for(const x of [-w*.44,0,w*.44])box([record.type==='mega'?1.5:.6,h,depth+.35],'dark',[x,h/2,0]);
        for(const s of [-1,1]){box([w*.33,.2,.08],'glow',[s*w*.24,h*.7,depth/2+.25]);box([w*.33,.2,.08],'glow',[s*w*.24,h*.7,-depth/2-.25]);}
      }else for(const x of [-w*.44,-w*.15,w*.15,w*.44])box([.22,h,depth+(record.auto?0:.17)],'edge',[x,h/2,0]);
      if(big)group.scale.setScalar(5);
    }
    group.position.set(record.x,record.y||0,record.z);group.rotation.y=record.yaw||0;
    const health=new T.Group();health.name=d.name+' health bar';health.visible=false;
    const back=new T.Mesh(panelGeo,mats.back),fill=new T.Mesh(panelGeo,mats.health);back.scale.set(6,.35,1);fill.scale.set(6,.22,1);fill.position.z=.01;health.add(back,fill);health.renderOrder=20;
    return{group,leaves,indicator,health,fill,preview};
  }
  function animateDoor(model,open,faction){if(!model.leaves)return;for(const [i,leaf]of model.leaves.entries()){leaf.position.x=(i?1:-1)*(4+3.9*open);leaf.scale.x=Math.max(.02,1-open);}model.indicator.material=mats[faction==='decepticon'?'decepticon':'autobot'];}
  return{create,animateDoor,mats};
}
