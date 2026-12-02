import assert from 'node:assert/strict';
import {frames,getScene,getElement as el} from './startup.mjs';
const scene=getScene(),m=scene.userData.missions,models=scene.userData.transformerModels;
el('start-g1').events.get('click')();frames(1);
assert.equal(scene.userData.rosterMode,'g1');
const crew=['hound','mirage','bluestreak'],parts=models.omega.children.map(p=>p.uuid);
for(const id of crew)m.bagFor(id).pieces=1;
models.omega.parent.position.copy(m.resources.base);
for(const [i,id]of crew.entries())models[id].parent.position.copy(m.resources.depot).add({x:i*3-3,y:0,z:1});
assert.ok(m.assign('energon',[]).ok);
let baseDeployed=false,worldOutput=false,walked=false;
for(let i=0;i<1800&&m.production;i++){
  frames(1);baseDeployed||=m.adapter.form('omega')===1&&m.adapter.ready('omega');worldOutput||=m.resources.nodes.some(n=>n.source==='refinery');
  for(const id of crew){assert.equal(models[id].parent.children.length,1,'inventory never creates a held item model');const j=m.jobs.get(id);if(!j)continue;assert.equal(models[id].parent.userData.desiredForm,0,'the named production crew walks to the refinery');if(j.phase==='base'&&models[id].parent.position.distanceTo(m.resources.depot)>8)walked=true;}
}
assert.equal(m.production,false,'the real game controller completes the Energon batch');frames(120);
const outputs=m.resources.nodes.filter(n=>n.source==='refinery');assert.equal(outputs.length,3);assert.ok(outputs.every(n=>n.available&&n.collectible));assert.deepEqual(outputs.map(n=>n.layer),[0,1,2]);assert.equal(m.resources.stock.cubes,0);
for(const id of crew)assert.equal(m.resources.nodes.filter(n=>n.source==='refinery'&&n.contributor===id).length,1);
assert.ok(baseDeployed&&worldOutput&&walked);
assert.deepEqual(models.omega.children.map(p=>p.uuid),parts,'Omega uses his existing physical parts for the rocket base');
assert.ok(crew.every(id=>!m.isAssigned(id)));
console.log('PASS: real classic-mode Omega transformation, walking Hound/Mirage/Bluestreak, no held items, one-piece/one-cube output and a physical three-high purple stack.');
