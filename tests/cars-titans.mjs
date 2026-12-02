import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {CLASSIC_ROSTER,isRoadKind} from '../dist/g1-catalog.js';
import {createClassicRig} from '../dist/g1-rigs.js';
import {createOmegaSupreme} from '../dist/omega-supreme.js';
import {frames,key,getScene,getElement as el} from './startup.mjs';

let cars=0,wheels=0;
const axle=new T.Vector3(1,0,0);
for(const def of CLASSIC_ROSTER){
  const modes=def.alts.filter(a=>isRoadKind(a.kind));if(!modes.length)continue;
  const rig=createClassicRig(T,def);
  for(const {mode}of modes){
    rig.snap(mode);const rolling=rig.parts.filter(p=>p.wheel&&p.wheelMode===mode);
    assert.ok(rolling.length>=2,def.id+' has real road wheels');
    const centers=rolling.map(p=>p.mesh.position.clone());
    rig.step(0,0,10,2); // one metre of signed travel
    for(const [i,p]of rolling.entries()){
      const expected=p.poses[mode].q.clone().multiply(new T.Quaternion().setFromAxisAngle(axle,1/(p.wheelRadius*rig.scaleFor(mode))));
      assert.ok(p.mesh.quaternion.angleTo(expected)<1e-6,def.id+' wheel rolls by distance / radius');
      assert.ok(p.mesh.position.distanceTo(centers[i])<1e-9,'rolling does not move the axle');
      assert.ok(new T.Vector3(1,0,0).applyQuaternion(p.mesh.quaternion).distanceTo(axle)<1e-6,'wheel axle stays horizontal');
      const b=p.mesh.geometry.boundingBox;
      assert.ok(b.max.x-b.min.x<b.max.y-b.min.y,'tire geometry has its axle on X');
      assert.ok(p.mesh.children.length>=14,'chrome hub, dark center and visible lugs rotate with the tire');
      wheels++;
    }
    rig.step(0,0,10,-2);
    for(const p of rolling){const expected=p.poses[mode].q.clone().multiply(new T.Quaternion().setFromAxisAngle(axle,-1/(p.wheelRadius*rig.scaleFor(mode))));assert.ok(p.mesh.quaternion.angleTo(expected)<1e-6,'reverse rolls the opposite direction');}
    cars++;
  }
}
const omega=createOmegaSupreme(T);omega.update(0);
const omegaHeight=new T.Box3().setFromObject(omega.group).getSize(new T.Vector3()).y;
for(const def of CLASSIC_ROSTER.filter(d=>d.titan)){
  const rig=createClassicRig(T,def),height=rig.group.userData.height;
  assert.ok(height>omegaHeight*4,def.id+' is more than four Omega Supremes tall');
  for(const alt of def.alts){assert.equal(rig.begin(alt.mode),false);rig.step(1);assert.equal(rig.current,def.base,'Titan rig remains in its starting form');}
}
console.log('PASS:',cars,'road forms and',wheels,'wheels roll on fixed axles; four city Titans exceed 4× Omega and reject transformations.');

const scene=getScene(),player=scene.children.find(o=>o.name==='Player'),click=id=>el(id).events.get('click')(),tap=code=>{key(code);key(code,false);};
const find=name=>{let value;scene.traverse(o=>{if(o.name===name)value=o;});return value;};
for(const [id,tab]of [['prowl','vehicle-tab'],['dragstrip','vehicle-tab'],['sixshot','second-vehicle-tab']]){
  click('pick-'+id);frames(130);click(tab);frames(150);tap('Home');frames(3);
  key('KeyW');frames(120);key('KeyW',false);
  assert.ok(Number(el('speed').textContent)>=165,id+' reaches at least 165 km/h in normal driving');
  player.position.set(0,0,0);key('KeyW');key('ShiftLeft');frames(60);key('KeyW',false);key('ShiftLeft',false);
  assert.ok(Number(el('speed').textContent)>=250,id+' boosts past 250 km/h');
  assert.ok(Number.parseFloat(el('speed-fill').style.width)>95,'speed gauge uses the new boost limit');
  key('Space');frames(65);key('Space',false);tap('Home');frames(3);
  key('ArrowDown');frames(45);key('ArrowDown',false);
  assert.ok(Number(el('speed').textContent)>35,id+' reverses responsively');
}
const camera=scene.userData.testCamera;
const allTabs=['vehicle-tab','jet-tab','cassette-tab','gun-tab','beast-tab','second-vehicle-tab','third-form-tab','fourth-form-tab'];
for(const def of CLASSIC_ROSTER.filter(d=>d.titan)){
  click('pick-'+def.id);frames(180);tap('Home');frames(30);
  const model=find(def.name),initial=model.userData.form;
  assert.equal(el('transform').disabled,true,'Titan transform control is disabled');
  assert.ok(el('transform-hint').textContent.includes('world expansion'));
  tap('KeyT');for(const tab of allTabs)click(tab);frames(10);
  assert.equal(model.userData.form,initial,'keyboard and hidden form buttons cannot transform a Titan');
  assert.equal(el('mode-label').textContent,(def.base===5?'DINOSAUR':'ROBOT')+' MODE');
  const box=new T.Box3().setFromObject(model);
  for(const zoom of [-10000,10000]){
    el('world').events.get('wheel')({deltaY:zoom,preventDefault(){}});frames(180);
    for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
      const screen=new T.Vector3(x,y,z).project(camera);
      assert.ok(Math.abs(screen.x)<1.02&&Math.abs(screen.y)<1.02&&screen.z>-1&&screen.z<1,def.id+' fits the camera at both zoom limits');
    }
  }
  const before=player.position.clone();key('KeyW');frames(70);key('KeyW',false);assert.ok(player.position.distanceTo(before)>4,'Titan stays playable in its starting form');
  const car=def.faction==='autobot'?'prowl':'runabout';click('pick-'+car);frames(150);click('vehicle-tab');frames(150);
  assert.equal(model.userData.form,def.base,'Titan follower never transforms with the vehicle convoy');
  const gap=model.parent.position.distanceTo(player.position);
  assert.ok(gap>=model.userData.groundRadius,'squad leaves space around the city Titan');
}
console.log('PASS: both factions accelerate and boost, Sixshot’s second road form, braking/reverse, Titan controls, camera zoom, walking, follower spacing and form locks.');
