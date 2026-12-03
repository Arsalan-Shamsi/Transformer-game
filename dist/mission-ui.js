const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct=(a,b)=>Math.max(0,Math.min(100,a/b*100));
export function createMissionUI({document,system:s,types}){
  const $=id=>document.getElementById(id),selected=new Set();let open=false,inventoryOpen=false,type='metal',signature='';
  const label=key=>key==='pieces'?'Energon pieces':key==='cubes'?'Energon cubes':'Metal';
  const bars=v=>`<span class="mini-vital"><span>HEALTH ${Math.ceil(v.health).toLocaleString()} / ${v.maxHealth.toLocaleString()}</span><i><b style="width:${pct(v.health,v.maxHealth)}%"></b></i></span><span class="mini-vital energy"><span>ENERGY ${Math.ceil(pct(v.energy,v.maxEnergy))}%</span><i><b style="width:${pct(v.energy,v.maxEnergy)}%"></b></i></span>`;
  function toggle(value=!open){if(value)toggleInventory(false);open=value;$('mission-panel').hidden=!open;s.adapter.clearInput?.();if(open){refresh(true);$('close-missions').focus();}else s.adapter.focus?.();}
  function toggleInventory(value=!inventoryOpen){if(value){open=false;$('mission-panel').hidden=true;}inventoryOpen=value;$('inventory-panel').hidden=!value;s.adapter.clearInput?.();if(value){renderInventory();$('close-inventory').focus();}else if(!open)s.adapter.focus?.();}
  function renderInventory(){
    const q=String($('inventory-search').value||'').toLowerCase(),ids=(s.adapter.inventoryRoster?.()||s.adapter.roster()).filter(id=>s.adapter.name(id).toLowerCase().includes(q));
    $('inventory-owners').innerHTML=ids.map(id=>{const bag=s.bagFor(id),v=s.vitals.get(id);return`<article class="inventory-owner"><div><strong>${esc(s.adapter.name(id))}</strong><small>${id===s.adapter.current()?'CONTROLLING':s.inventory.refining.has(id)?'REFINING OWN PIECE':v.energy/v.maxEnergy<=.35&&bag.cubes?'USING OWN ENERGON':'PERSONAL INVENTORY'}</small></div><div class="owner-supplies"><span>▧ <b>${bag.metal}</b> METAL</span><span>◆ <b>${bag.pieces}</b> PIECES</span><span>▣ <b>${bag.cubes}</b> CUBES</span></div>${bars(v)}</article>`;}).join('');
  }
  $('open-inventory').addEventListener('click',()=>toggleInventory());$('close-inventory').addEventListener('click',()=>toggleInventory(false));$('inventory-search').addEventListener('input',renderInventory);
  $('remote-omega').addEventListener('click',()=>{s.toggleOmegaBase();s.adapter.focus?.();});
  $('open-missions').addEventListener('click',()=>toggle());$('close-missions').addEventListener('click',()=>toggle(false));
  $('mission-types').addEventListener('click',event=>{const button=event.target.closest('[data-mission]');if(!button)return;type=button.dataset.mission;selected.clear();signature='';refresh(true);});
  $('mission-crew').addEventListener('change',event=>{const id=event.target.dataset.crew;if(!id)return;if(event.target.checked)selected.add(id);else selected.delete(id);$('mission-dispatch').disabled=!selected.size;$('mission-dispatch').textContent='DISPATCH '+selected.size+' TRANSFORMER'+(selected.size===1?'':'S');});
  $('mission-dispatch').addEventListener('click',()=>{const r=s.assign(type,[...selected],$('mission-region').value||'clearing');if(r.ok){selected.clear();signature='';refresh(true);}});
  $('mission-active').addEventListener('click',event=>{const button=event.target.closest('[data-recall]');if(button)s.recall(button.dataset.recall,true);});
  $('mission-crew-search').addEventListener('input',()=>{signature='';refresh(true);});
  $('collect-resource').addEventListener('click',()=>s.interact());$('drink-energon').addEventListener('click',()=>s.drink());
  function updateHUD(){
    const id=s.adapter.current(),v=s.vitals.get(id);if(!v)return;
    $('player-health-fill').style.width=pct(v.health,v.maxHealth)+'%';$('player-energy-fill').style.width=pct(v.energy,v.maxEnergy)+'%';
    $('player-health-text').textContent=Math.ceil(v.health).toLocaleString()+' / '+v.maxHealth.toLocaleString();$('player-energy-text').textContent=Math.ceil(pct(v.energy,v.maxEnergy))+'%';
    $('player-armor-state').hidden=!(v.armorMultiplier>1);$('player-armor-state').textContent='TANK ARMOR · +25% HEALTH';
    $('player-vitals').classList.toggle('energy-low',v.energy/v.maxEnergy<.25);$('player-energy-state').textContent=v.state==='stabilizing'?'RATCHET STABILIZING':v.state==='exhausted'?'OUT OF ENERGY · RATCHET RESPONDING':v.energy/v.maxEnergy<.25?'ENERGY LOW · DRINK ENERGON':'SYSTEMS STABLE';
    for(const key of ['metal','pieces','cubes']){$('stock-'+key).textContent=s.bagFor(id)[key];$('mission-stock-'+key).textContent=s.bagFor(id)[key];}
    $('shared-metal-reserve').textContent=s.resources.stock.metal;
    $('remote-omega').hidden=s.adapter.faction()!=='autobot';$('remote-omega-state').textContent=s.adapter.form('omega')===1?'OMEGA: ROCKET BASE':'OMEGA: DEPLOY BASE';
    const bag=s.bagFor(id);$('supply-cargo').textContent=Object.entries(bag).filter(([,n])=>n).map(([k,n])=>n+' '+label(k)).join(' · ')||'Inventory empty';
    const outputs=s.resources.nodes.filter(n=>n.source==='refinery'&&n.available).length;$('refinery-status').hidden=!outputs&&s.adapter.form('omega')!==1;$('refinery-status').textContent=outputs?outputs+' purple cubes outside · approach the stacks for your share':'Free teammates bring their pieces to Omega’s base';
    const c=s.context();$('collect-resource').hidden=!c;$('collect-resource').textContent=c?.text||'';
    $('mission-count').textContent=s.jobs.size?String(s.jobs.size):'J';$('mission-tracker').hidden=!s.jobs.size;
    const first=s.jobs.get(id)||[...s.jobs.values()].find(j=>j.type==='rescue'||j.type==='repair')||[...s.jobs.values()].find(j=>j.id!=='omega');
    $('mission-tracker-text').textContent=first?s.adapter.name(first.id)+' · '+status(first):'';
    $('drink-energon').classList.toggle('needed',v.energy/v.maxEnergy<.25);
  }
  function status(j){if(j.type==='refinery')return j.phase==='refine'?'Feeding inventory pieces into the refinery':'Going to Omega’s intake';if(j.type==='supply')return'Collecting a share from the cube stacks';if(j.type==='repair')return (j.phase==='repairing'?'Repairing ':'Traveling to repair ')+s.adapter.name(j.target);if(j.type==='rescue')return j.phase==='stabilize'?'Stabilizing '+s.adapter.name(j.target):'Driving to '+s.adapter.name(j.target);if(j.type==='medic-return')return'Returning to the stockpile';if(j.type==='omega-base')return j.desired===1?'Holding rocket base position':'Returning to robot mode';if(j.type==='energon')return j.id==='omega'?(s.adapter.ready('omega')&&s.adapter.form('omega')===1?'Rocket base active':'Deploying rocket base'):({stock:s.bagFor(j.id).pieces?'Taking own Energon piece':'Gathering an Energon piece for own inventory',base:'Walking to Omega Supreme',refine:'Making a purple Energon cube',deliver:'Cube joining the refinery stacks'}[j.phase]||j.phase);return({find:'Searching for supplies',travel:'Traveling to supplies',collect:'Collecting supplies',return:'Returning to the stockpile',unload:j.type==='pieces'?'Organizing own inventory':'Unloading metal',patrol:'Patrolling '+j.region,scan:'Scanning checkpoint'}[j.phase]||j.phase);}
  function refresh(force=false){updateHUD();
    // Every character, including combined forms, has individual bars in the hangar.
    if(force||s.adapter.hangarOpen?.())for(const [id,v]of s.vitals.stats){const card=$('vital-pick-'+id);if(card)card.innerHTML=bars(v);}
    if(inventoryOpen)renderInventory();
    if(!open)return;
    $('mission-types').innerHTML=Object.entries(types).map(([key,d],i)=>`<button data-mission="${key}" aria-pressed="${type===key}" class="${type===key?'selected':''}"><small>0${i+1}</small><strong>${esc(d.title)}</strong></button>`).join('');
    $('mission-description').textContent=type==='energon'&&s.adapter.faction()!=='autobot'?'Omega Supreme’s refinery is an Autobot operation. Select the Autobots to dispatch Hound, Mirage and Bluestreak.':types[type].description;$('mission-region-wrap').hidden=type!=='patrol';
    const q=String($('mission-crew-search').value||'').toLowerCase(),crew=s.adapter.roster().filter(id=>s.adapter.name(id).toLowerCase().includes(q));
    const next=type+'|'+crew.map(id=>id+':'+s.eligible(id)+':'+s.jobs.has(id)).join('|');
    $('mission-crew-search').hidden=type==='energon';
    if(type==='energon'){
      $('mission-crew').innerHTML='<div class="refinery-team"><strong>THE ENERGON TEAM</strong><p>Hound · Mirage · Bluestreak</p><span>Omega Supreme: rocket base refinery</span><p class="mission-conversion">1 Energon piece → 1 purple cube</p><small>Each worker feeds their own piece into the base. Finished cubes emerge into stacks around Omega. Approach the stacks to collect your share.</small></div>';
      $('mission-dispatch').textContent=s.production?'BATCH IN PROGRESS':'START ENERGON BATCH';$('mission-dispatch').disabled=s.production||s.adapter.faction()!=='autobot';
    }else{
      if(force||next!==signature){$('mission-crew').innerHTML=crew.map(id=>{const v=s.vitals.get(id),available=s.eligible(id)&&id!=='omega';if(!available)selected.delete(id);return`<label class="mission-crew-row ${available?'':'unavailable'}"><input type="checkbox" data-crew="${id}" ${selected.has(id)?'checked':''} ${available?'':'disabled'}><span><strong>${esc(s.adapter.name(id))}</strong><small>${id===s.adapter.current()?'YOU ARE CONTROLLING':id==='omega'?'ENERGON REFINERY':s.jobs.has(id)?'ON MISSION':s.vitals.isExhausted(id)?'WAITING FOR RATCHET':'AVAILABLE'}</small><span id="crew-vitals-${id}">${bars(v)}</span></span></label>`;}).join('');signature=next;}
      for(const id of crew){const box=$('crew-vitals-'+id);if(box)box.innerHTML=bars(s.vitals.get(id));}
      $('mission-dispatch').textContent='DISPATCH '+selected.size+' TRANSFORMER'+(selected.size===1?'':'S');$('mission-dispatch').disabled=!selected.size;
    }
    $('mission-active').innerHTML=[...s.jobs.values()].map(j=>`<div class="mission-job"><div><strong>${esc(s.adapter.name(j.id))}</strong><span>${esc(status(j))}</span><small>${j.type==='refinery'?'VOLUNTEER REFINING · '+j.done+' / '+j.quota+' PIECES':j.type==='supply'?'PERSONAL ENERGON SUPPLY':j.type==='omega-base'?'REMOTE COMMAND · 2 + T':j.type==='energon'?'PERSONAL ENERGON PRODUCTION':j.type==='patrol'?j.done+' / 6 CHECKPOINTS':j.type==='repair'?'HEALTH REPAIR · 4% / SECOND':j.type==='rescue'?'MEDICAL RESPONSE':j.type==='medic-return'?'MEDICAL RETURN':j.done+' / '+j.quota+' LOADS DELIVERED'}</small></div><button data-recall="${j.id}">RECALL</button></div>`).join('')||'<p class="mission-empty">No active missions. Your squad is following you.</p>';
    $('mission-history').innerHTML=s.history.map(h=>'<li>✓ '+esc(h.title)+'</li>').join('');
  }
  refresh(true);
  return{toggle,toggleInventory,refresh,updateHUD,get isOpen(){return open;},get inventoryOpen(){return inventoryOpen;}};
}
