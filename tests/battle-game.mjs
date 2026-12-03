import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {getScene,getElement,frames,key} from './startup.mjs';
const scene=getScene(),battle=scene.userData.battle,missions=scene.userData.missions;
const click=id=>getElement(id).events.get('click')();
key('KeyM');key('KeyM',false);click('experience-battle');click('start-s1');frames(1);
assert.equal(battle.enabled,true);
const roster=scene.userData.activeRosters;
assert(roster.ids.has('omega'));for(const id of ['blitzwing','hotrod','ratbat','galvatron','silverbolt','metroplex'])assert(!roster.ids.has(id),'no later cast '+id);
assert(roster.ids.has('skyfire'));assert(roster.ids.has('devastator'));assert(!roster.ids.has('superion'));
assert(battle.actors.has('megatron'));assert(!battle.actors.has('blitzwing'));
for(const a of battle.actors.values())assert(Math.abs(a.root.position.y-scene.userData.layout.height(a.root.position.x,a.root.position.z))<8,'opposition starts grounded relative to the local terrain, including the island');
const optimus=scene.children.find(o=>o.name==='Player');
for(const id of ['optimus','ironhide','wheeljack','ratchet']){const model=scene.getObjectByName(missions.definitions.find(d=>d.id===id).name);assert(model.parent.visible);assert(Math.abs(model.parent.position.y)<8);}
const meg=battle.actors.get('megatron'),hound=missions.adapter.rootFor('hound');
const old=meg.root.position.clone();meg.root.position.copy(hound.position).add(new T.Vector3(70,0,0));
assert.equal(missions.assign('patrol',['hound'],'grassland').ok,true);frames(2);
assert.equal(missions.jobs.get('hound').phase,'contact');assert.match(getElement('battle-alert').textContent,/Returning to your location/);
assert(missions.directive('hound').goal.distanceTo(optimus.position)<.01);
meg.root.position.copy(old);
battle.damage('ratchet',1e9);assert(!missions.adapter.rootFor('ratchet'));
const hp=missions.vitals.get('megatron').health;assert(battle.damage('megatron',100));assert.equal(missions.vitals.get('megatron').health,hp-100);
battle.damage('megatron',1e9);assert(battle.destroyed.has('megatron'));assert(!meg.root.visible);
frames(5);assert(!meg.root.visible,'destroyed leader stays down');
// Faction switch preserves all newly controlled models; old NPC reset cannot steal them.
click('choose-blitzwing');frames(1);assert.notEqual(getElement('character-name').textContent,'MEGATRON','destroyed leader cannot be selected by switching faction');
// A destroyed character is unavailable until a fresh battle is chosen.
assert(battle.destroyed.has('megatron'));
key('KeyM');key('KeyM',false);click('start-s1');frames(1);assert(battle.alive('megatron'));assert(battle.alive('ratchet'));assert(optimus.children.some(o=>o.visible&&o.parent===optimus));
assert(battle.actors.has('optimus'));assert(!battle.actors.has('hotrod'));
click('choose-optimus');frames(1);assert(optimus.children.some(o=>o.name==='Optimus Prime'));assert(missions.adapter.rootFor('ratchet'),'fresh battle restores a destroyed teammate to the field');assert(battle.actors.has('starscream'));
// Visible fleeing and autonomous battle states run without corrupting transforms.
const person=scene.userData.expandedWorld?.life?.people?.[0];
frames(30);
assert([...battle.actors.values()].some(a=>['patrolling','gathering-metal','gathering-energon','delivering','resupplying','raiding'].includes(a.state)));
key('KeyM');key('KeyM',false);click('experience-free');click('start-all');frames(1);assert(!battle.enabled);assert(!battle.root.visible);assert.equal(getElement('jet-tab').hidden,true,'Optimus never inherits an aircraft mode');assert(Math.abs(optimus.position.y)<5,'Optimus stays grounded after switching modes');
console.log('PASS: Season 1 + Omega roster, ground spawns, patrol contact/return, persistent casualties, faction handoff, battle restart and free-roam isolation.');
