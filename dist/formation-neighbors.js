// Exact broad phase for formation repulsion and ordered separation. Positions
// stay live as each teammate moves; large Titans are always considered.
export function createFormationNeighbors({cellSize=48}={}){
  const columns=new Map(),locations=[],large=[],scratch=[];
  let entries=[],maxNormalRadius=0;
  const stats={queries:0,candidates:0,requeries:0};
  function cellFor(position){const x=Math.floor(position.x/cellSize),z=Math.floor(position.z/cellSize);let column=columns.get(x);if(!column){column=new Map();columns.set(x,column);}let cell=column.get(z);if(!cell){cell=[];column.set(z,cell);}return cell;}
  function rebuild(values){
    entries=values;maxNormalRadius=0;large.length=0;locations.length=entries.length;
    for(const column of columns.values())for(const cell of column.values())cell.length=0;
    for(let i=0;i<entries.length;i++){const entry=entries[i];entry.order=i;if(entry.titan){large.push(entry);locations[i]=null;}else{maxNormalRadius=Math.max(maxNormalRadius,entry.radius);const cell=cellFor(entry.root.position);cell.push(entry);locations[i]=cell;}}
  }
  function move(entry){
    if(entry.titan)return;const previous=locations[entry.order],next=cellFor(entry.root.position);if(previous===next)return;
    if(previous){const at=previous.indexOf(entry);if(at>=0)previous.splice(at,1);}next.push(entry);locations[entry.order]=next;
  }
  function near(entry,padding=0,after=-1){
    stats.queries++;scratch.length=0;
    const p=entry.root.position,radius=entry.titan?entry.radius+maxNormalRadius+4+padding:16+padding;
    for(let x=Math.floor((p.x-radius)/cellSize);x<=Math.floor((p.x+radius)/cellSize);x++){const column=columns.get(x);if(!column)continue;for(let z=Math.floor((p.z-radius)/cellSize);z<=Math.floor((p.z+radius)/cellSize);z++){const cell=column.get(z);if(cell)for(const other of cell)if(other!==entry&&other.order>after)scratch.push(other);}}
    for(const other of large)if(other!==entry&&other.order>after)scratch.push(other);
    scratch.sort((a,b)=>a.order-b.order);stats.candidates+=scratch.length;return scratch;
  }
  function separate(entry,visit){
    let after=-1;
    for(;;){let shifted=false;const candidates=near(entry,0,after);
      for(const other of candidates){after=other.order;const p=entry.root.position,x=p.x,z=p.z;visit(other);
        // A push can expose a later neighbor in a different cell. Re-query it
        // in original roster order, without revisiting already checked peers.
        if(p.x!==x||p.z!==z){move(entry);shifted=true;stats.requeries++;break;}
      }
      if(!shifted)return;
    }
  }
  return{rebuild,move,near,separate,stats};
}
