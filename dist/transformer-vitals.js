const healthOverrides={optimus:1800,megatron:1900,ironhide:1550,ratchet:1100,bumblebee:750,wheeljack:1150,omega:16000,blitzwing:1650,starscream:1250,thundercracker:1320,skywarp:1280,soundwave:1400,ravage:480,laserbeak:360,rumble:580,frenzy:560,hound:1200,mirage:1050,bluestreak:1180,grimlock:2400,ultramagnus:2600,galvatron:2200,metroplex:75000,fortressmaximus:100000,trypticon:85000,scorponok:90000};
const hash=id=>[...id].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7);

export function createTransformerVitals(definitions,{getForm,ready=()=>true,armorFor}={}){
  const stats=new Map(),activeCombinations=new Set(),memberOf=new Map(),definitionsById=new Map(definitions.map(d=>[d.id,d]));
  const armor=armorFor||((id,form)=>tankHealthMultiplier(definitionsById.get(id),form));
  for(const d of definitions.filter(d=>!d.members)){
    const maxHealth=3*(healthOverrides[d.id]||Math.round(((d.scale||1)*1050+(hash(d.id)%351)-130)/10)*10);
    const maxEnergy=d.titan?500:d.id==='omega'?260:Math.round(90+(d.scale||1)*20+hash(d.id)%26);
    stats.set(d.id,{id:d.id,baseMaxHealth:maxHealth,maxHealth,health:maxHealth,maxEnergy,energy:maxEnergy,state:'ready',armorMultiplier:1});
  }
  function setForm(id,form,isReady=true){
    const s=stats.get(id);if(!s||s.members)return s;
    const factor=!memberOf.has(id)&&isReady?armor(id,form):1;
    const maximum=Math.round(s.baseMaxHealth*factor);
    if(s.maxHealth!==maximum){const fraction=s.maxHealth>0?s.health/s.maxHealth:0;s.maxHealth=maximum;s.health=Math.min(maximum,Math.max(0,fraction*maximum));}
    s.armorMultiplier=factor;return s;
  }
  function get(id){if(getForm)setForm(id,getForm(id),ready(id));return stats.get(id);}
  function syncForms(){if(getForm)for(const id of stats.keys())get(id);}
  for(const d of definitions.filter(d=>d.members)){
    const members=d.members.map(id=>stats.get(id));
    const maxHealth=Math.round(members.reduce((n,s)=>n+(s?.maxHealth||3000),0)*1.25),maxEnergy=members.reduce((n,s)=>n+(s?.maxEnergy||100),0);
    stats.set(d.id,{id:d.id,maxHealth,health:maxHealth,maxEnergy,energy:maxEnergy,state:'ready',members:d.members});
  }
  function tick(dt,actors){
    for(const {id,moving=false,working=false}of actors){
      const s=stats.get(id);if(!s||s.health<=0||s.energy<=0)continue;
      // About 30 minutes of continuous movement, over an hour at idle.
      const rate=moving?.055:working?.045:.02;
      s.energy=Math.max(0,s.energy-s.maxEnergy*rate/100*Math.max(0,dt));
      if(s.energy===0)s.state='exhausted';
    }
  }
  function restore(id,fraction=.25){const s=stats.get(id);if(!s||s.health<=0)return 0;const before=s.energy;s.energy=Math.min(s.maxEnergy,s.energy+s.maxEnergy*fraction);if(s.energy>0)s.state='ready';return s.energy-before;}
  const membersOf=s=>s.members.map(id=>stats.get(id));
  const bonus=s=>s.maxHealth/membersOf(s).reduce((n,m)=>n+m.maxHealth,0);
  function refreshHealth(s){
    const members=membersOf(s);s.health=Math.min(s.maxHealth,members.reduce((n,m)=>n+m.health,0)*bonus(s));
    s.state=members.some(m=>m.health<=0)?'broken':s.energy>0?'ready':'exhausted';
  }
  function repair(id,amount){
    const s=get(id);
    if(!s||s.health<=0||s.state==='destroyed'||!Number.isFinite(amount)||amount<=0)return 0;
    const before=s.health;
    if(s.members&&activeCombinations.has(id)){
      let left=amount/bonus(s);
      for(let round=0;round<s.members.length&&left>.000001;round++){
        const crew=membersOf(s).filter(m=>m.health>0&&m.health<m.maxHealth),capacity=crew.reduce((n,m)=>n+m.maxHealth,0);
        if(!capacity)break;const available=left;
        for(const m of crew){const healed=Math.min(m.maxHealth-m.health,available*m.maxHealth/capacity);m.health+=healed;left-=healed;}
      }
      refreshHealth(s);
    }else{s.health=Math.min(s.maxHealth,s.health+amount);const team=memberOf.get(id);if(team)refreshHealth(stats.get(team));}
    return s.health-before;
  }
  function damage(id,amount,{component=null}={}){
    const s=get(id),result={damaged:[],destroyed:[],combination:null,broken:false};
    if(!s||s.health<=0||!Number.isFinite(amount)||amount<=0)return result;
    const apply=(m,loss)=>{const before=m.health;m.health=Math.max(0,m.health-loss);result.damaged.push(m.id);if(before>0&&m.health===0){m.state='destroyed';result.destroyed.push(m.id);}};
    if(s.members&&activeCombinations.has(id)){
      result.combination=id;
      const target=component&&s.members.includes(component)?stats.get(component):null;
      if(target)apply(target,amount/bonus(s));
      else{const crew=membersOf(s).filter(m=>m.health>0),total=crew.reduce((n,m)=>n+m.health,0);for(const m of crew)apply(m,amount/bonus(s)*m.health/total);}
      refreshHealth(s);result.broken=membersOf(s).some(m=>m.health<=0);
    }else{
      apply(s,amount);
      const team=memberOf.get(id);if(team){result.combination=team;refreshHealth(stats.get(team));result.broken=membersOf(stats.get(team)).some(m=>m.health<=0);}
    }
    return result;
  }
  function syncCombination(id,combined){
    const s=stats.get(id);if(!s?.members)return false;
    const members=membersOf(s);
    if(combined){
      for(const m of members)setForm(m.id,null,false);
      refreshHealth(s);if(members.some(m=>m.health<=0))return false;
      s.energy=s.maxEnergy*members.reduce((n,m)=>n+m.energy/m.maxEnergy,0)/members.length;
      s.state=s.energy>0?'ready':'exhausted';activeCombinations.add(id);for(const m of members)memberOf.set(m.id,id);
    }else{
      if(activeCombinations.has(id))for(const m of members){m.energy=m.maxEnergy*s.energy/s.maxEnergy;m.state=m.health<=0?'destroyed':m.energy>0?'ready':'exhausted';memberOf.delete(m.id);}
      activeCombinations.delete(id);refreshHealth(s);
    }
    return true;
  }
  return{stats,get,setForm,syncForms,tick,restore,repair,damage,syncCombination,activeCombinations,combinationFor:id=>stats.get(memberOf.get(id)|| (activeCombinations.has(id)?id:null))||null,isExhausted:id=>(stats.get(id)?.energy??1)<=0};
}
import {tankHealthMultiplier} from './alternate-combat.js';
