  /* ---------- Rules for each half ---------- */
  // Normally one set of rules covers the match. With "Different rules for the second half" on, blocks 4–6 and
  // the second half's events (and the half-time break) use a set of their own, which can be changed at half-time.
  // custom / setup / C are always the rules in use now; anything about a block asks rulesFor(block).
  const HALF2_KEY = 'fwg-half2-v1';
  const first = { custom, setup, C }, second = { on: false, saved: false, custom: {}, setup: { ...setup }, C };
  try {
    const s = JSON.parse(localStorage.getItem(HALF2_KEY) || 'null');
    if (s && s.setup){
      second.on = !!s.on; second.saved = true; second.custom = s.custom || {};
      for (const k of Object.keys(PICKS)) if (PICKS[k].some(([v]) => v === s.setup[k])) second.setup[k] = s.setup[k];
    }
  } catch (e) {}
  second.C = conf(second.custom);
  const rulesFor = i => second.on && i > 2 ? second : first;
  const rulesNow = () => second.on && (half === 'ht' || half === 'second' || half === 'full') ? second : first;
  const repsFor = i => { const r = rulesFor(i); return r.C.reps[r.setup.tier][i]; };
  function useRules(r = rulesNow()){ custom = r.custom; setup = r.setup; C = r.C; }
  // Run something with another half's rules (the Rules page shows both).
  function withRules(r, fn){ useRules(r); try { return fn(); } finally { useRules(); } }
  function saveRules(r){
    try {
      if (r === second) localStorage.setItem(HALF2_KEY, JSON.stringify({ on: r.on, custom: r.custom, setup: r.setup }));
      else { localStorage.setItem(CUSTOM_KEY, JSON.stringify(r.custom)); localStorage.setItem(KEY, JSON.stringify(r.setup)); }
    } catch (e) {}
    r.C = conf(r.custom); useRules();
    $('mv-events').dataset.cue = '';   // the event buttons show the new exercise straight away
  }
  function copyFirst(){ second.custom = clone(first.custom); second.setup = { ...first.setup }; second.saved = true; saveRules(second); }
  function setTwo(on){
    second.on = on;
    if (on && !second.saved) copyFirst(); else saveRules(second);
    drawSetup(); drawNow(true); if (page === 'settings') drawSettings();
  }
  // The exercise row a block uses with these picks.
  function rowOf(i, r){
    const s = r.setup;
    return ['b1', s.kit === 'loaded' ? 'b2' : s.b2 === 'shrug' ? 'b2s' : 'b2f', 'b3', s.b4 === 'lunge' ? 'b4l' : 'b4d', 'b5', 'b6'][i];
  }
  // The card on Matchday: before kickoff and at half-time.
  let cardFor = '';
  function drawHalf2(){
    const show = half === 'pre' || half === 'ht';
    $('half2').hidden = !show; $('s-half2').hidden = half !== 'ht';
    if (!show){ cardFor = ''; return; }
    $('half2-on').checked = second.on;
    $('half2-more').hidden = !second.on;
    showText('half2-note', second.on ? '' : half === 'ht' ? 'Same rules as the first half. Switch this on to change them now.' : 'Off: one set of rules for the whole match. You can still change this at half-time.');
    if (cardFor !== half){ cardFor = half; $('half2-more').open = half === 'ht'; }
  }
  function drawHalf2Rows(){
    const r = second, tier = r.setup.tier;
    $('half2-blocks').innerHTML = [3, 4, 5].map(i => { const id = rowOf(i, r), k = r.setup.kit;
      return `<div class="half2-row"><b>${BLOCKS[i].from}' · ${esc(BLOCKS[i].name)}</b><label>Exercise<input type="text" data-h2="move" data-i="${i}" value="${esc(r.C.moves[id][k])}"></label>` +
        `<label>Reps<input type="text" data-h2="reps" data-i="${i}" value="${esc(r.C.reps[tier][i])}"></label></div>`; }).join('') +
      `<label class="half2-every">A set every <select id="half2-every">${[1, 2, 3, 4, 5].map(n => `<option value="${n}"${n === r.C.every[tier] ? ' selected' : ''}>${n === 1 ? 'minute' : n + ' minutes'}</option>`).join('')}</select></label>`;
    $('half2-blocks').querySelectorAll('[data-h2]').forEach(inp => {
      const i = +inp.dataset.i, id = rowOf(i, r), k = r.setup.kit, reps = inp.dataset.h2 === 'reps';
      const path = reps ? ['reps', tier, i] : ['moves', id, k], std = reps ? DEFAULTS.reps[tier][i] : DEFAULTS.moves[id][k];
      inp.oninput = () => setCustom(path, inp.value.trim() === std ? '' : inp.value, second);
      inp.onblur = () => { if (!inp.value.trim()) inp.value = std; };
    });
    $('half2-every').onchange = e => { const n = +e.target.value; setCustom(['every', tier], n === DEFAULTS.every[tier] ? '' : n, second); };
  }
  $('half2-on').onchange = () => { setTwo($('half2-on').checked); if (second.on) $('half2-more').open = true; };
  $('half2-copy').onclick = () => { copyFirst(); drawSetup(); drawNow(true); };
  $('half2-all').onclick = () => { editHalf = 2; try { localStorage.setItem('fitball-settings-tab', 'tab-Train'); } catch (e) {} $('tab-Train').click(); location.hash = '#settings'; };
  $('s-half2').onclick = () => { location.hash = '#play'; setTimeout(() => { $('half2-more').open = true; $('half2').scrollIntoView({ block: 'start' }); }, 80); };
