// A pickup has exactly one owner. No squad member can spend another member's supply.
export function createEnergonInventory({vitals,resources,adapter,bagFor,onDrink=()=>{}}){
  const radius=3.2,refining=new Map(),completed=new Map(),shares=new Map(),lastShare=new Map();let pickupTimer=0;
  function nearbyActors(){return[...new Map([...adapter.actors(),...(adapter.extraPickupActors?.()||[])].map(a=>[a.id,a])).values()].map(a=>({...a,root:a.root||adapter.rootFor(a.id)})).filter(a=>a.root&&a.root.visible!==false&&vitals.get(a.id)?.health>0);}
  function collectNearby(){
    const actors=nearbyActors();
    for(const node of resources.nodes){
      if(!node.available||node.collectible===false||!['pieces','cubes'].includes(node.type))continue;
      let owner=null,best=radius*radius,bestShare=Infinity;
      for(const a of actors){const p=a.root.position,dy=Math.abs(p.y-node.position.y);if(dy>4)continue;const d=(p.x-node.position.x)**2+(p.z-node.position.z)**2;if(d>radius*radius)continue;
        const count=node.source==='refinery'?(shares.get(node.refineryKey+'|'+a.id)||0):0;
        if(node.source==='refinery'&&resources.time-(lastShare.get(a.id)??-Infinity)<1.5)continue;
        if(count<bestShare||count===bestShare&&(d<best-1e-8||Math.abs(d-best)<1e-8&&(!owner||a.id<owner.id))){owner=a;best=d;bestShare=count;}
      }
      if(owner&&resources.collect(node)){node.collectedBy=owner.id;bagFor(owner.id)[node.type]++;if(node.source==='refinery'){shares.set(node.refineryKey+'|'+owner.id,bestShare+1);lastShare.set(owner.id,resources.time);}}
    }
  }
  function drink(id){const v=vitals.get(id),bag=bagFor(id);if(!v||v.energy>=v.maxEnergy-.001||bag.cubes<1)return false;bag.cubes--;vitals.restore(id,.25);onDrink(id);return true;}
  function canRefine(id){const actor=adapter.rootFor(id),omega=adapter.rootFor('omega');return!!actor&&!!omega&&adapter.ready('omega')&&adapter.form('omega')===1&&!vitals.isExhausted('omega')&&actor.position.distanceTo(omega.position)<28;}
  function startRefine(id){if(refining.has(id)||bagFor(id).pieces<1||!canRefine(id))return false;bagFor(id).pieces--;refining.set(id,{remaining:3.5});return true;}
  function cancelRefining(){for(const id of refining.keys())bagFor(id).pieces++;refining.clear();}
  function update(dt){
    pickupTimer+=dt;if(pickupTimer>=.1){pickupTimer=0;collectNearby();}
    const omega=adapter.rootFor('omega');resources.updateRefinery(omega,!!omega&&adapter.ready('omega')&&adapter.form('omega')===1);
    for(const [id,task]of refining){if(!canRefine(id)){bagFor(id).pieces++;refining.delete(id);continue;}task.remaining-=dt;if(task.remaining<=0){resources.emitCube(omega,id);completed.set(id,(completed.get(id)||0)+1);refining.delete(id);}}
    for(const a of nearbyActors()){
      if(a.id===adapter.current())continue;
      const v=vitals.get(a.id);if(!v)continue;
      if(v.energy/v.maxEnergy<=.35)drink(a.id);
    }
  }
  return{radius,refining,completed,collectNearby,drink,canRefine,startRefine,cancelRefining,update};
}
