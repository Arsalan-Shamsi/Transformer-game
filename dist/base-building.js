import {BASE_PARTS,STARTING_CREDITS,basePartDefinition,createBaseModels} from './base-catalog.js';
import {createBaseNavigation} from './base-navigation.js';
import {createBaseBuilderUI} from './base-builder-ui.js';
import {createBaseShowcase} from './base-showcase.js';
import {FOUNDATION_COST,STOREY_HEIGHT,nextFloorCost,sameBounds,planBaseShell,shellRecords,floorRectangles,stairTreads,roadSurface,createBaseDriveway} from './base-shell.js';

export function createBaseBuilding(T,{scene,layout,laserSurfaces=[],document=null,canvas=null,adapter={},storage=null}){
  const root=new T.Group(),draftRoot=new T.Group();root.name='Player base';draftRoot.name='Base building draft';draftRoot.visible=false;scene.add(root,draftRoot);
  const factory=createBaseModels(T),models=new Map(),draftModels=new Map();
  let records=[],draft=[],credits=STARTING_CREDITS,draftCredits=credits,bounds=null,draftBounds=null,plan=null,draftPlan=null,stage='play',nextId=1,history=[],restoreActors=null,savedFog=null,ui=null,currentFloor=0,driveway=null,draftDriveway=null,previousPositions=new WeakMap(),adjustments={moved:0,refunded:0,credits:0},quickBase=null,showcase=null;
  const clone=items=>items.map(r=>structuredCloneRecord(r)),copy=value=>value?JSON.parse(JSON.stringify(value)):null;
  function structuredCloneRecord(r){return{...r,...(r.hole?{hole:{...r.hole}}:{}),...(r.stairs?{stairs:{...r.stairs}}:{})};}
  const active=()=>stage!=='play',money=()=>active()?draftCredits:credits,currentPlan=()=>active()?draftPlan:plan;
  const plotAt=(x,z,size=240)=>({minX:x-size/2,maxX:x+size/2,minZ:z-size/2,maxZ:z+size/2});
  const validPlot=b=>b&&['minX','maxX','minZ','maxZ'].every(k=>Number.isFinite(b[k]))&&Math.abs((b.maxX-b.minX)-(b.maxZ-b.minZ))<.001&&b.maxX-b.minX>=80&&b.maxX-b.minX<=600&&b.minX>=layout.bounds.minX&&b.maxX<=layout.bounds.maxX&&b.minZ>=layout.bounds.minZ&&b.maxZ<=layout.bounds.maxZ;
  function boundsFor(r){const d=basePartDefinition(r),c=Math.abs(Math.cos(r.yaw||0)),s=Math.abs(Math.sin(r.yaw||0));return{x:r.x,z:r.z,hx:(d.width*c+d.depth*s)/2,hz:(d.depth*c+d.width*s)/2};}
  function status(message){ui?.message(message);adapter.notice?.(message);return false;}
  function refresh(){ui?.refresh();}
  function snapshot(){return{version:4,credits,bounds,plan,records:records.filter(r=>r.health>0||r.auto),quickBase:quickBase?.exportData()||null};}
  function save(){if(!storage)return;try{storage.setItem('transformers-base-v1',JSON.stringify(snapshot()));}catch{}}
  function applyClearings(primary){const plans=[primary,quickBase?.plan].filter(Boolean);adapter.clearPlot?.(plans.length>1?plans:plans[0]||null);}
  const overlaps=(a,b,margin=0)=>a&&b&&a.minX<b.maxX+margin&&a.maxX>b.minX-margin&&a.minZ<b.maxZ+margin&&a.maxZ>b.minZ-margin;
  function lineCrosses(a,b,box,padding=0){if(!box)return false;let lo=0,hi=1;for(const [v,d,min,max]of [[a.x,b.x-a.x,box.minX-padding,box.maxX+padding],[a.z,b.z-a.z,box.minZ-padding,box.maxZ+padding]]){if(Math.abs(d)<1e-9){if(v<min||v>max)return false;}else{let p=(min-v)/d,q=(max-v)/d;if(p>q)[p,q]=[q,p];lo=Math.max(lo,p);hi=Math.min(hi,q);if(lo>hi)return false;}}return hi>=0&&lo<=1;}
  function createOutpost(data){const child=createBaseBuilding(T,{scene,layout,laserSurfaces,storage:{getItem:()=>JSON.stringify({...data,quickBase:null}),setItem(){}},adapter:{actors:adapter.actors,faction:adapter.faction,playerPosition:adapter.playerPosition,canConnect:(a,b,w)=>!lineCrosses(a,b,bounds,w/2+2)&&adapter.canConnect?.(a,b,w)!==false}});child.root.name='Generated roofed base';return child;}
  function clearGroup(group,map){group.clear();map.clear();}
  function draftVisibility(){for(const [id,m]of draftModels){const r=draft.find(r=>r.id===id);m.group.visible=stage==='perimeter'||(r.level||0)<=currentFloor;}}
  function rebuildDraft(){clearGroup(draftRoot,draftModels);for(const r of draft.filter(r=>r.health>0)){const m=factory.create(r,true);draftModels.set(r.id,m);draftRoot.add(m.group);}draftDriveway=createBaseDriveway(T,draftPlan);draftRoot.add(draftDriveway);draftVisibility();refresh();}
  function rebuildLive(){
    for(const m of models.values()){const i=laserSurfaces.indexOf(m.group);if(i>=0)laserSurfaces.splice(i,1);}if(driveway){const i=laserSurfaces.indexOf(driveway);if(i>=0)laserSurfaces.splice(i,1);}
    clearGroup(root,models);for(const r of records.filter(r=>r.health>0)){const m=factory.create(r);models.set(r.id,m);root.add(m.group,m.health);laserSurfaces.push(m.group);}driveway=createBaseDriveway(T,plan);root.add(driveway);if(plan)laserSurfaces.push(driveway);root.updateMatrixWorld(true);navigation.rebuild();previousPositions=new WeakMap();
  }
  const navigation=createBaseNavigation(T,{getBounds:()=>bounds||plotAt(0,0),getBoxes:()=>records.filter(r=>r.health>0&&(r.level||0)===0).flatMap(r=>solidBoxes(r,true))});

  if(storage)try{
    const data=JSON.parse(storage.getItem('transformers-base-v1')||'null');
    if([1,2,3,4].includes(data?.version)&&(data.bounds===null||validPlot(data.bounds))&&Number.isFinite(data.credits)&&data.credits>=0&&data.credits<=STARTING_CREDITS){
      bounds=validPlot(data.bounds)?{...data.bounds}:null;credits=data.version===1?STARTING_CREDITS:Math.floor(data.credits);
      if(bounds&&data.version>=3&&Number.isFinite(data.plan?.y)&&Number.isInteger(data.plan?.floors)&&data.plan.floors>=1&&data.plan.floors<=20){plan=planBaseShell(T,layout,bounds,{floors:data.plan.floors,previous:{bounds,y:data.plan.y},canConnect:adapter.canConnect});if(plan){plan.roof=!!data.plan.roof;plan.idPrefix=data.plan.idPrefix==='quick-'?'quick-':'';}const s=data.plan.stairs;if(plan&&s&&[s.minX,s.minZ,s.width,s.length].every(Number.isFinite)&&s.width===22&&Math.abs(s.length-64.6)<.01&&s.minX>=bounds.minX+3&&s.minX+s.width<=bounds.maxX-3&&s.minZ>=bounds.minZ+3&&s.minZ+s.length<=bounds.maxZ-3)Object.assign(plan.stairs,{minX:s.minX,minZ:s.minZ});}
      const saved=(Array.isArray(data.records)?data.records:[]).slice(0,5000);
      for(const item of saved){const d=BASE_PARTS[item.type];if(!bounds||item.auto||!d||!Number.isFinite(item.x)||!Number.isFinite(item.z)||!Number.isFinite(item.health)||item.health<=0)continue;const level=plan?Math.max(0,Math.min(plan.floors-1,Number.isInteger(item.level)?item.level:0)):0,r={id:'base-'+nextId++,type:item.type,x:item.x,z:item.z,y:plan?plan.y+level*STOREY_HEIGHT:layout.height(item.x,item.z),level,yaw:Math.round((Number.isFinite(item.yaw)?item.yaw:0)/(Math.PI/2))*Math.PI/2,health:Math.min(d.health,item.health),open:0};const b=boundsFor(r);if(b.x-b.hx>=bounds.minX-.01&&b.x+b.hx<=bounds.maxX+.01&&b.z-b.hz>=bounds.minZ-.01&&b.z+b.hz<=bounds.maxZ+.01)records.push(r);}
      if(plan){const health=saved.filter(r=>r.auto&&typeof r.id==='string'&&Number.isFinite(r.health)).map(r=>({...r,health:Math.max(0,Math.min(basePartDefinition(r.type)?.health||5000,r.health))}));records.push(...shellRecords(plan,health));}
      if(data.version>=4&&validPlot(data.quickBase?.bounds))quickBase=createOutpost(data.quickBase);
      applyClearings(plan);rebuildLive();if(data.version!==4)save();
    }
  }catch{}

  function begin(){
    if(active()||showcase)return false;if(adapter.mayBuild?.()===false)return status('Choose a roster before building.');adapter.closePanels?.();restoreActors=adapter.hideActors?.();savedFog=scene.fog;scene.fog=null;const p=adapter.playerPosition?.()||new T.Vector3();draftBounds={...(bounds||plotAt(Math.max(layout.bounds.minX+120,Math.min(layout.bounds.maxX-120,p.x)),Math.max(layout.bounds.minZ+120,Math.min(layout.bounds.maxZ-120,p.z))))};draft=clone(records.filter(r=>r.health>0||r.auto));draftPlan=copy(plan);draftCredits=credits;currentFloor=0;stage='perimeter';history=[];adjustments={moved:0,refunded:0,credits:0};root.visible=false;draftRoot.visible=true;rebuildDraft();ui?.enter();refresh();return true;
  }
  function checkpoint(){history.push({draft:clone(draft),credits:draftCredits,bounds:{...draftBounds},plan:copy(draftPlan),floor:currentFloor,adjustments:{...adjustments}});if(history.length>80)history.shift();}
  function resizeCorner(index,x,z){if(stage!=='perimeter'||!Number.isFinite(x)||!Number.isFinite(z))return false;const corners=[[draftBounds.minX,draftBounds.minZ],[draftBounds.maxX,draftBounds.minZ],[draftBounds.maxX,draftBounds.maxZ],[draftBounds.minX,draftBounds.maxZ]],opposite=corners[(index+2)%4],sx=index===0||index===3?-1:1,sz=index<2?-1:1,size=T.MathUtils.clamp(Math.max(Math.abs(x-opposite[0]),Math.abs(z-opposite[1])),80,600);draftBounds={minX:Math.min(opposite[0],opposite[0]+sx*size),maxX:Math.max(opposite[0],opposite[0]+sx*size),minZ:Math.min(opposite[1],opposite[1]+sz*size),maxZ:Math.max(opposite[1],opposite[1]+sz*size)};refresh();return true;}
  function setSize(size){if(stage!=='perimeter'||!Number.isFinite(size))return false;draftBounds=plotAt((draftBounds.minX+draftBounds.maxX)/2,(draftBounds.minZ+draftBounds.maxZ)/2,T.MathUtils.clamp(size,80,600));refresh();return true;}
  function movePlot(x,z){if(stage!=='perimeter'||!Number.isFinite(x)||!Number.isFinite(z))return false;draftBounds=plotAt(x,z,draftBounds.maxX-draftBounds.minX);refresh();return true;}
  function intersects(a,b,gap=.03){return Math.abs(a.x-b.x)<a.hx+b.hx-gap&&Math.abs(a.z-b.z)<a.hz+b.hz-gap;}
  function stairClear(candidate){const s=candidate.stairs,box={x:s.minX+s.width/2,z:s.minZ+s.length/2,hx:s.width/2,hz:s.length/2};return!draft.some(r=>!r.auto&&r.health>0&&intersects(boundsFor(r),box));}
  function adjustmentMessage(){return[adjustments.moved?adjustments.moved+' custom piece'+(adjustments.moved===1?'':'s')+' moved inside':'',adjustments.refunded?adjustments.refunded+' piece'+(adjustments.refunded===1?'':'s')+' refunded ('+adjustments.credits.toLocaleString()+' EC)':''].filter(Boolean).join(' · ');}
  function repairDraft(){
    const custom=draft.filter(r=>!r.auto&&r.health>0);draft=draft.filter(r=>r.auto);
    for(const source of custom){
      const r={...source},d=BASE_PARTS[r.type];if(!d)continue;r.level=T.MathUtils.clamp(Number.isInteger(r.level)?r.level:0,0,draftPlan.floors-1);r.y=draftPlan.y+r.level*STOREY_HEIGHT;
      const fits=(x,z)=>validate(r.type,x,z,r.yaw,r.id,r.level).ok;
      let chosen=Number.isFinite(r.x)&&Number.isFinite(r.z)&&fits(r.x,r.z)?{x:r.x,z:r.z}:null;
      if(!chosen){
        const box=boundsFor(r),b=draftBounds,minX=b.minX+box.hx+2,maxX=b.maxX-box.hx-2,minZ=b.minZ+box.hz+2,maxZ=b.maxZ-box.hz-2;
        if(minX<=maxX&&minZ<=maxZ){
          const x=T.MathUtils.clamp(Number.isFinite(r.x)?r.x:(b.minX+b.maxX)/2,minX,maxX),z=T.MathUtils.clamp(Number.isFinite(r.z)?r.z:(b.minZ+b.maxZ)/2,minZ,maxZ),candidates=[{x,z}];
          for(let px=minX;px<=maxX+.001;px+=4)for(let pz=minZ;pz<=maxZ+.001;pz+=4)candidates.push({x:px,z:pz});
          candidates.sort((a,b)=>(a.x-x)**2+(a.z-z)**2-(b.x-x)**2-(b.z-z)**2);chosen=candidates.find(p=>fits(p.x,p.z))||null;
        }
      }
      if(chosen){if(Math.abs(chosen.x-source.x)>.001||Math.abs(chosen.z-source.z)>.001||r.level!==(source.level||0))adjustments.moved++;Object.assign(r,chosen);draft.push(r);}
      else{const refund=Math.floor(d.cost*T.MathUtils.clamp(r.health/d.health,0,1));draftCredits+=refund;adjustments.refunded++;adjustments.credits+=refund;}
    }
  }
  function prepareShell(){
    if(overlaps(draftBounds,quickBase?.bounds,10))return status('Keep your perimeter clear of the generated base.');
    if(adapter.canPrepare?.(draftBounds)===false)return status('Choose an area clear of city buildings and the mountain ring. Trees and grass will be cleared automatically.');
    const unchanged=sameBounds(plan?.bounds,draftBounds),price=unchanged?0:FOUNDATION_COST;if(draftCredits<price)return status('You need 1,000 Energon credits for the automatic base.');
    const next=unchanged?copy(plan):planBaseShell(T,layout,draftBounds,{floors:plan?.floors||1,canConnect:(a,b,w)=>!lineCrosses(a,b,quickBase?.bounds,w/2+2)&&adapter.canConnect?.(a,b,w)!==false});if(!next)return status('Choose a position with a clear route from the entrance to a nearby road.');
    draftPlan=next;draftCredits-=price;const moved=bounds&&!sameBounds(bounds,draftBounds),scale=moved?Math.min(1,(draftBounds.maxX-draftBounds.minX)/(bounds.maxX-bounds.minX)):1;draft=draft.filter(r=>!r.auto).map(r=>({...r,x:moved?(draftBounds.minX+draftBounds.maxX)/2+(r.x-(bounds.minX+bounds.maxX)/2)*scale:r.x,z:moved?(draftBounds.minZ+draftBounds.maxZ)/2+(r.z-(bounds.minZ+bounds.maxZ)/2)*scale:r.z,y:next.y+(r.level||0)*STOREY_HEIGHT}));draft.push(...shellRecords(next,records));repairDraft();applyClearings(next);return true;
  }
  function addFloor(){
    if(stage!=='place'||!draftPlan)return false;const cost=nextFloorCost(draftPlan.floors);if(!Number.isSafeInteger(cost)||draftCredits<cost)return status('Not enough Energon credits for the next floor.');
    const next=copy(draftPlan);
    if(next.floors===1&&!stairClear(next)){let found=null;for(const x of [draftBounds.minX+8,draftBounds.maxX-30])for(const z of [draftBounds.minZ+8,draftBounds.maxZ-72.6]){next.stairs.minX=x;next.stairs.minZ=z;if(stairClear(next))found={minX:x,minZ:z};}if(!found)return status('Move the placed pieces away from a corner to make room for the stairs.');Object.assign(next.stairs,found);}
    checkpoint();next.floors++;draftPlan=next;draftCredits-=cost;const old=draft;draft=draft.filter(r=>!r.auto);draft.push(...shellRecords(next,old));currentFloor=next.floors-1;rebuildDraft();status('Floor '+next.floors+' added with solid flooring, perimeter walls and stairs.');return true;
  }
  function setFloor(level){if(stage!=='place'||!Number.isInteger(level)||level<0||level>=draftPlan.floors)return false;currentFloor=level;draftVisibility();refresh();return true;}
  function validate(type,x,z,yaw=0,ignore=null,level=currentFloor,existing=false){
    const d=BASE_PARTS[type];if(!d||!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(yaw))return{ok:false,message:'Choose a building piece.'};
    const r={type,x,z,yaw},box=boundsFor(r),p=draftBounds||bounds,y=draftPlan?draftPlan.y+level*STOREY_HEIGHT:layout.height(x,z)-.05;
    if(!p||box.x-box.hx<p.minX-.01||box.x+box.hx>p.maxX+.01||box.z-box.hz<p.minZ-.01||box.z+box.hz>p.maxZ+.01)return{ok:false,message:'Keep the entire piece inside your perimeter.'};
    for(const other of draft){if(other.id===ignore||other.health<=0||other.type==='floor'||other.type==='stairs'||existing&&other.auto)continue;const od=basePartDefinition(other);if(y+d.height<=other.y+.05||y>=other.y+od.height-.05)continue;if(intersects(box,boundsFor(other)))return{ok:false,message:'That overlaps another piece.'};}
    if(draftPlan?.floors>1&&!existing){const s=draftPlan.stairs;if(intersects(box,{x:s.minX+s.width/2,z:s.minZ+s.length/2,hx:s.width/2,hz:s.length/2}))return{ok:false,message:'Keep the stairwell clear.'};}
    if(!draftPlan){const ground=[[-box.hx,-box.hz],[box.hx,-box.hz],[box.hx,box.hz],[-box.hx,box.hz],[0,0]].map(([dx,dz])=>layout.height(x+dx,z+dz));if(Math.max(...ground)-Math.min(...ground)>3)return{ok:false,message:'Choose flatter ground for this piece.'};if(adapter.canPlace?.(box)===false)return{ok:false,message:'Move clear of the existing trees, rocks or buildings.'};}
    if(!ignore&&d.cost>draftCredits)return{ok:false,message:'Not enough Energon credits.'};return{ok:true,y};
  }
  function snapped(type,p,yaw){const d=BASE_PARTS[type],c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw)),hx=(d.width*c+d.depth*s)/2,hz=(d.depth*c+d.width*s)/2,b=draftBounds;let x=Math.round(p.x/2)*2,z=Math.round(p.z/2)*2;if(Math.abs(x-(b.minX+hx))<5)x=b.minX+hx;if(Math.abs(x-(b.maxX-hx))<5)x=b.maxX-hx;if(Math.abs(z-(b.minZ+hz))<5)z=b.minZ+hz;if(Math.abs(z-(b.maxZ-hz))<5)z=b.maxZ-hz;return{x,z};}
  function place(type,x,z,yaw=0){if(stage!=='place')return false;const v=validate(type,x,z,yaw);if(!v.ok)return status(v.message);checkpoint();const r={id:'base-'+nextId++,type,x,z,y:v.y,yaw,level:currentFloor,health:BASE_PARTS[type].health,open:0};draft.push(r);draftCredits-=BASE_PARTS[type].cost;rebuildDraft();return r.id;}
  function move(id,x,z,yaw){const r=draft.find(r=>r.id===id);if(stage!=='place'||!r)return false;if(r.auto)return status('Automatic floors, stairs and walls follow your perimeter.');const v=validate(r.type,x,z,yaw,id,currentFloor);if(!v.ok)return status(v.message);checkpoint();Object.assign(r,{x,z,yaw,y:v.y,level:currentFloor});rebuildDraft();return true;}
  function remove(id){const i=draft.findIndex(r=>r.id===id);if(stage!=='place'||i<0)return false;if(draft[i].auto)return status('Automatic floors, stairs and walls follow your perimeter.');checkpoint();const r=draft[i],d=basePartDefinition(r);draftCredits+=Math.floor(d.cost*r.health/d.health);draft.splice(i,1);rebuildDraft();return true;}
  function undo(){const old=history.pop();if(!old)return false;draft=old.draft;draftCredits=old.credits;draftBounds=old.bounds;draftPlan=old.plan;currentFloor=old.floor;adjustments=old.adjustments;applyClearings(draftPlan||plan);rebuildDraft();return true;}
  function leave(){stage='play';draftRoot.visible=false;draftRoot.clear();draftModels.clear();root.visible=true;scene.fog=savedFog;restoreActors?.();restoreActors=null;previousPositions=new WeakMap();adapter.focus?.();ui?.leave();}
  function verify(){
    if(stage==='perimeter'){if(!validPlot(draftBounds))return status('Keep your square between 80 and 600 metres, inside the world.');if(!prepareShell())return false;stage='place';currentFloor=0;history=[];rebuildDraft();status('Ground floor, perimeter walls, hangar door and access road ready'+(adjustmentMessage()?' · '+adjustmentMessage():''));return true;}
    if(stage!=='place')return false;repairDraft();
    credits=draftCredits;bounds={...draftBounds};plan=copy(draftPlan);records=clone(draft);rebuildLive();save();leave();adapter.groundActors?.(api);adapter.notice?.('Base verified · Transformers restored'+(adjustmentMessage()?' · '+adjustmentMessage():''));return true;
  }
  function cancel(){if(!active())return;applyClearings(plan);leave();adapter.notice?.('Building cancelled. Your previous base, landscape and credits are restored.');}

  function closeShowcase(){showcase?.close();}
  function showQuickBase(cost=0){
    adapter.closePanels?.();const fog=scene.fog,restore=adapter.hideActors?.();scene.fog=null;
    showcase=createBaseShowcase(T,{plan:quickBase.plan,layout,document,canvas,cost,player:adapter.playerPosition?.()?.clone()||new T.Vector3(),now:adapter.now||(()=>globalThis.performance?.now?.()??Date.now()),restore:()=>{scene.fog=fog;restore?.();showcase=null;adapter.focus?.();}});return true;
  }
  function generateBase(){
    adapter.consumeQuickModifier?.();
    if(showcase)return false;if(adapter.mayBuild?.()===false)return status('Choose a roster before generating a base.');if(active())cancel();if(quickBase)return showQuickBase();
    const cost=FOUNDATION_COST+nextFloorCost(1)+nextFloorCost(2);if(credits<cost)return status('A three-floor roofed base needs '+cost.toLocaleString()+' Energon credits.');
    const player=adapter.playerPosition?.()||new T.Vector3(),candidates=[[0,245],[0,-245],[-1160,340],[-1780,380],[-2000,-700],[1000,1050],[1750,1000],[1500,-1000]];let next=null;
    for(const [x,z]of candidates){const box=plotAt(x,z,160);if(!validPlot(box)||overlaps(box,bounds,24)||Math.hypot(x-player.x,z-player.z)<190||adapter.canPrepare?.(box)===false)continue;if(plan?.road.points.some(p=>p.x>box.minX-10&&p.x<box.maxX+10&&p.z>box.minZ-10&&p.z<box.maxZ+10))continue;next=planBaseShell(T,layout,box,{floors:3,canConnect:(a,b,w)=>!lineCrosses(a,b,bounds,w/2+2)&&adapter.canConnect?.(a,b,w)!==false});if(next)break;}
    if(!next)return status('No clear base location is available. Move to another area and try 2 + Home again.');
    next.roof=true;next.idPrefix='quick-';quickBase=createOutpost({version:4,credits:0,bounds:next.bounds,plan:next,records:shellRecords(next)});credits-=cost;applyClearings(plan);save();return showQuickBase(cost);
  }

  function solidBoxes(r,navigationOnly=false){
    const d=basePartDefinition(r),yaw=r.yaw||0,c=Math.cos(yaw),s=Math.sin(yaw),out=[];
    function box(x,y,z,w,h,depth,kind='wall'){out.push({x:r.x+x*c+z*s,z:r.z-x*s+z*c,y:r.y+y,hx:(w*Math.abs(c)+depth*Math.abs(s))/2,hz:(depth*Math.abs(c)+w*Math.abs(s))/2,hy:h/2,id:r.id,kind});}
    if(r.type==='floor'){if(!navigationOnly)for(const f of floorRectangles(r))out.push({x:f.x,z:f.z,y:r.y-.4,hx:f.width/2,hz:f.depth/2,hy:.4,id:r.id,kind:'floor'});}
    else if(r.type==='stairs'){if(!navigationOnly)for(const t of stairTreads(r))out.push({x:t.x,z:t.z,y:(t.bottom+t.y)/2,hx:t.width/2,hz:t.depth/2,hy:(t.y-t.bottom)/2,id:r.id,kind:'stairs'});}
    else if(r.type!=='door')box(0,d.height/2,0,d.width,d.height,d.depth);
    else{const sx=d.width/20,sy=d.height/14,sz=d.depth/3;box(-9*sx,7*sy,0,2*sx,14*sy,3*sz);box(9*sx,7*sy,0,2*sx,14*sy,3*sz);if(!navigationOnly){box(0,13*sy,0,20*sx,2*sy,3*sz);for(const sign of [-1,1])box(sign*(4+3.9*(r.open||0))*sx,6*sy,0,Math.max(.16,8*(1-(r.open||0)))*sx,12*sy,1.8*sz);}}
    return out;
  }
  function surfaceAt(x,z,ceiling=Infinity,padding=.8,fallback={kind:'terrain',y:layout.height(x,z),roof:null}){
    if(quickBase)fallback=quickBase.surfaceAt(x,z,ceiling,padding,fallback);
    const p=currentPlan();if(!p)return fallback;const b=p.bounds,items=active()?draft:records,inside=x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ;
    let result=inside?{kind:'base-ground',y:p.y-.08,roof:null}:fallback,road=roadSurface(p,x,z);if(road!==null&&!inside)result={kind:'base-road',y:road,roof:null};
    if(!inside)return result;
    for(const r of items){if(r.health<=0)continue;if(r.type==='floor'){
      if(r.level>0&&r.y>ceiling+.08)continue;const hit=floorRectangles(r).some(f=>Math.abs(x-f.x)<=f.width/2&&Math.abs(z-f.z)<=f.depth/2);if(hit&&r.y>=result.y)result={kind:'base-floor',y:r.y,roof:r};
    }else if(r.type==='stairs')for(const t of stairTreads(r))if(t.y<=ceiling+.08&&t.y>=result.y&&Math.abs(x-t.x)<=t.width/2&&Math.abs(z-t.z)<=t.depth/2)result={kind:'base-stairs',y:t.y,roof:r};}
    return result;
  }
  function groundHeight(x,z,fallback=layout.height(x,z)){if(quickBase)fallback=quickBase.groundHeight(x,z,fallback);const p=currentPlan();if(!p)return fallback;const b=p.bounds;return x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ?surfaceAt(x,z,p.y+.01).y:roadSurface(p,x,z)??fallback;}
  function resolve(p,radius=1.5,height=6.5){
    if(active())return false;let hit=false;const previous=previousPositions.get(p);
    for(const r of records){if(r.health<=0)continue;for(const b of solidBoxes(r)){
      if(p.y+height<=b.y-b.hy+.05||p.y>=b.y+b.hy-.05)continue;
      if(b.kind==='stairs'&&b.y+b.hy-p.y<1.7)continue;
      if(b.kind==='floor'){
        if(Math.abs(p.x-b.x)<b.hx+radius&&Math.abs(p.z-b.z)<b.hz+radius){p.y=p.y>=b.y?b.y+b.hy:b.y-b.hy-height-.02;hit=true;}continue;
      }
      // Sweep short frame movements against vertical panels so fast cars cannot tunnel through them.
      if(previous&&p.distanceToSquared(previous)<25*25&&Math.hypot(p.x-previous.x,p.z-previous.z)>radius){let lo=0,hi=1;for(const [v,d,min,max]of [[previous.x,p.x-previous.x,b.x-b.hx-radius,b.x+b.hx+radius],[previous.z,p.z-previous.z,b.z-b.hz-radius,b.z+b.hz+radius]]){if(Math.abs(d)<1e-9){if(v<min||v>max){lo=2;break;}}else{let a=(min-v)/d,c=(max-v)/d;if(a>c)[a,c]=[c,a];lo=Math.max(lo,a);hi=Math.min(hi,c);}}if(lo>0&&lo<=hi&&lo<1){p.x=previous.x+(p.x-previous.x)*Math.max(0,lo-.005);p.z=previous.z+(p.z-previous.z)*Math.max(0,lo-.005);hit=true;}}
      const cx=T.MathUtils.clamp(p.x,b.x-b.hx,b.x+b.hx),cz=T.MathUtils.clamp(p.z,b.z-b.hz,b.z+b.hz),ex=p.x-cx,ez=p.z-cz,d=Math.hypot(ex,ez);if(d>=radius)continue;
      if(d>.0001){p.x+=ex/d*(radius-d);p.z+=ez/d*(radius-d);}else{const choices=[{v:Math.abs(p.x-b.x+b.hx),axis:'x',to:b.x-b.hx-radius},{v:Math.abs(p.x-b.x-b.hx),axis:'x',to:b.x+b.hx+radius},{v:Math.abs(p.z-b.z+b.hz),axis:'z',to:b.z-b.hz-radius},{v:Math.abs(p.z-b.z-b.hz),axis:'z',to:b.z+b.hz+radius}].sort((a,b)=>a.v-b.v);p[choices[0].axis]=choices[0].to;}hit=true;
    }}if(quickBase)hit=quickBase.resolve(p,radius,height)||hit;previousPositions.set(p,p.clone());return hit;
  }
  function updateDoors(dt,actors,faction){
    if(active())return;for(const r of records){if(r.type!=='door'||r.health<=0)continue;const d=basePartDefinition(r),sx=d.width/20,sy=d.height/14,sz=d.depth/3,c=Math.cos(r.yaw||0),s=Math.sin(r.yaw||0);let authorized=false,occupied=false;
      for(const a of actors){if(!a.position)continue;const dx=a.position.x-r.x,dz=a.position.z-r.z,x=dx*c-dz*s,z=dx*s+dz*c;if(a.position.y+3<r.y||a.position.y>r.y+d.height)continue;if(a.faction===faction&&Math.abs(x)<15*sx&&Math.abs(z)<(r.auto?120:30*sz))authorized=true;if(Math.abs(x)<8*sx+(a.radius||1)&&Math.abs(z)<4*sz+(a.radius||1))occupied=true;}
      const target=authorized||r.open>.05&&occupied?1:0;r.open=T.MathUtils.clamp((r.open||0)+Math.sign(target-(r.open||0))*dt/(r.auto?.65:1.1),0,1);factory.animateDoor(models.get(r.id),r.open,faction);
    }
  }
  function damage(id,amount){const r=records.find(r=>r.id===id);if(active()||showcase)return false;if(!r){const hit=quickBase?.damage(id,amount)||false;if(hit)save();return hit;}if(r.health<=0||!Number.isFinite(amount)||amount<=0)return false;r.health=Math.max(0,r.health-amount);if(r.health===0){const m=models.get(id);if(m){root.remove(m.group,m.health);const i=laserSurfaces.indexOf(m.group);if(i>=0)laserSurfaces.splice(i,1);models.delete(id);}navigation.rebuild();}save();return true;}
  const aimRay=new T.Raycaster();
  function update(dt,camera){
    if(showcase){showcase.update();return;}if(active()){ui?.update(dt);return;}quickBase?.update(dt,camera);updateDoors(dt,adapter.actors?.()||[],adapter.faction?.()||'autobot');const p=adapter.playerPosition?.()||camera.position;
    for(const r of records){const m=models.get(r.id);if(!m)continue;const d=basePartDefinition(r);m.health.visible=!['floor','stairs'].includes(r.type)&&m.group.position.distanceToSquared(p)<65*65;m.health.position.set(r.x,r.y+d.height+1,r.z);m.health.quaternion.copy(camera.quaternion);const fraction=r.health/d.health;m.fill.scale.x=6*fraction;m.fill.position.x=-3+3*fraction;}
    aimRay.setFromCamera(new T.Vector2(0,0),camera);const hit=aimRay.intersectObjects([...models.values(),...(quickBase?.models.values()||[])].map(m=>m.group),true)[0],r=hit?[...records,...(quickBase?.records||[])].find(r=>r.id===hit.object.userData.baseStructureId):null;ui?.inspect(r&&!['floor','stairs'].includes(r.type)&&hit.distance<120?r:null);
  }
  const navigationAPI={...navigation,guide(state,goal){const b=quickBase?.bounds,p=state.root.position;if(b&&p.x>=b.minX-64&&p.x<=b.maxX+64&&p.z>=b.minZ-64&&p.z<=b.maxZ+64)return quickBase.navigation.guide(state,goal);return navigation.guide(state,goal);}};
  const api={root,draftRoot,factory,models,draftModels,navigation:navigationAPI,begin,verify,cancel,generateBase,closeShowcase,resizeCorner,setSize,movePlot,addFloor,setFloor,place,move,remove,undo,checkpoint,validate,snapped,resolve,damage,update,updateDoors,surfaceAt,groundHeight,definition:basePartDefinition,exportData:()=>copy(snapshot()),get active(){return active()||!!showcase;},get showcasing(){return!!showcase;},get quickBase(){return quickBase;},get hasStructures(){return records.length>0||!!quickBase?.hasStructures;},get stage(){return stage;},get bounds(){return active()?draftBounds:bounds;},get plan(){return currentPlan();},get floors(){return currentPlan()?.floors||0;},get currentFloor(){return currentFloor;},get buildY(){return draftPlan?draftPlan.y+currentFloor*STOREY_HEIGHT:0;},get perimeterCost(){return sameBounds(plan?.bounds,draftBounds)?0:FOUNDATION_COST;},get nextFloorCost(){return nextFloorCost(currentPlan()?.floors||1);},get records(){return records;},get allRecords(){return[...records,...(quickBase?.records||[])];},get draft(){return draft;},get credits(){return money();},get committedCredits(){return credits;},get camera(){return showcase?.camera||ui?.camera;},get catalog(){return BASE_PARTS;}};
  if(document&&canvas)ui=createBaseBuilderUI(T,{system:api,document,canvas,layout,adapter:{...adapter,scene}});
  api.handleKey=event=>{if(showcase){event.preventDefault();if(event.code==='Escape')closeShowcase();return;}ui?.handleKey(event);};api.handleKeyUp=event=>ui?.handleKeyUp(event);api.releaseInput=()=>ui?.releaseInput();return api;
}
