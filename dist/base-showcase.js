import {STOREY_HEIGHT} from './base-shell.js';

export function createBaseShowcase(T,{plan,layout,document,canvas,player,now,restore,cost=0}){
  const camera=new T.PerspectiveCamera(55,1,.2,10000),started=now(),b=plan.bounds,center=new T.Vector3((b.minX+b.maxX)/2,plan.y+plan.floors*STOREY_HEIGHT*.45,(b.minZ+b.maxZ)/2),duration=5000;
  const $=id=>document?.getElementById(id),panel=$('base-location-preview'),side=b.maxX-b.minX;
  let closed=false;
  function fit(){
    const r=canvas?.getBoundingClientRect?.()||{width:1280,height:800};camera.aspect=Math.max(1,r.width)/Math.max(1,r.height);camera.updateProjectionMatrix();
    const area=r.height<550?{left:r.width*.32,right:r.width*.72,top:35,bottom:r.height-35}:r.width<=680?{left:24,right:r.width-24,top:196,bottom:r.height-228}:{left:Math.min(400,r.width*.32),right:r.width-36,top:130,bottom:r.height-290},ndcX=(area.left+area.right)/r.width-1,ndcY=1-(area.top+area.bottom)/r.height;
    const corners=[];for(const x of [b.minX,b.maxX])for(const z of [b.minZ,b.maxZ])for(const y of [plan.y,plan.y+plan.floors*STOREY_HEIGHT])corners.push(new T.Vector3(x,y,z));
    let distance=Math.max(side,plan.floors*STOREY_HEIGHT)*1.7;
    for(let i=0;i<40;i++){camera.position.copy(center).addScaledVector(new T.Vector3(.8,1.4,1).normalize(),distance);camera.lookAt(center);const half=distance*Math.tan(T.MathUtils.degToRad(camera.fov)/2),right=new T.Vector3(1,0,0).applyQuaternion(camera.quaternion),up=new T.Vector3(0,1,0).applyQuaternion(camera.quaternion);camera.position.addScaledVector(right,-ndcX*half*camera.aspect).addScaledVector(up,-ndcY*half);camera.updateMatrixWorld(true);if(corners.every(p=>{const v=p.clone().project(camera),x=(v.x+1)*r.width/2,y=(1-v.y)*r.height/2;return x>=area.left&&x<=area.right&&y>=area.top&&y<=area.bottom&&v.z>-1&&v.z<1;}))break;distance*=1.1;}
  }
  function map(){
    const svg=$('base-preview-map');if(!svg)return;
    const project=p=>({x:12+(p.x-layout.bounds.minX)/(layout.bounds.maxX-layout.bounds.minX)*276,y:12+(p.z-layout.bounds.minZ)/(layout.bounds.maxZ-layout.bounds.minZ)*156}),base=project(center),you=project(player);
    const path=points=>points.map((p,i)=>{const q=project(p);return(i?'L':'M')+q.x.toFixed(1)+','+q.y.toFixed(1);}).join(' ');
    let roads=(layout.routes||[]).map(r=>'<path d="'+path(r.samples)+'"/>').join('');
    const c=layout.city;if(c){for(const x of c.xs)roads+='<path d="'+path([{x,z:c.zs[0]},{x,z:c.zs.at(-1)}])+'"/>';for(const z of c.zs)roads+='<path d="'+path([{x:c.xs[0],z},{x:c.xs.at(-1),z}])+'"/>';}
    svg.innerHTML='<rect width="300" height="180" rx="10" fill="#183b39"/><text x="18" y="24" fill="#9caf8b" font-size="8">FOREST</text><text x="212" y="24" fill="#a8bfba" font-size="8">CITY</text><g fill="none" stroke="#65837b" stroke-width="1.2">'+roads+'</g><path d="'+path(plan.road.points)+'" fill="none" stroke="#e5d29d" stroke-width="2"/><circle cx="'+you.x+'" cy="'+you.y+'" r="3.5" fill="#edb778"/><circle cx="'+base.x+'" cy="'+base.y+'" r="6" fill="#a7f1d0" stroke="#143e40" stroke-width="2"/><text x="'+Math.min(255,base.x+9)+'" y="'+(base.y-7)+'" fill="#dfffe9" font-size="9">BASE</text><text x="18" y="169" fill="#edb778" font-size="8">● YOUR TRANSFORMER</text>';
  }
  if(panel){panel.hidden=false;document.body.dataset.basePreview='true';$('base-preview-title').textContent=plan.floors+' FLOORS · SOLID METAL ROOF';$('base-preview-location').textContent=(layout.regionAt?.(center.x,center.z)||'WORLD').replaceAll('_',' ');$('base-preview-coordinates').textContent='X '+Math.round(center.x)+' · Z '+Math.round(center.z);$('base-preview-cost').textContent=cost?cost.toLocaleString()+' EC · construction complete':'Saved base · no additional credits';map();}
  fit();
  function close(){if(closed)return;closed=true;if(panel){panel.hidden=true;document.body.dataset.basePreview='false';}restore();}
  function update(){const remaining=Math.max(0,duration-(now()-started));if(panel)$('base-preview-countdown').textContent='Returning to your Transformer in '+Math.ceil(remaining/1000)+'s';if(remaining<=0)close();else fit();}
  update();return{camera,update,close,get closed(){return closed;},duration};
}
