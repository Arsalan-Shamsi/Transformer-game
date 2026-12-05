import {createFramePacing} from '../dist/render-performance.js';
import * as movementProfiles from '../dist/movement-profiles.js';
// Logic regression for a real Three.Clock's zero-duration startup frame.
// Run: node tests/startup.mjs. This does not verify WebGL rendering.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as THREE from '../dist/vendor/three.module.min.js';
import {createBlitzwing} from '../dist/blitzwing.js';
import {createIronhide} from '../dist/ironhide.js';
import {createMegatron} from '../dist/megatron.js';
import {createSeeker} from '../dist/seekers.js';
import {createAutobot} from '../dist/autobots.js';
import {createCassetteCharacter} from '../dist/soundwave.js';
import {createConstructicon,createDevastator,constructiconIds} from '../dist/constructicons.js';
import {createOmegaSupreme,createLaserCannon} from '../dist/omega-supreme.js';
import * as classicData from '../dist/g1-catalog.js';
import {createClassicRig} from '../dist/g1-rigs.js';
import {createClassicCombiner} from '../dist/g1-combiners.js';
import {createWorldLayout} from '../dist/world-layout.js';
import {createExpandedWorld} from '../dist/expanded-world.js';
import {createDayNightCycle} from '../dist/day-night.js';
import {createRoadConvoy} from '../dist/road-convoy.js';
import {createOptimusTrailer} from '../dist/optimus-trailer.js';
import {createActorLod} from '../dist/actor-lod.js';
import {createStartupWarmup,createGpuWarmup} from '../dist/startup-warmup.js';
import {createRosterPresets} from '../dist/roster-modes.js';
import {createMissionSystem} from '../dist/missions.js';
import {createBaseBuilding} from '../dist/base-building.js';
import {createVehicleHeadlights} from '../dist/vehicle-headlights.js';
import {createCharacterWeapons} from '../dist/character-weapons.js';
import {createOptimusJointTest} from '../dist/optimus-joint-test.js';
import {createBattleMode} from '../dist/battle-mode.js';
import {createTransformerBehavior} from '../dist/transformer-behavior.js';

