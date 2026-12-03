// Shared gameplay capabilities: form numbers alone do not imply weapons or armor.
export const TANK_HEALTH_BONUS=1.25;
const seekers=new Set(['starscream','thundercracker','skywarp']);
const flight=new Set(['jet','concorde','shuttle','spaceship','saucer','helicopter','eagle','bat','pterodactyl']);
const roadKinds=new Set(['car','coupe','wedge','formula','jeep','buggy','van','truck','firetruck','motorcycle']);
const legacyRoad={optimus:'truck',ironhide:'van',ratchet:'van',wheeljack:'coupe',bumblebee:'car',jazz:'coupe',sideswipe:'wedge',sunstreaker:'wedge',mirage:'formula',bluestreak:'coupe',brawn:'jeep'};
const roadArmed=new Set(['optimus','ironhide','ratchet','wheeljack','jazz','sideswipe','sunstreaker','prowl','bluestreak','smokescreen','redalert','hound','trailbreaker','tracks','outback','hotrod','rodimus','ultramagnus','kup','blurr','arcee','springer','sandstorm','chromia','elitaone','firestar','moonracer','greenlight','lancer','hotspot','firstaid','groove','streetwise','afterburner','lightspeed','chromedome','pointblank','sureshot','crosshairs','fastlane','punch','counterpunch','motormaster','dragstrip','deadend','breakdown','wildrider','runabout','runamuck','swindle','sixshot','scamper']);
export function alternateKind(def,form){
  if(!def||def.members||form===0)return null;
  if(def.id==='blitzwing')return form===1?'tank':form===2?'jet':null;
  if(def.id==='megatron')return form===1?'tank':form===4?'gun':null;
  if(seekers.has(def.id))return form===2?'jet':null;
  if(def.id==='omega')return form===1?'rocket-base':form===2?'rocket':null;
  return def.alts?.find(a=>a.mode===form)?.kind||(form===def.base?def.kind:!def.alts&&form===1?legacyRoad[def.id]||null:null);
}
export function tankHealthMultiplier(def,form){return !def?.titan&&['tank','drill'].includes(alternateKind(def,form))?TANK_HEALTH_BONUS:1;}
export function alternateWeaponProfile(def,form){
  const kind=alternateKind(def,form);if(!kind||def.titan)return null;
  const common={kind,mode:form,damageScale:1};
  if(kind==='tank')return{...common,name:def.cannon?'Particle cannon':'Tank cannon',native:true,turret:true,pivot:[0,1.65,0],pitch:[-.14,.61],count:1};
  if(kind==='drill')return{...common,name:'Drill-tank blaster',turret:true,pivot:[0,2.08,-.3],pitch:[-.12,.5],count:1};
  if(def.artillery)return{...common,name:'Twin artillery cannons',native:true,turret:true,pivot:[0,2.5,-.3],pitch:[-.1,.7],count:2};
  if(kind==='gun')return{...common,name:def.id==='megatron'?'Megatron fusion cannon':'Alternate-mode laser cannon',native:true,fixed:true,count:1};
  if(kind==='rocket-base')return{...common,name:'Rocket-base laser cannon',native:true,turret:true,pivot:[0,1,0],pitch:[-.14,.61],count:1};
  if(['boat','battlestation'].includes(kind))return{...common,name:'Defense cannons',native:true,turret:true,pivot:[0,3.7,1.5],pitch:[-.12,.7],count:2};
  if(flight.has(kind))return{...common,name:seekers.has(def.id)?'Twin jet null rays':kind==='helicopter'?'Helicopter blasters':kind==='saucer'?'UFO lasers':'Twin flight cannons',native:seekers.has(def.id)||def.id==='blitzwing',fixed:true,aircraft:true,count:2,pivot:[0,.45,.4]};
  if(kind==='hovercraft')return{...common,name:'Hovercraft cannons',turret:true,pivot:[0,2.3,.5],pitch:[-.12,.5],count:2};
  if(roadKinds.has(kind)&&roadArmed.has(def.id))return{...common,name:'Mounted vehicle blasters',turret:true,pivot:[0,def.id==='optimus'?3.35:['truck','van','firetruck'].includes(kind)?2.6:2.0,def.id==='optimus'?1:-.3],pitch:[-.12,.5],count:2};
  return null;
}
export function combatFormFor(def,current,{range=0,low=false}={}){
  const profile=alternateWeaponProfile(def,current);
  if(profile?.aircraft||profile?.turret)return current;
  const tank=def?.id==='blitzwing'||def?.id==='megatron'?1:def?.alts?.find(a=>a.kind==='tank'||a.kind==='drill')?.mode;
  if(tank!==undefined&&(range>45||low))return tank;
  return def?.base??0;
}
