import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createBattleMode} from '../dist/battle-mode.js';
import {createTransformerVitals} from '../dist/transformer-vitals.js';
const scene=new T.Scene(),definitions=[{id:'optimus',name:'Optimus',faction:'autobot',height:6},{id:'megatron',name:'Megatron',faction:'decepticon',height:6},{id:'starscream',name:'Starscream',faction:'decepticon',height:6}];
const models=Object.fromEntries(definitions.map(d=>[d.id,new T.Group()])),player=new T.Group();player.position.set(100,0,0);player.add(models.optimus);scene.add(player);
const person={model:new T.Group(),limbs:[]};person.model.position.set(100,0,30);
const vitals=createTransformerVitals(definitions);let current='optimus',blocked=false,dead=[],aim=new T.Vector3(0,0,1),poses=[];
const world={life:{people:[person]},obstacles:{nearby:()=>blocked?[{x:100,z:20,hx:5,hz:1,height:30}]:[]},resolve(){},avoid(){},surfaceAt:()=>({y:0}),flightFloor:()=>65};
const layout={height:()=>0,clampPosition(){},regionAt:()=> 'CITY'};
const battle=createBattleMode(T,{scene,world,layout,definitions,models,document:null,adapter:{current:()=>current,faction:()=>definitions.find(d=>d.id===current).faction,player:()=>player,vitals:()=>vitals,exhausted:()=>false,baseForm:()=>0,canFly:id=>id==='starscream',roster:side=>definitions.filter(d=>d.faction===side).map(d=>d.id),allies:()=>[{id:current,root:player}],store:id=>scene.add(models[id]),route:(s,g)=>g,travelForm:id=>id==='starscream'?2:1,pose:(...args)=>poses.push(args),damageFor:id=>id==='optimus'?200:400,canFire:()=>true,aim:()=>aim.clone(),notice(){},onDestroyed:id=>dead.push(id)}});
battle.setEnabled(true);const meg=battle.actors.get('megatron');meg.root.position.set(100,0,50);battle.actors.get('starscream').root.position.set(-500,0,0);
const before=vitals.get('megatron').health;
blocked=true;assert(!battle.lineClear(new T.Vector3(100,3,0),new T.Vector3(100,3,50)));battle.shoot();assert.equal(vitals.get('megatron').health,before,'walls block hits');
blocked=false;battle.update(.4);battle.shoot();assert.equal(vitals.get('megatron').health,before-200,'player fire uses this gun damage profile');
battle.damage('megatron',1e6);assert(dead.includes('megatron'));assert(!meg.root.visible);battle.update(.4);assert(!battle.alive('megatron'));
// Decepticon player fire can hit civilians without affecting friendly units.
current='megatron';player.position.set(100,0,0);battle.setEnabled(true);battle.actors.get('optimus').root.position.set(-300,0,0);battle.update(.4);aim.set(0,-2.3,30);battle.shoot();assert(person.incapacitated);assert.equal(person.model.visible,false);
// Idle planning is peaceful; raiding attacks frighten civilians and have cooldowns.
current='optimus';battle.setEnabled(true);player.position.set(-300,0,0);person.model.position.set(150,0,30);const attacker=battle.actors.get('megatron');attacker.root.position.set(150,0,0);attacker.state='raiding';attacker.cityRaid=true;attacker.until=battle.time+100;attacker.cooldown=0;battle.update(.1);assert(person.threat);assert(person.fleeUntil>battle.time);assert(person.model.userData.fleeing);assert(person.health<100);
const bird=battle.actors.get('starscream');bird.state='roaming';bird.until=battle.time+100;bird.goal.set(-1500,0,0);bird.root.position.set(-1800,0,0);battle.update(.5);assert(bird.root.position.y>0&&bird.root.position.y<=20,'real aircraft take off gradually instead of spawning high');
battle.setEnabled(false);const paused=vitals.get('optimus').health;battle.update(100);assert.equal(vitals.get('optimus').health,paused);assert(!battle.root.visible);
console.log('PASS: player hits, blocked shots, fatal damage, Decepticon civilian fire, raid panic, native aircraft takeoff, and peaceful free roam.');
