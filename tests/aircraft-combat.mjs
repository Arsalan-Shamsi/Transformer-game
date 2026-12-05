import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createBattleMode} from '../dist/battle-mode.js';
import {createTransformerVitals} from '../dist/transformer-vitals.js';
import {createWorldLayout} from '../dist/world-layout.js';
import {createCivilianFlights} from '../dist/civilian-flights.js';

const defs=[{id:'optimus',name:'Optimus',faction:'autobot',height:6},{id:'megatron',name:'Megatron',faction:'decepticon',height:6}];
const scene=new T.Scene(),layout=createWorldLayout(T),models=Object.fromEntries(defs.map(d=>[d.id,new T.Group()])),vitals=createTransformerVitals(defs),player=new T.Group();player.position.set(100,0,0);scene.add(player);player.add(models.optimus);
const aircraft=Array.from({length:3},()=>{const root=new T.Group(),body=new T.Mesh(new T.BoxGeometry(4,8,40),new T.MeshStandardMaterial());body.position.y=5;root.add(body);scene.add(root);return root;});
const flights=createCivilianFlights(T,{root:scene,layout,aircraft}),plane=flights.flights[0];
const elements=new Map(),document={getElementById(id){if(!elements.has(id))elements.set(id,{hidden:true,dataset:{},textContent:'',addEventListener(){}});return elements.get(id);}};
let blocked=false,canFire=true;
const world={transport:{flights},life:{people:[]},obstacles:{nearby:()=>blocked?[{x:100,z:30,hx:8,hz:1,height:30}]:[]},resolve(){},avoid(){},surfaceAt:()=>({y:0}),flightFloor:()=>65};
const adapter={current:()=> 'optimus',faction:()=> 'autobot',player:()=>player,vitals:()=>vitals,exhausted:()=>false,baseForm:()=>0,canFly:()=>false,roster:side=>defs.filter(d=>d.faction===side).map(d=>d.id),allies:()=>[{id:'optimus',root:player}],store:id=>scene.add(models[id]),route:(s,g)=>g,travelForm:()=>1,pose(){},damageFor:()=>200,canFire:()=>canFire,weaponReady:()=>false,aim:()=>new T.Vector3(0,0,1),notice(){},onDestroyed(){}};
const battle=createBattleMode(T,{scene,world,layout,definitions:defs,models,adapter,document});
function place(){flights.reset();plane.model.position.set(100,0,70);plane.state='parked';}
battle.setEnabled(false);place();assert(!battle.root.visible);assert(battle.shoot());assert.equal(plane.health,800);assert.equal(battle.feedback.last.target,plane.name);assert.equal(battle.lastPlayerShot.hit,plane.id);assert(battle.shotRoot.children.some(m=>m.visible),'laser is visible during Free Roam');assert(!battle.shoot());
battle.update(.4);assert.equal(battle.time,0,'Free Roam does not run the battle simulation');assert(battle.shoot());assert.equal(plane.health,600,'free-mode shot cooldown advances');
battle.workshop.progress.levels.optimus=2;battle.update(.4);assert(battle.shoot());assert.equal(plane.health,360,'the same purchased weapon multiplier applies to airplane HP');assert.equal(battle.feedback.last.damage,240);assert.equal(battle.workshop.progress.tokens,0);
canFire=false;battle.update(.4);assert(!battle.shoot());assert.equal(plane.health,360);canFire=true;
blocked=true;assert(battle.shoot());assert.equal(plane.health,360);assert.equal(battle.feedback.last.type,'miss');assert(battle.feedback.last.blocked);blocked=false;
battle.update(.4);const hit=battle.aimHit(new T.Vector3(100,3.3,0),new T.Vector3(0,0,1),360);assert.equal(hit.kind,'aircraft');assert.equal(hit.id,plane.id);
assert(battle.shoot({from:new T.Vector3(100,3.3,0),direction:new T.Vector3(0,0,1),range:360,trace:false,external:true}));assert.equal(plane.health,120);assert.equal(battle.feedback.last.damage,240);
battle.update(.4);assert(battle.shoot());assert.equal(plane.health,0);assert.equal(plane.state,'crashing');assert.equal(battle.feedback.last.damage,120);assert.equal(battle.workshop.progress.tokens,0,'airliner destruction awards no faction-defeat tokens');
battle.update(.2);assert(battle.shotRoot.children.every(m=>!m.visible),'free-mode traces expire');

battle.setEnabled(true);battle.workshop.progress.levels.optimus=0;place();const enemy=battle.actors.get('megatron');enemy.root.position.set(100,0,120);vitals.get('megatron').energy=0;const hp=vitals.get('megatron').health;assert(battle.shoot());assert.equal(plane.health,800);assert.equal(vitals.get('megatron').health,hp,'the nearer airplane stops the ray before the enemy behind it');assert.equal(battle.workshop.progress.tokens,0);
console.log('PASS: native laser damage in Free Roam and Battle, visible/fading free-mode traces, cooldown, upgraded strength, blocked hits, cannon aim ray, remaining-HP damage clamp, no bounty tokens, and nearest-target occlusion.');
