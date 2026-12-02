import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {getScene,getElement,frames,key} from './startup.mjs';
const scene=getScene(),battle=scene.userData.battle,m=scene.userData.missions,models=scene.userData.transformerModels;
const click=id=>getElement(id).events.get('click')(),tap=code=>{key(code);key(code,false);};
function fresh(){tap('KeyM');click('experience-battle');click('start-all');frames(2);const medic=m.adapter.rootFor('ratchet');if(medic)medic.visible=false;}
function combine(id){click('pick-'+id);frames(320);assert.equal(m.adapter.current(),id,'the actual component rigs finish assembling');}
function destroyPart(teamId,{follower=false}={}){
  const team=m.definitions.find(d=>d.id===teamId),victim=team.members[1],survivors=team.members.filter(id=>id!==victim);
  const wounded=survivors[0];m.vitals.get(wounded).health=m.vitals.get(wounded).maxHealth*.73;
  const hp=new Map(survivors.map(id=>[id,m.vitals.get(id).health]));
  const point=new T.Box3().setFromObject(models[victim]).getCenter(new T.Vector3());
  const bonus=m.vitals.get(teamId).maxHealth/team.members.reduce((n,id)=>n+m.vitals.get(id).maxHealth,0);
  assert(battle.damage(teamId,m.vitals.get(victim).health*bonus+1,null,point));frames(3);
  assert.equal(m.vitals.get(victim).health,0,'the aimed component is destroyed');assert(!battle.alive(victim));assert(!battle.alive(teamId));
  assert.equal(m.vitals.combinationFor(teamId),null);assert.equal(m.adapter.current()==='optimus',follower,'a follower split does not steal player control');
  for(const id of survivors){assert(m.adapter.rootFor(id)?.visible,id+' is independently active');assert(battle.alive(id));assert.equal(m.vitals.get(id).health,hp.get(id),'survivor health is preserved');assert.notEqual(models[id].parent,models[teamId], 'component leaves the assembled model');}
  assert.equal(m.adapter.rootFor(victim),undefined,'the destroyed component is no longer an active field unit');
}
fresh();combine('superion');destroyPart('superion');tap('KeyD');frames(3);assert.notEqual(m.adapter.current(),'superion','a dead component prevents reassembly');
fresh();combine('superion');click('pick-optimus');frames(3);destroyPart('superion',{follower:true});
fresh();click('choose-blitzwing');frames(2);combine('devastator');destroyPart('devastator');
fresh();click('choose-blitzwing');frames(2);combine('reflector');destroyPart('reflector');
// Assembly can also be interrupted without destroying healthy components.
fresh();click('choose-optimus');frames(2);click('pick-superion');frames(20);
const team=m.definitions.find(d=>d.id==='superion'),dead=team.members[2];battle.damage(dead,1e9);frames(5);
assert.notEqual(m.adapter.current(),'superion');for(const id of team.members.filter(id=>id!==dead))assert(m.adapter.rootFor(id)?.visible);
console.log('PASS: actual Superion, Devastator and Reflector component casualties, follower separation without control theft, live independent survivors, preserved HP, reassembly lock and interrupted assembly.');
