import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {getScene,getElement as el,frames,key} from './startup.mjs';

const scene=getScene(),world=scene.userData.expandedWorld,layout=scene.userData.layout,rail=scene.userData.railway,player=scene.getObjectByName('Player'),m=scene.userData.missions;
const click=id=>el(id).events.get('click')(),tap=code=>{key(code);key(code,false);};
assert.equal(world.transport.aircraft.length,3);assert(world.transport.runwayLights.length>50);assert.equal(world.transport.rail.trains.length,3);
assert.equal(world.life.people.filter(p=>p.role==='airport').length,24);assert.equal(world.life.people.filter(p=>p.role==='station').length,16);assert.equal(world.life.people.length,313);
for(const [x,z,region]of [[2100,775,layout.airport.name],[1100,1000,layout.station.name]]){player.position.set(x,0,z);frames(3);assert.equal(el('world-location').textContent,region);assert(Math.abs(player.position.x-x)<.1);}
for(const route of layout.routes.filter(r=>r.id.startsWith('airport-')||r.id.startsWith('station-')))for(const p of route.samples)assert(!world.obstacles.resolve(p.clone(),2),'airport and station road approaches stay open');
for(let s=0;s<rail.course.length;s+=30){const p=rail.course.at(s).position;assert(!world.obstacles.resolve(p.clone(),1.5,.4),'the whole inner line stays clear of solid buildings, trees and guardrails');}
assert.equal(world.surfaceAt(2100,850,100).kind,'roof');assert.equal(world.surfaceAt(2100,850,100).y,15.5);
assert.equal(world.surfaceAt(2320,856,100).y,40.5);assert.equal(world.surfaceAt(2090,1110,100).kind,'runway');
assert(!world.transport.canPrepare({minX:2050,maxX:2150,minZ:750,maxZ:800}));assert(!world.transport.canPrepare({minX:1470,maxX:1550,minZ:-1320,maxZ:-1240}),'base clearing reserves the railway outside the two hubs');

click('pick-astrotrain');frames(3);assert.equal(m.adapter.current(),'astrotrain');
player.position.set(layout.station.bay.x,0,layout.station.bay.z);frames(3);assert(!el('rail-panel').hidden);assert.match(el('rail-title').textContent,/BOARDING BAY/);
click('vehicle-tab');assert(!rail.attached('astrotrain'),'transformation animation finishes before boarding');frames(200);
assert.equal(m.adapter.form('astrotrain'),1);assert(rail.attached('astrotrain'));assert.match(el('rail-title').textContent,/ON THE RAILS/);assert.equal(player.userData.support,'rail');
const start=player.position.clone();key('KeyW');key('KeyD');frames(190);key('KeyD',false);key('KeyW',false);
assert(player.position.distanceTo(start)>30);assert(player.position.distanceTo(rail.course.at(rail.stateFor('astrotrain').s).position)<1e-6,'steering input cannot pull Astrotrain off the track');assert(+el('speed').textContent>60);
key('Space');frames(130);key('Space',false);assert.equal(rail.stateFor('astrotrain').speed,0);
key('ArrowDown');frames(100);key('ArrowDown',false);assert(rail.stateFor('astrotrain').speed<0);assert(Math.abs(rail.stateFor('astrotrain').wheelAngle)>1);
tap('KeyS');frames(20);assert.notEqual(m.adapter.current(),'astrotrain');assert(rail.attached('astrotrain'));const parked=scene.userData.followerStates.find(s=>s.root.userData.actor==='astrotrain');assert(parked?.root.visible);const parking=parked.root.position.clone();frames(40);assert(parked.root.position.distanceTo(parking)<1e-8,'switching parks the attached train on the rails');
click('pick-astrotrain');frames(3);assert.equal(m.adapter.current(),'astrotrain');assert(player.position.distanceTo(parking)<1e-6);
click('robot-tab');assert(!rail.attached('astrotrain'),'robot transformation releases the rail lock');frames(200);assert.equal(m.adapter.form('astrotrain'),0);
player.position.set(0,0,0);click('vehicle-tab');frames(200);assert(!rail.attached('astrotrain'),'normal train transforms elsewhere retain their existing behavior');
click('robot-tab');frames(200);player.position.set(layout.station.bay.x,0,layout.station.bay.z);click('vehicle-tab');frames(200);assert(rail.attached('astrotrain'));tap('Home');frames(3);assert(!rail.attached('astrotrain'));assert(player.position.length()<2);

// Menus/building keep their existing pause and collision protection.
player.position.set(2100,0,775);click('open-base-builder');const base=scene.userData.baseBuilding,credits=base.credits;const npc=rail.trains[0].s;frames(5);assert.equal(rail.trains[0].s,npc);click('base-verify');assert.equal(base.stage,'perimeter');assert.equal(base.credits,credits);tap('Escape');
assert.equal(world.neighborhood.houses.length,10);assert.equal(world.shopping.malls.length,3);assert(scene.userData.battle.workshop);
console.log('PASS: actual airport/station roads, aircraft, passengers and landing surfaces, clear/protected rail corridor, real Astrotrain transform/boarding, rail controls and wheels, safe S handoff/resume, robot exit, Home reset and paused NPCs in base builder.');
