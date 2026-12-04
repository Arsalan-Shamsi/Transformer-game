import {SEA_LEVEL,ISLAND,islandBiome,islandRadius} from './ocean-layout.js';

export function createOceanWorld(T,{scene,layout,colliders,laserSurfaces}){
  const root=new T.Group();root.name='Azure Ocean and Sunreach Island';scene.add(root);
  const ocean=new T.Group(),island=new T.Group(),forest=new T.Group(),desert=new T.Group(),bridge=new T.Group();
  for(const [g,name]of [[ocean,'Azure Ocean'],[island,'Sunreach Island'],[forest,'Titanwood Redwoods'],[desert,'Sunreach Desert'],[bridge,'Azure bridge structure']]){g.name=name;root.add(g);}
  let seed=53127;const random=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;};
  const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.92,...extra});
  const materials={bark:mat('#75422e'),barkLight:mat('#9e5d3c'),needles:mat('#244c3a'),needlesLight:mat('#3c6850'),sand:mat('#c99961'),sandstone:mat('#b97247',{flatShading:true}),rock:mat('#926948',{flatShading:true}),cactus:mat('#69865b'),metal:mat('#54727d',{metalness:.7,roughness:.38}),concrete:mat('#9aa8a5'),foam:new T.MeshBasicMaterial({color:'#b9ded8',transparent:true,opacity:.38,depthWrite:false})};
  const batches=new Map(),dummy=new T.Object3D(),box=new T.BoxGeometry(1,1,1),trees=[],rocks=[],cacti=[];
  function add(parent,geometry,material,position,scale=[1,1,1],name){const m=new T.Mesh(geometry,material);m.position.fromArray(position);m.scale.fromArray(scale);m.name=name||'';m.receiveShadow=true;parent.add(m);return m;}
  function instance(key,parent,geometry,material,position,scale,rotation=[0,0,0],clearRadius=0){
    if(!batches.has(key))batches.set(key,{parent,geometry,material,items:[],clearRadius});batches.get(key).items.push({position,scale,rotation});
  }
  // Independent terrain mesh keeps the original city/clearing resolution unchanged.
  const geometry=new T.PlaneGeometry(6000,5500,300,275);geometry.rotateX(-Math.PI/2);geometry.translate(ISLAND.x,0,ISLAND.z);
  const positions=geometry.attributes.position,colors=new Float32Array(positions.count*3),color=new T.Color();
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),z=positions.getZ(i),y=layout.height(x,z),biome=islandBiome(x,z);positions.setY(i,y-.02);
    const variation=Math.sin(x*.019+z*.011)*.035+random()*.025;
    if(biome==='redwoods')color.setHSL(.245,.26,.245+variation);
    else if(biome==='beach')color.setHSL(.105,.41,.61+variation);
    else color.setHSL(.083,.46,.48+variation);
    color.toArray(colors,i*3);
  }
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));geometry.computeVertexNormals();
  const terrain=add(island,geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:1}),[0,0,0],[1,1,1],'Sunreach dunes and forest terrain');terrain.userData.laserSurface='sandstone';laserSurfaces.push(terrain);

  const waterGeometry=new T.PlaneGeometry(20500,14500,205,145);waterGeometry.rotateX(-Math.PI/2);waterGeometry.translate(5000,SEA_LEVEL,0);
  const waterMaterial=new T.MeshStandardMaterial({color:'#28758d',metalness:.28,roughness:.23,transparent:true,opacity:.94,side:T.DoubleSide});
  const waveTime={value:0};
  waterMaterial.onBeforeCompile=shader=>{
    shader.uniforms.oceanTime=waveTime;
    shader.vertexShader='uniform float oceanTime;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y += sin(position.x * 0.012 + oceanTime * 0.8) * 0.46 + cos(position.z * 0.016 - oceanTime * 0.6) * 0.28;');
  };
  waterMaterial.customProgramCacheKey=()=> 'sunreach-waves-v1';
  const water=add(ocean,waterGeometry,waterMaterial,[0,0,0],[1,1,1],'Azure ocean waves');water.castShadow=false;water.renderOrder=1;
  // Foam rings trace the island's actual irregular shoreline.
  const foamPoints=[];
  for(let i=0;i<180;i++){
    const angle=i/180*Math.PI*2;
    let r=.96;
    for(let j=0;j<8;j++){
      const x=ISLAND.x+Math.cos(angle)*ISLAND.radiusX*r,z=Math.sin(angle)*ISLAND.radiusZ*r;
      r+=(layout.terrainHeight(x,z)-SEA_LEVEL)*.00055;
    }
    const x=ISLAND.x+Math.cos(angle)*ISLAND.radiusX*r,z=Math.sin(angle)*ISLAND.radiusZ*r;
    if(!layout.onBridge(x,z,20))foamPoints.push(new T.Vector3(x,SEA_LEVEL+.08,z));
  }
  const shoreline=new T.LineLoop(new T.BufferGeometry().setFromPoints(foamPoints),new T.LineBasicMaterial({color:'#c5e6dc',transparent:true,opacity:.5}));shoreline.name='Island surf line';ocean.add(shoreline);

  const trunkGeometry=new T.CylinderGeometry(.65,1,1,9),crownGeometry=new T.ConeGeometry(1,1,9),branchGeometry=new T.CylinderGeometry(.4,.7,1,6);
  for(let attempts=0;trees.length<2400&&attempts<24000;attempts++){
    const x=7900+random()*4750,z=-2050+random()*2850;
    if(islandBiome(x,z)!=='redwoods'||islandRadius(x,z)>.84||layout.isRoad(x,z,17))continue;
    const y=layout.height(x,z),height=120+random()*105,radius=3.5+random()*3.2,crown=16+random()*11,chunk=Math.floor(x/400)+','+Math.floor(z/400);
    instance('redwood-trunks-'+chunk,forest,trunkGeometry,trees.length%3?materials.bark:materials.barkLight,[x,y+height*.43,z],[radius,height*.86,radius],[0,0,0],crown);
    for(let layer=0;layer<4;layer++)instance('redwood-crowns-'+chunk,forest,crownGeometry,trees.length%2?materials.needles:materials.needlesLight,[x,y+height*(.62+layer*.09),z],[crown*(1-layer*.19),height*.34,crown*(1-layer*.19)],[0,random()*6.28,0],crown);
    for(let branch=0;branch<3;branch++){
      const angle=branch*2.1+random(),length=crown*.6;
      instance('redwood-branches-'+chunk,forest,branchGeometry,materials.bark,[x+Math.sin(angle)*length*.4,y+height*(.63+branch*.07),z+Math.cos(angle)*length*.4],[radius*.2,length,radius*.2],[Math.PI/2,angle,.3],crown);
    }
    colliders.push({x,z,radius:radius*.96,height,kind:'tree',clearRadius:crown});trees.push({x,z,height,radius});
  }
  const stoneGeometry=new T.DodecahedronGeometry(1,0),cactusGeometry=new T.CylinderGeometry(.65,.85,1,7);
  for(let i=0;i<1500;i++){
    const x=8050+random()*4450,z=-100+random()*1920;
    if(islandBiome(x,z)!=='desert'||layout.isRoad(x,z,12)||layout.isWater(x,z))continue;
    const y=layout.height(x,z),tall=3+random()*7;
    instance('desert-cacti',desert,cactusGeometry,materials.cactus,[x,y+tall/2,z],[1,tall,1]);
    if(i%3===0){instance('cactus-arms',desert,box,materials.cactus,[x+1.2,y+tall*.6,z],[2,.65,.65]);instance('cactus-arm-tips',desert,cactusGeometry,materials.cactus,[x+2,y+tall*.7,z],[.65,tall*.3,.65]);}
    cacti.push({x,z,height:tall});
  }
  for(let i=0;i<145;i++){
    const x=8350+random()*3900,z=350+random()*1500;
    if(islandBiome(x,z)!=='desert'||layout.isRoad(x,z,38)||layout.isWater(x,z))continue;
    const y=layout.height(x,z),height=12+random()*52,width=8+random()*23;
    instance('sandstone-mesas',desert,stoneGeometry,materials.sandstone,[x,y+height*.36,z],[width,height*.7,width*.7],[0,random()*6,0],width);
    colliders.push({x,z,radius:width*.72,height,kind:'rock',clearRadius:width});rocks.push({x,z,height});
  }
  // A continuous road deck already follows layout.routes; these are its supports and cables.
  for(let x=3000;x<7900;x+=280){
    const deck=layout.bridgeHeight(x),bed=layout.terrainHeight(x,190),top=deck-1;
    for(const side of [-1,1])instance('sea-bridge-piers',bridge,box,materials.concrete,[x,(bed+top)/2,190+side*11],[5,top-bed,5]);
    instance('sea-bridge-crossbeams',bridge,box,materials.metal,[x,deck-2.3,190],[8,3.5,37]);
  }
  for(let x=2386;x<8244;x+=12)for(const side of [-1,1]){
    const z=190+side*18.2,y=layout.bridgeHeight(x);
    if(layout.railway?.near(x,z,23))continue;
    instance('bridge-rails',bridge,box,materials.metal,[x,y+1.6,z],[12.05,.5,.4]);
    instance('bridge-rail-posts',bridge,box,materials.metal,[x,y+.8,z],[.4,2,.4]);
    colliders.push({x,z,hx:6.1,hz:.3,height:2.1,kind:'guardrail'});
  }
  for(let x=3350;x<7700;x+=850){
    for(const side of [-1,1]){
      const z=190+side*23,deck=layout.bridgeHeight(x);
      instance('bridge-towers',bridge,box,materials.metal,[x,deck+65,z],[5,130,5]);
      if(side===1)instance('bridge-tower-heads',bridge,box,materials.metal,[x,deck+126,190],[5,5,52]);
      for(let d=-360;d<=360;d+=45){
        const y=deck+8+(1-Math.abs(d)/380)*112;
        instance('bridge-hangers',bridge,new T.CylinderGeometry(.18,.18,1,5),materials.metal,[x+d,(deck+y)/2,z],[1,y-deck,1]);
        const cable=add(bridge,box,materials.metal,[x+d,y,z],[48,.55,.55],'Suspension cable');cable.rotation.z=(d<0?1:-1)*.28;
      }
    }
  }
  for(const [key,b]of batches){
    if(b.material===materials.cactus)b.clearRadius=2;
    const mesh=new T.InstancedMesh(b.geometry,b.material,b.items.length);mesh.name=b.clearRadius?'Island vegetation and rock':'Ocean bridge detail';mesh.castShadow=true;mesh.receiveShadow=true;
    for(const [i,item]of b.items.entries()){dummy.position.fromArray(item.position);dummy.scale.fromArray(item.scale);dummy.rotation.fromArray(item.rotation);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();b.parent.add(mesh);
    if(b.clearRadius){mesh.userData.clearable=true;mesh.userData.clearRadius=b.clearRadius;}
    if(key==='bridge-rails'||b.material===materials.bark||b.material===materials.barkLight||b.material===materials.sandstone){mesh.userData.laserSurface=key==='bridge-rails'?'metal':b.material===materials.sandstone?'sandstone':'tree';laserSurfaces.push(mesh);}
  }
  let clock=0;
  function update(dt,night){clock+=dt;waveTime.value=clock;waterMaterial.color.set('#28758d').lerp(new T.Color('#102b44'),night*.7);shoreline.material.opacity=.35+(1-night)*.18+Math.sin(clock*.7)*.08;}
  return{root,ocean,island,forest,desert,bridge,water,terrain,trees,rocks,cacti,update,seaLevel:SEA_LEVEL};
}
