import assert from 'node:assert/strict';
import {CLASSIC_BY_ID,COMBINERS} from '../dist/g1-catalog.js';
import {createTransformerVitals} from '../dist/transformer-vitals.js';
import {tankHealthMultiplier} from '../dist/alternate-combat.js';
const team=COMBINERS.find(d=>d.id==='bruticus'),defs=[{id:'megatron'},...team.members.map(id=>CLASSIC_BY_ID[id]),team,CLASSIC_BY_ID.warpath,CLASSIC_BY_ID.nosecone,{id:'blitzwing'},CLASSIC_BY_ID.sixshot,{id:'starscream'},CLASSIC_BY_ID.trypticon];
const byId=new Map(defs.map(d=>[d.id,d])),forms=new Map(defs.map(d=>[d.id,0])),ready=new Map();
const v=createTransformerVitals(defs,{getForm:id=>forms.get(id),ready:id=>ready.get(id)!==false,armorFor:(id,form)=>tankHealthMultiplier(byId.get(id),form)});
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,`${a} should equal ${b}`);
const standalone=createTransformerVitals([CLASSIC_BY_ID.brawl]);standalone.setForm('brawl',1);assert.equal(standalone.get('brawl').armorMultiplier,1.25,'explicit form updates use the shared armor capability by default');
for(const id of ['megatron','brawl','warpath','nosecone','blitzwing','sixshot']){
  const base=v.get(id).maxHealth;v.get(id).health=base*.6;forms.set(id,1);const tank=v.get(id);assert.equal(tank.maxHealth,Math.round(base*1.25));near(tank.health/tank.maxHealth,.6);
  v.damage(id,100);const remaining=tank.health/tank.maxHealth;forms.set(id,0);near(v.get(id).health/base,remaining);
  const hp=v.get(id).health;for(let i=0;i<100;i++){forms.set(id,1);v.get(id);forms.set(id,0);v.get(id);}near(v.get(id).health,hp);
  forms.set(id,1);ready.set(id,false);assert.equal(v.get(id).armorMultiplier,1,'unfolded/transitional armor is not granted');ready.set(id,true);assert.equal(v.get(id).armorMultiplier,1.25);
  const start=v.get(id).health;v.repair(id,100);near(v.get(id).health,start+100);forms.set(id,0);near(v.get(id).health,(start+100)/Math.round(base*1.25)*base);
}
forms.set('starscream',2);assert.equal(v.get('starscream').armorMultiplier,1);forms.set('trypticon',5);assert.equal(v.get('trypticon').armorMultiplier,1);
forms.set('brawl',1);v.get('brawl');const fraction=v.get('brawl').health/v.get('brawl').maxHealth;assert(v.syncCombination('bruticus',true));assert.equal(v.get('brawl').armorMultiplier,1,'combined components do not retain a tank bonus');near(v.get('brawl').health/v.get('brawl').maxHealth,fraction);v.syncCombination('bruticus',false);forms.set('brawl',0);near(v.get('brawl').health/v.get('brawl').maxHealth,fraction);
v.damage('megatron',1e9);for(const f of [1,0,1,0]){forms.set('megatron',f);assert.equal(v.get('megatron').health,0,'transforming cannot revive a destroyed unit');}
console.log('PASS: +25% tank/drill maximum health, wounds preserved, repeated transformation exploit blocked, no armor during transitions, consistent repairs, combiner normalization and no resurrection.');
