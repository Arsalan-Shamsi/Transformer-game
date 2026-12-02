import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createLaserCannon,createOmegaSupreme} from '../dist/omega-supreme.js';
import {frames,key,getScene,getElement as el} from './startup.mjs';
// Real ray intersections choose the first obstacle, terrain, or range endpoint.
const world=new T.Scene(),rock=new T.Mesh(new T.BoxGeometry(4,4,4),new T.MeshBasicMaterial());rock.position.set(0,5,-20);rock.userData.laserSurface='rock';world.add(rock);world.updateMatrixWorld(true);
const laser=createLaserCannon(T,{scene:world,surfaces:[rock],terrainHeight:()=>0,maxRange:150});
const origin=new T.Vector3(0,5,0),forward=new T.Vector3(0,0,-1);
assert.equal(laser.aim(origin,forward).kind,'rock');assert.ok(Math.abs(laser.aim(origin,forward).distance-18)<.001);
assert.equal(laser.aim(origin,new T.Vector3(1,-1,0)).kind,'grass');assert.equal(laser.aim(origin,new T.Vector3(0,1,0)).kind,'air');
assert.equal(laser.fire(origin,forward),true);assert.equal(laser.fire(origin,forward),false,'cooldown blocks duplicate beams');assert.equal(laser.group.userData.shots,1);assert.ok(laser.recoil>.9);
assert.deepEqual(laser.group.userData.lastShot.origin,origin.toArray());const nodeCount=laser.group.children.length;
for(let i=0;i<80;i++){laser.update(i%5===0?0:1/60);world.updateMatrixWorld(true);world.traverse(o=>assert.ok([...o.position,...o.quaternion,...o.scale,...o.matrixWorld.elements].every(Number.isFinite)));}
assert.equal(laser.group.visible,false,'beam and impact finish');laser.update(1);assert.equal(laser.cooldown,0);assert.equal(laser.fire(origin,forward),true);assert.equal(laser.group.children.length,nodeCount,'shots reuse the effects pool');laser.clear();assert.equal(laser.group.visible,false);
// Model-space barrel direction and muzzle agree under the titan's rotated parent.
const rig=createOmegaSupreme(T),parent=new T.Group();parent.rotation.y=1.3;parent.add(rig.group);world.add(parent);rig.update(0);
const direction=new T.Vector3(-.4,-.2,-1).normalize();assert.equal(rig.aimCannon(direction),true);parent.updateMatrixWorld(true);const a=rig.cannon.localToWorld(new T.Vector3(0,0,0)),b=rig.muzzle.getWorldPosition(new T.Vector3());assert.ok(b.sub(a).normalize().dot(direction)>.99999,'beam exits along barrel');
rig.update(1);assert.equal(rig.aimCannon(direction),false,'rocket form cannot aim its stowed barrel');
// Exercise actual keyboard and touch handlers in the full game.
const scene=getScene(),player=scene.children.find(o=>o.name==='Player'),effects=scene.children.find(o=>o.name==='Omega laser effects');
const tap=code=>{key(code);key(code,false);},click=id=>el(id).events.get('click')();
tap('KeyF');frames(5);assert.equal(effects.userData.shots,0,'other characters cannot fire Omega cannon');
for(let i=0;i<5;i++){tap('KeyS');frames(12);}assert.equal(el('character-name').textContent,'OMEGA SUPREME');tap('Home');frames(20);
assert.equal(el('omega-cannon-state').textContent,'ONLINE');assert.equal(el('omega-fire').disabled,false);assert.equal(el('omega-reticle').hidden,false);
tap('KeyF');frames(1);assert.equal(effects.userData.shots,1);assert.equal(effects.visible,true);assert.equal(el('omega-cannon-state').textContent,'RECHARGING');assert.equal(el('omega-fire').disabled,true);
const first=effects.userData.lastShot;assert.ok(first.distance>1&&first.distance<=360);assert.ok(['grass','rock','tree'].includes(first.surface),'shot strikes actual scenery');
let muzzle;scene.traverse(o=>{if(o.name==='Omega cannon muzzle')muzzle=o;});assert.ok(new T.Vector3(...first.origin).distanceTo(muzzle.getWorldPosition(new T.Vector3()))<.01,'beam starts at the actual muzzle');
tap('KeyF');key('KeyF',true,true);key('KeyF',false);frames(5);assert.equal(effects.userData.shots,1,'repeat keys and recharge cannot bypass cooldown');frames(110);assert.equal(effects.visible,false);assert.equal(el('omega-cannon-state').textContent,'ONLINE');
click('omega-fire');frames(2);assert.equal(effects.userData.shots,2,'touch fire button works');tap('KeyT');frames(20);assert.equal(effects.visible,false,'transform cancels the old shot');tap('KeyF');frames(210);assert.equal(effects.userData.shots,2);assert.equal(el('mode-label').textContent,'ROCKET BASE MODE');assert.equal(el('omega-cannon-state').textContent,'STOWED');tap('KeyF');click('omega-fire');frames(10);assert.equal(effects.userData.shots,2,'base cannot fire');
click('robot-tab');frames(220);tap('KeyF');tap('KeyS');frames(15);assert.equal(el('character-name').textContent,'JAZZ');assert.equal(effects.userData.shots,2,'switch cancels a queued shot');assert.equal(el('omega-reticle').hidden,true);
tap('Digit1');frames(10);for(let i=0;i<5;i++){tap('KeyS');frames(12);}tap('KeyF');frames(2);assert.equal(effects.userData.shots,3);tap('Digit2');frames(15);assert.equal(effects.visible,false,'faction change removes beam and flashes');assert.equal(el('omega-status').hidden,true);
assert.ok([...player.position].every(Number.isFinite));console.log('PASS: ray impacts, muzzle alignment, recoil, cooldown, pooled effects cleanup, F/touch fire, reticle, stowed-base lock, switch cancellation, and faction cleanup.');
