export function createRoadConvoy(T,layout){
  const nodes=[],edges=[],byKey=new Map(),grid=new Map(),cell=70;
  function node(p){const key=Math.round(p.x*10)+','+Math.round(p.z*10);if(byKey.has(key))return byKey.get(key);const id=nodes.length;nodes.push({id,p:p.clone(),links:[]});byKey.set(key,id);return id;}
  function edge(a,b){if(a===b)return;const length=nodes[a].p.distanceTo(nodes[b].p),id=edges.length,e={a,b,length};edges.push(e);nodes[a].links.push({id:b,length});nodes[b].links.push({id:a,length});for(let x=Math.floor(Math.min(nodes[a].p.x,nodes[b].p.x)/cell);x<=Math.floor(Math.max(nodes[a].p.x,nodes[b].p.x)/cell);x++)for(let z=Math.floor(Math.min(nodes[a].p.z,nodes[b].p.z)/cell);z<=Math.floor(Math.max(nodes[a].p.z,nodes[b].p.z)/cell);z++){const k=x+','+z;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(id);}}
  for(const route of layout.routes){let previous;for(const p of route.samples){const id=node(p);if(previous!==undefined)edge(previous,id);previous=id;}}
  const cityNodes=new Map();for(const x of layout.city.xs)for(const z of layout.city.zs)cityNodes.set(x+','+z,node(new T.Vector3(x,0,z)));
  function street(a,b){const start=nodes[a].p,end=nodes[b].p,n=Math.ceil(start.distanceTo(end)/14);let previous=a;for(let i=1;i<=n;i++){const id=i===n?b:node(start.clone().lerp(end,i/n));edge(previous,id);previous=id;}}
  for(let i=0;i<layout.city.xs.length;i++)for(let j=0;j<layout.city.zs.length;j++){const x=layout.city.xs[i],z=layout.city.zs[j],id=cityNodes.get(x+','+z);if(i+1<layout.city.xs.length)street(id,cityNodes.get(layout.city.xs[i+1]+','+z));if(j+1<layout.city.zs.length)street(id,cityNodes.get(x+','+layout.city.zs[j+1]));}
  // Join curve endpoints to the shared intersections without cutting a block.
  for(const [p,id]of [[layout.routes[0].samples.at(-1),cityNodes.get('940,0')],[layout.routes[1].samples.at(-1),node(layout.routes[2].samples[0])]]){const a=node(p);edge(a,id);}
  // Connect new route endpoints to nearby roads even when spaced samples miss a control point.
  for(const route of layout.routes){
    const own=new Set(route.samples.map(p=>node(p)));
    for(const endpoint of [route.samples[0],route.samples.at(-1)]){
      const a=node(endpoint);let closest=null,best=35;
      for(let b=0;b<nodes.length;b++){if(own.has(b))continue;const d=endpoint.distanceTo(nodes[b].p);if(d<best){closest=b;best=d;}}
      if(closest!==null)edge(a,closest);
    }
  }
  function nearest(position){
    const candidates=new Set(),cx=Math.floor(position.x/cell),cz=Math.floor(position.z/cell);
    for(let r=0;r<=5;r++){for(let x=cx-r;x<=cx+r;x++)for(let z=cz-r;z<=cz+r;z++)for(const id of grid.get(x+','+z)||[])candidates.add(id);if(candidates.size&&r>=1)break;}
    const selected=candidates.size?[...candidates]:edges.map((_,i)=>i);let best=null,distance=Infinity;
    for(const id of selected){const e=edges[id],a=nodes[e.a].p,b=nodes[e.b].p,dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((position.x-a.x)*dx+(position.z-a.z)*dz)/(dx*dx+dz*dz))),p=a.clone().lerp(b,t),d=Math.hypot(p.x-position.x,p.z-position.z);if(d<distance){distance=d;best={p,edge:e,t,node:t<.5?e.a:e.b,distance:d};}}
    return best;
  }
  class Heap{items=[];push(id,score){const value={id,score};let i=this.items.length;this.items.push(value);while(i){const p=(i-1)>>1;if(this.items[p].score<=score)break;this.items[i]=this.items[p];i=p;}this.items[i]=value;}pop(){const first=this.items[0],last=this.items.pop();if(this.items.length){let i=0;while(i*2+1<this.items.length){let c=i*2+1;if(c+1<this.items.length&&this.items[c+1].score<this.items[c].score)c++;if(this.items[c].score>=last.score)break;this.items[i]=this.items[c];i=c;}this.items[i]=last;}return first;}get length(){return this.items.length;}}
  function path(from,to){
    const a=nearest(from),b=nearest(to);if(!a||!b)return[];
    const distance=new Float64Array(nodes.length).fill(Infinity),previous=new Int32Array(nodes.length).fill(-1),open=new Heap();
    for(const id of [a.edge.a,a.edge.b]){distance[id]=a.p.distanceTo(nodes[id].p);open.push(id,distance[id]);}
    const end=b.node;while(open.length){const current=open.pop();if(current.score>distance[current.id]+1e-6)continue;if(current.id===end)break;for(const link of nodes[current.id].links){const d=current.score+link.length;if(d<distance[link.id]){distance[link.id]=d;previous[link.id]=current.id;open.push(link.id,d);}}}
    const ids=[];for(let id=end;id!==-1;id=previous[id])ids.push(id);ids.reverse();
    const result=[a.p,...ids.map(id=>nodes[id].p.clone()),b.p];return result.filter((p,i)=>i===0||p.distanceTo(result[i-1])>.05);
  }
  let trace=[],length=0,last=null;
  function append(p){if(last){const d=p.distanceTo(last);if(d<.2)return;length+=d;}trace.push({p:p.clone(),distance:length});last=p.clone();while(trace.length>2&&length-trace[1].distance>3300)trace.shift();}
  function reset(position,yaw=0){trace=[];length=0;last=null;const anchor=Math.sin(yaw)>=0?new T.Vector3(-2360,0,-310):new T.Vector3(2080,0,570);for(const p of path(anchor,position))append(p);}
  function record(position,yaw=0){const n=nearest(position);if(!last){reset(n.p,yaw);return n;}if(n.p.distanceTo(last)>30){for(const p of path(last,n.p).slice(1))append(p);}else if(n.p.distanceTo(last)>3)append(n.p);return n;}
  function target(back){const d=Math.max(trace[0]?.distance||0,length-back);for(let i=trace.length-1;i>0;i--)if(trace[i-1].distance<=d){const a=trace[i-1],b=trace[i],t=(d-a.distance)/Math.max(.001,b.distance-a.distance);return a.p.clone().lerp(b.p,t);}return trace[0]?.p.clone()||new T.Vector3();}
  function guide(state,goal,dt){
    state.roadTimer=(state.roadTimer||0)+dt;
    if(!state.roadPath||state.roadTimer>.45&&state.roadGoal.distanceTo(goal)>10){state.roadPath=path(state.root.position,goal);state.roadIndex=0;state.roadTimer=0;state.roadGoal=goal.clone();}
    const route=state.roadPath;if(!route.length)return goal;
    while(state.roadIndex<route.length-1&&state.root.position.clone().setY(0).distanceTo(route[state.roadIndex])<7.5)state.roadIndex++;
    const waypoint=route[state.roadIndex];
    // Once the road ends, complete the final off-road leg. Rebuilding the same
    // road path here stranded actors whose resource was more than 90 m away.
    if(state.roadIndex===route.length-1&&Math.hypot(state.root.position.x-waypoint.x,state.root.position.z-waypoint.z)<8)return goal;
    return waypoint;
  }
  return{nodes,edges,nearest,path,record,reset,target,guide,get trace(){return trace;}};
}
