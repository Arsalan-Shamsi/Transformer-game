import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {frames,key,getScene,getElement} from './startup.mjs';
const scene=getScene(),m=scene.userData.missions,w=scene.userData.weapons,battle=scene.userData.battle,player=scene.getObjectByName('Player'),canvas=getElement('world');
const click=id=>getElement(id).events.get('click')(),tap=code=>{key(code);key(code,false);};
const stepUntil=(predicate,maximum=260)=>{for(let n=0;n<maximum&&!predicate();n++)frames(1);assert(predicate(),'native transformation finishes');};
function isolate(){for(const a of battle.actors.values())a.root.visible=false;for(const s of scene.userData.followerStates)s.root.visible=false;}
function select(id){click('pick-'+id);frames(2);assert.equal(m.adapter.current(),id);isolate();}
tap('KeyM');click('experience-battle');click('start-all');frames(2);click('choose-blitzwing');frames(2);isolate();
select('brawl');const base=m.vitals.get('brawl').maxHealth;m.vitals.get('brawl').health=base*.6;
click('vehicle-tab');assert(!w.canFire('brawl'),'transition cannot shoot');stepUntil(()=>m.adapter.form('brawl')===1&&m.adapter.ready('brawl'));frames(2);
let health=m.vitals.get('brawl');assert.equal(health.maxHealth,Math.round(base*1.25));assert(Math.abs(health.health/health.maxHealth-.6)<1e-7);assert(!getElement('player-armor-state').hidden);assert.equal(getElement('player-health-text').textContent,Math.ceil(health.health).toLocaleString()+' / '+health.maxHealth.toLocaleString());
const originalYaw=player.rotation.y;key('ShiftLeft');canvas.events.get('pointermove')({clientX:1000,clientY:370,pointerId:1});frames(2);assert(scene.userData.aimControl.active());assert(Math.abs(player.rotation.y-originalYaw)<.001,'tank aiming turns the gun rather than its hull');
const mode=w.alternate.entries.get('brawl').modes.get(1);tap('KeyX');frames(3);assert(mode.mounts[0].flash.visible,'real X input fires the native Brawl cannon');key('ShiftLeft',false);
battle.damage('brawl',120);const fraction=m.vitals.get('brawl').health/m.vitals.get('brawl').maxHealth;click('robot-tab');stepUntil(()=>m.adapter.form('brawl')===0&&m.adapter.ready('brawl'));frames(2);assert.equal(m.vitals.get('brawl').maxHealth,base);assert(Math.abs(m.vitals.get('brawl').health/base-fraction)<1e-7);assert(getElement('player-armor-state').hidden);
select('starscream');click('jet-tab');stepUntil(()=>m.adapter.form('starscream')===2&&m.adapter.ready('starscream'));frames(3);assert(w.canFire('starscream'));assert(!getElement('aim-reticle').hidden,'aircraft have a firing reticle');
key('KeyW');key('ShiftLeft');frames(65);const start=player.position.clone();tap('KeyX');frames(4);key('KeyW',false);key('ShiftLeft',false);assert(player.position.distanceTo(start)>5,'boost and flight continue while firing');assert(!scene.userData.aimControl.active(),'Shift remains aircraft boost');assert(w.alternate.entries.get('starscream').modes.get(2).mounts.some(s=>s.flash.visible));assert.match(getElement('aim-readout').textContent,/null rays/);
// Native Megatron gun mode hands over control, then fires through the actual held barrel.
tap('Home');click('robot-tab');stepUntil(()=>m.adapter.ready('starscream')&&m.adapter.form('starscream')===0,600);select('megatron');
for(const s of scene.userData.followerStates)if(s.root.userData.actor==='swindle'){s.root.visible=true;s.root.position.copy(player.position).add(new T.Vector3(4,0,0));}
click('gun-tab');stepUntil(()=>m.adapter.current()!=='megatron',450);frames(2);const holder=m.adapter.current();assert.equal(scene.userData.transformerModels.megatron.userData.form,'gun');assert.equal(w.damageFor(holder),400);tap('KeyX');frames(3);assert(w.alternate.entries.get('megatron').modes.get(4).mounts[0].flash.visible);tap('KeyG');frames(150);
// Repeat an armed tank and aircraft through the actual Autobot selection and transformation controls.
click('choose-optimus');frames(2);select('warpath');click('vehicle-tab');stepUntil(()=>m.adapter.form('warpath')===1&&m.adapter.ready('warpath'));assert.equal(m.vitals.get('warpath').armorMultiplier,1.25);tap('KeyX');frames(3);assert(w.alternate.entries.get('warpath').modes.get(1).mounts[0].flash.visible);
select('skyfire');click('jet-tab');stepUntil(()=>m.adapter.form('skyfire')===2&&m.adapter.ready('skyfire'));tap('KeyX');frames(3);assert(w.alternate.entries.get('skyfire').modes.get(2).mounts.some(s=>s.flash.visible));
assert.equal(scene.userData.seekerFlight.topSpeed,1029);
console.log('PASS: actual Brawl/Warpath tank armor and damage continuity, Shift turret aim without steering, X firing, Starscream boost plus jet fire/reticle, Megatron held-gun fire and Skyfire alternate weapons.');
