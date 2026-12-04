import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {getScene,getElement as el,frames,key} from './startup.mjs';

const scene=getScene(),world=scene.userData.expandedWorld,layout=scene.userData.layout,player=scene.getObjectByName('Player'),shopping=world.shopping;
const click=id=>el(id).events.get('click')(),tap=code=>{key(code);key(code,false);};
assert(shopping&&world.groups['Eastgate Shopping District']===shopping.root);
assert.equal(world.life.people.length,273);assert.equal(world.life.cars.length,112);
for(const [x,z]of [[940,-705],[940,-900],[1510,-945],[2080,-1100]]){
 player.position.set(x,layout.height(x,z),z);frames(3);assert(Math.abs(player.position.x-x)<.1);if(z< -710)assert.equal(el('world-location').textContent,layout.shopping.name);
}
scene.updateMatrixWorld(true);
for(const store of shopping.buildings){
 const x=store.x+(store.kind==='mall'?60:0),z=store.z,top=world.surfaceAt(x,z,100);
 assert.equal(top.kind,'roof');assert(Math.abs(top.y-store.roofY)<.001,'roof support agrees with its visible flat roof');
 const ray=new T.Raycaster(new T.Vector3(x,100,z),new T.Vector3(0,-1,0),0,100),hit=ray.intersectObjects(shopping.root.children,true)[0];
 assert(hit);assert(Math.abs(hit.point.y-top.y)<.001,'landing agrees with the actual roof geometry');
 if(store.kind==='mall'){
  const atrium=world.surfaceAt(store.x,store.z,100),visible=new T.Raycaster(new T.Vector3(store.x,100,store.z),new T.Vector3(0,-1,0),0,100).intersectObjects(shopping.root.children,true)[0];
  assert(Math.abs(atrium.y-visible.point.y)<.001,'raised mall skylights also have accurate landing support');
 }
}
player.position.set(1510,0,-945);click('open-base-builder');const base=scene.userData.baseBuilding,money=base.credits;assert(base.active);click('base-verify');assert.equal(base.stage,'perimeter');assert.equal(base.credits,money,'base clearing cannot replace the shopping district');tap('Escape');
const night=scene.userData.dayNight.update(240,{player,camera:scene.userData.testCamera,region:layout.shopping.name});world.update(.6,240,player.position,4,1);
assert(world.root.children.some(o=>o.isPointLight&&o.intensity>0),'existing night lighting reaches shopping streets');
assert(shopping.root.getObjectByName('Shopping illuminated storefronts').material.emissiveIntensity>1);
assert.equal(world.neighborhood.houses.length,10);assert(world.neighborhood.resident.essential);assert(scene.userData.battle.workshop,'both-faction workshop remains installed');
console.log('PASS: actual game startup, district HUD/travel, flat roofs and raised skylights match visible ray hits, protected base footprint and night lighting, preserved neighborhood/workshop.');
