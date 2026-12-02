export const FOUNDATION_COST=1000;
export const STOREY_HEIGHT=44;
export const nextFloorCost=floors=>25000*2**Math.max(0,floors-1);
const sameBounds=(a,b)=>a&&b&&['minX','maxX','minZ','maxZ'].every(k=>Math.abs(a[k]-b[k])<.001);
export {sameBounds};

function roadSegments(layout){
  const result=[];
  for(const route of layout.routes||[])for(let i=1;i<route.samples.length;i++)result.push({a:route.samples[i-1],b:route.samples[i],width:route.width,route:route.id});
  const c=layout.city;if(c){for(const x of c.xs)result.push({a:{x,z:c.zs[0]},b:{x,z:c.zs.at(-1)},width:c.roadWidth,route:'city-street'});for(const z of c.zs)result.push({a:{x:c.xs[0],z},b:{x:c.xs.at(-1),z},width:c.roadWidth,route:'city-street'});}
  return result;
}
function exteriorIntervals(a,b,box){
  const ts=[0,1],dx=b.x-a.x,dz=b.z-a.z;
  if(dx)for(const x of [box.minX-5,box.maxX+5]){const t=(x-a.x)/dx;if(t>0&&t<1)ts.push(t);}
  if(dz)for(const z of [box.minZ-5,box.maxZ+5]){const t=(z-a.z)/dz;if(t>0&&t<1)ts.push(t);}
  ts.sort((a,b)=>a-b);const intervals=[];
  for(let i=1;i<ts.length;i++){const t=(ts[i]+ts[i-1])/2,x=a.x+dx*t,z=a.z+dz*t;if(x<box.minX-5||x>box.maxX+5||z<box.minZ-5||z>box.maxZ+5)intervals.push([ts[i-1],ts[i]]);}
  return intervals;
}

export function planBaseShell(T,layout,bounds,{floors=1,previous=null,canConnect=null}={}){
  const b={...bounds},cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2,side=b.maxX-b.minX;
  const y=sameBounds(previous?.bounds,b)?previous.y:layout.height(cx,cz)+.35,gateWidth=40;
  let best=null;const roads=roadSegments(layout);
  for(const sideName of ['north','east','south','west'])for(const fraction of [.5,.25,.75,0,1]){
    const tangent=(sideName==='north'||sideName==='south'?b.minX:b.minZ)+gateWidth/2+3+(side-gateWidth-6)*fraction;
    const north=sideName==='north',south=sideName==='south',east=sideName==='east';
    const gate={x:north||south?tangent:east?b.maxX-1.5:b.minX+1.5,z:north?b.minZ+1.5:south?b.maxZ-1.5:tangent,yaw:north||south?0:Math.PI/2,width:gateWidth,height:STOREY_HEIGHT,side:sideName,nx:east?1:sideName==='west'?-1:0,nz:south?1:north?-1:0};
    const start={x:gate.x+gate.nx*1.5,z:gate.z+gate.nz*1.5};
    for(const road of roads){const dx=road.b.x-road.a.x,dz=road.b.z-road.a.z,length=dx*dx+dz*dz;if(!length)continue;
      for(const [lo,hi]of exteriorIntervals(road.a,road.b,b))for(const t of [Math.max(lo,Math.min(hi,((start.x-road.a.x)*dx+(start.z-road.a.z)*dz)/length)),lo,hi]){
        const end={x:road.a.x+dx*t,z:road.a.z+dz*t};if((end.x-start.x)*gate.nx+(end.z-start.z)*gate.nz<4.8)continue;
        const distance=Math.hypot(end.x-start.x,end.z-start.z);if(best&&distance>=best.distance)continue;
        if(canConnect?.(start,end,16)===false)continue;best={gate,start,end,distance,road:road.route};
      }
    }
  }
  if(!best){if(roads.length)return null;const gate={x:cx,z:b.minZ+1.5,yaw:0,width:40,height:STOREY_HEIGHT,side:'north',nx:0,nz:-1};best={gate,start:{x:cx,z:b.minZ},end:{x:cx,z:b.minZ-40},distance:40,road:'local'};}
  const {gate,start,end}=best,lead=Math.max(5,Math.min(18,best.distance*.28));
  const curve=new T.CatmullRomCurve3([new T.Vector3(start.x,0,start.z),new T.Vector3(start.x+gate.nx*lead,0,start.z+gate.nz*lead),new T.Vector3(end.x,0,end.z)],false,'centripetal');
  const points=curve.getSpacedPoints(Math.max(3,Math.ceil(curve.getLength()/3))).map((p,i,all)=>{const t=i/(all.length-1),blend=t*t*(3-2*t);return{x:p.x,z:p.z,y:y*(1-blend)+(layout.height(p.x,p.z)+.09)*blend};});
  const stairs={minX:gate.side==='west'?b.maxX-30:b.minX+8,minZ:b.maxZ-72.6,width:22,length:64.6,flightWidth:9.5,landing:7,steps:44,tread:1.15,rise:.5};
  return{bounds:b,y,floors,gate,stairs,road:{points,width:16,target:best.road}};
}

