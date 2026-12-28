  /* ---------- Your settings, kept in this browser ---------- */
  const CUSTOM_KEY = 'fwg-custom-v1';
  let custom = {};
  try { custom = JSON.parse(localStorage.getItem(CUSTOM_KEY) || '{}') || {}; } catch (e) { custom = {}; }
  // The rules in use: the standard rules with your changes on top.
  function conf(){
    const c = clone(DEFAULTS);
    TIERS.forEach(t => {
      ['every', 'holdCap', 'burpees'].forEach(k => { const v = custom[k] && custom[k][t]; if (v != null && v !== '') { const n = Number(v); const bounds = k === 'every' ? [1, 5] : k === 'holdCap' ? [5, 120] : [1, 90]; if (Number.isFinite(n)) c[k][t] = Math.max(bounds[0], Math.min(bounds[1], Math.trunc(n))); } });
      const r = (custom.reps && custom.reps[t]) || {};
      Object.keys(r).forEach(i => { const v = r[i]; if (v != null && String(v).trim() !== '' && c.reps[t][i] != null) c.reps[t][i] = String(v).trim(); });
    });
    Object.keys(custom.moves || {}).forEach(id => Object.keys(custom.moves[id] || {}).forEach(k => {
      const v = custom.moves[id][k];
      if (v != null && String(v).trim() !== '' && Object.hasOwn(c.moves,id) && KITS.includes(k)) c.moves[id][k] = String(v).trim();
    }));
    // A changed kind starts from its own number: 10 reps, or your tier's hold time.
    for (const [list, kinds] of [['doses', ['hold', 'set', 'left']], ['cards', ['hold', 'set']]]) Object.keys(c[list]).forEach(id => {
      const v = custom[list]?.[id] || {}, d = c[list][id], n = Math.trunc(Number(v.n));
      if (kinds.includes(v.kind) && v.kind !== d.kind){ d.kind = v.kind; d.n = v.kind === 'set' ? 10 : list === 'cards' ? 30 : 0; }
      if (n >= 1) d.n = Math.min(300, n);
      if (list === 'cards' && String(v.what || '').trim()) d.what = String(v.what).trim();
    });
    return c;
  }
  let C = conf();
  function setCustom(path, value){
    let o = custom;
    for (let i = 0; i < path.length - 1; i++) o = o[path[i]] || (o[path[i]] = {});
    o[path[path.length - 1]] = value;
    try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(custom)); } catch (e) {}
    C = conf();
    $('mv-events').dataset.cue = '';   // the event buttons show the new exercise straight away
    drawNow(true); drawStatus();
  }
  function isCustom(){
    const d = DEFAULTS, c = C;
    return JSON.stringify(c) !== JSON.stringify(d);
  }
