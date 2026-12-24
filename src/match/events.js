  /* ---------- Events ---------- */
  let ovTimer = null;
  const ICON = { yellow: ['🟨', 'Yellow'], tug: ['🤼', 'Tugging'], legfoul: ['🦵', 'Leg foul'], hand: ['✋', 'Handball'],
    header: ['⚽', 'Header goal'], handsave: ['🧤', 'Save: hands'], legsave: ['🦶', 'Save: legs'], red: ['🟥', 'Red card'] };
  $('events').innerHTML = EVENTS.map(e => `<button type="button" class="${e.cls || ''}" data-ev="${e.id}"><b>${e.label}</b><span>${e.kind === 'hold' ? 'Hold' : 'Set'}</span></button>`).join('');
  // Big tiles for the match view: in the bottom sheet on phones, beside the ring on wide screens.
  const tiles = EVENTS.map(e => `<button type="button" class="${e.cls || ''}" data-ev="${e.id}" aria-label="${e.label}"><i aria-hidden="true">${ICON[e.id][0]}</i>${ICON[e.id][1]}</button>`).join('');
  $('sheet-events').innerHTML = $('mv-events').innerHTML = tiles;
  document.querySelectorAll('[data-ev]').forEach(b => b.onclick = () => { $('event-list').open=false; $('sheet').hidden = true; openEvent(b.dataset.ev); });
  let ovHold = null;   // the hold in the overlay, counted on Done
  // A match event waits for the top of the next minute, then replaces that minute's set.
  let pendingEv = null, replacedMin = -1;
  function openEvent(id, card){
    const e = card || EVENTS.find(x => x.id === id);
    teamFor = null; $('ov-team').hidden = true;
    if (!card && (e.id === 'yellow' || e.id === 'red')) setTimeout(() => askTeam(e.id === 'yellow' ? 'y' : 'r'));
    $('ov-done').textContent = 'Done';
    if (card || !isLive()) return startEvent(e, Math.floor(secs() / 60), card);
    const at = Math.floor(secs() / 60) + 1;
    pendingEv = { id: e.id, min: at };
    $('ov-event').textContent = e.label + ' · ' + at + "'";
    $('ov-do').textContent = eventDo(e, at);
    $('ov-until').textContent = 'Finish this minute. It starts at ' + at + ':00' + (e.kind === 'hold' ? ', then hold ' + e.until : '') + '.';
    say(e.label + ', next minute. ' + $('ov-do').textContent + '.');
    ovHold = null; clearInterval(ovTimer);
    const el = $('ov-timer'); el.hidden = false; el.classList.remove('capped'); el.classList.add('waiting');
    $('ov-done').textContent = 'Cancel';
    const wait = () => {
      const left = at * 60 - secs();
      if (left <= 0 || !pendingEv){ clearInterval(ovTimer); if (pendingEv){ pendingEv = null; replacedMin = at; replaceSet(at); beep(); startEvent(e, at); } return; }
      el.textContent = 'in ' + Math.ceil(left) + ' s' + (startedAt ? '' : ' (paused)');
    };
    wait(); ovTimer = setInterval(wait, 250);
    $('overlay').hidden = false;
    $('ov-done').focus();
  }
  function startEvent(e, min, card){
    const live = isLive();
    $('ov-done').textContent = 'Done'; $('ov-timer').classList.remove('waiting');
    $('ov-event').textContent = (card ? '🎁 Viewer card' + (card.from ? ' from ' + card.from : '') : e.label) + (live ? ' · ' + min + "'" : '');
    $('ov-do').textContent = card ? card.what : eventDo(e, min);
    const cap = card ? card.cap : C.holdCap[setup.tier];
    // Match totals: sets count now, holds when you tap Done.
    if (live || card){
      if (e.kind === 'set'){
        if (card){ stats.burpees += card.burpees || 0; stats.reps += card.reps || 0; }
        else if (e.id === 'red') stats.burpees += Math.min(Math.max(1, 90 - min), C.burpees[setup.tier]);
        else stats.reps += firstNum($('ov-do').textContent);
      }
      logFeed({ min: live ? min : null, text: (card ? '🎁 ' + (card.from ? card.from + ': ' : '') : e.label + ': ') + $('ov-do').textContent,
        cls: card ? 'gift' : e.id === 'yellow' ? 'yellow' : e.id === 'red' ? 'red' : '' });
    }
    $('ov-until').textContent = e.kind === 'hold' ? 'Hold ' + e.until + (e.capped ? ' (cap ' + cap + ' s)' : '') : 'Then back to the block next minute';
    say(e.label + '! ' + $('ov-do').textContent + (e.kind === 'hold' ? ', ' + e.until + '.' : '.'));
    const t0 = Date.now(), el = $('ov-timer');
    ovHold = e.kind === 'hold' && (live || card) ? { t0, cap: e.capped ? cap : 0 } : null;
    clearInterval(ovTimer);
    el.hidden = e.kind !== 'hold';
    el.classList.remove('capped');
    if (e.kind === 'hold'){
      const tick = () => {
        const s = Math.floor((Date.now() - t0) / 1000);
        el.textContent = s + ' s';
        if (e.capped && s >= cap){ el.classList.add('capped'); el.textContent = cap + ' s: come down'; beep('warn'); say('Time. Come down.', false, false, 'time'); clearInterval(ovTimer); }
      };
      tick(); ovTimer = setInterval(tick, 250);
    }
    $('overlay').hidden = false;
    $('ov-done').focus();
  }
  $('ov-done').onclick = () => {
    clearInterval(ovTimer); $('overlay').hidden = true; pendingEv = null;   // while waiting, Done is Cancel
    if (ovHold){ let s = Math.floor((Date.now() - ovHold.t0) / 1000); if (ovHold.cap) s = Math.min(s, ovHold.cap); stats.held += s; ovHold = null; saveStats(); }
  };
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !$('keys').hidden) return;   // Esc with the shortcut list open just closes the list
    if (!$('overlay').hidden) $('ov-done').click(); else if (!$('sheet').hidden) $('sheet').hidden = true;
  });
