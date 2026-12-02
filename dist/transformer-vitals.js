const healthOverrides={optimus:1800,megatron:1900,ironhide:1550,ratchet:1100,bumblebee:750,wheeljack:1150,omega:16000,blitzwing:1650,starscream:1250,thundercracker:1320,skywarp:1280,soundwave:1400,ravage:480,laserbeak:360,rumble:580,frenzy:560,hound:1200,mirage:1050,bluestreak:1180,grimlock:2400,ultramagnus:2600,galvatron:2200,metroplex:75000,fortressmaximus:100000,trypticon:85000,scorponok:90000};
const hash=id=>[...id].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7);

export function createTransformerVitals(definitions){
  const stats=new Map();
  for(const d of definitions.filter(d=>!d.members)){
    const maxHealth=3*(healthOverrides[d.id]||Math.round(((d.scale||1)*1050+(hash(d.id)%351)-130)/10)*10);
    const maxEnergy=d.titan?500:d.id==='omega'?260:Math.round(90+(d.scale||1)*20+hash(d.id)%26);
    stats.set(d.id,{id:d.id,maxHealth,health:maxHealth,maxEnergy,energy:maxEnergy,state:'ready'});
  }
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
  function repair(id,amount){
    const s=stats.get(id);
    if(!s||s.health<=0||s.state==='destroyed'||!Number.isFinite(amount)||amount<=0)return 0;
    const before=s.health;
    s.health=Math.min(s.maxHealth,s.health+amount);
    return s.health-before;
  }
  function syncCombination(id,combined){
    const s=stats.get(id);if(!s?.members)return;
    const members=s.members.map(id=>stats.get(id));
    if(combined){
      s.energy=s.maxEnergy*members.reduce((n,m)=>n+m.energy/m.maxEnergy,0)/members.length;
      s.health=s.maxHealth*members.reduce((n,m)=>n+m.health,0)/members.reduce((n,m)=>n+m.maxHealth,0);
      s.state=s.health<=0?'destroyed':s.energy>0?'ready':'exhausted';
    }else{
      for(const m of members){
        m.energy=m.maxEnergy*s.energy/s.maxEnergy;
        m.health=m.maxHealth*s.health/s.maxHealth;
        m.state=m.health<=0?'destroyed':m.energy>0?'ready':'exhausted';
      }
    }
  }
  return{stats,get:id=>stats.get(id),tick,restore,repair,syncCombination,isExhausted:id=>(stats.get(id)?.energy??1)<=0};
}
