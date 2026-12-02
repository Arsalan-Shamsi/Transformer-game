import {BASE_PARTS,basePartDefinition} from './base-catalog.js';
import {STOREY_HEIGHT} from './base-shell.js';

export function createBaseBuilderUI(T,{system:s,document,canvas,layout,adapter}){
  const $=id=>document.getElementById(id);
  const camera=new T.PerspectiveCamera(58,1,.2,10000),layer=new T.Group();
  layer.name='Base perimeter handles';layer.visible=false;adapter.scene.add(layer);layer.add(new T.AmbientLight('#e1f9ee',1.3));
  const fill=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:'#72e4d4',transparent:true,opacity:.13,side:T.DoubleSide,depthWrite:false}));layer.add(fill);
  const line=new T.LineLoop(new T.BufferGeometry(),new T.LineBasicMaterial({color:'#8af5dd',depthTest:false}));line.renderOrder=20;layer.add(line);
  const handles=Array.from({length:5},(_,i)=>{const m=new T.Mesh(new T.SphereGeometry(1,16,12),new T.MeshBasicMaterial({color:i===4?'#bff5e8':'#efc783',depthTest:false}));m.userData.handle=i;m.renderOrder=25;layer.add(m);return m;});
  const ray=new T.Raycaster(),groundPlane=new T.Plane(new T.Vector3(0,1,0),0),mouse=new T.Vector2(),point=new T.Vector3(),forward=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3();
  const ghostGood=new T.MeshStandardMaterial({color:'#7ee7cb',transparent:true,opacity:.52,depthWrite:false}),ghostBad=new T.MeshStandardMaterial({color:'#ec715f',transparent:true,opacity:.5,depthWrite:false});
  const held=new Set(),movementKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Space','KeyE','KeyC','KeyQ','ShiftLeft','ShiftRight']);
  let heading=Math.PI/4,pitch=-.72,selectedType='wall',selectedId=null,tool='place',yaw=0,ghost=null,hover=null,drag=null,boundsSignature='';
  const viewport=()=>canvas.getBoundingClientRect?.()||{left:0,top:0,width:1280,height:800};

  function updateCamera(){
    const r=viewport(),aspect=Math.max(1,r.width)/Math.max(1,r.height);
    if(camera.aspect!==aspect){camera.aspect=aspect;camera.updateProjectionMatrix();}
    camera.rotation.set(pitch,heading,0,'YXZ');camera.updateMatrixWorld(true);camera.getWorldDirection(forward);
    const pixelScale=2*Math.tan(T.MathUtils.degToRad(camera.fov)/2)/Math.max(1,r.height);
    for(const h of handles){const depth=Math.max(1,h.position.clone().sub(camera.position).dot(forward));h.scale.setScalar(depth*pixelScale*(h.userData.handle===4?10:13));}
  }
  function clampCamera(){
    camera.position.x=T.MathUtils.clamp(camera.position.x,layout.bounds.minX-1200,layout.bounds.maxX+1200);
    camera.position.z=T.MathUtils.clamp(camera.position.z,layout.bounds.minZ-1200,layout.bounds.maxZ+1200);
    camera.position.y=T.MathUtils.clamp(camera.position.y,layout.height(camera.position.x,camera.position.z)+4,3600);
  }
  function frameBase(){
    const b=s.bounds,r=viewport(),mobile=r.width<=680,cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2;
    const rect={left:mobile?24:Math.min(r.width*.44,r.width<=850?292:350),right:r.width-28,top:mobile?Math.min(172,r.height*.25):Math.min(140,r.height*.22),bottom:mobile?r.height*.56:r.height-116};
    const ndcX=(rect.left+rect.right)/r.width-1,ndcY=1-(rect.top+rect.bottom)/r.height;
    const center=new T.Vector3(cx,s.stage==='place'?s.buildY:layout.height(cx,cz),cz),corners=[[b.minX,b.minZ],[b.maxX,b.minZ],[b.maxX,b.maxZ],[b.minX,b.maxZ]].map(([x,z])=>new T.Vector3(x,(s.stage==='place'?s.buildY:layout.height(x,z))+3,z));
    heading=Math.PI/4;pitch=-.72;updateCamera();right.set(1,0,0).applyQuaternion(camera.quaternion);up.set(0,1,0).applyQuaternion(camera.quaternion);
    let distance=(b.maxX-b.minX)*1.4;
    for(let i=0;i<60;i++){
      const half=distance*Math.tan(T.MathUtils.degToRad(camera.fov)/2);
      camera.position.copy(center).addScaledVector(forward,-distance).addScaledVector(right,-ndcX*half*camera.aspect).addScaledVector(up,-ndcY*half);updateCamera();
      if(corners.every(p=>{const v=p.clone().project(camera),x=(v.x+1)*r.width/2,y=(1-v.y)*r.height/2;return v.z>-1&&v.z<1&&x>=rect.left&&x<=rect.right&&y>=rect.top&&y<=rect.bottom;}))break;
      distance*=1.08;
    }
    updateCamera();preview();
  }
  function setRay(event){
    updateCamera();layer.updateMatrixWorld(true);s.draftRoot.updateMatrixWorld(true);const r=viewport();
    mouse.set((event.clientX-r.left)/Math.max(1,r.width)*2-1,-(event.clientY-r.top)/Math.max(1,r.height)*2+1);ray.setFromCamera(mouse,camera);
  }
  function groundPoint(){
    if(s.stage==='place'&&s.plan){groundPlane.constant=-s.buildY;return ray.ray.intersectPlane(groundPlane,point)?.clone()||null;}
    groundPlane.constant=0;let hit=ray.ray.intersectPlane(groundPlane,point)?.clone();
    for(let i=0;hit&&i<5;i++){groundPlane.constant=-layout.height(hit.x,hit.z);const next=ray.ray.intersectPlane(groundPlane,point)?.clone();if(!next)return null;if(next.distanceToSquared(hit)<.001)return next;hit=next;}
    return hit;
  }
  function pickHandle(event){
    const r=viewport(),radius=event.pointerType==='touch'?36:28;let best=null,bestDistance=radius*radius;
    for(const h of handles){const p=h.position.clone().project(camera);if(p.z<=-1||p.z>=1)continue;const dx=(p.x+1)*r.width/2+r.left-event.clientX,dy=(1-p.y)*r.height/2+r.top-event.clientY,distance=dx*dx+dy*dy;if(distance<bestDistance){best=h;bestDistance=distance;}}
    return best;
  }
  function drawBounds(){
    const b=s.bounds;if(!b)return;const signature=Object.values(b).join(',')+':'+s.stage+':'+s.currentFloor;if(signature===boundsSignature)return;boundsSignature=signature;
    const side=b.maxX-b.minX,cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2,geo=new T.PlaneGeometry(side,side,24,24);geo.rotateX(-Math.PI/2);const pos=geo.attributes.position;
    const ground=(x,z)=>s.stage==='place'?s.buildY:layout.height(x,z);
    for(let i=0;i<pos.count;i++){const x=pos.getX(i)+cx,z=pos.getZ(i)+cz;pos.setXYZ(i,x,ground(x,z)+.22,z);}fill.geometry.dispose();fill.geometry=geo;
    const corners=[[b.minX,b.minZ],[b.maxX,b.minZ],[b.maxX,b.maxZ],[b.minX,b.maxZ]],points=[];
    for(let k=0;k<4;k++)for(let i=0;i<12;i++){const a=corners[k],c=corners[(k+1)%4],x=a[0]+(c[0]-a[0])*i/12,z=a[1]+(c[1]-a[1])*i/12;points.push(new T.Vector3(x,ground(x,z)+.5,z));}
    line.geometry.dispose();line.geometry=new T.BufferGeometry().setFromPoints(points);corners.forEach(([x,z],i)=>handles[i].position.set(x,layout.height(x,z)+3,z));handles[4].position.set(cx,layout.height(cx,cz)+3,cz);
  }
  function clearGhost(){if(ghost)adapter.scene.remove(ghost.group);ghost=null;}
  function makeGhost(){clearGhost();ghost=s.factory.create({id:'preview',type:selectedType,x:0,z:0,y:0,yaw},true);ghost.group.name='Building placement preview';adapter.scene.add(ghost.group);ghost.group.visible=false;}
  function preview(){
    if(!ghost||!hover||s.stage!=='place'||tool==='select'){if(ghost)ghost.group.visible=false;return;}
    const p=s.snapped(selectedType,hover,yaw),check=s.validate(selectedType,p.x,p.z,yaw,tool==='move'?selectedId:null);ghost.group.visible=true;ghost.group.position.set(p.x,check.y??layout.height(p.x,p.z),p.z);ghost.group.rotation.y=yaw;ghost.group.traverse(m=>{if(m.isMesh)m.material=check.ok?ghostGood:ghostBad;});
    message(check.ok?'Click to '+(tool==='move'?'move':'place')+' · R rotates · Drag to look around':check.message);
  }
  function message(text){$('base-build-status').textContent=text;}
  function inspectSelection(){const r=s.draft.find(r=>r.id===selectedId);$('base-selected').hidden=!r;if(!r)return;const d=basePartDefinition(r);$('base-selected-name').textContent=d.name;$('base-selected-health').textContent=r.health.toLocaleString()+' / '+d.health.toLocaleString()+' HP';$('base-selected-refund').textContent=r.auto?'Automatic base structure':'Remove refund: '+Math.floor(d.cost*r.health/d.health).toLocaleString()+' EC';$('base-move-selected').disabled=!!r.auto;$('base-remove-selected').disabled=!!r.auto;}
  function refresh(){
    const perimeter=s.stage==='perimeter';$('base-build-ui').hidden=!s.active;$('base-area-tools').hidden=!perimeter;$('base-parts-panel').hidden=perimeter;$('base-build-step').textContent=perimeter?'01 / SET YOUR PERIMETER':'02 / BUILD YOUR BASE';$('base-build-title').textContent=perimeter?'Shape your square':'Place walls and doors';$('base-verify').textContent='Verify';$('base-build-credit').textContent=s.credits.toLocaleString();$('base-verify-hint').textContent=perimeter?'Verify the area to start building':'Verify to restore your Transformers';
    $('base-build-ui').dataset.stage=s.stage;$('base-add-floor').hidden=perimeter;$('base-add-floor').textContent=(s.floors<=1?'Second floor':'Add floor '+(s.floors+1))+' · '+s.nextFloorCost.toLocaleString()+' EC';$('base-add-floor').disabled=s.credits<s.nextFloorCost;$('base-floor-select').innerHTML=Array.from({length:s.floors},(_,i)=>'<option value="'+i+'">'+(i?'Floor '+(i+1):'Ground floor')+'</option>').join('');$('base-floor-select').value=s.currentFloor;$('base-verify-hint').textContent=perimeter?(s.perimeterCost?'Clear land, floor, walls & entrance · 1,000 EC':'Keep current perimeter · no extra charge'):'Verify to restore your Transformers';
    const b=s.bounds;if(b){$('base-area-size').textContent=Math.round(b.maxX-b.minX)+' × '+Math.round(b.maxZ-b.minZ)+' m';$('base-size').value=b.maxX-b.minX;}drawBounds();handles.forEach(m=>m.visible=perimeter);fill.material.opacity=perimeter?.13:.045;
    $('base-parts').innerHTML=Object.entries(BASE_PARTS).map(([id,d])=>`<button data-base-part="${id}" class="base-part-card ${id===selectedType&&tool==='place'?'selected':''}" style="--part-color:${d.color}" aria-pressed="${id===selectedType&&tool==='place'}"><span class="part-mini part-${id}" aria-hidden="true"><i></i><i></i><i></i></span><strong>${d.name}</strong><small>${d.description}</small><span class="part-price">${d.cost.toLocaleString()} EC</span><span class="part-spec">${d.width} × ${d.height} × ${d.depth} m · ${d.health.toLocaleString()} HP</span></button>`).join('');$('base-select-tool').classList.toggle('selected',tool==='select');inspectSelection();preview();updateCamera();
  }
  function enter(){document.body.dataset.baseEditing='true';releaseInput();layer.visible=true;selectedId=null;tool='place';selectedType='wall';yaw=0;hover=null;boundsSignature='';drawBounds();makeGhost();frameBase();refresh();message('Drag a gold corner to resize. WASD moves your 3D camera · Drag empty ground to look.');}
  function leave(){document.body.dataset.baseEditing='false';layer.visible=false;clearGhost();hover=null;releaseInput();$('base-build-ui').hidden=true;$('base-structure-info').hidden=true;}
  function rotate(){if(tool==='select'&&selectedId){const r=s.draft.find(r=>r.id===selectedId);if(r)s.move(r.id,r.x,r.z,(r.yaw||0)+Math.PI/2);}else{yaw=(yaw+Math.PI/2)%(Math.PI*2);preview();}}
  function restoreMoving(){if(tool==='move'){const m=s.draftModels.get(selectedId);if(m)m.group.visible=true;tool='select';preview();}}
  function dolly(distance){updateCamera();camera.position.addScaledVector(forward,distance);clampCamera();updateCamera();hover=null;preview();}
  function releasePointer(){const id=drag?.pointerId;drag=null;if(id!==undefined)try{canvas.releasePointerCapture?.(id);}catch{}}
  function releaseInput(){held.clear();releasePointer();}
  function clickGround(event){
    setRay(event);const p=groundPoint();hover=p;
    if(tool==='select'){const hit=ray.intersectObjects([...s.draftModels.values()].filter(m=>m.group.visible).map(m=>m.group),true)[0];selectedId=hit?.object.userData.baseStructureId||null;refresh();return;}
    if(!p)return;const place=s.snapped(selectedType,p,yaw);
    if(tool==='move'){if(s.move(selectedId,place.x,place.z,yaw)){tool='select';clearGhost();refresh();}}
    else{const id=s.place(selectedType,place.x,place.z,yaw);if(id)selectedId=id;refresh();}
  }

  $('open-base-builder').addEventListener('click',()=>adapter.quickModifier?.()?s.generateBase():s.begin());$('base-verify').addEventListener('click',()=>s.verify());$('base-cancel').addEventListener('click',()=>s.cancel());$('base-undo').addEventListener('click',()=>editFloor(()=>s.undo()));
  function editFloor(change){restoreMoving();const old=s.currentFloor;if(change()){selectedId=null;tool='place';hover=null;camera.position.y+=(s.currentFloor-old)*STOREY_HEIGHT;makeGhost();refresh();}}
  $('base-add-floor').addEventListener('click',()=>editFloor(()=>s.addFloor()));$('base-floor-select').addEventListener('change',event=>editFloor(()=>s.setFloor(Number(event.target.value))));
  $('base-size').addEventListener('input',event=>s.setSize(Number(event.target.value)));
  $('base-center').addEventListener('click',()=>{const p=adapter.playerPosition();s.movePlot(p.x,p.z);frameBase();});
  $('base-view').addEventListener('click',frameBase);$('base-zoom-in').addEventListener('click',()=>dolly(Math.max(12,camera.position.y*.18)));$('base-zoom-out').addEventListener('click',()=>dolly(-Math.max(12,camera.position.y*.18)));
  $('base-parts').addEventListener('click',event=>{const button=event.target.closest('[data-base-part]');if(!button)return;restoreMoving();selectedType=button.dataset.basePart;selectedId=null;tool='place';yaw=0;makeGhost();refresh();});
  $('base-select-tool').addEventListener('click',()=>{restoreMoving();tool='select';preview();refresh();message('Click a placed wall or door to move, rotate or remove it.');});$('base-rotate').addEventListener('click',rotate);
  $('base-move-selected').addEventListener('click',()=>{const r=s.draft.find(r=>r.id===selectedId);if(!r)return;selectedType=r.type;yaw=r.yaw;tool='move';makeGhost();s.draftModels.get(r.id).group.visible=false;preview();});
  $('base-remove-selected').addEventListener('click',()=>{if(selectedId)s.remove(selectedId);selectedId=null;tool='select';refresh();});
  for(const [id,code]of Object.entries({'forward':'KeyW','left':'KeyA','back':'KeyS','right':'KeyD','up':'KeyE','down':'KeyQ'})){
    const button=$('base-camera-'+id);if(!button)continue;
    button.addEventListener('pointerdown',event=>{event.preventDefault();button.setPointerCapture?.(event.pointerId);held.add(code);});
    const stop=()=>held.delete(code);button.addEventListener('pointerup',stop);button.addEventListener('pointercancel',stop);button.addEventListener('lostpointercapture',stop);
  }
  canvas.addEventListener('pointerdown',event=>{
    if(!s.active||event.button>2)return;event.preventDefault();canvas.focus?.({preventScroll:true});setRay(event);canvas.setPointerCapture?.(event.pointerId);
    if(event.button===0&&s.stage==='perimeter'){
      const handle=pickHandle(event);
      if(handle){
        // Anchor the ray at the handle's height, keeping off-center grabs from jumping.
        const plane=new T.Plane(new T.Vector3(0,1,0),-handle.position.y),hit=ray.ray.intersectPlane(plane,point)?.clone();
        if(hit){s.checkpoint();drag={kind:'handle',pointerId:event.pointerId,index:handle.userData.handle,plane,offset:handle.position.clone().sub(hit)};return;}
      }
    }
    drag={kind:event.button===1?'pan':'look',pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,x:event.clientX,y:event.clientY,moved:false,click:event.button===0&&s.stage==='place'};
  });
  canvas.addEventListener('pointermove',event=>{
    if(!s.active)return;
    if(drag&&event.pointerId!==drag.pointerId)return;
    if(drag?.kind==='handle'){
      setRay(event);const hit=ray.ray.intersectPlane(drag.plane,point)?.clone();if(hit){hit.add(drag.offset);if(drag.index===4)s.movePlot(hit.x,hit.z);else s.resizeCorner(drag.index,hit.x,hit.z);}return;
    }
    if(drag){
      if(Math.hypot(event.clientX-drag.startX,event.clientY-drag.startY)>=5)drag.moved=true;
      if(drag.moved){
        const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
        if(drag.kind==='look'){heading-=dx*.004;pitch=T.MathUtils.clamp(pitch-dy*.004,-1.45,1.3);}
        else{const scale=Math.max(12,camera.position.y-layout.height(camera.position.x,camera.position.z))*.0015;camera.position.x-=Math.cos(heading)*dx*scale+Math.sin(heading)*dy*scale;camera.position.z+=Math.sin(heading)*dx*scale-Math.cos(heading)*dy*scale;clampCamera();}
        drag.x=event.clientX;drag.y=event.clientY;updateCamera();
      }
    }
    setRay(event);hover=groundPoint();preview();
  });
  canvas.addEventListener('pointerup',event=>{if(!drag||event.pointerId!==drag.pointerId)return;const place=drag.click&&!drag.moved;releasePointer();if(place&&s.active&&s.stage==='place')clickGround(event);});
  canvas.addEventListener('pointercancel',releasePointer);canvas.addEventListener('lostpointercapture',()=>{drag=null;});canvas.addEventListener('contextmenu',event=>{if(s.active)event.preventDefault();});
  canvas.addEventListener('wheel',event=>{if(!s.active)return;event.preventDefault();dolly(-T.MathUtils.clamp(event.deltaY,-180,180)*Math.max(.12,camera.position.y*.001));},{passive:false});

  function handleKey(event){
    if(['INPUT','SELECT','TEXTAREA'].includes(event.target?.tagName)&&event.code!=='Escape')return;event.preventDefault();
    if(movementKeys.has(event.code)&&!event.ctrlKey&&!event.metaKey&&!event.altKey){held.add(event.code);return;}
    if(event.repeat)return;
    if(event.code==='Escape'){if(tool==='move')restoreMoving();else s.cancel();}
    else if(event.code==='KeyR')rotate();
    else if(event.code==='Delete'||event.code==='Backspace'){if(selectedId)s.remove(selectedId);selectedId=null;refresh();}
    else if(event.code==='KeyZ'&&(event.ctrlKey||event.metaKey))editFloor(()=>s.undo());
    else if(event.code==='Enter')s.verify();
  }
  function handleKeyUp(event){held.delete(event.code);}
  function inspect(record){$('base-structure-info').hidden=!record;if(record){const d=basePartDefinition(record);$('base-structure-name').textContent=d.name.toUpperCase();$('base-structure-hp').textContent=record.health.toLocaleString()+' / '+d.health.toLocaleString()+' HP';$('base-structure-fill').style.width=record.health/d.health*100+'%';}}
  function update(dt){
    if(drag?.kind!=='handle'){
      const has=(...codes)=>codes.some(code=>held.has(code)),x=Number(has('KeyD','ArrowRight'))-Number(has('KeyA','ArrowLeft')),z=Number(has('KeyW','ArrowUp'))-Number(has('KeyS','ArrowDown')),y=Number(has('Space','KeyE'))-Number(has('KeyC','KeyQ')),length=Math.hypot(x,y,z);
      if(length){const speed=(has('ShiftLeft','ShiftRight')?150:55)*Math.min(.05,dt)/length;camera.position.x+=(Math.cos(heading)*x-Math.sin(heading)*z)*speed;camera.position.z+=(-Math.sin(heading)*x-Math.cos(heading)*z)*speed;camera.position.y+=y*speed;clampCamera();hover=null;preview();}
    }
    updateCamera();
  }
  return{camera,enter,leave,refresh,message,inspect,handleKey,handleKeyUp,releaseInput,update};
}
