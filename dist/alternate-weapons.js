import {alternateWeaponProfile} from './alternate-combat.js';

// Alternate weapons attach to the existing barrels, or to vehicle gun pods.
export function createAlternateWeapons(T,{definitions,models,partsFor,getForm,ready,rootFor,nativeMuzzle,heldWeaponFor,profileFor,lodFor}){
  const entries=new Map(),up=new T.Vector3(0,1,0),forward=new T.Vector3(0,0,1),right=new T.Vector3(1,0,0);
  const box=new T.BoxGeometry(1,1,1),barrel=new T.CylinderGeometry(.12,.14,1.25,12);barrel.rotateX(Math.PI/2);
  const metal=new T.MeshStandardMaterial({color:'#505965',metalness:.75,roughness:.34}),dark=new T.MeshStandardMaterial({color:'#161d26',metalness:.5,roughness:.45});
  let time=0;
  function addBox(parent,size,p,material=metal){const m=new T.Mesh(box,material);m.scale.fromArray(size);m.position.fromArray(p);m.castShadow=true;parent.add(m);return m;}
  function resolve(id,form=getForm(id)){const held=heldWeaponFor?.(id);return{entry:entries.get(held||id),form:held?getForm(held):form,holder:held?id:null};}
  function definitionProfile(id,form=getForm(id)){const r=resolve(id,form);return r.entry?alternateWeaponProfile(r.entry.def,r.form):null;}
  function restoreEntry(e){for(const [mesh,p]of e.saved){mesh.position.copy(p.position);mesh.quaternion.copy(p.quaternion);}e.saved.clear();}
  function save(e,mesh){if(!e.saved.has(mesh))e.saved.set(mesh,{position:mesh.position.clone(),quaternion:mesh.quaternion.clone()});}
  function modesFor(d){return [...new Set([1,2,3,4,5,6,7,8,...(d.alts||[]).map(a=>a.mode),d.base].filter(Number.isFinite))];}
  for(const d of definitions){
    const model=models[d.id],modes=new Map(),e={def:d,model,modes,saved:new Map(),target:null,aimUntil:0,until:0};entries.set(d.id,e);
    for(const form of modesFor(d)){
      const profile=alternateWeaponProfile(d,form);if(!profile)continue;
      const group=new T.Group();group.name=d.name+' · '+profile.name;group.userData.alternateWeapon=true;group.visible=false;model.add(group);
      const pieces=(partsFor(d.id)||[]).filter(p=>p.combat&&(p.combat.mode===form||p.combat.modes?.includes(form))),mounts=[];
      for(const p of pieces.filter(p=>p.combat.muzzle)){
        const source=new T.Object3D();source.name=d.name+' alternate muzzle';source.position.fromArray(p.combat.muzzle);p.mesh.add(source);
        mounts.push({source,axis:new T.Vector3(...(p.combat.axis||[0,1,0])),axisObject:p.mesh,piece:p});
      }
      if(!mounts.length&&d.id==='omega'&&nativeMuzzle?.(d.id)){
        const source=nativeMuzzle(d.id);mounts.push({source,axis:up.clone(),axisObject:source.parent,omega:true});
      }
      if(!mounts.length){
        for(let i=0;i<profile.count;i++){
          const swivel=new T.Group();group.add(swivel);const side=profile.count===1?0:i?1:-1;
          const pivot=profile.pivot||[0,1.7,0];swivel.position.set(pivot[0]+side*(profile.aircraft?1.65:.62),pivot[1],pivot[2]);
          addBox(swivel,[.15,.4,.3],[0,profile.aircraft?.2:-.2,.2]);addBox(swivel,[.28,.27,.75],[0,0,.25]);const tube=new T.Mesh(barrel,metal);tube.position.z=1.0;tube.castShadow=true;swivel.add(tube);addBox(swivel,[.19,.18,.055],[0,0,1.65],dark);
          const source=new T.Object3D();source.name=d.name+' mounted muzzle';source.position.z=1.7;swivel.add(source);mounts.push({source,axis:forward.clone(),axisObject:swivel,swivel,pivot:swivel.position.clone()});
        }
      }
      for(const m of mounts){const flash=new T.Mesh(new T.OctahedronGeometry(.22),new T.MeshBasicMaterial({color:d.faction==='autobot'?'#a9ecff':'#ffd2a0',transparent:true,opacity:.95,depthWrite:false}));flash.visible=false;flash.userData.muzzleFlash=true;m.source.add(flash);m.flash=flash;}
      modes.set(form,{profile,group,pieces,mounts});
    }
  }
  function canFire(id,form=getForm(id)){const r=resolve(id,form);return !!r.entry?.modes.has(r.form)&&ready(id)&&(!r.holder||ready(r.entry.def.id));}
  function pose(id,target=null){
    const r=resolve(id),e=r.entry,mode=e?.modes.get(r.form);if(!e||!mode||!canFire(id))return null;
    restoreEntry(e);const {profile}=mode,model=e.model;
    for(const value of e.modes.values())value.group.visible=false;mode.group.visible=true;
    // Aiming needs the model matrix; render and muzzle queries update their
    // own descendants. Do not traverse every folded panel and finger here.
    model.updateWorldMatrix(true,false);
    if((r.holder||profile.kind==='gun')&&target){
      save(e,model);const p=model.parent.worldToLocal(target.clone()),direction=p.sub(model.position).normalize();model.quaternion.setFromUnitVectors(forward,direction);model.updateWorldMatrix(false,true);
    }
    const pivot=new T.Vector3(...(profile.pivot||[0,1.65,0])),localTarget=target?model.worldToLocal(target.clone()):null;
    const direction=localTarget?localTarget.sub(pivot).normalize():forward.clone();
    let yaw=Math.atan2(direction.x,direction.z),pitch=Math.atan2(direction.y,Math.hypot(direction.x,direction.z));
    if(profile.aircraft)yaw=T.MathUtils.clamp(yaw,-.26,.26);
    if(profile.fixed&&!profile.aircraft){yaw=0;pitch=0;}
    const limits=profile.pitch||(profile.aircraft?[-.65,.45]:[-.12,.5]);pitch=T.MathUtils.clamp(pitch,limits[0],limits[1]);
    const turn=new T.Quaternion().setFromAxisAngle(up,yaw),rotation=turn.clone().multiply(new T.Quaternion().setFromAxisAngle(right,-pitch));
    const recoil=e.until>time?Math.sin((.22-(e.until-time))/.22*Math.PI):0,back=forward.clone().applyQuaternion(rotation).multiplyScalar(-.16*recoil);
    for(const p of mode.pieces){
      save(e,p.mesh);const at=new T.Vector3(...(p.combat.pivot||profile.pivot||[0,1.65,0])),q=p.combat.role==='turret'?turn:rotation;
      if(!(profile.fixed&&!profile.aircraft)){p.mesh.position.sub(at).applyQuaternion(q).add(at);p.mesh.quaternion.premultiply(q);}
      if(p.combat.role!=='turret')p.mesh.position.add(back);
    }
    for(const m of mode.mounts){
      if(m.swivel){m.swivel.position.copy(m.pivot).add(back);m.swivel.quaternion.copy(rotation);}
      if(m.omega){save(e,m.axisObject);m.axisObject.quaternion.copy(rotation).multiply(new T.Quaternion().setFromUnitVectors(up,forward));m.axisObject.position.add(back);}
      m.flash.visible=e.until>time;m.flash.scale.setScalar(.7+recoil*1.5);
    }
    model.updateWorldMatrix(true,false);mode.group.userData.recoil=recoil;mode.group.userData.aiming=!!target;return mode;
  }
  function update(dt,actors,{includeHidden=false}={}){
    time+=Math.max(0,dt);for(const e of entries.values())for(const m of e.modes.values()){m.group.visible=false;for(const s of m.mounts)s.flash.visible=false;}
    for(const {id}of actors){const root=rootFor(id)||(includeHidden?models[id]?.parent:null);if(!root||!includeHidden&&(!root.visible||!models[id]?.visible))continue;const r=resolve(id);if(!includeHidden&&models[id].userData.lodDetailed===false&&(r.entry?.aimUntil||0)<=time)continue;if(!canFire(id))continue;pose(id,r.entry.aimUntil>time?r.entry.target:null);}
  }
  function aim(id,target){const {entry:e}=resolve(id);if(!e||!canFire(id))return false;e.target=target.clone();e.aimUntil=time+.18;lodFor?.(id)?.restore();return true;}
  function shot(id,target=null){
    const mode=pose(id,target);if(!mode)return null;const m=mode.mounts[0];m.source.updateWorldMatrix(true,false);
    const from=m.source.getWorldPosition(new T.Vector3()),direction=m.axis.clone().applyQuaternion(m.axisObject.getWorldQuaternion(new T.Quaternion())).normalize();
    return{from,direction,aligned:!target||direction.dot(target.clone().sub(from).normalize())>.985,range:mode.profile.aircraft?900:500};
  }
  function fire(id,target){const {entry:e}=resolve(id);if(!e||!canFire(id))return false;e.target=target.clone();e.aimUntil=time+1.4;e.until=time+.22;pose(id,target);lodFor?.(id)?.restore();return true;}
  function muzzle(id){if(!canFire(id))return null;const r=resolve(id),mode=r.entry.modes.get(r.form);mode.mounts[0].source.updateWorldMatrix(true,false);return mode.mounts[0].source.getWorldPosition(new T.Vector3());}
  function profile(id,form=getForm(id)){const p=definitionProfile(id,form),r=resolve(id,form);return p?{...profileFor(r.entry.def.id),...p,damage:Math.round(profileFor(r.entry.def.id).damage*(p.damageScale||1))}:null;}
  return{entries,canFire,profile,aim,fire,update,muzzle,shot,restore(){for(const e of entries.values())restoreEntry(e);},held:id=>!!heldWeaponFor?.(id)};
}
