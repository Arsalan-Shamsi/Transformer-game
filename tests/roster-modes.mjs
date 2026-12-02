import assert from 'node:assert/strict';
import {frames,key,getScene,getElement as el} from './startup.mjs';

const scene=getScene(),models=scene.userData.transformerModels,player=scene.children.find(o=>o.name==='Player'),followers=scene.userData.followerStates;
const click=id=>el(id).events.get('click')(),tap=code=>{key(code);key(code,false);};
const deployed=id=>models[id].parent?.visible&&models[id].parent?.userData.actor===id;
const initialModelCount=Object.keys(models).length;
click('open-roster-mode');frames(1);
const pausedPosition=player.position.clone(),pausedClock=el('world-time').textContent,pausedCharacter=el('character-name').textContent;
key('KeyW');tap('KeyS');tap('KeyT');tap('Digit2');frames(15);key('KeyW',false);
assert.ok(player.position.equals(pausedPosition),'roster screen pauses movement');
assert.equal(el('world-time').textContent,pausedClock,'roster screen pauses day and night');
assert.equal(el('character-name').textContent,pausedCharacter,'game hotkeys cannot change the character behind the menu');
click('start-g1');frames(1);
assert.equal(scene.userData.rosterMode,'g1');
assert.equal(el('roster-modes').hidden,true);
assert.equal(scene.userData.activeRosters.autobots.length,61);
assert.equal(scene.userData.activeRosters.decepticons.length,48);
assert.equal(followers.filter(s=>s.root.visible).length,56,'classic Autobots deploy together, with tapes in the chest');
assert.ok(deployed('optimus')&&deployed('arcee')&&deployed('hotrod')&&deployed('omega'));
for(const id of ['fortressmaximus','chromedome','computron']){assert.equal(el('pick-'+id).hidden,true);click('pick-'+id);assert.equal(el('character-name').textContent,'OPTIMUS PRIME','excluded models cannot be selected');}
const seen=new Set();
for(let i=0;i<57;i++){seen.add(player.userData.actor);tap('KeyS');}
assert.equal(seen.size,57,'S cycles every deployed classic Autobot without unlocking extra models');
tap('Digit2');frames(1);
assert.equal(followers.filter(s=>s.root.visible).length,41,'classic Decepticons deploy together, with six tapes stored');
for(const id of ['megatron','soundwave','razorclaw','scrapper'])assert.ok(deployed(id));
assert.equal(el('pick-abominus').hidden,true);assert.equal(el('pick-devastator').hidden,false);assert.equal(el('pick-predaking').hidden,false);
click('pick-soundwave');frames(1);tap('Digit5');tap('Digit6');frames(2);
for(const id of ['slugfest','overkill']){assert.equal(el('eject-'+id).hidden,true);assert.equal(models[id].visible,false);assert.ok(!deployed(id),'excluded cassette keyboard shortcuts cannot bypass the preset');}
tap('KeyM');click('start-all');frames(1);
assert.equal(scene.userData.rosterMode,'all');
assert.equal(Object.keys(models).length,initialModelCount,'switching presets never deletes an existing model');
assert.equal(initialModelCount,193);
assert.equal(followers.filter(s=>s.root.visible).length,65,'all Decepticons return immediately');
assert.ok(deployed('scorponok')&&deployed('hungurrr')&&deployed('sixshot'));
assert.equal(el('pick-abominus').hidden,false);
click('choose-optimus');frames(1);
assert.equal(followers.filter(s=>s.root.visible).length,105,'all Autobots return immediately');
assert.ok(deployed('fortressmaximus')&&deployed('scattershot'));
click('vehicle-tab');frames(140);key('KeyW');frames(60);key('KeyW',false);frames(10);
assert.ok(scene.userData.trailer.group.visible);
assert.ok(scene.userData.trailer.group.userData.distance>1);
assert.ok(scene.userData.testCamera.position.y-player.position.y>7,'truck camera sees over the trailer');
const resumedPosition=player.position.clone();tap('KeyM');frames(5);tap('Escape');assert.equal(el('roster-modes').hidden,true);assert.ok(player.position.equals(resumedPosition),'Escape resumes without resetting the squad');
console.log('PASS: startup choice, paused menu, both classic factions, complete switching cycle, cassette/combiners filtering, full-roster restoration and trailer camera.');
