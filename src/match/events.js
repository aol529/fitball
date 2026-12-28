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
  // The stoppage minute given to consequences instead of a set (-1 = none).
  let replacedMin = -1;
  function openEvent(id, card){
    const e = card || EVENTS.find(x => x.id === id);
    teamFor = null; $('ov-team').hidden = true;
    const kind = card ? '' : e.id === 'yellow' ? 'y' : e.id === 'red' ? 'r' : '';
    if (card || !isLive()){ if (kind) setTimeout(() => askTeam(kind)); return startEvent(e, Math.floor(secs() / 60), card); }
    // During a half: save it for stoppage time and carry on with the block.
    const min = Math.floor(secs() / 60), o = owe(e, min), when = inStoppage(min) ? 'now' : 'in stoppage time';
    say(e.label + '. ' + o.what + ' ' + when + '.');
    drawNow();
    if (!kind) return notice(e.label + ' · ' + dutyText(o) + ' ' + when);
    // A card asks whose it was; the answer closes the question.
    clearInterval(ovTimer); ovHold = null;
    $('ov-event').textContent = e.label + ' · ' + min + "'";
    $('ov-do').textContent = dutyText(o);
    $('ov-until').textContent = inStoppage(min) ? 'Added to your list.' : 'Saved for stoppage time. Carry on.';
    $('ov-timer').hidden = true; $('ov-done').textContent = 'Skip';
    askTeam(kind); $('overlay').hidden = false; $('ov-done').focus();
  }
  // A short message over the page; taps go through it.
  let noticeTimer;
  function notice(text){
    const pop = $('goal-pop'); pop.textContent = text; pop.hidden = false;
    clearTimeout(goalTimer); clearTimeout(noticeTimer); noticeTimer = setTimeout(() => pop.hidden = true, 2200);
  }
  function startEvent(e, min, card){
    const live = isLive();
    $('ov-done').textContent = 'Done';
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
    $('ov-until').textContent = e.kind === 'hold' ? 'Hold for ' + cap + ' s' : '';
    say(e.label + '! ' + $('ov-do').textContent + (e.kind === 'hold' ? ', ' + cap + ' seconds.' : '.'));
    const t0 = Date.now(), el = $('ov-timer');
    ovHold = e.kind === 'hold' && (live || card) ? { t0, cap } : null;
    clearInterval(ovTimer);
    el.hidden = e.kind !== 'hold';
    el.classList.remove('capped');
    if (e.kind === 'hold'){
      const tick = () => {
        const s = Math.floor((Date.now() - t0) / 1000);
        el.textContent = s + ' s';
        if (s >= cap){ el.classList.add('capped'); el.textContent = cap + ' s: come down'; beep('warn'); say('Time. Come down.', false, false, 'time'); clearInterval(ovTimer); }
      };
      tick(); ovTimer = setInterval(tick, 250);
    }
    $('overlay').hidden = false;
    $('ov-done').focus();
  }
  $('ov-done').onclick = () => {
    clearInterval(ovTimer); $('overlay').hidden = true;
    if (ovHold){ let s = Math.floor((Date.now() - ovHold.t0) / 1000); if (ovHold.cap) s = Math.min(s, ovHold.cap); stats.held += s; ovHold = null; saveStats(); }
  };
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !$('keys').hidden) return;   // Esc with the shortcut list open just closes the list
    if (!$('overlay').hidden) $('ov-done').click(); else if (!$('sheet').hidden) $('sheet').hidden = true;
  });
