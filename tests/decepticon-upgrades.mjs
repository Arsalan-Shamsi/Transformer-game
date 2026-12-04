import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createBattleMode} from '../dist/battle-mode.js';
import {createTransformerVitals} from '../dist/transformer-vitals.js';
import {weaponProfile} from '../dist/character-weapons.js';

const definitions=[{id:'megatron',name:'Megatron',faction:'decepticon',height:6},{id:'starscream',name:'Starscream',faction:'decepticon',height:6},{id:'optimus',name:'Optimus Prime',faction:'autobot',height:6},{id:'ironhide',name:'Ironhide',faction:'autobot',height:6}];
const scene=new T.Scene(),player=new T.Group(),models=Object.fromEntries(definitions.map(d=>[d.id,new T.Group()])),vitals=createTransformerVitals(definitions);
player.position.set(100,0,0);player.add(models.megatron);scene.add(player);
const resident={model:new T.Group()};resident.model.position.set(100,.22,1);
const elements=new Map(),document={body:{dataset:{}},getElementById(id){if(!elements.has(id))elements.set(id,{hidden:true,dataset:{},textContent:'',events:new Map(),addEventListener(name,fn){this.events.set(name,fn);},focus(){}});return elements.get(id);}};
const world={life:{people:[]},neighborhood:{resident},obstacles:{nearby:()=>[]},resolve(){},avoid(){},surfaceAt:()=>({y:0}),flightFloor:()=>65};
const byId=new Map(definitions.map(d=>[d.id,d])),adapter={current:()=> 'megatron',faction:()=> 'decepticon',player:()=>player,vitals:()=>vitals,exhausted:id=>vitals.isExhausted(id),baseForm:()=>0,canFly:()=>false,
 roster:side=>definitions.filter(d=>d.faction===side).map(d=>d.id),allies:()=>[{id:'megatron',root:player}],store:id=>scene.add(models[id]),route:(s,g)=>g,travelForm:()=>1,pose(){},weaponReady:()=>false,
 damageFor:id=>weaponProfile(byId.get(id)).damage,canFire:()=>true,aim:()=>new T.Vector3(0,0,1),workshopAvailable:()=>true,notice(){},onDestroyed(){}};
const battle=createBattleMode(T,{scene,world,layout:{height:()=>0,clampPosition(){},regionAt:()=> 'CITY'},definitions,models,adapter,document});battle.setEnabled(true);
const optimus=battle.actors.get('optimus'),ironhide=battle.actors.get('ironhide');optimus.root.position.set(100,0,60);ironhide.root.position.set(-500,0,0);
vitals.get('optimus').energy=0;vitals.get('optimus').health=100;
assert(battle.shoot());assert(!battle.alive('optimus'));assert.equal(battle.workshop.progress.tokens,1,'actual Autobot destruction credits the controlled Decepticon');assert.equal(battle.feedback.last.tokens,1);
assert(battle.workshop.interact());assert(!elements.get('weapon-shop-upgrade').disabled);elements.get('weapon-shop-upgrade').events.get('click')();
assert.equal(battle.workshop.level('megatron'),1);assert.equal(battle.weaponDamageFor('megatron'),440);assert.equal(battle.workshop.progress.tokens,0);assert.match(elements.get('weapon-shop-status').textContent,/defeat an Autobot/);
battle.workshop.close();ironhide.root.position.set(100,0,60);vitals.get('ironhide').energy=0;const before=vitals.get('ironhide').health;battle.update(.4);assert(battle.shoot());assert.equal(before-vitals.get('ironhide').health,440,'the upgraded Decepticon weapon deals real extra damage');
assert.equal(battle.workshop.progress.tokens,0,'a nonfatal hit is not a defeat');
battle.damage('ironhide',1e9,'starscream');assert.equal(battle.workshop.progress.tokens,0,'a companion cannot claim player tokens');
battle.reset();assert.equal(battle.workshop.level('megatron'),1);assert.equal(battle.weaponDamageFor('megatron'),440);
console.log('PASS: actual Decepticon shot earns an Autobot bounty, E-shop upgrade spends it, the weapon deals 440 real damage, and companion kills, nonfatal hits and redeployment preserve the same ownership rules.');
