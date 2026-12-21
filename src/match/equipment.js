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
    document.querySelectorAll('[data-pick]').forEach(box => {
      const k = box.dataset.pick;
      box.innerHTML = PICKS[k].map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${setup[k] === v}">${l}</button>`).join('');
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
    { id: 'yellow', label: 'Yellow card', cls: 'ev-yellow', kind: 'hold', until: 'until play restarts' },
    { id: 'tug', label: 'Free kick: tugging', kind: 'hold', until: 'until the kick is taken' },
    { id: 'legfoul', label: 'Free kick: leg foul', kind: 'hold', until: 'until the kick is taken' },
    { id: 'hand', label: 'Handball', kind: 'hold', until: 'until you come down', capped: true },
    { id: 'header', label: 'Headed goal', kind: 'hold', until: 'until you come down', capped: true },
    { id: 'handsave', label: 'Keeper save: hands', kind: 'hold', until: 'until the ball is back in play', capped: true },
    { id: 'legsave', label: 'Keeper save: legs', kind: 'set' },
    { id: 'red', label: 'Red card', cls: 'ev-red', kind: 'set' }
  ];
  function eventDo(e, min){
    const k = setup.kit;
    if (e.id === 'legsave') return mv(setup.leg === 'bugs' ? 'legbugs' : 'legdrops', k);
    if (e.id === 'red'){
      const left = Math.max(1, 90 - min), n = Math.min(left, C.burpees[setup.tier]);
      return n + ' × ' + mv('red', k) + (n < left ? ' (cut from ' + left + ')' : '');
    }
    return mv(e.id, k);
  }
