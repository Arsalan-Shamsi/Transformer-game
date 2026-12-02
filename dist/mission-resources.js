export function createMissionResources(T,{scene,layout,people=[]}){
  const root=new T.Group();root.name='Mission resources and stockpile';scene.add(root);
  const depot=new T.Vector3(28,layout.height(28,-60),-60),base=new T.Vector3(69,layout.height(69,-91),-91),bay=new T.Vector3(49,layout.height(49,-81),-81);
  const stock={metal:0,pieces:0,cubes:0},nodes=[],helpers=[],materials={
    metal:new T.MeshStandardMaterial({color:'#afbdc3',metalness:.7,roughness:.45}),
    pieces:new T.MeshStandardMaterial({color:'#91e6f0',emissive:'#247e98',emissiveIntensity:.65,metalness:.35,roughness:.28}),
    cubes:new T.MeshStandardMaterial({color:'#ac43eb',emissive:'#7b19c9',emissiveIntensity:1.2,roughness:.2,metalness:.25}),
    base:new T.MeshStandardMaterial({color:'#33484c',metalness:.4,roughness:.8}),edge:new T.MeshBasicMaterial({color:'#bdf9ee'})
  };
  const box=new T.BoxGeometry(1,1,1),shard=new T.OctahedronGeometry(.62,0),ring=new T.RingGeometry(.9,1.08,16);
  let elapsed=0;
  function item(type){const g=new T.Group(),m=new T.Mesh(type==='pieces'?shard:box,materials[type]);if(type==='metal'){m.scale.set(1.1,.48,.8);m.rotation.set(.1,.3,.14);}else if(type==='cubes'){m.scale.set(.85,.85,.85);const inset=new T.Mesh(box,materials.edge);inset.scale.set(.88,.1,.88);m.add(inset);}g.add(m);return g;}
  let seed=2046;const random=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;};
  function add(type,x,z){const position=new T.Vector3(x,layout.height(x,z)+.72,z),model=item(type);model.position.copy(position);model.rotation.y=random()*6.28;model.name=type==='pieces'?'Energon piece':type==='cubes'?'Purple Energon cube':'Salvage metal';root.add(model);const halo=new T.Mesh(ring,new T.MeshBasicMaterial({color:type==='cubes'?'#d688ff':type==='pieces'?'#79ebec':'#c6c9b2',transparent:true,opacity:.45,side:T.DoubleSide}));halo.rotation.x=-Math.PI/2;halo.position.y=-.62;model.add(halo);const node={id:'resource-'+nodes.length,type,position,model,available:true,reservedBy:null,cooldown:0};nodes.push(node);return node;}
  // Useful supplies are visible around the starting clearing, not hidden far away.
  for(const [i,[x,z]]of [[-10,-10],[12,14],[24,9],[-20,24],[-32,-20],[47,10],[-18,-40],[40,30],[10,38]].entries())add(['cubes','metal','pieces'][i%3],x,z);
  for(let i=0;i<45;i++){const a=random()*6.28,r=55+random()*230;add(i%5===0?'cubes':i%2?'metal':'pieces',Math.sin(a)*r,Math.cos(a)*r);}
  for(const route of layout.routes){const count=route.paved?22:75;for(let i=0;i<count;i++){const t=(i+.35)/count,p=route.curve.getPointAt(t),dir=route.curve.getTangentAt(t),side=(i%2?-1:1)*(route.width/2+1.2);add(i%8===0?'cubes':i%2?'pieces':'metal',p.x-dir.z*side,p.z+dir.x*side);}}
  for(let i=0;i<30;i++){const x=layout.city.xs[i%7],z=-510+Math.floor(i/7)*190;add(i%7===0?'cubes':i%2?'pieces':'metal',x+(i%2?9:-9),z);}
  const pad=new T.Mesh(new T.CylinderGeometry(7,7,.3,32),materials.base);pad.position.copy(depot);pad.position.y+=.08;root.add(pad);const border=new T.Mesh(new T.TorusGeometry(6.7,.12,5,36),materials.edge);border.rotation.x=Math.PI/2;border.position.copy(depot);border.position.y+=.28;root.add(border);
  const piles={};for(const type of ['metal']){piles[type]=[];for(let i=0;i<12;i++){const m=item(type);m.visible=false;m.position.copy(depot).add(new T.Vector3((type==='metal'?-3:type==='pieces'?0:3)+(i%2)*.9,.65+Math.floor(i/4)*.9,(Math.floor(i/2)%2)*.9));root.add(m);piles[type].push(m);}}
  for(const [i,person]of people.entries())if(i%17===0){const mark=new T.Mesh(new T.OctahedronGeometry(.45),materials.pieces);mark.position.y=3;person.model.add(mark);helpers.push({person,mark,type:i%2?'metal':'pieces',cooldown:0});}
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  function nearest(position,type=null,limit=Infinity){let best=null,d=limit;for(const n of nodes){if(!n.available||n.reservedBy||type&&n.type!==type)continue;const next=distance(position,n.position);if(next<d){d=next;best=n;}}return best;}
  const outlet=new T.Group();outlet.name='Omega Supreme Energon intake and outlet';outlet.visible=false;root.add(outlet);
  function port(size,p,mat){const m=new T.Mesh(box,materials[mat]);m.scale.fromArray(size);m.position.fromArray(p);m.castShadow=true;outlet.add(m);}
  port([2.6,1.4,1.7],[0,.95,11.6],'base');port([1.7,.85,.1],[0,1.2,12.5],'cubes');port([2.2,.15,2.2],[0,.35,12.8],'metal');
  port([1.5,2.6,3],[-15,1.4,4.5],'base');port([.1,1.6,2],[-15.8,1.6,4.5],'pieces');
  const columnOffsets=[[-7,14],[0,14],[7,14],[19,4],[19,-6],[7,-14],[-7,-14],[-19,-6],[-19,4]];
  const up=new T.Vector3(0,1,0);
  function updateRefinery(omega,active){outlet.visible=!!omega&&active;if(omega){outlet.position.copy(omega.position);outlet.rotation.set(0,omega.rotation.y,0);}}
  function restack(key,column){const stack=nodes.filter(n=>n.available&&n.refineryKey===key&&n.column===column).sort((a,b)=>a.layer-b.layer);stack.forEach((n,i)=>{n.layer=i;n.position.y=n.floor+.43+i*.88;});}
  function emitCube(omega,contributor){
    const yaw=omega.rotation.y,key=[omega.position.x,omega.position.y,omega.position.z,yaw].map(n=>n.toFixed(1)).join(',');let column=0;
    while(nodes.filter(n=>n.available&&n.refineryKey===key&&n.column===column).length>=3)column++;
    const layer=nodes.filter(n=>n.available&&n.refineryKey===key&&n.column===column).length,offset=columnOffsets[column%columnOffsets.length],spread=1+Math.floor(column/columnOffsets.length)*.38;
    const position=new T.Vector3(offset[0]*spread,0,offset[1]*spread).applyAxisAngle(up,yaw).add(omega.position);
    const terrain=layout.height(position.x,position.z),omegaTerrain=layout.height(omega.position.x,omega.position.z),floor=omega.position.y-omegaTerrain>6?omega.position.y:terrain;
    position.y=floor+.43+layer*.88;
    const from=new T.Vector3(0,1.2,12.8).applyAxisAngle(up,yaw).add(omega.position),model=item('cubes');model.name='Refined purple Energon cube';model.position.copy(from);model.rotation.y=yaw;model.traverse(o=>{if(o.isMesh)o.castShadow=true;});root.add(model);
    const node={id:'resource-'+nodes.length,type:'cubes',source:'refinery',contributor,refineryKey:key,column,layer,floor,position,from,age:0,collectible:false,model,available:true,reservedBy:null,cooldown:Infinity,respawn:false};nodes.push(node);return node;
  }
  function collect(node){if(!node?.available||node.collectible===false)return false;node.available=false;node.reservedBy=null;node.model.visible=false;node.cooldown=node.respawn===false?Infinity:240;if(node.source==='refinery')restack(node.refineryKey,node.column);return true;}
  function update(dt,time){
    elapsed+=dt;
    for(const n of nodes){
      if(!n.available){if(n.respawn===false)continue;n.cooldown-=dt;if(n.cooldown<=0){n.available=true;n.collectedBy=null;n.model.visible=true;}}
      if(!n.available)continue;
      if(n.source==='refinery'){n.age+=dt;n.collectible=n.age>=1.4;const t=Math.min(1,n.age/.9),f=t*t*(3-2*t);if(t<1){n.model.position.lerpVectors(n.from,n.position,f);n.model.position.y+=Math.sin(t*Math.PI)*.65;}else n.model.position.lerp(n.position,1-Math.exp(-dt*14));}
      else if(n.type!=='metal'){n.model.rotation.y+=dt*.5;n.model.position.y=n.position.y+Math.sin(time*2+n.position.x)*.12;}
    }
    for(const type of Object.keys(piles))piles[type].forEach((m,i)=>m.visible=i<stock[type]);
    for(const h of helpers){h.cooldown=Math.max(0,h.cooldown-dt);h.mark.visible=h.cooldown===0;h.mark.rotation.y+=dt;}
  }
  return{root,depot,base,bay,stock,nodes,helpers,item,nearest,collect,update,distance,emitCube,updateRefinery,outlet,get time(){return elapsed;}};
}
