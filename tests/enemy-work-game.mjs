import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {getScene,getElement as el,frames,key} from './startup.mjs';
const scene=getScene(),battle=scene.userData.battle,m=scene.userData.missions,layout=scene.userData.layout;
const click=id=>el(id).events.get('click')(),tap=code=>{key(code);key(code,false);};
tap('KeyM');click('experience-battle');click('start-s1');frames(2);
let enemies=[...battle.actors.values()];
assert(enemies.some(a=>a.root.position.x>8250),'the real Season 1 enemy roster deploys on the island');
assert(enemies.every(a=>a.root.userData.assignment),'the actual enemies have work assignments');
assert(enemies.every(a=>a.state!=='planning'),'no stationary planning state');
const mover=enemies.find(a=>!['starscream','skywarp','thundercracker'].includes(a.id)&&a.root.position.x<6500&&battle.operations.plans.get(a.id).job.goal.x>8250);assert(mover);
const p=mover.root.position.clone();for(let i=0;i<300&&mover.root.position.distanceTo(p)<=3;i++)frames(1);assert(mover.root.position.distanceTo(p)>2,'native transformation completes, then the expedition moves');
assert.match(el('battle-objective').textContent,/patrolling/);assert.doesNotMatch(el('battle-objective').textContent,/planning/);
// Work uses the actual mission resource and bag services, not a parallel stock.
for(const a of battle.actors.values())if(a.id!==mover.id)a.root.visible=false;
battle.operations.release(mover.id);const node=m.resources.nodes.find(n=>n.type==='metal'&&n.available&&!n.reservedBy&&!layout.isWater(n.position.x,n.position.z)&&n.position.x>8250);
assert(node);mover.root.position.set(node.position.x,layout.height(node.position.x,node.position.z),node.position.z);m.adapter.clearRoute(mover.id);
battle.operations.assign(mover,'metal','desert');let job=battle.operations.plans.get(mover.id).job;
assert.equal(job.node,node);const ownerBag=m.bagFor(mover.id),playerBag=m.bagFor(m.adapter.current()),before=ownerBag.metal,playerBefore=playerBag.metal;
for(let i=0;i<320&&ownerBag.metal===before;i++)frames(1);
assert.equal(ownerBag.metal,before+1);assert.equal(playerBag.metal,playerBefore);assert.equal(node.collectedBy,mover.id);assert.equal(node.available,false);
// Enemy proximity collection shares the same single-owner world pickups.
const cube=m.resources.nodes.find(n=>n.type==='cubes'&&n.available&&!n.reservedBy&&!layout.isWater(n.position.x,n.position.z)&&n.position.x>8250);assert(cube);
mover.root.position.set(cube.position.x,layout.height(cube.position.x,cube.position.z),cube.position.z);const count=ownerBag.cubes;m.inventory.collectNearby();assert.equal(ownerBag.cubes,count+1);assert.equal(cube.collectedBy,mover.id);
battle.damage(mover.id,1e9);assert(!battle.alive(mover.id));assert(!battle.operations.plans.get(mover.id).job,'death releases all work and claims');
click('choose-blitzwing');frames(3);enemies=[...battle.actors.values()];assert(enemies.every(a=>m.definitions.find(d=>d.id===a.id).faction==='autobot'));assert(enemies.some(a=>a.root.position.x>8250),'Autobot enemies deploy and work on Sunreach too');
tap('KeyM');click('experience-free');click('start-all');frames(2);assert.equal(battle.enabled,false);assert.equal(battle.operations.plans.size,0,'free roam stops enemy jobs and releases resource claims');assert(!battle.root.visible);
console.log('PASS: real Season 1 island deployments, grounded starts, mobile expedition, task HUD, physical metal and Energon ownership through mission services, casualty cleanup, both enemy factions and free-roam reset.');