assert.equal(new THREE.Clock().getDelta(),0,'Three.Clock starts at zero');
const elements=new Map(),events=new Map();
const html=fs.readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
function element(){const classes=new Set();return {style:{},dataset:{},textContent:'',classList:{add:n=>classes.add(n),remove:n=>classes.delete(n),toggle(n,on){if(on)classes.add(n);else classes.delete(n);},contains:n=>classes.has(n)},setAttribute(){},events:new Map(),addEventListener(name,fn){const previous=this.events.get(name);this.events.set(name,previous?event=>{previous(event);fn(event);}:fn);},querySelector:()=>element(),focus(){}};}
for(const match of html.matchAll(/\bid="([^"]+)"/g))elements.set(match[1],element());
let nextFrame,scene,renderCount=0,testTime=0;
class Renderer{
  shadowMap={};setPixelRatio(){}setSize(){}
  render(s,c){scene=s;s.userData.testCamera=c;if(s.matrixWorldAutoUpdate)s.updateMatrixWorld(true);c.updateMatrixWorld(true);s.traverse(object=>assert.ok([...object.position,...object.quaternion,...object.scale,...object.matrixWorld.elements].every(Number.isFinite),`invalid transform: ${object.name||object.type}`));renderCount++;}
}
class Clock{tick=0;getDelta(){const dt=this.tick++%5===0?0:1/60;testTime+=dt*1000;return dt;}}
const context=vm.createContext({console,AbortController,AbortSignal,__renderPerformance:{createFramePacing},__warmup:{createStartupWarmup,createGpuWarmup},__movement:movementProfiles,__jointTest:{createOptimusJointTest},__weapons:{createCharacterWeapons},__battle:{createBattleMode},__THREE:{...THREE,WebGLRenderer:Renderer,Clock},__blitzwing:{createBlitzwing},__ironhide:{createIronhide},__megatron:{createMegatron},__seekers:{createSeeker},__autobots:{createAutobot},__cassettes:{createCassetteCharacter},__constructicons:{createConstructicon,createDevastator,constructiconIds},__omega:{createOmegaSupreme,createLaserCannon},__catalog:classicData,__classic:{createClassicRig},__combiners:{createClassicCombiner},__worldLayout:{createWorldLayout},__expandedWorld:{createExpandedWorld},__dayNight:{createDayNightCycle},__roadConvoy:{createRoadConvoy},__trailer:{createOptimusTrailer},__actorLod:{createActorLod},__rosterModes:{createRosterPresets},__missions:{createMissionSystem},__vehicleLights:{createVehicleHeadlights},__behavior:{createTransformerBehavior},__baseBuilding:{createBaseBuilding:(T,options)=>createBaseBuilding(T,{...options,adapter:{...options.adapter,now:()=>testTime}})},window:{performance:{now:()=>testTime},innerWidth:1280,innerHeight:800,devicePixelRatio:1,addEventListener:(name,fn)=>events.set(name,fn)},document:{body:{dataset:{}},getElementById:id=>elements.get(id)||null,querySelectorAll:()=>[],addEventListener(){}},requestAnimationFrame:fn=>{nextFrame=fn;}});
let source=fs.readFileSync(new URL('../release/review.bundle.js',import.meta.url),'utf8');
source=source.replace('__reviewModules["game.js"]=(async ()=>{','__reviewModules["vendor/three.module.min.js"].WebGLRenderer=__THREE.WebGLRenderer;__reviewModules["vendor/three.module.min.js"].Clock=__THREE.Clock;__reviewModules["game.js"]=(async ()=>{');
try{await vm.runInContext(source,context);}catch(error){throw Error(error.message);}
function frames(count){for(let i=0;i<count;i++){assert.equal(typeof nextFrame,'function','game keeps scheduling frames');const fn=nextFrame;nextFrame=null;fn();}}
function key(code,down=true,repeat=false){events.get(down?'keydown':'keyup')({code,repeat,target:{tagName:'CANVAS'},preventDefault(){}});}
assert.equal(elements.get('roster-modes').hidden,false,'startup asks for a roster before playing');
assert.equal(elements.get('start-all').disabled,true,'play is locked during preparation');
elements.get('start-all').events.get('click')();assert.equal(elements.get('roster-modes').hidden,false,'early clicks cannot start simulation');
let loadingFrames=0;while(elements.get('start-all').disabled&&loadingFrames++<1000)frames(1);
assert.equal(elements.get('start-all').disabled,false,'all preparation finishes before choosing');
assert(testTime>=12000,'loading remains visible through its preparation interval');
assert.equal(scene.userData.loadingStats.worldViews,16,'all scenery views finish before play');
assert(scene.userData.startup.ready);assert(scene.userData.loadingStats.preparedPoses>200);
assert(scene.userData.loadingStats.cacheBytes<=scene.userData.loadingStats.budgetBytes);
assert.equal(scene.userData.airportFlights.time,0,'aircraft schedules pause during loading');
assert.equal(scene.userData.battle.time,0,'combat pauses during loading');
const warmupRenderCount=renderCount;
elements.get('start-all').events.get('click')();
frames(1);
assert.ok(elements.get('loading').classList.contains('done'),'startup reaches its first rendered frame');
assert.ok(scene.children.find(o=>o.name==='Companion'),'Ironhide companion exists');
for(const name of ['Wheeljack','Ratchet','Bumblebee','Omega Supreme','Jazz','Sideswipe','Mirage','Bluestreak','Sunstreaker','Brawn']){let model;scene.traverse(o=>{if(o.name===name)model=o;});assert.ok(model&&model.parent.visible&&model.parent.name.startsWith('Formation'),'new Autobots spawn with the initial squad');}
key('KeyW');frames(75);key('KeyW',false);frames(30);
key('KeyS');key('KeyS',false);frames(10);assert.equal(elements.get('character-name').textContent,'IRONHIDE');
key('KeyS');key('KeyS',false);frames(10);assert.equal(elements.get('character-name').textContent,'WHEELJACK');
key('Digit1');key('Digit1',false);frames(10);assert.equal(elements.get('character-name').textContent,'OPTIMUS PRIME');
assert.equal(renderCount-warmupRenderCount,136);
console.log('PASS: startup, movement, following, and both control handoffs stay finite with zero-duration frames.');
export {frames,key};
export const getScene=()=>scene;
export const getElement=id=>elements.get(id);
export const dispatchWindow=(name,event={})=>events.get(name)?.(event);

export const advanceTime=milliseconds=>{testTime+=milliseconds;};

key('KeyM');key('KeyM',false);elements.get('experience-battle').events.get('click')();elements.get('start-s1').events.get('click')();frames(2);assert(scene.userData.battle.actors.has('megatron'));assert(scene.userData.battle.actors.has('starscream'));assert([...scene.userData.battle.actors.values()].some(a=>a.root.position.x>8250));assert(scene.userData.battle.operations);assert(scene.userData.battle.workshop);assert.equal(scene.userData.expandedWorld.neighborhood.houses.length,10);assert.equal(scene.userData.expandedWorld.transport.aircraft.length,3);assert.equal(scene.userData.railway.trains.length,3);assert(scene.userData.airportFlights.flights.every(f=>f.maxHealth===1000));assert(scene.userData.airportFlights.flights.some(f=>f.state==='cruise'));console.log('PASS: standalone review bundle starts the complete game with airport, station, railway services, shopping district, island patrols and weapon upgrades.');
