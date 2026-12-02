import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createOptimusTrailer} from '../dist/optimus-trailer.js';
import {createWorldLayout} from '../dist/world-layout.js';

const trailer=createOptimusTrailer(T),tractor=new T.Group(),layout=createWorldLayout(T);
const wheelAxle=()=>trailer.wheels.reduce((p,w)=>p.add(w.getWorldPosition(new T.Vector3())),new T.Vector3()).multiplyScalar(.25);
function update(ground=()=>0){
  tractor.updateMatrixWorld(true);trailer.update(1/60,tractor,1,ground);trailer.group.updateMatrixWorld(true);
  const pin=new T.Vector3(0,.95,4.15).applyMatrix4(trailer.group.matrixWorld),coupler=trailer.hitchLocal.clone().applyMatrix4(tractor.matrixWorld);
  assert.ok(pin.distanceTo(coupler)<1e-8,'kingpin remains rigidly attached in three dimensions');
}
update();let before=wheelAxle(),worstSlip=0;
// Drive the real wheel axle, rather than the diagnostic virtual axle, in a circle.
for(let i=1;i<=900;i++){
  const theta=i*.006;tractor.position.set(16*(1-Math.cos(theta)),0,16*Math.sin(theta));tractor.rotation.y=theta;
  update();const after=wheelAxle(),right=new T.Vector3(1,0,0).applyQuaternion(trailer.group.quaternion);
  worstSlip=Math.max(worstSlip,Math.abs(after.clone().sub(before).dot(right)));before=after;
}
assert.ok(worstSlip<1e-6,'tires roll without lateral sliding through sustained turns: '+worstSlip);
const stoppedPosition=trailer.group.position.clone(),stoppedAngle=trailer.group.quaternion.clone(),stoppedWheel=trailer.wheels[0].quaternion.clone();
for(let i=0;i<120;i++)update();
assert.ok(stoppedPosition.distanceTo(trailer.group.position)<1e-8,'a stopped trailer does not drift');
assert.ok(stoppedAngle.angleTo(trailer.group.quaternion)<1e-7,'a stopped trailer does not swivel');
assert.ok(stoppedWheel.angleTo(trailer.wheels[0].quaternion)<1e-7,'stationary tires do not spin');
tractor.position.set(200,0,0);tractor.rotation.y=0;update();
const initialDistance=trailer.group.userData.distance;
for(let i=0;i<180;i++){tractor.position.z-=.1;update();}
assert.ok(trailer.group.userData.distance<initialDistance-17.9,'reverse motion rolls the wheels backwards');
assert.ok(Math.abs(trailer.group.rotation.y)<1e-9,'straight reversing maintains alignment');

const slope=(x,z)=>.055*x+.07*z;
tractor.position.set(300,slope(300,0),0);tractor.rotation.y=.4;update(slope);
for(let i=0;i<200;i++){tractor.position.x+=.08;tractor.position.z+=.18;tractor.position.y=slope(tractor.position.x,tractor.position.z);update(slope);}
for(const w of trailer.wheels){const p=w.getWorldPosition(new T.Vector3());assert.ok(Math.abs(p.y-.52-slope(p.x,p.z))<.08,'tires remain in contact with sloping terrain');}

// Both real winding roads include the mountain tunnel entrances.
for(const route of layout.routes.filter(r=>r.paved)){
  const points=route.curve.getSpacedPoints(Math.ceil(route.length/.12));
  for(let i=0;i<points.length;i++){
    const p=points[i],next=points[Math.min(i+1,points.length-1)],prev=points[Math.max(0,i-1)];
    tractor.position.set(p.x,layout.height(p.x,p.z),p.z);tractor.rotation.y=Math.atan2(next.x-prev.x,next.z-prev.z);update(layout.height);
    const axle=wheelAxle();assert.ok(layout.isRoad(axle.x,axle.z,4)||i<120,'trailer tracks the road through its curves and tunnel');
    assert.ok(trailer.group.userData.lateralSlip<1e-7);
  }
}
trailer.update(.1,tractor,0,()=>0);assert.equal(trailer.group.visible,false,'robot mode stows the trailer');
console.log('PASS: no tire side-slip, rigid hitch, stationary grip, reverse wheel motion, slope contact, both road/tunnel routes and stowage.');
