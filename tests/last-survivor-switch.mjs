import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {getScene,getElement,frames,key} from './startup.mjs';
const scene=getScene(),m=scene.userData.missions,battle=scene.userData.battle,models=scene.userData.transformerModels,player=scene.getObjectByName('Player');
const click=id=>getElement(id).events.get('click')(),tap=code=>{key(code);key(code,false);};
function fresh(side){tap('KeyM');click('experience-battle');click('start-all');click(side==='decepticon'?'choose-blitzwing':'choose-optimus');frames(2);for(const a of battle.actors.values())a.root.visible=false;}
function casualties(side,survivors){for(const d of m.definitions){if(d.faction!==side||survivors.includes(d.id))continue;const v=m.vitals.get(d.id);v.health=0;v.state='destroyed';battle.destroyed.add(d.id);const r=m.adapter.rootFor(d.id);if(r&&r!==player)r.visible=false;}}
function checkControl(id,side){assert.equal(m.adapter.current(),id);assert.equal(m.adapter.faction(),side);assert.equal(player.userData.actor,id);assert.equal(models[id].parent,player);assert.deepEqual(Object.keys(models).filter(k=>models[k].parent===player),[id],'the camera/player root contains only its controlled Transformer');}
fresh('decepticon');click('pick-galvatron');frames(2);casualties('decepticon',['galvatron']);
// An emergency support Autobot can be present without becoming a Decepticon switch target.
m.vitals.get('galvatron').energy=0;frames(2);assert.equal(m.jobs.get('ratchet')?.type,'rescue');assert(m.adapter.rootFor('ratchet')?.visible);checkControl('galvatron','decepticon');
const position=player.position.clone();m.adapter.takeControl('ratchet');checkControl('galvatron','decepticon');assert(player.position.distanceTo(position)<.001,'invalid internal handoffs cannot teleport the player');
for(let i=0;i<4;i++){tap('KeyS');click('switch-buddy');frames(1);checkControl('galvatron','decepticon');}
assert.match(getElement('notice').textContent,/last surviving Decepticon/i);assert.doesNotMatch(getElement('notice').textContent,/on missions|waiting for Ratchet/i);assert(getElement('switch-buddy').disabled);assert.match(getElement('buddy-status').textContent,/LAST SURVIVING DECEPTICON/);
m.adapter.takeControl('megatron');checkControl('galvatron','decepticon');assert.equal(m.vitals.get('megatron').health,0,'a control transfer cannot revive a destroyed teammate');
m.vitals.get('galvatron').energy=m.vitals.get('galvatron').maxEnergy;m.recall('ratchet');battle.damage('galvatron',1e9);tap('KeyS');frames(1);checkControl('galvatron','decepticon');assert(!battle.alive('galvatron'));assert.match(getElement('notice').textContent,/squad has been defeated/i);
// The same last-survivor rule and internal faction boundary apply to Autobots.
fresh('autobot');casualties('autobot',['optimus']);tap('KeyS');frames(1);checkControl('optimus','autobot');assert.match(getElement('notice').textContent,/last surviving Autobot/i);m.adapter.takeControl('megatron');checkControl('optimus','autobot');
// A genuinely busy living ally gets a different message, and returns to normal cycling.
fresh('autobot');casualties('autobot',['optimus','ironhide']);assert(m.assign('metal',['ironhide']).ok);tap('KeyS');checkControl('optimus','autobot');assert.match(getElement('notice').textContent,/on missions or recovering/i);m.recall('ironhide');tap('KeyS');frames(1);checkControl('ironhide','autobot');tap('KeyS');frames(1);checkControl('optimus','autobot');
battle.damage('optimus',1e9);frames(1);checkControl('ironhide','autobot');assert(!m.adapter.rootFor('optimus'),'automatic casualty handoff leaves the destroyed model inactive');
// Deliberate faction buttons still work; only automatic transfers are faction-locked.
click('choose-blitzwing');frames(1);assert.equal(m.adapter.faction(),'decepticon');assert(battle.alive(m.adapter.current()));
console.log('PASS: last-surviving Galvatron/Optimus, keyboard/button switching with Ratchet support present, cross-faction/dead internal handoff rejection, accurate busy/defeated states, clean player models, normal cycling, casualty handoff and deliberate faction selection.');
