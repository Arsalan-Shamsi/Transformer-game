// Deterministic local rail driving and timetable. Astrotrain has the inner
// line; civilian passenger/freight services use the parallel outer line.
export function createRailTraffic(T, {root, layout, windowMats}) {
  const course=layout.railway,attachments=new Map(),trains=[],group=new T.Group();group.name='Civilian railway services';root.add(group);
  const unit=new T.BoxGeometry(1,1,1),tireGeo=new T.CylinderGeometry(.62,.62,.19,10);tireGeo.rotateZ(Math.PI/2);
  const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.65,...extra});
  const steel=mat('#657a80',{metalness:.6}),dark=mat('#2a3541'),cream=mat('#dfdfce'),red=mat('#ad4c3e'),blue=mat('#427c99'),orange=mat('#b17a3f');
  const headlight=mat('#ffe9ab',{emissive:'#ffe4a0',emissiveIntensity:1}),tail=mat('#ad493e',{emissive:'#e4533d',emissiveIntensity:.7});
  function box(parent,name,size,material,p){const m=new T.Mesh(unit,material);m.name=name;m.scale.fromArray(size);m.position.fromArray(p);m.castShadow=m.receiveShadow=true;parent.add(m);return m;}
  for(let n=0;n<3;n++) {
    const passenger=n<2,train={id:'civilian-train-'+n,name:passenger?(n?'Aurora Express':'Eastgate Local'):'Mainland Freight',s:course.wrap(course.berth+course.length*(.17+n*.3)),speed:0,cruise:passenger?24+n*3:20,travel:0,dwell:0,armed:true,stops:0,cars:[],length:passenger?45:60};
    for(let i=0;i<(passenger?3:4);i++) {
      const model=new T.Group();model.name=train.name+(i===0?' locomotive':' carriage '+i);model.userData.civilian=true;group.add(model);
      const paint=passenger?(n?red:blue):orange;
      box(model,'Rail bogie chassis',[3.35,.45,12.8],steel,[0,1.1,0]);
      box(model,passenger?'Passenger carriage':'Freight wagon',[3.6,2.6,12.2],i===0||passenger?paint:orange,[0,2.7,0]);
      box(model,'Train roof',[3.7,.3,12.5],cream,[0,4.15,0]);
      if(passenger)for(const side of [-1,1])for(let w=0;w<6;w++)box(model,'Passenger window',[.08,.9,1.35],windowMats[n],[side*1.82,3.05,-4.9+w*1.95]);
      else for(const side of [-1,1])for(let r=0;r<9;r++)box(model,'Freight container rib',[.09,2.5,.1],steel,[side*1.84,2.7,-5.4+r*1.35]);
      if(i===0){box(model,'Driver windscreen',[2.8,1.05,.1],windowMats[1],[0,3.1,6.16]);for(const side of [-1,1])box(model,'Train headlights',[.35,.3,.12],headlight,[side*1.1,2,6.22]);}
      if(i===(passenger?2:3))for(const side of [-1,1])box(model,'Rear train lamps',[.25,.22,.1],tail,[side*1.12,1.9,-6.18]);
      box(model,'Rail coupler',[.3,.3,2.2],dark,[0,.95,-6.7]);
      const wheels=[];for(const side of [-1,1])for(const z of [-4.3,-2.8,2.8,4.3]){const wheel=new T.Mesh(tireGeo,dark);wheel.position.set(side*course.spec.gauge/2,.65,z);model.add(wheel);wheels.push(wheel);}
      train.cars.push({model,wheels});
    }
    trains.push(train);
  }
  function placeTrain(train) {
    train.cars.forEach((car,i)=>{const pose=course.at(train.s+i*15,1);car.model.position.copy(pose.position);car.model.rotation.set(0,pose.yaw+Math.PI,0);for(const wheel of car.wheels)wheel.rotation.x=-train.travel/.62;});
  }
  for(const train of trains)placeTrain(train);
  function board(id,root) {
    if(id!=='astrotrain'||!course.inBay(root.position))return false;
    const state={id,s:course.berth,speed:0,wheelAngle:0};attachments.set(id,state);apply(state,root);return true;
  }
  function apply(state,root){const pose=course.at(state.s);root.position.copy(pose.position);root.rotation.set(0,pose.yaw,0);return pose;}
  function control(id,root,dt,{throttle=0,brake=false,boost=false,enabled=true}={}) {
    const state=attachments.get(id);if(!state)return null;
    if(!enabled)state.speed=0;
    else if(brake)state.speed=Math.sign(state.speed)*Math.max(0,Math.abs(state.speed)-32*dt);
    else if(throttle)state.speed+=throttle*(Math.sign(state.speed)!==Math.sign(throttle)&&Math.abs(state.speed)>.3?26:boost?20:14)*dt;
    else state.speed*=Math.exp(-.38*dt);
    state.speed=Math.max(-16,Math.min(boost?64:44,state.speed));if(Math.abs(state.speed)<.02)state.speed=0;
    state.s=course.wrap(state.s+state.speed*dt);state.wheelAngle+=state.speed*dt/.5;
    const pose=apply(state,root);return {speed:Math.abs(state.speed),signedSpeed:state.speed,wheelAngle:state.wheelAngle,yaw:pose.yaw};
  }
  function park(id,root){const state=attachments.get(id);if(!state)return false;state.speed=0;apply(state,root);return true;}
  function update(dt,actors=[]) {
    if(dt<=0)return;
    for(const train of trains) {
      if(train.dwell>0){train.dwell=Math.max(0,train.dwell-dt);train.speed=0;placeTrain(train);continue;}
      const toStop=course.wrap(train.s-course.berth);if(!train.armed&&toStop>160&&toStop<course.length-160)train.armed=true;
      let limit=train.cruise,free=Infinity;
      if(train.armed&&toStop<120)free=Math.min(free,Math.max(0,toStop));
      for(const other of trains)if(other!==train){const ahead=course.wrap(train.s-other.s);if(ahead<180)free=Math.min(free,Math.max(0,ahead-other.length-18));}
      // Stop before an occupied road crossing or a person on this rail line.
      const head=train.cars[0].model.position,nearActors=actors.filter(a=>Math.abs((a.position.y||0)-head.y)<8&&Math.hypot(a.position.x-head.x,a.position.z-head.z)<145+(a.radius||1));
      if(nearActors.length)for(let d=0;d<=120;d+=8){const p=course.at(train.s-d,1).position;if(nearActors.some(a=>Math.hypot(a.position.x-p.x,a.position.z-p.z)<(a.radius||1)+3)){free=Math.min(free,Math.max(0,d-12));break;}}
      limit=Math.min(limit,Math.sqrt(Math.max(0,2*3.5*free)));
      train.speed+=Math.max(-4.5*dt,Math.min(2.5*dt,limit-train.speed));
      const moved=Math.min(train.speed*dt,free);train.s=course.wrap(train.s-moved);train.travel+=moved;
      if(train.armed&&toStop<1&&train.speed<2){train.s=course.berth;train.speed=0;train.dwell=12;train.armed=false;train.stops++;}
      placeTrain(train);
    }
  }
  function prompt(id,form,position) {
    if(attachments.has(id))return {title:'ASTROTRAIN · ON THE RAILS',hint:'W accelerate · ↓ reverse · Space brake · Shift boost · T changes form'};
    if(id==='astrotrain'&&course.inBay(position))return {title:'ASTROTRAIN BOARDING BAY',hint:form===1?'Return to robot mode, then choose Locomotive to board.':'Choose LOCOMOTIVE or press T from robot mode to board the railway.'};
    return null;
  }
  function resolve(position,padding=1) {
    let hit=false;
    for(const train of trains)for(const car of train.cars){
      const p=car.model.position,dx=position.x-p.x,dz=position.z-p.z;if(Math.abs(dx)>11+padding||Math.abs(dz)>11+padding||position.y>p.y+5.5)continue;
      const c=Math.cos(car.model.rotation.y),s=Math.sin(car.model.rotation.y),x=dx*c-dz*s,z=dx*s+dz*c,px=Math.max(-1.85,Math.min(1.85,x)),pz=Math.max(-7.5,Math.min(7.5,z));
      let nx=x-px,nz=z-pz,d=Math.hypot(nx,nz),depth=padding-d;
      if(Math.abs(x)<=1.85&&Math.abs(z)<=7.5){const ex=1.85-Math.abs(x),ez=7.5-Math.abs(z);if(ex<ez){nx=Math.sign(x)||1;nz=0;depth=padding+ex;}else{nx=0;nz=Math.sign(z)||1;depth=padding+ez;}d=1;}
      if(depth>0){position.x+=(nx*c+nz*s)/d*(depth+.02);position.z+=(-nx*s+nz*c)/d*(depth+.02);hit=true;}
    }
    return hit;
  }
  return {root:group,trains,attachments,course,board,control,park,update,prompt,resolve,attached:id=>attachments.has(id),stateFor:id=>attachments.get(id),detach:id=>attachments.delete(id),reset:()=>attachments.clear()};
}
