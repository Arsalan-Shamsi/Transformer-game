// A local grid steers ground companions through openings in the player's walls.
export function createBaseNavigation(T,{getBounds,getBoxes}){
  const cell=4;let revision=0,grid=null;
  function rebuild(){revision++;grid=null;}
  function inside(p,g){return p.x>=g.x&&p.z>=g.z&&p.x<g.x+g.w*cell&&p.z<g.z+g.h*cell;}
  function ensure(){if(grid)return grid;const b=getBounds(),x=b.minX-64,z=b.minZ-64,w=Math.ceil((b.maxX-b.minX+128)/cell),h=Math.ceil((b.maxZ-b.minZ+128)/cell),blocked=new Uint8Array(w*h),boxes=getBoxes();for(let iz=0;iz<h;iz++)for(let ix=0;ix<w;ix++){const px=x+(ix+.5)*cell,pz=z+(iz+.5)*cell;if(boxes.some(b=>Math.abs(px-b.x)<b.hx+1.6&&Math.abs(pz-b.z)<b.hz+1.6))blocked[iz*w+ix]=1;}return grid={x,z,w,h,blocked};}
  function index(p,g){return Math.max(0,Math.min(g.h-1,Math.floor((p.z-g.z)/cell)))*g.w+Math.max(0,Math.min(g.w-1,Math.floor((p.x-g.x)/cell)));}
  function free(i,g){if(!g.blocked[i])return i;const x=i%g.w,z=Math.floor(i/g.w);for(let r=1;r<10;r++)for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){const nx=x+dx,nz=z+dz;if(nx>=0&&nz>=0&&nx<g.w&&nz<g.h&&!g.blocked[nz*g.w+nx])return nz*g.w+nx;}return -1;}
  function blockedLine(a,b){const boxes=getBoxes();for(const o of boxes){let lo=0,hi=1;for(const [p,d,min,max]of [[a.x,b.x-a.x,o.x-o.hx-1.6,o.x+o.hx+1.6],[a.z,b.z-a.z,o.z-o.hz-1.6,o.z+o.hz+1.6]]){if(Math.abs(d)<1e-9){if(p<min||p>max){lo=2;break;}}else{let u=(min-p)/d,v=(max-p)/d;if(u>v)[u,v]=[v,u];lo=Math.max(lo,u);hi=Math.min(hi,v);}}if(lo<=hi&&hi>=0&&lo<=1)return true;}return false;}
  function path(from,to){const g=ensure();if(!inside(from,g))return[to.clone()];const start=free(index(from,g),g),end=free(index(to,g),g);if(start<0||end<0)return[];const dist=new Float64Array(g.w*g.h).fill(Infinity),prev=new Int32Array(g.w*g.h).fill(-1),closed=new Uint8Array(g.w*g.h),heap=[];
    const score=id=>dist[id]+Math.hypot(id%g.w-end%g.w,Math.floor(id/g.w)-Math.floor(end/g.w));
    function push(id){const v={id,s:score(id)};let i=heap.length;heap.push(v);while(i){const p=(i-1)>>1;if(heap[p].s<=v.s)break;heap[i]=heap[p];i=p;}heap[i]=v;}
    function pop(){const first=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let c=i*2+1;if(c+1<heap.length&&heap[c+1].s<heap[c].s)c++;if(last.s<=heap[c].s)break;heap[i]=heap[c];i=c;}heap[i]=last;}return first.id;}
    dist[start]=0;push(start);while(heap.length){const id=pop();if(closed[id])continue;closed[id]=1;if(id===end)break;const x=id%g.w,z=Math.floor(id/g.w);for(const [dx,dz]of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]]){const nx=x+dx,nz=z+dz,n=nz*g.w+nx;if(nx<0||nz<0||nx>=g.w||nz>=g.h||g.blocked[n]||closed[n])continue;if(dx&&dz&&(g.blocked[z*g.w+nx]||g.blocked[nz*g.w+x]))continue;const next=dist[id]+Math.hypot(dx,dz);if(next<dist[n]){dist[n]=next;prev[n]=id;push(n);}}}
    if(!closed[end])return[];const result=[];for(let id=end;id!==-1;id=prev[id])result.push(new T.Vector3(g.x+(id%g.w+.5)*cell,0,g.z+(Math.floor(id/g.w)+.5)*cell));result.reverse();if(!blockedLine(result.at(-1),to))result.push(to.clone());return result;
  }
  function guide(state,goal){const g=ensure(),p=state.root.position;if(!inside(p,g)||!blockedLine(p,goal)&&!state.basePath)return goal;
    if(!state.basePath||state.baseRevision!==revision||state.baseGoal.distanceTo(goal)>8){state.basePath=path(p,goal);state.baseIndex=0;state.baseGoal=goal.clone();state.baseRevision=revision;}
    const route=state.basePath;if(!route.length)return p.clone();while(state.baseIndex<route.length-1&&Math.hypot(p.x-route[state.baseIndex].x,p.z-route[state.baseIndex].z)<3&&!blockedLine(p,route[state.baseIndex+1]))state.baseIndex++;const target=route[state.baseIndex];if(state.baseIndex===route.length-1&&Math.hypot(p.x-target.x,p.z-target.z)<3&&!blockedLine(p,goal))state.basePath=null;return target;
  }
  return{rebuild,path,guide,blockedLine};
}
