import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {getScene,getElement as el,frames,key} from './startup.mjs';

const scene=getScene(),battle=scene.userData.battle,m=scene.userData.missions,world=scene.userData.expandedWorld,player=scene.getObjectByName('Player'),camera=scene.userData.testCamera,shop=battle.workshop;
const click=id=>el(id).events.get('click')(),tap=code=>{key(code);key(code,false);};
function isolate(){for(const a of battle.actors.values())a.root.visible=false;for(const s of scene.userData.followerStates)s.root.visible=false;}
function aimAt(actor){key('ShiftLeft');for(let i=0;i<3;i++){const point=actor.root.position.clone().add(new T.Vector3(0,3.3,0)).project(camera);scene.userData.aimControl.cursor.set(point.x,point.y);frames(2);}const point=actor.root.position.clone().add(new T.Vector3(0,3.3,0)).project(camera);scene.userData.aimControl.cursor.set(point.x,point.y);assert(scene.userData.aimControl.active());}
function settleCamera(){for(let i=0;i<110&&camera.position.distanceTo(player.position)>80;i++)frames(1);}
tap('KeyM');click('experience-battle');click('start-s1');frames(2);isolate();
assert.equal(world.neighborhood.houses.length,10);assert.equal(world.neighborhood.resident.role,'workshop');
const enemy=battle.actors.get('megatron');enemy.root.visible=true;enemy.root.position.set(-5,0,-35);m.vitals.get(enemy.id).energy=0;m.vitals.get(enemy.id).health=100;
aimAt(enemy);tap('KeyX');
assert.equal(battle.feedback.last?.type,'hit');assert.equal(el('shot-feedback-label').textContent,'HIT');assert.equal(shop.progress.tokens,1);assert(!battle.alive('megatron'));key('ShiftLeft',false);

// The actual E handler opens the resident's dialog and pauses all gameplay.
player.position.set(1530,0,1130);frames(3);assert(!el('weapon-shop-prompt').hidden);tap('KeyE');assert(shop.isOpen());assert(!el('weapon-shop').hidden);assert.equal(el('weapon-shop-name').textContent,'Optimus Prime');assert(!el('weapon-shop-upgrade').disabled);
const time=battle.time,missionTime=m.time,position=player.position.clone();key('KeyW');tap('KeyS');tap('Digit2');tap('KeyT');frames(8);key('KeyW',false);
assert.equal(battle.time,time);assert.equal(m.time,missionTime);assert(player.position.distanceTo(position)<1e-9);assert.equal(m.adapter.current(),'optimus');assert.equal(m.adapter.form('optimus'),0);
click('weapon-shop-upgrade');assert.equal(shop.progress.tokens,0);assert.equal(shop.level('optimus'),1);assert.equal(battle.weaponDamageFor('optimus'),220);assert(el('weapon-shop-upgrade').disabled);assert.equal(battle.weaponDamageFor('bumblebee'),75);
tap('Escape');assert(!shop.isOpen());frames(2);assert(el('weapon-shop').hidden);
key('ShiftLeft');frames(2);assert.match(el('aim-readout').textContent,/220 DAMAGE/);key('ShiftLeft',false);

// An upgraded ordinary shot deals the displayed damage through the actual input.
player.position.set(0,0,0);isolate();settleCamera();const seeker=battle.actors.get('starscream');seeker.root.visible=true;seeker.root.position.set(-4,0,-45);m.vitals.get(seeker.id).energy=0;m.vitals.get(seeker.id).health=2000;frames(3);
aimAt(seeker);const hp=m.vitals.get(seeker.id).health;tap('KeyX');assert.equal(hp-m.vitals.get(seeker.id).health,220);assert.equal(battle.feedback.last.damage,220);key('ShiftLeft',false);

// The queued Omega cannon reports only after its visible beam really fires.
click('pick-omega');frames(3);isolate();player.position.set(0,0,0);settleCamera();seeker.root.visible=true;seeker.root.position.set(-8,0,-100);m.vitals.get(seeker.id).energy=0;m.vitals.get(seeker.id).health=2000;aimAt(seeker);
const effects=scene.getObjectByName('Omega laser effects'),shots=effects.userData.shots,health=m.vitals.get(seeker.id).health;battle.feedback.clear();tap('KeyF');assert.equal(battle.feedback.last,null,'a queue is not a shot');frames(1);
assert.equal(effects.userData.shots,shots+1);assert.equal(battle.feedback.last?.type,'hit',JSON.stringify({shot:battle.lastPlayerShot,beam:effects.userData.lastShot,target:seeker.root.position.toArray(),cursor:scene.userData.aimControl.cursor.toArray()}));assert.equal(health-m.vitals.get(seeker.id).health,850);assert.equal(effects.userData.lastShot.surface,'transformer');assert(new T.Vector3(...effects.userData.lastShot.end).distanceTo(battle.lastPlayerShot.end)<1e-5,'visible impact and damage agree');
key('ShiftLeft',false);

// A mansion roof is a real landing surface and the new town is protected from base clearing.
assert.equal(world.surfaceAt(1510,1200,100).kind,'roof');assert(Math.abs(world.surfaceAt(1510,1200,100).y-20.645)<.001);
click('choose-optimus');frames(2);player.position.set(1510,0,900);click('open-base-builder');assert(scene.userData.baseBuilding.active);const money=scene.userData.baseBuilding.credits;click('base-verify');assert.equal(scene.userData.baseBuilding.stage,'perimeter');assert.equal(scene.userData.baseBuilding.credits,money);tap('Escape');
tap('KeyM');click('experience-free');click('start-s1');frames(2);assert.equal(shop.level('optimus'),1);assert.equal(battle.feedback.last,null);assert(!battle.enabled);
console.log('PASS: real player defeat reward and HIT label, E dialog, paused controls and clocks, paid upgrade and actual 220-damage shot, 850-damage F cannon with matching impact, mansion roof, protected neighborhood and persistent levels.');
