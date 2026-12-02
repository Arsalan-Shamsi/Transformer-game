import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createOptimusTrailer} from '../dist/optimus-trailer.js';
import {createRoadConvoy} from '../dist/road-convoy.js';
import {frames,key,getScene,getElement as el} from './startup.mjs';

const scene=getScene(),models=scene.userData.transformerModels,rosters=scene.userData.factionRosters,world=scene.userData.expandedWorld,layout=scene.userData.layout,player=scene.children.find(o=>o.name==='Player'),states=scene.userData.followerStates;
const click=id=>el(id).events.get('click')(),tap=code=>{key(code);key(code,false);};
const deployed=id=>models[id].parent?.userData.actor===id&&models[id].parent.visible;
assert.equal(Object.keys(models).length,193,'both factions and all combined forms preload before play');
for(const id of rosters.autobots)if(!models[id].userData.stored)assert.ok(deployed(id),id+' starts deployed');
assert.equal(states.filter(s=>s.root.visible).length,105,'all non-stored Autobots are in the initial world');
click('choose-blitzwing');frames(3);for(const id of rosters.decepticons)if(!models[id].userData.stored)assert.ok(deployed(id),id+' starts deployed');
assert.equal(states.filter(s=>s.root.visible).length,65,'all non-stored Decepticons deploy together');
click('choose-optimus');frames(3);for(const id of ['ravage','laserbeak','eject','rewind'])assert.equal(models[id].userData.stored,true,'cassettes keep their original chest storage');

const convoy=createRoadConvoy(T,layout),route=convoy.path(new T.Vector3(-2300,0,-200),new T.Vector3(1900,0,0));assert.ok(route.length>500);
for(const p of route)assert.ok(layout.isRoad(p.x,p.z,1.5)||layout.cityStreet(p.x,p.z),'routing uses real roads through both tunnels and the city');
assert.ok(Math.max(...route.slice(1).map((p,i)=>p.distanceTo(route[i])))<15,'routing has no shortcut across a mountain or block');
convoy.reset(new T.Vector3(1400,0,0),Math.PI/2);for(const gap of [30,100,400,1200]){const p=convoy.target(gap);assert.ok(layout.isRoad(p.x,p.z,1.5)||layout.cityStreet(p.x,p.z));}

const trailer=createOptimusTrailer(T),tractor=new T.Group();tractor.position.set(100,0,50);tractor.updateMatrixWorld(true);trailer.update(1/60,tractor,1,()=>0);trailer.group.updateMatrixWorld(true);
const hitch=new T.Vector3(0,.95,4.15).applyMatrix4(trailer.group.matrixWorld),expected=trailer.hitchLocal.clone().applyMatrix4(tractor.matrixWorld);assert.ok(hitch.distanceTo(expected)<1e-6,'kingpin is exactly coupled to the tractor');
for(let i=0;i<90;i++){tractor.position.z+=.4;tractor.rotation.y+=.009;tractor.updateMatrixWorld(true);trailer.update(1/60,tractor,1,()=>0);trailer.group.updateMatrixWorld(true);assert.ok(new T.Vector3(0,.95,4.15).applyMatrix4(trailer.group.matrixWorld).distanceTo(trailer.hitchLocal.clone().applyMatrix4(tractor.matrixWorld))<1e-6);assert.ok(Math.abs(trailer.group.userData.articulation)<=.86,'trailer articulation stays bounded');}
assert.ok(trailer.group.userData.distance>20);assert.ok(trailer.wheels[0].quaternion.angleTo(new T.Quaternion())>.01,'trailer tires roll');trailer.update(.1,tractor,0,()=>0);assert.equal(trailer.group.visible,false,'trailer stows in robot mode');
console.log('PASS: full faction spawning, chest storage, road graph, trailer coupling, articulation, rolling wheels and stowage.');

click('vehicle-tab');frames(140);player.position.set(500,0,0);scene.userData.roadConvoy.reset(player.position,Math.PI/2);
const cars=['ironhide','wheeljack','ratchet','bumblebee','jazz','prowl','brawn'];for(const [i,id]of cars.entries()){const root=models[id].parent;root.position.set(410-i*18,layout.height(410-i*18,0),0);const s=states.find(s=>s.root===root);s.velocity.set(0,0,0);s.roadPath=null;}
for(let i=0;i<140;i++){frames(1);if(i%10===0)for(const id of cars){const s=states.find(s=>s.root.userData.actor===id);assert.equal(s.roadFollowing,true,id+' uses road guidance');if(s.roadJoined){const n=scene.userData.roadConvoy.nearest(s.root.position);assert.ok(n.distance<6.5,id+' remains within the road');}}}
frames(60);
assert.equal(models.omega.userData.form,'rocket flight','Omega flies in his compact rocket pose');assert.ok(models.omega.parent.position.y>210,'Omega follows far above the ground');
for(const id of ['airraid','silverbolt','skyfire']){assert.equal(models[id].userData.form,2);assert.ok(models[id].parent.position.y>55,'native aircraft clear the ground after transforming');}
assert.equal(scene.userData.trailer.group.visible,true);click('pick-ironhide');frames(10);const t=scene.userData.trailer;t.group.updateMatrixWorld(true);models.optimus.updateWorldMatrix(true,false);assert.ok(new T.Vector3(0,.95,4.15).applyMatrix4(t.group.matrixWorld).distanceTo(t.hitchLocal.clone().applyMatrix4(models.optimus.matrixWorld))<.01,'trailer follows Optimus after switching control');
console.log('PASS: ground convoy road adherence, high flying jets, Omega rocket escort, and Optimus trailer while following.');

click('choose-blitzwing');frames(3);click('pick-starscream');frames(3);click('jet-tab');frames(150);assert.ok(Number(el('altitude-value').textContent)>=55&&Number(el('altitude-value').textContent)<120,'controlled jets use their native lower takeoff altitude instead of Omega rocket altitude');
key('Space');frames(85);key('Space',false);frames(3);
const building=world.buildings.find(b=>b.height>40&&b.height<100&&b.width>52),roofY=building.height+.755;player.position.x=building.x;player.position.z=building.z+7;frames(3);click('robot-tab');frames(280);
assert.equal(el('mode-label').textContent,'ROBOT MODE');assert.equal(player.userData.support,'roof');assert.ok(Math.abs(player.position.y-roofY)<.1,'jet transforms and stands on the actual roof');
const before=player.position.clone();key('KeyW');frames(20);key('KeyW',false);frames(10);assert.ok(player.position.distanceTo(before)>.5,'robot can walk on the roof');assert.ok(Math.abs(player.position.y-roofY)<.1);
click('jet-tab');frames(160);assert.equal(el('mode-label').textContent,'JET MODE');assert.ok(player.position.y>roofY+35,'jet takes off from the roof');click('robot-tab');frames(280);assert.ok(Math.abs(player.position.y-roofY)<.1,'repeat rooftop landing stays above the street');
click('choose-optimus');frames(3);click('pick-omega');frames(3);click('jet-tab');frames(230);assert.equal(el('mode-label').textContent,'ROCKET FLIGHT MODE');assert.equal(models.omega.userData.form,'rocket flight');assert.equal(el('omega-fire').disabled,true);
player.position.x=building.x;player.position.z=building.z+7;frames(3);click('robot-tab');frames(390);assert.equal(el('mode-label').textContent,'ROBOT MODE');assert.ok(Math.abs(player.position.y-roofY)<.1,'Omega can land and return to robot mode on a wide roof');
console.log('PASS: high takeoff, rooftop transformation, roof walking, takeoff and repeat landing, plus controlled Omega rocket flight and rooftop landing.');
