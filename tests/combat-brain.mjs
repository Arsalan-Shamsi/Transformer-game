import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createCombatBrain} from '../dist/combat-brain.js';
import {createCombatNavigation} from '../dist/combat-navigation.js';
import {createTransformerVitals} from '../dist/transformer-vitals.js';

const definitions=[{id:'optimus',faction:'autobot',height:6},{id:'ironhide',faction:'autobot',height:6},{id:'hound',faction:'autobot',height:6},{id:'megatron',faction:'decepticon',height:6},{id:'starscream',faction:'decepticon',height:6}];
const byId=new Map(definitions.map(d=>[d.id,d])),vitals=createTransformerVitals(definitions);
const unit=(id,x,z)=>{const root=new T.Group();root.position.set(x,0,z);root.userData.actor=id;return{id,root,state:'planning'};};
const player=unit('optimus',40,100),guard=unit('ironhide',0,0),scout=unit('hound',25,0),enemy=unit('megatron',0,120);
let obstacles=[],occluded=false,busy=false;
const world={life:{people:[]},obstacles:{nearby:()=>obstacles},surfaceAt:()=>({y:0})};
const layout={height:()=>0,clampPosition(){}};
function lineClear(a,b){
  if(occluded)return false;
  const ray=new T.Ray(a,b.clone().sub(a).normalize());
  for(const o of obstacles){const box=new T.Box3(new T.Vector3(o.x-o.hx,0,o.z-o.hz),new T.Vector3(o.x+o.hx,o.height,o.z+o.hz));const hit=ray.intersectBox(box,new T.Vector3());if(hit&&hit.distanceTo(a)<a.distanceTo(b)-.1)return false;}
  return true;
}
const adapter={current:()=> 'optimus',vitals:()=>vitals,baseForm:()=>0,travelForm:()=>1,profile:id=>({activity:id==='hound'?'scout':'guard'})};
const anchor=(id,r)=>r.position.clone().add(new T.Vector3(0,3,0));
const brain=createCombatBrain(T,{world,layout,adapter,definition:id=>byId.get(id),anchor,lineClear});
const order=(u,time,extra={})=>brain.think(u,{time,opponents:[enemy],squad:[guard,scout,player],companion:true,leader:player,busy,...extra});
assert.equal(order(guard,0),null,'unprovoked proximity does not begin a battle');
// Sight, not global live coordinates, is the source of target knowledge.
occluded=true;assert.equal(order(guard,1,{aggressive:true}),null,'no first acquisition through a wall');
occluded=false;enemy.root.userData.battleState='attacking';
let action=order(guard,2);assert.equal(action.target.id,'megatron');assert.equal(action.fire,false,'target acquisition has a reaction delay');
action=order(guard,3);assert(action.fire,'a settled visible target can be engaged');
const remembered=brain.memories.get('ironhide').lastSeen.clone();
occluded=true;enemy.root.position.set(80,0,150);
action=order(guard,4);assert.equal(action.state,'searching');assert.equal(action.target,null);assert.equal(action.fire,false);
assert(action.goal.distanceTo(remembered)<.01,'search goes to the last observed position, not a hidden live target');
assert.equal(order(guard,14),null,'unconfirmed sightings expire');
// Nearby incoming fire is heard, but never grants a target lock through cover.
brain.noteThreat('ironhide',new T.Vector3(50,3,150),'megatron',15);
action=order(guard,15);assert(action);assert.equal(action.target,null);assert.equal(action.fire,false);
assert.equal(brain.memories.get('ironhide').threatId,'megatron');
// Dedicated flankers choose a different lane from guards.
occluded=false;brain.clear();enemy.root.position.set(0,0,100);player.root.position.set(0,0,20);
action=order(scout,20);assert.equal(action.state,'flanking');assert(Math.abs(action.goal.x-scout.root.position.x)>10);
const guardAction=order(guard,20);assert.notEqual(action.preferredRole,guardAction.preferredRole);
// A teammate or human in the firing lane prevents a shot.
const shooter=unit('ironhide',0,0),target=unit('megatron',0,100),friend=unit('hound',0,50);
assert(!brain.laneClear(shooter,target,[shooter,target,friend]));friend.root.position.x=20;assert(brain.laneClear(shooter,target,[shooter,target,friend]));
const civilian={model:new T.Group()};civilian.model.position.set(0,0,50);world.life.people.push(civilian);assert(!brain.laneClear(shooter,target,[shooter,target]));world.life.people.length=0;
// Companions neither abandon their leader nor replace a mission's movement order.
guard.root.position.set(300,0,0);brain.noteThreat('ironhide',enemy.root.position,'megatron',30);
action=order(guard,30);assert.equal(action.state,'regrouping');assert.equal(action.fire,false);assert(action.goal.distanceTo(player.root.position)<.01);
guard.root.position.set(0,0,0);busy=true;action=order(guard,31);assert.equal(action.state,'defending-mission');assert(action.stop);assert(action.goal.distanceTo(guard.root.position)<.01);busy=false;
// Low health causes retreat, not a magic heal, and reaction decisions are throttled.
vitals.get('ironhide').health=vitals.get('ironhide').maxHealth*.2;
brain.noteThreat('ironhide',enemy.root.position,'megatron',35);const before=vitals.get('ironhide').health;
action=order(guard,35);assert.equal(action.state,'retreating');assert.equal(action.fire,false);assert.equal(vitals.get('ironhide').health,before);
const decisions=brain.decisions;for(let i=0;i<100;i++)order(guard,35);assert.equal(brain.decisions,decisions,'zero-time/render frames do not repeat expensive perception');
// Cover is a reachable position behind a real obstacle, followed by a peek.
brain.clear();guard.root.position.set(0,0,0);enemy.root.position.set(0,0,100);player.root.position.set(40,0,20);
vitals.get('ironhide').health=vitals.get('ironhide').maxHealth*.8;
obstacles=[{x:15,z:35,hx:10,hz:12,height:20}];
brain.noteThreat('ironhide',anchor('megatron',enemy.root),'megatron',36);
action=order(guard,36);assert.equal(action.state,'taking-cover');
assert(!lineClear(anchor('megatron',enemy.root),action.goal.clone().add(new T.Vector3(0,3,0))),'chosen cover actually blocks the threat');
guard.root.position.copy(action.goal);action=order(guard,37);assert.equal(action.state,'holding-cover');
action=order(guard,38.5);assert.equal(action.state,'peeking','a covered unit can leave cover for a firing opportunity');
assert(lineClear(action.goal.clone().add(new T.Vector3(0,3,0)),anchor('megatron',enemy.root)));
obstacles=[];guard.root.position.set(0,0,0);
// Real navigation routes around a solid wall and reuses its computed route.
obstacles=[{x:0,z:30,hx:12,hz:3,height:20}];
const nav=createCombatNavigation(T,{world,layout}),start=new T.Vector3(0,0,0),finish=new T.Vector3(0,0,60);
const path=nav.path(start,finish,2);assert(path.length>1,'blocked direct path gains corner waypoints');
assert(path.some(p=>Math.abs(p.x)>14),'route clears the expanded obstacle');
const whole=[start,...path];for(let i=1;i<whole.length;i++)assert(lineClear(whole[i-1].clone().add(new T.Vector3(0,2,0)),whole[i].clone().add(new T.Vector3(0,2,0))),'every leg of the detour is clear');
nav.guide('ironhide',start,finish,40);const searches=nav.searches;for(let i=0;i<20;i++)nav.guide('ironhide',start,finish,40.1);assert.equal(nav.searches,searches);
brain.clear();assert.equal(brain.memories.size,0);assert.equal(order(scout,50,{opponents:[]}),null,'reset drops old targets and routes');
console.log('PASS: peaceful default, real sight, last-seen search/expiry, hearing without x-ray vision, flanking roles, friendly/civilian firing lanes, companion leash, mission priority, retreat, bounded thinking and wall detours.');
