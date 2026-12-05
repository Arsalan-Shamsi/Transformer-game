// Preparation is spread across animation frames; simulation starts only when ready.
export function createStartupWarmup({jobs,now=()=>performance.now(),minimumMs=12000,settleMs=2000,budgetMs=4,maxJobsPerFrame=1,onProgress=()=>{},onReady=()=>{},onError=()=>{}}){
  const started=now();let completed=0,pending=false,ready=false,error=null,finishedAt=null;
  function report(label){
    const work=jobs.length?completed/jobs.length:1;
    const settling=finishedAt===null?0:Math.min(1,(now()-finishedAt)/Math.max(1,settleMs));
    const elapsed=Math.min(1,(now()-started)/Math.max(1,minimumMs));
    onProgress({completed,total:jobs.length,progress:ready?1:Math.min(.99,work*.9+Math.min(settling,elapsed)*.1),label});
  }
  function fail(reason){pending=false;error=reason;onError(reason);}
  function step(){
    if(ready||error||pending)return;
    const frameStart=now();let count=0;
    while(completed<jobs.length&&count<maxJobsPerFrame&&(count===0||now()-frameStart<budgetMs)){
      const job=jobs[completed];report(job.label);let result;
      try{result=job.run();}catch(reason){fail(reason);return;}
      if(result&&typeof result.then==='function'){
        pending=true;Promise.resolve(result).then(()=>{pending=false;completed++;report(job.label);},fail);return;
      }
      completed++;count++;
    }
    if(completed===jobs.length&&finishedAt===null)finishedAt=now();
    if(finishedAt!==null&&now()-started>=minimumMs&&now()-finishedAt>=settleMs){ready=true;report('Ready to play');onReady();return;}
    report(completed<jobs.length?jobs[completed].label:'Letting world graphics settle…');
  }
  report('Preparing both factions…');
  return{step,get ready(){return ready;},get pending(){return pending;},get error(){return error;},get completed(){return completed;},get total(){return jobs.length;}};
}

// Upload shared character geometry offscreen without changing any live actor.
export function createGpuWarmup(T,{renderer,scene,camera}){
  const supported=!!(renderer.setRenderTarget&&renderer.getRenderTarget),target=supported?new T.WebGLRenderTarget(32,32):null;
  const warmCamera=new T.PerspectiveCamera(45,1,.1,100);warmCamera.position.set(0,25000,0);warmCamera.lookAt(0,25001,0);
  const worldCamera=camera.clone();worldCamera.aspect=1;worldCamera.updateProjectionMatrix();
  let disposed=false;
  function draw(view,shadows=false){if(!supported)return;const previous=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate;try{renderer.shadowMap.autoUpdate=shadows?auto:false;renderer.setRenderTarget(target);renderer.render(scene,view);}finally{renderer.setRenderTarget(previous);renderer.shadowMap.autoUpdate=auto;}}
  function compile(root){if(renderer.compileAsync)return renderer.compileAsync(root,camera,scene);renderer.compile?.(root,camera,scene);}
  function actor(model,lod){
    if(disposed)return;
    const holder=new T.Group();holder.name='Temporary launch preparation';
    model.traverse(object=>{if(!(object.isMesh||object.isLine||object.isPoints)||object.userData.lodProxy)return;const copy=object.clone(false);copy.visible=true;copy.frustumCulled=false;copy.castShadow=false;holder.add(copy);});
    if(lod)for(const geometry of lod.cache.values()){const mesh=new T.Mesh(geometry,lod.proxy.material);mesh.frustumCulled=false;holder.add(mesh);}
    const upload=()=>{if(!supported)return;scene.add(holder);try{draw(warmCamera);}finally{scene.remove(holder);}};
    const result=compile(holder);if(result?.then)return result.then(upload);upload();
  }
  return{supported,actor,view(position,lookAt){if(disposed)return;worldCamera.position.copy(position);worldCamera.lookAt(lookAt);draw(worldCamera);},world(){const result=compile(scene);if(result?.then)return result.then(()=>draw(camera,true));draw(camera,true);},finish(){if(disposed)return;disposed=true;target?.dispose();}};
}
