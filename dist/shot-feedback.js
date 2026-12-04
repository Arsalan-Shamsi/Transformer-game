export function createShotFeedback(document) {
  const root = document?.getElementById('shot-feedback'), history = [];
  if (root && !root.dataset) root.dataset = {};
  let remaining = 0, sequence = 0, last = null;
  function clear() { remaining = 0; last = null; if (root) root.hidden = true; }
  function show(result) {
    last = {...result, sequence: ++sequence}; history.unshift(last); history.splice(24); remaining = 1.25;
    if (!root) return;
    root.hidden = false; root.dataset.result = result.type; root.dataset.pulse = String(sequence % 2);
    const label = document.getElementById('shot-feedback-label'), detail = document.getElementById('shot-feedback-detail');
    if (label) label.textContent = result.type === 'hit' ? 'HIT' : 'MISS';
    if (detail) detail.textContent = result.type === 'hit' ? result.target + ' · ' + Math.round(result.damage) + ' DAMAGE' + (result.tokens ? ' · +' + result.tokens + ' TOKEN' : '') : result.target + (result.blocked ? ' · SHOT BLOCKED' : ' · NO DAMAGE');
  }
  function update(dt) { remaining = Math.max(0, remaining - dt); if (!remaining && root) root.hidden = true; }
  return {show, clear, update, history, get last() { return last; }, get remaining() { return remaining; }};
}
