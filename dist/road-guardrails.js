// Roadside protection follows the terrain and leaves junctions and tunnel bores open.
export function createRoadGuardrails(T,{root,layout,colliders=[],laserSurfaces=[]}){
  const group=new T.Group();group.name='Road guardrails';root.add(group);
  const segments=[],geometry=new T.BoxGeometry(1,1,1),steel=new T.MeshStandardMaterial({color:'#b2bcc0',metalness:.78,roughness:.36}),postMaterial=new T.MeshStandardMaterial({color:'#53616c',metalness:.7,roughness:.5}),reflector=new T.MeshStandardMaterial({color:'#f6cf77',emissive:'#b26720',emissiveIntensity:.35,metalness:.2,roughness:.32}),unitX=new T.Vector3(1,0,0);
  const routeSegments=[];
  for(const route of layout.routes)for(let i=1;i<route.samples.length;i++)routeSegments.push({route:route.id,a:route.samples[i-1],b:route.samples[i],width:route.width});
  const junctionGrid=new Map(),junctionCell=80;
  for(const s of routeSegments)for(let x=Math.floor((Math.min(s.a.x,s.b.x)-50)/junctionCell);x<=Math.floor((Math.max(s.a.x,s.b.x)+50)/junctionCell);x++)for(let z=Math.floor((Math.min(s.a.z,s.b.z)-50)/junctionCell);z<=Math.floor((Math.max(s.a.z,s.b.z)+50)/junctionCell);z++){
    const key=x+','+z;if(!junctionGrid.has(key))junctionGrid.set(key,[]);junctionGrid.get(key).push(s);
  }
  const distance=(p,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=T.MathUtils.clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(p.x-a.x-dx*t,p.z-a.z-dz*t);};
  const inBore=p=>layout.tunnels.some(t=>p.x>=t.start-2&&p.x<=t.end+2&&Math.abs(p.z)<t.width/2+2);
  const atJunction=(route,p)=>{
    if(route.samples[0].distanceTo(p)<42||route.samples.at(-1).distanceTo(p)<42)return true;
    return (junctionGrid.get(Math.floor(p.x/junctionCell)+','+Math.floor(p.z/junctionCell))||[]).some(s=>s.route!==route.id&&distance(p,s.a,s.b)<(route.width+s.width)/2+15);
  };
  const point=(route,d)=>route.curve.getPointAt(T.MathUtils.clamp(d/route.length,0,1));
  const tangent=(route,d)=>route.curve.getTangentAt(T.MathUtils.clamp(d/route.length,0,1)).setY(0).normalize();
  function makeSegment(route,centerDistance,side,reason){
    const endPoints=[centerDistance-3.85,centerDistance+3.85].map(d=>{
      const p=point(route,d),v=tangent(route,d),normal=new T.Vector3(-v.z,0,v.x);p.addScaledVector(normal,side*(route.width/2+2.2));p.y=layout.height(p.x,p.z);return p;
    });
    if(endPoints.some(inBore))return;
    const center=endPoints[0].clone().add(endPoints[1]).multiplyScalar(.5),segment=new T.Group();segment.name=route.name+' guardrail';segment.userData.clearable=true;segment.userData.clearRadius=4.7;segment.userData.clearCenter={x:center.x,z:center.z};segment.userData.roadGuardrail=true;segment.userData.route=route.id;group.add(segment);
    function box(name,size,p,material){const mesh=new T.Mesh(geometry,material);mesh.name=name;mesh.scale.fromArray(size);mesh.position.copy(p);mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.laserSurface='metal';segment.add(mesh);return mesh;}
    const direction=endPoints[1].clone().sub(endPoints[0]),length=direction.length(),rotation=new T.Quaternion().setFromUnitVectors(unitX,direction.clone().normalize());
    for(const elevation of [.9,1.65]){const beam=box('Corrugated steel guardrail beam',[length,.35,.3],center.clone().add(new T.Vector3(0,elevation,0)),steel);beam.quaternion.copy(rotation);}
    for(const p of endPoints)box('Anchored steel guardrail post',[.24,1.9,.28],p.clone().add(new T.Vector3(0,.88,0)),postMaterial);
    const marker=box('Amber roadside reflector',[.27,.24,.34],endPoints[0].clone().add(new T.Vector3(0,1.65,0)),reflector);marker.rotation.y=Math.atan2(direction.x,direction.z);
    const collider={x:center.x,z:center.z,hx:Math.abs(direction.x)/2+.58,hz:Math.abs(direction.z)/2+.58,height:2.1,kind:'guardrail',object:segment};colliders.push(collider);laserSurfaces.push(segment);
    segments.push({route:route.id,side,reason,start:endPoints[0],end:endPoints[1],center,group:segment,collider,roadDistance:centerDistance});
  }
  for(const route of layout.routes){
    if(route.id==='ocean-highway')continue; // Continuous instanced bridge rails are built with the ocean.
    for(let d=12;d<route.length-12;d+=8){
      const p=point(route,d);if(inBore(p)||atJunction(route,p)||layout.railway?.near(p.x,p.z,23))continue;
      const v=tangent(route,d),before=tangent(route,d-12),after=tangent(route,d+12),turn=Math.atan2(before.x*after.z-before.z*after.x,before.dot(after)),normal=new T.Vector3(-v.z,0,v.x),nearPortal=route.paved&&layout.tunnels.some(t=>[t.start,t.end].some(x=>Math.abs(p.x-x)>15&&Math.abs(p.x-x)<65&&Math.abs(p.z)<25));
      for(const side of [-1,1]){
        const shoulder=p.clone().addScaledVector(normal,side*(route.width/2+11)),drop=layout.height(p.x,p.z)-layout.height(shoulder.x,shoulder.z),outside=side===-Math.sign(turn);
        let reason=null;
        if(nearPortal)reason='tunnel approach';
        else if(drop>.55)reason='exposed shoulder';
        else if(outside&&Math.abs(turn)>(route.paved?.14:.1))reason='outer bend';
        if(reason)makeSegment(route,d,side,reason);
      }
    }
  }
  group.updateMatrixWorld(true);
  return{root:group,segments};
}
