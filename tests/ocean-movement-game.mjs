import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {getScene,getElement,frames,key} from './startup.mjs';
const scene=getScene(),layout=scene.userData.layout,world=scene.userData.expandedWorld,missions=scene.userData.missions,player=scene.getObjectByName('Player');
const click=id=>getElement(id).events.get('click')(),tap=code=>{key(code);key(code,false);};
click('pick-metroplex');frames(3);tap('Home');frames(2);
const before=player.position.clone(),gait=scene.userData.movementProfiles.gait('metroplex');
key('KeyW');frames(85);key('KeyW',false);
assert(player.position.distanceTo(before)>30,'the actual city Titan covers a large distance in a short walking interval');assert(gait.stepLength>35);
assert(getElement('transform').disabled,'the existing Titan form lock remains in place');
// Water has a real shoreline for ground units, while the bridge is dry and supported.
const wet=new T.Vector3(5500,layout.seaLevel,0);assert(world.resolveShoreline(wet));assert(!layout.isWater(wet.x,wet.z));
assert.equal(world.surfaceAt(5500,190).kind,'bridge');assert.equal(world.surfaceAt(5500,190).y,layout.bridgeHeight(5500));
assert(world.flightFloor(5500,0,65)>=layout.seaLevel+65,'aircraft clear the sea surface rather than following the seabed');
function fly(id){
  click('pick-'+id);frames(3);click('jet-tab');frames(155);tap('Home');
  key('Space');key('ShiftLeft');frames(310);key('Space',false);key('ShiftLeft',false);
  key('KeyW');key('ShiftLeft');frames(245);key('KeyW',false);key('ShiftLeft',false);
  const speed=Number(getElement('speed').textContent);assert(speed>=1400&&speed<=1441,id+' reaches the boosted 400 m/s jet speed');
}
fly('skyfire');frames(180);assert(Number(getElement('speed').textContent)<=580,'boost release returns toward the faster normal cruise');
player.position.set(5500,300,0);frames(2);assert(player.position.y>layout.seaLevel+50);assert.equal(getElement('world-location').textContent,'AZURE OCEAN');
click('robot-tab');frames(5);assert.equal(missions.adapter.form('skyfire'),2,'aircraft keep flying when a ground transformation is requested over open water');
tap('Home');click('robot-tab');frames(260);
click('choose-blitzwing');frames(3);fly('blitzwing');
assert.equal(scene.userData.seekerFlight.topSpeed,1029,'the original Seeker Mach 3 limit remains unchanged');
assert.deepEqual(Array.from(scene.userData.seekerFlight.ids),['starscream','thundercracker','skywarp','ramjet','dirge','thrust']);
console.log('PASS: actual Titan stride travel, shore/bridge support, ocean flight clearance, Skyfire and Blitzwing faster flight, safe landing restrictions, HUD regions and preserved Seeker Mach 3.');
