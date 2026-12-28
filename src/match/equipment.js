  /* ---------- Kickoff picks ---------- */
  const PICKS = {
    tier: TIERS.map(t => [t, TIER_NAME[t]]),
    kit:  KITS.map(k => [k, KIT_NAME[k]]),
    b4:   [['deadlift', 'Deadlift'], ['lunge', 'Lunge']],
    b2:   [['flye', 'Shoulder flyes'], ['shrug', 'Shrugs']],
    leg:  [['drops', 'Leg drops'], ['bugs', 'Dead bugs']]
  };
  const KEY = 'fwg-setup-v1';
  let setup = { tier: 'regular', kit: 'body', b4: 'deadlift', b2: 'flye', leg: 'drops' };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    for (const key of Object.keys(PICKS)) {
      if (PICKS[key].some(([v]) => v === saved?.[key])) setup[key] = saved[key];
    }
  } catch (e) {}
  function drawSetup(){
    // A pick you've renamed in Settings shows your name.
    const own = (id, std) => { const v = mv(id, setup.kit); return v && v !== DEFAULTS.moves[id][setup.kit] ? v : std; };
    PICKS.b4 = [['deadlift', own('b4d', 'Deadlift')], ['lunge', own('b4l', 'Lunge')]];
    PICKS.b2 = [['flye', own('b2f', 'Shoulder flyes')], ['shrug', own('b2s', 'Shrugs')]];
    PICKS.leg = [['drops', own('legdrops', 'Leg drops')], ['bugs', own('legbugs', 'Dead bugs')]];
    document.querySelectorAll('[data-pick]').forEach(box => {
      const k = box.dataset.pick;
      box.innerHTML = PICKS[k].map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${setup[k] === v}">${esc(l)}</button>`).join('');
      box.querySelectorAll('button').forEach(b => b.onclick = () => {
        setup[k] = b.dataset.v;
        try { localStorage.setItem(KEY, JSON.stringify(setup)); } catch (e) {}
        drawSetup(); drawNow(true);
      });
    });
    $('b2-pick').hidden = setup.kit === 'loaded';
  }

  const mv = (id, kit) => (C.moves[id] && C.moves[id][kit]) || '';
  function movement(i){
    const k = setup.kit;
    switch (i){
      case 0: return mv('b1', k);
      case 1: return k === 'loaded' ? mv('b2', k) : mv(setup.b2 === 'shrug' ? 'b2s' : 'b2f', k);
      case 2: return mv('b3', k);
      case 3: return mv(setup.b4 === 'lunge' ? 'b4l' : 'b4d', k);
      case 4: return mv('b5', k);
      case 5: return mv('b6', k);
    }
  }
  const EVENTS = [
    { id: 'yellow', label: 'Yellow card', cls: 'ev-yellow' },
    { id: 'tug', label: 'Free kick: tugging' },
    { id: 'legfoul', label: 'Free kick: leg foul' },
    { id: 'hand', label: 'Handball' },
    { id: 'header', label: 'Headed goal' },
    { id: 'handsave', label: 'Keeper save: hands' },
    { id: 'legsave', label: 'Keeper save: legs' },
    { id: 'red', label: 'Red card', cls: 'ev-red' }
  ];
  // The exercise row an event uses, and how it's done (Settings > Exercises).
  const moveOf = e => e.id === 'legsave' ? (setup.leg === 'bugs' ? 'legbugs' : 'legdrops') : e.id;
  const kindOf = e => C.doses[moveOf(e)].kind;
  const holdOf = e => kindOf(e) === 'hold' ? C.doses[moveOf(e)].n || C.holdCap[setup.tier] : 0;
  const mostOf = id => C.doses[id].n || C.burpees[setup.tier];   // the limit on one per minute left
  const isBurpees = name => /burpee/i.test(name);
  const usesBurpees = () => EVENTS.some(e => isBurpees(mv(moveOf(e), setup.kit)));
  const burpeeText = n => n ? ' · ' + n + ' burpees' : '';
  // Reps of an event at this minute (0 for a hold). A name typed with its own number ("8 leg drops") uses that.
  const ownNumber = id => !custom.doses?.[id]?.n && /^\d/.test(mv(id, setup.kit));
  function repsOf(e, min){
    const id = moveOf(e), d = C.doses[id];
    if (d.kind === 'hold') return 0;
    if (d.kind === 'left') return Math.min(Math.max(1, 90 - min), mostOf(id));
    return ownNumber(id) ? firstNum(mv(id, setup.kit)) : d.n;
  }
  function eventDo(e, min){
    const id = moveOf(e), d = C.doses[id], name = mv(id, setup.kit);
    if (d.kind === 'hold' || (d.kind === 'set' && ownNumber(id))) return name;
    const n = repsOf(e, min), left = Math.max(1, 90 - min);
    return n + ' × ' + name.replace(/^\d+\s+/, '') + (d.kind === 'left' && n < left ? ' (cut from ' + left + ')' : '');
  }
  const eventHint = (e, min) => eventDo(e, min) + (kindOf(e) === 'hold' ? ' · ' + holdOf(e) + 's' : '');
  // The same for the Rules page: no match minute yet.
  const eventRule = e => kindOf(e) === 'left' ? '1 × ' + mv(moveOf(e), setup.kit) + ' per minute left in the match, up to ' + mostOf(moveOf(e)) : eventHint(e, 0);
