import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {frames,key,getScene,getElement as el,dispatchWindow} from './startup.mjs';

const scene=getScene(),b=scene.userData.baseBuilding,m=scene.userData.missions,models=scene.userData.transformerModels,layout=scene.userData.layout,player=scene.children.find(o=>o.name==='Player');
const click=id=>el(id).events.get('click')(),canvas=el('world');
let rect={left:0,top:0,width:1280,height:800};canvas.getBoundingClientRect=()=>rect;
const pointer=(type,x,y,extra={})=>canvas.events.get(type)({button:0,pointerId:1,pointerType:'mouse',clientX:x,clientY:y,preventDefault(){},...extra});
const screen=p=>{const v=p.clone().project(b.camera);return{x:(v.x+1)*rect.width/2+rect.left,y:(1-v.y)*rect.height/2+rect.top};};
const at=(type,p,extra={})=>{const v=screen(p);pointer(type,v.x,v.y,extra);};
const handle=i=>scene.children.find(o=>o.name==='Base perimeter handles').children.find(o=>o.userData.handle===i);
const positions=new Map(scene.userData.followerStates.map(s=>[s.root,s.root.position.clone()])),modelCount=Object.keys(models).length,energy=m.vitals.get('optimus').energy;

click('open-base-builder');frames(1);
assert.equal(b.stage,'perimeter');assert.equal(b.credits,1000000000);assert.equal(el('base-build-credit').textContent,'1,000,000,000');assert.equal(el('base-verify').textContent,'Verify');assert.equal(player.visible,false);
assert.ok(Object.values(models).every(o=>!o.visible),'all Transformer models are removed from the editor view');assert.ok(scene.userData.testCamera.isPerspectiveCamera);
for(let i=0;i<4;i++){const p=screen(handle(i).position);assert.ok(p.x>=350&&p.x<=rect.width-28&&p.y>=140&&p.y<=rect.height-116,'framing keeps every corner clear of desktop panels');}

const pausedTime=m.time,initialCamera=b.camera.position.clone();key('KeyW');frames(8);key('KeyW',false);
assert.ok(b.camera.position.distanceTo(initialCamera)>3,'W moves the free camera');assert.equal(m.time,pausedTime);assert.equal(m.vitals.get('optimus').energy,energy);
const stopped=b.camera.position.clone();frames(3);assert.ok(b.camera.position.equals(stopped),'releasing W stops camera movement');
key('KeyS');frames(3);key('KeyS',false);assert.equal(el('character-name').textContent,'OPTIMUS PRIME','S moves the camera without switching Transformers');
const high=b.camera.position.y;key('Space');frames(3);key('Space',false);assert.ok(b.camera.position.y>high);const raised=b.camera.position.y;key('KeyC');frames(3);key('KeyC',false);assert.ok(b.camera.position.y<raised);
const orientation=b.camera.quaternion.clone();pointer('pointerdown',800,450,{button:2});pointer('pointermove',850,470,{button:2});pointer('pointerup',850,470,{button:2});assert.ok(b.camera.quaternion.angleTo(orientation)>.1,'right-drag changes the 3D viewing direction');
const look=b.camera.quaternion.clone(),state=b.camera.position.clone();key('KeyT');key('KeyT',false);key('Digit2');key('KeyT');key('KeyT',false);key('Digit2',false);frames(2);assert.ok(b.camera.quaternion.equals(look)&&b.camera.position.equals(state));assert.equal(el('character-name').textContent,'OPTIMUS PRIME');
key('KeyW');frames(2);dispatchWindow('blur');const blurred=b.camera.position.clone();frames(3);assert.ok(b.camera.position.equals(blurred),'blur clears held camera movement');key('KeyW',false);

