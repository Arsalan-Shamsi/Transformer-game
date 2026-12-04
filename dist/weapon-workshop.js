const STORAGE_KEY = 'transformers.weaponWorkshop.v1';
export const WORKSHOP_RULES = {damagePerLevel: .1, maxLevel: 10, cost: 1, range: 24};

// A player bounty bank pays for individual weapon upgrades at the estate.
export function createWeaponWorkshop({definitions, document, adapter, location, storage}) {
  const byId = new Map(definitions.map(d => [d.id, d])), credited = new Set(), history = [];
  const progress = {tokens: 0, defeats: 0, levels: Object.create(null)};
  const el = id => document?.getElementById(id);
  const integer = (n, limit) => Number.isFinite(n) ? Math.max(0, Math.min(limit, Math.floor(n))) : 0;
  let open = false;
  try {
    const saved = JSON.parse(storage?.getItem(STORAGE_KEY) || 'null');
    if (saved?.version === 1) {
      progress.tokens = integer(saved.tokens, 1000000); progress.defeats = integer(saved.defeats, 1000000);
      for (const [id, value] of Object.entries(saved.levels || {})) if (['autobot', 'decepticon'].includes(byId.get(id)?.faction)) progress.levels[id] = integer(value, WORKSHOP_RULES.maxLevel);
    }
  } catch { /* Private browsing and unavailable storage keep a session-only bank. */ }
  function save() { try { storage?.setItem(STORAGE_KEY, JSON.stringify({version: 1, ...progress})); } catch {} }
  function record(event) { history.unshift(event); history.splice(32); }
  const level = id => progress.levels[id] || 0;
  function damageFor(id, base) { return Math.round(base * (1 + level(id) * WORKSHOP_RULES.damagePerLevel)); }
  function nearby() {
    const resident = location?.resident, player = adapter.player?.();
    if (!resident || resident.incapacitated || resident.threat || !resident.model.visible || !player) return false;
    const a = player.position, b = resident.model.position;
    return Math.hypot(a.x - b.x, a.z - b.z) <= WORKSHOP_RULES.range && Math.abs(a.y - b.y) < 4;
  }
  const eligible = () => ['autobot', 'decepticon'].includes(byId.get(adapter.current())?.faction);
  const available = () => nearby() && adapter.workshopAvailable?.() !== false;
  function refresh() {
    const id = adapter.current(), definition = byId.get(id), rank = level(id), base = adapter.damageFor?.(id) || 150;
    const put = (key, text) => { if (el(key)) el(key).textContent = String(text); };
    put('weapon-shop-name', definition?.name || id);
    put('weapon-shop-weapon', adapter.weaponName?.(id) || 'Laser weapon');
    put('weapon-shop-level', rank + ' / ' + WORKSHOP_RULES.maxLevel);
    put('weapon-shop-tokens', progress.tokens);
    put('weapon-shop-damage', damageFor(id, base));
    put('weapon-shop-next', rank === WORKSHOP_RULES.maxLevel ? 'MAXIMUM LEVEL' : damageFor(id, base) + ' → ' + Math.round(base * (1 + (rank + 1) * WORKSHOP_RULES.damagePerLevel)) + ' damage');
    const opponent = definition?.faction === 'decepticon' ? 'an Autobot' : 'a Decepticon';
    const reason = !eligible() ? 'Choose a Transformer to upgrade their weapon.' : !available() ? 'Return to Dr. Vale at Whitehaven Estate.' : rank >= WORKSHOP_RULES.maxLevel ? 'This weapon is fully upgraded.' : !progress.tokens ? 'Personally defeat ' + opponent + ' to earn an upgrade token.' : 'One token adds 10% of this weapon’s original damage.';
    put('weapon-shop-status', reason);
    const buy = el('weapon-shop-upgrade');
    if (buy) { buy.disabled = !eligible() || !available() || rank >= WORKSHOP_RULES.maxLevel || progress.tokens < WORKSHOP_RULES.cost; buy.textContent = rank >= WORKSHOP_RULES.maxLevel ? 'FULLY UPGRADED' : 'UPGRADE WEAPON · 1 TOKEN'; }
  }
  function close() {
    open = false; if (el('weapon-shop')) el('weapon-shop').hidden = true;
    if (document?.body) document.body.dataset.workshopOpen = 'false';
    adapter.focus?.();
  }
  function interact() {
    if (!available()) return false;
    open = true; adapter.stopInput?.();
    if (el('weapon-shop')) el('weapon-shop').hidden = false;
    if (el('weapon-shop-prompt')) el('weapon-shop-prompt').hidden = true;
    if (document?.body) document.body.dataset.workshopOpen = 'true';
    refresh(); el('weapon-shop-close')?.focus?.(); return true;
  }
  function upgrade() {
    const id = adapter.current();
    if (!open || !available() || !eligible() || level(id) >= WORKSHOP_RULES.maxLevel || progress.tokens < WORKSHOP_RULES.cost) return false;
    progress.tokens -= WORKSHOP_RULES.cost; progress.levels[id] = level(id) + 1;
    record({event: 'upgraded', id, level: level(id)}); save(); refresh();
    adapter.notice?.((byId.get(id)?.name || id) + ' weapon upgraded to level ' + level(id) + '.'); return true;
  }
  function creditDefeat(victim, attacker) {
    const enemy = byId.get(victim), shooter = byId.get(attacker);
    if (credited.has(victim) || !['autobot', 'decepticon'].includes(shooter?.faction) || enemy?.faction !== (shooter.faction === 'autobot' ? 'decepticon' : 'autobot') || enemy.members || attacker !== adapter.current()) return false;
    credited.add(victim); progress.tokens++; progress.defeats++;
    record({event: 'bounty', victim, attacker}); save();
    adapter.notice?.('+1 weapon upgrade token · Visit Dr. Vale at the white mansion in Willowbrook.');
    if (open) refresh(); return true;
  }
  function update() {
    const prompt = el('weapon-shop-prompt');
    if (prompt) {
      prompt.hidden = open || !available();
      const text = el('weapon-shop-prompt-text');
      if (text) text.textContent = 'DR. VALE · WEAPON WORKSHOP · ' + progress.tokens + ' TOKEN' + (progress.tokens === 1 ? '' : 'S');
    }
    if (open) refresh();
  }
  function keyDown(event) {
    if (!open) return false;
    if (['Escape', 'KeyE'].includes(event.code)) { event.preventDefault(); if (!event.repeat) close(); }
    if (event.code === 'Tab') {
      event.preventDefault(); const buttons = [el('weapon-shop-close'), el('weapon-shop-upgrade')].filter(b => b && !b.disabled);
      const index = buttons.indexOf(document.activeElement), step = event.shiftKey ? -1 : 1;
      buttons[(index + step + buttons.length) % buttons.length]?.focus?.();
    }
    return true;
  }
  el('weapon-shop-close')?.addEventListener?.('click', close);
  el('weapon-shop-upgrade')?.addEventListener?.('click', upgrade);
  el('weapon-shop-talk')?.addEventListener?.('click', interact);
  return {progress, history, credited, level, damageFor, creditDefeat, nearby, interact, upgrade, close, update, keyDown,
    resetBattle() { credited.clear(); close(); }, isOpen: () => open};
}
