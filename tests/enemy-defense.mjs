import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createBattleMode} from '../dist/battle-mode.js';
import {createTransformerVitals} from '../dist/transformer-vitals.js';

const definitions=[
  {id:'optimus',name:'Optimus',faction:'autobot',height:6},
  {id:'starscream',name:'Starscream',faction:'decepticon',height:6},
  {id:'megatron',name:'Megatron',faction:'decepticon',height:6}
];
const scene=new T.Scene(),player=new T.Group(),models=Object.fromEntries(definitions.map(d=>[d.id,new T.Group()]));
player.position.set(100,0,0);player.add(models.optimus);scene.add(player);
const vitals=createTransformerVitals(definitions),rigs=new Map(),shots=[];
const rig=id=>{if(!rigs.has(id))rigs.set(id,{current:0,target:0,progress:0});return rigs.get(id);};
const ready=id=>rig(id).current===rig(id).target;
let wall=false,aim=new T.Vector3(5,0,65);
const world={life:{people:[]},obstacles:{nearby:()=>wall?[{x:100,z:20,hx:20,hz:2,height:30}]:[]},avoid(){},resolve(){},surfaceAt:()=>({y:0}),flightFloor:()=>65};
const battle=createBattleMode(T,{scene,world,definitions,models,document:null,layout:{height:()=>0,clampPosition(){},regionAt:()=> 'GRASSLAND'},adapter:{
  current:()=> 'optimus',faction:()=> 'autobot',player:()=>player,vitals:()=>vitals,exhausted:()=>false,
  roster:side=>definitions.filter(d=>d.faction===side).map(d=>d.id),allies:()=>[{id:'optimus',root:player}],
  store:id=>scene.add(models[id]),route:(s,g)=>g,baseForm:()=>0,travelForm:id=>id==='starscream'?2:1,
  evasionForm:id=>id==='starscream'?2:1,form:id=>rig(id).current,ready,canFly:id=>id==='starscream',
  airborne:id=>ready(id)&&rig(id).current===2,mobile:()=>true,
  pose:(id,form,dt,phase,speed,snap)=>{
    const r=rig(id);
    if(snap){r.current=r.target=form;r.progress=0;return;}
    if(r.target!==form){r.target=form;r.progress=0;}
    if(r.current!==r.target){r.progress+=dt;if(r.progress>=.8)r.current=r.target;}
  },
  canFire:()=>true,weaponReady:id=>ready(id)&&rig(id).current===0,
  fire:(id,target)=>shots.push({id,target:target.clone(),y:battle.actors.get(id)?.root.position.y}),
  aim:()=>aim.clone(),damageFor:()=>200,notice(){},onDestroyed(){}
}});
const advance=(seconds)=>{for(let t=0;t<seconds;t+=.1)battle.update(.1);};
battle.setEnabled(true);
assert.equal(vitals.get('optimus').maxHealth,5400,'Optimus has triple his previous health');
assert.equal(vitals.get('megatron').maxHealth,5700,'Decepticons get the same durability increase');
const seeker=battle.actors.get('starscream'),tank=battle.actors.get('megatron');
seeker.root.position.set(100,0,65);seeker.state='planning';seeker.until=1000;tank.root.position.set(-1500,0,0);
const hp=vitals.get('starscream').health;
wall=true;battle.shoot();advance(.4);assert(!seeker.reaction,'a shot blocked far away does not trigger an enemy behind a wall');
wall=false;battle.shoot();assert.equal(vitals.get('starscream').health,hp,'this shot is a near miss');
assert(seeker.reaction,'near misses wake a planning enemy');assert.equal(seeker.attacker,'optimus');
const reaction=seeker.reaction;advance(.4);
assert.equal(rig('starscream').target,2,'a grounded Seeker transforms into its native jet');
assert.equal(seeker.root.position.y,0,'an unfinished jet transformation cannot take off');
assert.equal(seeker.velocity.length(),0,'no sliding during transformation');
advance(1);assert(seeker.root.position.y>0,'a completed jet takes off gradually');
battle.damage('starscream',1,'optimus');assert.equal(seeker.reaction,reaction,'repeated hits do not restart the transformation');
const position=seeker.root.position.clone();advance(1);assert(seeker.root.position.distanceTo(position)>5,'the jet actually evades');
advance(12);
assert(shots.some(s=>s.id==='starscream'),'the Seeker returns fire after evading');
assert(shots.filter(s=>s.id==='starscream').every(s=>s.y<2.1),'it lands before fighting as a robot');
assert.equal(battle.nextEncounter>battle.time,true,'local defense does not launch a global raid');
// A vehicle under fire switches to a robot rather than endlessly restarting its vehicle mode.
tank.root.position.set(100,0,45);tank.state='returning';tank.until=battle.time+1000;
rig('megatron').current=rig('megatron').target=1;
battle.damage('megatron',1,'optimus');advance(.2);
assert.equal(rig('megatron').target,0,'returning vehicles also react to being shot');
advance(3);assert(shots.some(s=>s.id==='megatron'),'a returning unit can fight back');
// Living repairs clamp, and neither repairs nor energy can revive a casualty.
const v=vitals.get('megatron');v.health=v.maxHealth-5;
assert.equal(vitals.repair('megatron',100),5);assert.equal(v.health,v.maxHealth);
battle.damage('megatron',1e9,'optimus');assert.equal(vitals.repair('megatron',1e9),0);assert.equal(vitals.restore('megatron',1),0);
assert.equal(v.state,'destroyed');assert(!battle.alive('megatron'));
console.log('PASS: close misses and hits interrupt planning/returning, native transform/evade/land/counterfire, no transform restarts, quiet raid schedule, triple durability and no resurrection.');
