import assert from 'node:assert/strict';
import {setup} from './enemy-operations-fixture.mjs';

for(const side of ['autobot','decepticon']){
 const f=setup({side,count:8}),{battle,layout,advance}=f;
 assert([...battle.actors.values()].some(a=>a.root.position.x>8250),'enemy squads are present on Sunreach from deployment');
 for(const a of battle.actors.values()){assert(!layout.isWater(a.root.position.x,a.root.position.z));assert.equal(a.root.position.y,layout.height(a.root.position.x,a.root.position.z),'native ground spawn');assert.equal(f.forms.get(a.id).current,0);}
 const mover=[...battle.actors.values()].find(a=>!f.adapter.canFly(a.id)&&a.root.position.x<6500&&battle.operations.plans.get(a.id).job.goal.x>8250);
 assert(mover,'a ground unit has a real mainland-to-island assignment');
 let bridge=false,island=false,maxX=mover.root.position.x;const start=mover.root.position.clone();
 advance(100,.25,()=>{const p=mover.root.position;maxX=Math.max(maxX,p.x);if(p.x>3500&&p.x<7400){bridge=true;assert(Math.abs(p.z-layout.bridge.z)<layout.bridge.width/2,'road unit remains on the bridge');}if(p.x>8250)island=true;});
 assert(mover.root.position.distanceTo(start)>200,'quiet patrols move instead of standing at a planning table');
 assert.equal(battle.operations.plans.get(mover.id).job.region,'desert','a long assignment survives the former 90-second planning timer');
 advance(1100,.25,()=>{const p=mover.root.position;maxX=Math.max(maxX,p.x);if(p.x>3500&&p.x<7400){bridge=true;assert(Math.abs(p.z-layout.bridge.z)<layout.bridge.width/2);}if(p.x>8250)island=true;});
 assert(bridge,'the ground patrol physically crosses the sea bridge');assert(island&&maxX>8500,'the ground patrol reaches Sunreach without teleporting');assert.equal(f.waterHits.length,0,'ground units never shortcut through the ocean');
 const flyer=[...battle.actors.values()].find(a=>f.adapter.canFly(a.id));assert.equal(f.forms.get(flyer.id).current,2);assert(flyer.root.position.y>layout.height(flyer.root.position.x,flyer.root.position.z)+30);
 const mainland=[...battle.operations.zones.forest][0];battle.operations.assign(mover,'patrol','forest');let returned=false;
 advance(1400,.25,()=>{if(mover.root.position.x<2380)returned=true;});assert(returned,'island units can patrol back to the mainland over the same road network');
 assert(!f.ui.get('battle-objective').textContent.includes('planning'));assert.match(f.ui.get('battle-objective').textContent,/patrolling/);
 for(const a of battle.actors.values())assert([...a.root.position,...a.velocity].every(Number.isFinite));
 console.log('PASS:',side==='autobot'?'Decepticon':'Autobot','enemies deploy on both landmasses, patrol in native forms, cross the real bridge both ways, finish long journeys and avoid the ocean.');
}

// A road path must allow the last off-road approach to a remote resource.
const f=setup({count:1}),unit=[...f.battle.actors.values()][0],goal=new f.T.Vector3(10400,f.layout.height(10400,1000),1000),path=f.roads.path(unit.root.position,goal);
unit.root.position.copy(path.at(-1));unit.root.position.y=f.layout.height(unit.root.position.x,unit.root.position.z);unit.roadPath=path;unit.roadIndex=path.length-1;unit.roadGoal=goal.clone();unit.roadTimer=0;
assert(f.roads.guide(unit,goal,.1).distanceTo(goal)<1e-6,'final road waypoint hands over to the off-road goal rather than restarting the path forever');
console.log('PASS: road-to-resource final approach.');