export function shellRecords(plan,previous=[]){
  const records=[],old=new Map(previous.filter(r=>r.auto).map(r=>[r.id,r])),b=plan.bounds,side=b.maxX-b.minX,thickness=1.5;
  function add(key,type,data){const id=(plan.idPrefix||'')+'shell-'+key,prior=old.get(id),health=type==='wall'?5000:type==='door'?40000:type==='floor'?50000:25000;records.push({id,type,auto:true,health:prior?.health??health,open:0,...data});}
  for(let level=0;level<plan.floors;level++){
    const y=plan.y+level*STOREY_HEIGHT;
    add('floor-'+level,'floor',{level,x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2,y,yaw:0,width:side,depth:side,height:.8,hole:level?{...plan.stairs}:null});
    for(const edge of ['north','east','south','west']){
      const horizontal=edge==='north'||edge==='south',min=horizontal?b.minX:b.minZ,max=horizontal?b.maxX:b.maxZ;
      let intervals=[[min,max]];
      if(level===0&&edge===plan.gate.side){const center=horizontal?plan.gate.x:plan.gate.z;intervals=[[min,center-plan.gate.width/2],[center+plan.gate.width/2,max]];}
      let index=0;
      for(const [a,end]of intervals){const count=Math.ceil((end-a)/24);for(let i=0;i<count;i++){const width=(end-a)/count,center=a+(i+.5)*width;add('wall-'+level+'-'+edge+'-'+index++,'wall',{level,x:horizontal?center:edge==='east'?b.maxX-thickness/2:b.minX+thickness/2,z:horizontal?(edge==='north'?b.minZ+thickness/2:b.maxZ-thickness/2):center,y,yaw:horizontal?0:Math.PI/2,width,height:STOREY_HEIGHT,depth:thickness});}}
    }
    if(level<plan.floors-1)add('stairs-'+level,'stairs',{level,x:plan.stairs.minX,z:plan.stairs.minZ,y,yaw:0,width:plan.stairs.width,depth:plan.stairs.length,height:STOREY_HEIGHT,stairs:{...plan.stairs}});
  }
  if(plan.roof)add('roof','floor',{roof:true,level:plan.floors,x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2,y:plan.y+plan.floors*STOREY_HEIGHT,yaw:0,width:side,depth:side,height:.8,hole:null});
  add('entrance','door',{level:0,x:plan.gate.x,z:plan.gate.z,y:plan.y,yaw:plan.gate.yaw,width:plan.gate.width,height:plan.gate.height,depth:3});
  return records;
}

export function floorRectangles(record){
  const x=record.x-record.width/2,z=record.z-record.depth/2,h=record.hole;
  if(!h)return[{x:record.x,z:record.z,width:record.width,depth:record.depth}];
  return[
    {x:(x+h.minX)/2,z:record.z,width:h.minX-x,depth:record.depth},
    {x:(h.minX+h.width+x+record.width)/2,z:record.z,width:x+record.width-h.minX-h.width,depth:record.depth},
    {x:h.minX+h.width/2,z:(z+h.minZ)/2,width:h.width,depth:h.minZ-z},
    {x:h.minX+h.width/2,z:(h.minZ+h.length+z+record.depth)/2,width:h.width,depth:z+record.depth-h.minZ-h.length}
  ].filter(r=>r.width>.001&&r.depth>.001);
}
export function stairTreads(record){
  const s=record.stairs,items=[],mid=STOREY_HEIGHT/2;
  items.push({x:record.x+s.width/2,z:record.z+s.landing/2,y:record.y,width:s.width,depth:s.landing,bottom:record.y-.8});
  for(let i=0;i<s.steps;i++){
    items.push({x:record.x+s.flightWidth/2,z:record.z+s.landing+(i+.5)*s.tread,y:record.y+(i+1)*s.rise,width:s.flightWidth,depth:s.tread,bottom:record.y});
    items.push({x:record.x+s.width-s.flightWidth/2,z:record.z+s.landing+(s.steps-i-.5)*s.tread,y:record.y+mid+(i+1)*s.rise,width:s.flightWidth,depth:s.tread,bottom:record.y+mid});
  }
  items.push({x:record.x+s.width/2,z:record.z+s.landing+s.steps*s.tread+s.landing/2,y:record.y+mid,width:s.width,depth:s.landing,bottom:record.y+mid-.8});
  items.push({x:record.x+s.width-s.flightWidth/2,z:record.z+s.landing/2,y:record.y+STOREY_HEIGHT,width:s.flightWidth,depth:s.landing,bottom:record.y+STOREY_HEIGHT-.8});
  return items;
}

export function roadSurface(plan,x,z){
  if(!plan?.road)return null;const {points,width}=plan.road;let best=null,distance=Infinity;
  for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z,length=dx*dx+dz*dz,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/Math.max(.001,length))),d=Math.hypot(x-a.x-dx*t,z-a.z-dz*t);if(d<width/2&&d<distance){distance=d;best=a.y+(b.y-a.y)*t;}}
  return best;
}

export function createBaseDriveway(T,plan){
  const group=new T.Group();group.name='Base access road';if(!plan?.road)return group;
  const vertices=[],indices=[],points=plan.road.points,mat=new T.MeshStandardMaterial({color:'#40515b',metalness:.15,roughness:.8});
  for(let i=0;i<points.length;i++){const p=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz)||1;for(const sign of [-1,1])vertices.push(p.x+dz/length*plan.road.width/2*sign,p.y,p.z-dx/length*plan.road.width/2*sign);if(i){const a=(i-1)*2;indices.push(a,a+2,a+1,a+1,a+2,a+3);}}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();const road=new T.Mesh(geo,mat);road.receiveShadow=true;road.userData.laserSurface='asphalt';group.add(road);
  const stripe=new T.MeshStandardMaterial({color:'#e3c983',roughness:.75}),box=new T.BoxGeometry(1,1,1);
  for(let i=2;i<points.length;i+=3){const a=points[i-1],b=points[i],m=new T.Mesh(box,stripe);m.position.set((a.x+b.x)/2,(a.y+b.y)/2+.025,(a.z+b.z)/2);m.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);m.scale.set(.22,.035,Math.min(3,Math.hypot(b.x-a.x,b.z-a.z)));group.add(m);}
  return group;
}
