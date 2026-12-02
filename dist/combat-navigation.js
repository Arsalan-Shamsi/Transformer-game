// Bounded local navigation. Roads and base stairs remain the long-distance routes.
export function createCombatNavigation(T,{world,layout,blocked=()=>false}){
  const cache=new Map();
  let searches=0;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  function boxesNear(start,goal,padding){
    const middle=start.clone().lerp(goal,.5),range=distance(start,goal)/2+22;
    return [...world.obstacles.nearby(middle.x,middle.z,range)]
      .filter(o=>start.y<layout.height(o.x,o.z)+(o.height||7)+1)
      .sort((a,b)=>Math.hypot(a.x-middle.x,a.z-middle.z)-Math.hypot(b.x-middle.x,b.z-middle.z))
      .slice(0,16).map(o=>({minX:o.x-(o.hx??o.radius??1)-padding,maxX:o.x+(o.hx??o.radius??1)+padding,minZ:o.z-(o.hz??o.radius??1)-padding,maxZ:o.z+(o.hz??o.radius??1)+padding}));
  }
  const inside=(p,b)=>p.x>b.minX&&p.x<b.maxX&&p.z>b.minZ&&p.z<b.maxZ;
  function intersects(a,b,box){
    let lo=0,hi=1;
    for(const [axis,min,max]of [['x','minX','maxX'],['z','minZ','maxZ']]){
      const d=b[axis]-a[axis];
      if(Math.abs(d)<1e-8){if(a[axis]<=box[min]||a[axis]>=box[max])return false;continue;}
      let u=(box[min]-a[axis])/d,v=(box[max]-a[axis])/d;
      if(u>v)[u,v]=[v,u];lo=Math.max(lo,u);hi=Math.min(hi,v);
      if(lo>=hi)return false;
    }
    return hi>1e-5&&lo<1-1e-5;
  }
  function clear(a,b,boxes){
    if(boxes.some(box=>intersects(a,b,box)))return false;
    const from=a.clone().add(new T.Vector3(0,2,0)),to=b.clone().add(new T.Vector3(0,2,0));
    if(blocked(from,to))return false;
    const steps=Math.max(1,Math.ceil(distance(a,b)/8));
    for(let i=1;i<steps;i++){
      const p=a.clone().lerp(b,i/steps);if(layout.isWater?.(p.x,p.z))return false;const height=layout.height(p.x,p.z),ring=Math.hypot(p.x,p.z);
      if(ring>420&&ring<740&&Math.abs(p.z)>42&&p.y<250)return false;
      if(Math.abs(height-p.y)>9&&a.y<layout.height(a.x,a.z)+5)return false;
    }
    return true;
  }
  function path(start,goal,padding=2){
    searches++;
    const boxes=boxesNear(start,goal,padding);
    if(clear(start,goal,boxes))return[goal.clone()];
    const nodes=[start.clone(),goal.clone()];
    for(const b of boxes)for(const [x,z]of [[b.minX-.4,b.minZ-.4],[b.minX-.4,b.maxZ+.4],[b.maxX+.4,b.minZ-.4],[b.maxX+.4,b.maxZ+.4]]){
      const p=new T.Vector3(x,layout.height(x,z),z);
      if(!boxes.some(o=>inside(p,o))&&distance(start,p)<145)nodes.push(p);
    }
    const open=new Set([0]),closed=new Set(),cost=new Map([[0,0]]),previous=new Map(),edges=new Map();
    while(open.size&&closed.size<66){
      let current=-1,best=Infinity;
      for(const n of open){const score=cost.get(n)+distance(nodes[n],goal);if(score<best){best=score;current=n;}}
      if(current===1){
        const result=[];for(let n=1;n!==0;n=previous.get(n))result.unshift(nodes[n]);return result;
      }
      open.delete(current);closed.add(current);
      for(let next=1;next<nodes.length;next++){
        if(next===current||closed.has(next))continue;
        const edge=[Math.min(current,next),Math.max(current,next)].join(':');
        if(!edges.has(edge))edges.set(edge,clear(nodes[current],nodes[next],boxes));
        if(!edges.get(edge))continue;
        const score=cost.get(current)+distance(nodes[current],nodes[next]);
        if(score<(cost.get(next)??Infinity)){cost.set(next,score);previous.set(next,current);open.add(next);}
      }
    }
    // A failed route stops at the nearest reachable corner, never through the obstacle.
    const alternatives=nodes.slice(2).filter(p=>clear(start,p,boxes)).sort((a,b)=>distance(a,goal)-distance(b,goal));
    return alternatives.length?[alternatives[0]]:[start.clone()];
  }
  function guide(id,start,goal,time,padding=2){
    let route=cache.get(id);
    if(!route||route.goal.distanceTo(goal)>8||time>=route.expires||start.distanceTo(route.sample)>80){
      route={goal:goal.clone(),points:path(start,goal,padding),index:0,expires:time+1.4,sample:start.clone()};cache.set(id,route);
    }
    while(route.index<route.points.length-1&&distance(start,route.points[route.index])<2.5)route.index++;
    return route.points[route.index]?.clone()||start.clone();
  }
  return{path,guide,clear:()=>cache.clear(),get searches(){return searches;}};
}
