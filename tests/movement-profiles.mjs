import assert from 'node:assert/strict';
import {CLASSIC_ROSTER,CLASSIC_BY_ID} from '../dist/g1-catalog.js';
import {isFastJet,titanGait,JET_CRUISE_SPEED,JET_BOOST_SPEED} from '../dist/movement-profiles.js';
for(const id of ['skyfire','silverbolt','airraid','powerglide','astrotrain','cyclonus','sixshot'])assert(isFastJet(id,CLASSIC_BY_ID[id]),id+' gets the faster jet profile');
assert(isFastJet('blitzwing'));assert(!isFastJet('omega'));assert(!isFastJet('laserbeak'));
for(const id of ['springer','sandstorm','highbrow','blades','swoop','mindwipe'])assert(!isFastJet(id,CLASSIC_BY_ID[id]),id+' does not inherit a jet speed');
assert(JET_CRUISE_SPEED>78);assert(JET_BOOST_SPEED>=400);
for(const def of CLASSIC_ROSTER.filter(d=>d.titan)){
  const gait=titanGait(def);
  assert(gait.stepLength>35,'a city-sized Titan travels tens of metres per step');assert(gait.walkSpeed>30);
  const phase=gait.phasePerMeter*gait.stepLength*(def.base===5?.75:1);
  assert(Math.abs(phase-Math.PI)<1e-10,'one actual footstep advances one large stride, not many tiny steps');
}
assert.equal(titanGait(CLASSIC_BY_ID.prowl),null);
console.log('PASS: faster aircraft classes, ordinary helicopter/bird/rocket isolation, city-scale stride length and distance-driven Titan gait.');
