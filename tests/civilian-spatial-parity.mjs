import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createCityLife} from '../dist/city-life.js';
import {createWorldLayout} from '../dist/world-layout.js';
const layout=createWorldLayout(T),make=spatialQueries=>{let seed=5101;return createCityLife(T,{root:new T.Group(),layout,random:()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;},signals:[],headlights:new T.MeshStandardMaterial(),tailLights:new T.MeshStandardMaterial(),spatialQueries});};
const reference=make(false),fast=make(true),player=new T.Vector3(1100,0,0),large=new T.Vector3(1500,0,0),actors=[{position:large,radius:140}];
const snapshot=life=>({cars:life.cars.map(c=>[...c.model.position,c.model.rotation.y,c.u,c.speed,c.distance]),people:life.people.map(p=>[...p.model.position,p.model.rotation.y,p.segment,p.t,p.phase,p.waiting])});
for(let i=0;i<700;i++){
 const dt=i%19===0?0:i%7===0?.04:1/60,time=i/60;player.set(1100+Math.sin(i*.04)*130,0,Math.cos(i*.03)*110);large.z=Math.sin(i*.02)*200;
 if(i===100)for(const life of [reference,fast])life.people[0].threat=new T.Vector3(1000,0,0);
 if(i===220)for(const life of [reference,fast])life.people[7].incapacitated=true;
 if(i===350)for(const life of [reference,fast])life.cars[1].model.position.copy(life.cars[0].model.position).add(new T.Vector3(2,0,3));
 reference.update(dt,time,player,4,actors);fast.update(dt,time,player,4,actors);
 if(i%7===0||i===699)assert.deepEqual(snapshot(fast),snapshot(reference),'spatial broad phase must preserve every civilian trajectory, wait, and braking decision (frame '+i+')');
}
console.log('PASS: 700 frames match the exhaustive civilian simulation exactly, including crossings, braking, cell changes, large actors, panic, incapacity, congestion and zero-duration frames.');
