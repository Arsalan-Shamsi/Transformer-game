import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {getScene,getElement as el,frames,key} from './startup.mjs';

const scene=getScene(),world=scene.userData.expandedWorld,flights=scene.userData.airportFlights,battle=scene.userData.battle,player=scene.getObjectByName('Player'),camera=scene.userData.testCamera;
const click=id=>el(id).events.get('click')(),tap=code=>{key(code);key(code,false);};
assert.equal(world.life.people.filter(p=>p.role==='airport').length,24);assert.equal(flights.flights.length,3);assert(flights.flights.some(f=>f.state==='cruise'&&Math.abs(f.model.position.y-1000)<1e-6));assert(!battle.enabled);
function isolate(){for(const state of scene.userData.followerStates)state.root.visible=false;for(const actor of battle.actors.values())actor.root.visible=false;for(const f of flights.flights.slice(1)){f.state='gone';f.cooldown=1e6;f.model.visible=false;}}
function aim(f){key('ShiftLeft');for(let i=0;i<4;i++){const point=f.model.position.clone().add(new T.Vector3(0,5,0)).project(camera);scene.userData.aimControl.cursor.set(point.x,point.y);frames(2);}const point=f.model.position.clone().add(new T.Vector3(0,5,0)).project(camera);scene.userData.aimControl.cursor.set(point.x,point.y);assert(scene.userData.aimControl.active());}
const plane=flights.flights[0];isolate();player.position.set(0,0,0);plane.state='parked';plane.age=0;plane.model.position.set(-8,0,-100);plane.model.rotation.set(0,0,0);plane.yaw=0;plane.velocity.set(0,0,0);frames(3);
aim(plane);tap('KeyX');assert.equal(plane.health,800);assert.equal(battle.feedback.last.type,'hit');assert.equal(battle.feedback.last.damage,200);assert.equal(battle.lastPlayerShot.hit,plane.id);assert.equal(battle.workshop.progress.tokens,0);key('ShiftLeft',false);
click('pick-omega');frames(3);isolate();player.position.set(0,0,0);plane.model.position.set(-8,0,-100);plane.state='parked';plane.age=0;
for(let i=0;i<110&&camera.position.distanceTo(player.position)>80;i++)frames(1);
aim(plane);const effects=scene.getObjectByName('Omega laser effects'),shots=effects.userData.shots,health=plane.health;battle.feedback.clear();tap('KeyF');assert.equal(plane.health,health,'queueing F does not apply damage early');frames(1);
assert.equal(effects.userData.shots,shots+1);assert.equal(effects.userData.lastShot.surface,'aircraft',JSON.stringify({beam:effects.userData.lastShot,shot:battle.lastPlayerShot,plane:plane.model.position.toArray(),cursor:scene.userData.aimControl.cursor.toArray()}));assert.equal(plane.health,0);assert(['crashing','gone'].includes(plane.state));assert.equal(battle.feedback.last.damage,health);assert(new T.Vector3(...effects.userData.lastShot.end).distanceTo(battle.lastPlayerShot.end)<1e-5,'visible cannon endpoint matches the airplane damage ray');assert.equal(battle.workshop.progress.tokens,0);key('ShiftLeft',false);
frames(45);assert.equal(plane.state,'gone');assert(!plane.model.visible);assert(flights.history.some(e=>e.event==='explosion'&&e.id===plane.id));

// Flight schedules pause with game overlays; new experiences restore flight HP.
const clock=flights.time;tap('KeyM');frames(4);assert.equal(flights.time,clock);click('experience-free');click('start-all');frames(2);assert(flights.flights.every(f=>f.health===1000&&f.model.visible));
const parked=flights.flights[0],before=flights.time;click('open-base-builder');frames(5);assert.equal(flights.time,before);tap('Escape');
isolate();parked.state='parked';parked.health=1000;parked.model.visible=true;parked.model.position.set(3350,164,190);parked.model.rotation.set(0,0,0);parked.yaw=0;parked.pitch=0;parked.velocity.set(0,-18,0);flights.damage(parked.id,1000);
for(let i=0;i<120&&parked.state==='crashing';i++)flights.update(.025,player.position);
assert.equal(parked.state,'bridge-fall');const bridgeHit=flights.history.find(e=>e.id===parked.id&&e.event==='bridge-impact');assert(bridgeHit.point[1]>100,'actual bridge tower/head geometry catches the plane above the roadway');
assert.equal(world.transport.rail.trains.length,3);assert.equal(world.shopping.malls.length,3);assert.equal(world.neighborhood.houses.length,10);
console.log('PASS: real Free Roam aim/X airplane hit, native 200 damage, no bounty, queued Omega F and matching visible impact, actual crash removal/explosion, overlay pause, new-experience reset, and preserved airport civilians/railway/world.');
