import assert from 'node:assert/strict';
import {CLASSIC_ROSTER,COMBINERS} from '../dist/g1-catalog.js';
import {personalityFor,PERSONALITY_IDS} from '../dist/transformer-personalities.js';

const legacyAutobots=['optimus','ironhide','wheeljack','ratchet','bumblebee','omega','jazz','sideswipe','mirage','bluestreak','sunstreaker','brawn'],legacyDecepticons=['blitzwing','megatron','starscream','thundercracker','skywarp','soundwave','ravage','laserbeak','rumble','frenzy','scrapper','hook','bonecrusher','longhaul','scavenger','mixmaster'];
const all=[...legacyAutobots.map(id=>({id,faction:'autobot'})),...legacyDecepticons.map(id=>({id,faction:'decepticon'})),...CLASSIC_ROSTER,...COMBINERS,{id:'devastator',faction:'decepticon',members:['scrapper','hook','bonecrusher','longhaul','scavenger','mixmaster']}];
assert.equal(all.length,193);assert.equal(new Set(all.map(d=>d.id)).size,193);assert.equal(PERSONALITY_IDS.length,193);assert.deepEqual(new Set(PERSONALITY_IDS),new Set(all.map(d=>d.id)),'every existing individual and combined character has an explicit interpretation');
const activities=new Set(['guard','scout','medic','engineer','performer','observer','restless']),traits=new Set(),selected=new Set(),focusLines=new Set();
for(const d of all){const p=personalityFor(d);assert.equal(p.id,d.id);assert.ok(p.name.length&&p.role.length&&p.trait.length);assert.ok(activities.has(p.activity));assert.ok(Object.isFrozen(p)&&Object.isFrozen(p.lines));assert.equal(personalityFor({...d}),p,'lookups are stable and cached');
  for(const [key,min,max]of [['formationScale',.85,1.25],['preferredGap',11,19],['cruiseScale',.82,1.08],['reaction',.85,1.2],['patrolRadius',d.titan?0:2,d.titan?0:7]]){assert.ok(Number.isFinite(p[key])&&p[key]>=min&&p[key]<=max,d.id+' '+key+' stays in the requested range');}
  for(const [context,line]of Object.entries(p.lines)){assert.equal(typeof line,'string');assert.ok(line.length>8&&line.length<=105,d.id+' '+context+' radio line length '+line.length);assert.ok(!/[<>]/.test(line));}
  if(d.titan){assert.equal(p.patrolRadius,0);assert.ok(p.formationScale>=1);}if(d.members&&d.id!=='reflector'){assert.ok(p.patrolRadius<=2.8&&p.preferredGap>=18,'combined forms move with extra room');}
  traits.add(p.trait);selected.add(p.lines.selected);focusLines.add(p.lines.idle);
}
assert.equal(traits.size,193,'all current characters have distinct trait descriptors');assert.equal(selected.size,193,'all current characters have an original selected line');assert.equal(focusLines.size,193,'all current characters have an individual contextual focus');
assert.equal(personalityFor('optimus').name,'Optimus Prime');assert.equal(personalityFor('ratchet').activity,'medic');assert.equal(personalityFor('wheeljack').activity,'engineer');assert.equal(personalityFor('bumblebee').activity,'scout');assert.equal(personalityFor('starscream').activity,'performer');assert.equal(personalityFor('soundwave').activity,'observer');assert.ok(personalityFor('ratchet').preferredGap>personalityFor('starscream').preferredGap);assert.ok(personalityFor('starscream').cruiseScale>personalityFor('soundwave').cruiseScale);
console.log('PASS: all 193 Transformers have explicit distinct frozen personality profiles, original short dialogue, bounded individual movement traits, stationary Titan patrols and careful combined-form spacing.');
