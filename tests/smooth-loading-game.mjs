import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {frames,getScene} from './startup.mjs';
const scene=getScene(),lods=scene.userData.actorLods,models=scene.userData.transformerModels,weapons=scene.userData.weapons;
assert.equal(scene.userData.loadingStats.preparedPoses,365);
for(const lod of Object.values(lods))for(const geometry of lod.cache.values()){
  assert(geometry.attributes.position.count>0);
  for(const array of [geometry.attributes.position.array,geometry.attributes.normal.array])for(const value of array)assert(Number.isFinite(value));
}
const bakes=()=>Object.values(lods).reduce((n,lod)=>n+lod.stats.bakes,0),initial=bakes();
const distant=Object.entries(lods).filter(([id,lod])=>lod.proxy.visible&&!weapons.isAiming(id));assert(distant.length>30);
const stable=distant.map(([id,lod])=>({id,lod,hides:lod.stats.hides}));
frames(8);assert.equal(bakes(),initial,'full-roster idle frames perform no new pose bakes');
for(const {id,lod,hides}of stable)if(lod.proxy.visible&&scene.userData.missions.adapter.form(id)===0)assert.equal(lod.stats.hides,hides,'unchanged far models reuse their hidden detail state');
const [id,lod]=Object.entries(lods).find(([id,lod])=>lod.proxy.visible&&models[id].parent.visible&&scene.userData.missions.adapter.form(id)===0&&weapons.entries.get(id).profile.kind!=='native');
const player=scene.getObjectByName('Player'),root=models[id].parent,saved=root.position.clone();root.position.copy(player.position).add(new T.Vector3(32,0,0));frames(1);
assert.equal(lod.proxy.visible,false,'nearby actor restores detailed geometry');assert(weapons.entries.get(id).group.visible,'gun is visible on the same detail-restoration frame');
weapons.fire(id,player.position.clone().add(new T.Vector3(0,4,0)));frames(2);assert(weapons.entries.get(id).mounts.some(m=>m.flash.visible),'firing still has a visible muzzle flash');assert(weapons.entries.get(id).group.userData.recoil>0);
root.position.copy(saved);
assert.equal(scene.userData.expandedWorld.life.people.length,313);assert.equal(scene.userData.expandedWorld.life.cars.length,112);assert.equal(scene.userData.airportFlights.flights.length,3);assert.equal(scene.userData.railway.trains.length,3);
console.log('PASS: 365 finite warmed poses, no idle cold bakes, stable distant proxies, same-frame nearby gun restoration, live recoil/flash, and unchanged civilian/air/rail populations.');