// Grab outside the visible sphere: all four corners still work from perspective.
for(let i=0;i<4;i++){
  click('base-view');const old={...b.bounds},h=handle(i),start=screen(h.position),signX=i===0||i===3?-1:1,signZ=i<2?-1:1;
  const target=screen(h.position.clone().add(new T.Vector3(signX*28,0,signZ*28)));
  pointer('pointerdown',start.x+18,start.y+3);pointer('pointermove',start.x+18,start.y+3);
  assert.ok(Object.keys(old).every(k=>Math.abs(old[k]-b.bounds[k])<.000001),'an off-center grab has no initial jump');
  const pose=b.camera.position.clone();key('KeyW');frames(2);key('KeyW',false);assert.ok(b.camera.position.equals(pose),'camera movement pauses during a handle drag');
  pointer('pointermove',target.x+18,target.y+3);pointer('pointerup',target.x+18,target.y+3);
  assert.ok(b.bounds.maxX-b.bounds.minX>old.maxX-old.minX+12,'dragging each generous corner target enlarges the square');assert.equal(b.bounds.maxX-b.bounds.minX,b.bounds.maxZ-b.bounds.minZ);
}
click('base-view');const center=handle(4).position.clone(),side=b.bounds.maxX-b.bounds.minX;at('pointerdown',center);at('pointermove',center.clone().add(new T.Vector3(20,0,12)));at('pointerup',center.clone().add(new T.Vector3(20,0,12)));assert.equal(b.bounds.maxX-b.bounds.minX,side);assert.ok(Math.abs((b.bounds.minX+b.bounds.maxX)/2-center.x-20)<.001,'the center moves the whole plot');
b.setSize(240);b.movePlot(0,0);click('base-view');
const pose=b.camera.position.clone(),direction=b.camera.quaternion.clone();click('base-verify');
assert.equal(b.stage,'place');assert.equal(player.visible,false);assert.ok(b.camera.isPerspectiveCamera);assert.ok(b.camera.position.equals(pose)&&b.camera.quaternion.equals(direction),'Verify preserves the free 3D camera');

const ground=new T.Vector3(12,b.buildY,12),balance=b.credits;
at('pointerdown',ground);assert.equal(b.credits,balance,'pointerdown alone never spends credits');at('pointerup',ground);assert.equal(b.credits,balance-500,'a real 3D ground click places a wall');assert.equal(b.draft.filter(r=>!r.auto).length,1);assert.equal(b.draft.find(r=>!r.auto).x,12);assert.equal(b.draft.find(r=>!r.auto).z,12);
const beforeLook=b.credits,q=b.camera.quaternion.clone();pointer('pointerdown',850,450);pointer('pointermove',900,450);pointer('pointerup',900,450);assert.equal(b.credits,beforeLook,'dragging the view does not place a piece');assert.equal(b.draft.filter(r=>!r.auto).length,1);assert.ok(b.camera.quaternion.angleTo(q)>.1);
const beforeMove=b.camera.position.clone();key('KeyD');frames(3);key('KeyD',false);assert.ok(b.camera.position.distanceTo(beforeMove)>1,'the same movement controls remain active during part placement');
click('base-view');el('base-parts').events.get('click')({target:{closest:()=>({dataset:{basePart:'door'}})}});const gate=new T.Vector3(30,b.buildY,12);at('pointerdown',gate);at('pointerup',gate);assert.equal(b.credits,balance-8000);
click('base-verify');assert.equal(b.active,false);assert.equal(player.visible,true);assert.equal(Object.keys(models).length,modelCount);assert.ok(models.ironhide.parent.visible);assert.equal(b.records.filter(r=>!r.auto).length,2);
for(const [root,p]of positions)assert.ok(Math.hypot(root.position.x-p.x,root.position.z-p.z)<.001,'editing preserves every follower horizontal position');frames(2);assert.ok(scene.userData.testCamera.isPerspectiveCamera);

key('KeyB');key('KeyB',false);assert.ok(b.active);key('Escape');key('Escape',false);assert.equal(b.active,false);assert.equal(b.records.filter(r=>!r.auto).length,2);assert.equal(player.visible,true);
click('choose-blitzwing');frames(2);assert.equal(b.records.filter(r=>!r.auto).length,2,'the base stays in the world when switching factions');
rect={left:20,top:10,width:400,height:800};click('open-base-builder');frames(1);
for(let i=0;i<4;i++){const p=screen(handle(i).position);assert.ok(p.x-rect.left>=24&&p.x-rect.left<=372&&p.y-rect.top>=172&&p.y-rect.top<=448,'all corners fit above the narrow-screen building panel');}
const touch=screen(handle(0).position),oldSide=b.bounds.maxX-b.bounds.minX;pointer('pointerdown',touch.x+30,touch.y,{pointerType:'touch'});pointer('pointermove',touch.x+30,touch.y+25,{pointerType:'touch'});pointer('pointerup',touch.x+30,touch.y+25,{pointerType:'touch'});assert.notEqual(b.bounds.maxX-b.bounds.minX,oldSide,'touch gets a larger corner grab target');
const mobilePosition=b.camera.position.clone();el('base-camera-forward').events.get('pointerdown')({pointerId:2,preventDefault(){}});frames(3);el('base-camera-forward').events.get('pointerup')();assert.ok(b.camera.position.distanceTo(mobilePosition)>1,'touch movement buttons move the camera');
const mobileStopped=b.camera.position.clone();frames(2);assert.ok(b.camera.position.equals(mobileStopped));click('base-cancel');
console.log('PASS: free 3D movement in both builder stages, mouse look without accidental placement, all four off-center corner drags, anchored center drag, touch controls and framing, one-billion balance, paused gameplay, preserved Verify camera and restored squads.');
