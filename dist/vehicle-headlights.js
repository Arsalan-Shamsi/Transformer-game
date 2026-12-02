const roadKinds=new Set(['car','coupe','wedge','formula','jeep','buggy','van','truck','firetruck','crane','tow','dump','motorcycle']);
const legacyKinds={optimus:'truck',ironhide:'van',wheeljack:'car',ratchet:'van',bumblebee:'car',jazz:'coupe',sideswipe:'wedge',mirage:'formula',bluestreak:'coupe',sunstreaker:'wedge',brawn:'jeep',scrapper:'crane',hook:'crane',bonecrusher:'crane',longhaul:'dump',scavenger:'crane',mixmaster:'truck'};
export function vehicleLightModes(def){if(def.titan)return[];return def.alts?def.alts.filter(a=>roadKinds.has(a.kind)).map(a=>({mode:a.mode,kind:a.kind})):legacyKinds[def.id]?[{mode:1,kind:legacyKinds[def.id]}]:[];}
export function headlightMounts(id,kind){
  let xs=[-.8,.8],y=.86,z=2.24,width=.32,height=.18;
  if(kind==='motorcycle'){xs=[0];y=1.7;z=1.8;width=.34;height=.28;}
  if(kind==='formula'){xs=[-1.13,1.13];y=.5;z=3.1;width=.26;height=.14;}
  if(id==='optimus'){xs=[-.91,.91];y=1.13;z=2.3;}
  if(id==='ironhide'||id==='ratchet'){xs=[-.86,.86];y=1.1;z=2.3;}
  if(id==='wheeljack'||id==='bumblebee'){xs=[-.78,.78];y=.69;z=2.09;}
  if(['jazz','sideswipe','sunstreaker'].includes(id)){xs=[-.77,.77];y=.61;z=2.31;width=.45;}
  if(id==='bluestreak'){xs=[-.95,-.7,.7,.95];y=.62;z=2.31;width=.18;height=.18;}
  if(id==='brawn'){xs=[-.7,.7];y=1.09;z=2.25;width=.3;height=.3;}
  if(['scrapper','hook','bonecrusher','longhaul','scavenger','mixmaster'].includes(id)){xs=[-1.02,1.02];y=1.07;z=2.26;}
  return xs.map(x=>({x,y,z,width,height}));
}

export function createVehicleHeadlights(T,{scene,definitions,models,getForm,isReady=()=>true,darkAt=()=>0,maxLitVehicles=3}){
  const root=new T.Group();root.name='Transformer vehicle headlights';scene.add(root);
  const entries=new Map(),lensGeometry=new T.PlaneGeometry(1,1),beamGeometry=new T.ConeGeometry(1,1,16,1,true),lensMaterial=new T.MeshBasicMaterial({color:'#fff4d1',toneMapped:false,side:T.DoubleSide}),beamMaterial=new T.MeshBasicMaterial({color:'#c8e2ef',transparent:true,opacity:.065,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false});
  const position=new T.Vector3(),direction=new T.Vector3(),scale=new T.Vector3(),quaternion=new T.Quaternion();
  for(const def of definitions){
    const modes=vehicleLightModes(def),model=models[def.id];if(!model||!modes.length)continue;
    const group=new T.Group();group.name=def.name+' headlights';group.visible=false;group.matrixAutoUpdate=false;root.add(group);
    const variants=new Map();
    for(const {mode,kind}of modes){const variant=new T.Group();variant.visible=false;const lamps=headlightMounts(def.id,kind).map(mount=>{const lens=new T.Mesh(lensGeometry,lensMaterial);lens.name=def.name+' headlamp';lens.position.set(mount.x,mount.y,mount.z);lens.scale.set(mount.width,mount.height,1);variant.add(lens);const beam=new T.Mesh(beamGeometry,beamMaterial);beam.name=def.name+' headlight beam';beam.rotation.x=-Math.PI/2;beam.position.set(mount.x,mount.y-.8,mount.z+13);beam.scale.set(4,26,4);beam.visible=false;beam.renderOrder=2;variant.add(beam);return{mount,lens,beam};});group.add(variant);variants.set(mode,{group:variant,lamps});}
    entries.set(def.id,{id:def.id,model,group,variants,active:false,darkness:0});
  }
  // Every car has visible lamps; nearby cars share six unshadowed road lights.
  const pool=Array.from({length:maxLitVehicles*2},()=>{const light=new T.SpotLight('#fff0cc',0,65,.29,.68,1.65);light.castShadow=false;light.name='Pooled vehicle headlight';root.add(light,light.target);return light;});
  function isVisible(model){for(let p=model;p;p=p.parent)if(!p.visible)return false;return true;}
  function update({playerId,camera,night=0,actors=[]}){
    const candidates=[];for(const entry of entries.values()){entry.group.visible=false;entry.active=false;for(const v of entry.variants.values())v.group.visible=false;}
    for(const actor of actors){const entry=entries.get(actor.id);if(!entry||!isReady(actor.id)||!isVisible(entry.model))continue;const variant=entry.variants.get(getForm(actor.id));if(!variant)continue;
      entry.model.updateWorldMatrix(true,false);entry.model.matrixWorld.decompose(position,quaternion,scale);const distance=position.distanceTo(camera.position);if(distance>950)continue;
      entry.group.matrix.copy(entry.model.matrixWorld);entry.group.matrixWorldNeedsUpdate=true;entry.group.visible=true;entry.active=true;variant.group.visible=true;entry.darkness=Math.max(T.MathUtils.clamp(night,0,1),darkAt(position,actor.id));
      for(const lamp of variant.lamps)lamp.beam.visible=entry.darkness>.08&&distance<115;
      entry.group.userData.on=true;entry.group.userData.darkness=entry.darkness;
      if(entry.darkness>.08)candidates.push({entry,variant,distance:actor.id===playerId?-1:distance,scale:scale.x});
    }
    candidates.sort((a,b)=>a.distance-b.distance);let index=0;
    for(const candidate of candidates.slice(0,maxLitVehicles)){
      const {entry,variant}=candidate;entry.model.matrixWorld.decompose(position,quaternion,scale);direction.set(0,-.085,1).applyQuaternion(quaternion).normalize();
      const lamps=variant.lamps.length>2?[variant.lamps[0],variant.lamps.at(-1)]:variant.lamps;
      for(const lamp of lamps){const light=pool[index++];if(!light)break;light.position.set(lamp.mount.x,lamp.mount.y,lamp.mount.z+.04).applyMatrix4(entry.model.matrixWorld);light.target.position.copy(light.position).addScaledVector(direction,48*Math.abs(scale.x));light.intensity=950*entry.darkness*scale.x*scale.x;light.distance=65*Math.abs(scale.x);light.userData.actor=entry.id;light.target.updateMatrixWorld(true);}
    }
    while(index<pool.length){pool[index].intensity=0;pool[index].userData.actor=null;index++;}
  }
  return{root,entries,pool,update,isOn:id=>!!entries.get(id)?.active,isIlluminating:id=>entries.get(id)?.darkness>.08&&!!entries.get(id)?.active};
}
