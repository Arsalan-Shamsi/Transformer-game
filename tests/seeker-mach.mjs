import assert from 'node:assert/strict';
import {frames,key,getScene,getElement} from './startup.mjs';
const scene=getScene();assert.equal(scene.userData.seekerFlight.topSpeed,1029);assert.deepEqual(Array.from(scene.userData.seekerFlight.ids),['starscream','thundercracker','skywarp','ramjet','dirge','thrust']);const player=scene.getObjectByName('Player'),click=id=>getElement(id).events.get('click')();
click('choose-blitzwing');frames(2);click('pick-starscream');frames(2);click('jet-tab');frames(150);
player.position.set(0,500,-1400); // Flight controller retains its own altitude; clear the flight path.
key('Space');frames(600);key('Space',false);frames(2);
const before=player.position.clone();key('KeyW');key('ShiftLeft');frames(145);key('KeyW',false);key('ShiftLeft',false);
const kph=Number(getElement('speed').textContent);assert(kph>3600&&kph<=3705,'Seeker reaches Mach 3');assert.equal(getElement('mach-readout').textContent,'MACH 3.00');assert(player.position.distanceTo(before)>700,'actual world movement matches high speed');frames(30);assert(Number(getElement('speed').textContent)<kph,'boost release decelerates');
click('pick-thundercracker');frames(3);assert.equal(getElement('jet-tab').hidden,false);click('pick-skywarp');frames(3);assert.equal(getElement('jet-tab').hidden,false);
console.log('PASS: actual Seeker jet reaches Mach 3, travels at high speed, displays Mach, decelerates, and all three Seekers retain native jet forms.');
