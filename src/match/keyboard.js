  // Keyboard shortcuts (computer / stream). One list: it drives the keys, the ⌨ Keys sheet and the Rules table.
  const goalLog = [];
  const scoreGoal = k => { if (score[k] >= 99) return; score[k]++; goalLog.push(k); celebrateGoal(k === 'h' ? score.home : score.away); saveScore(); say('Goal! ' + score.h + ' ' + score.a + '.'); };
  const KEYS = [
    ['Space', 'Kick off · pause / play · start the second half (Done on a hold)', () => $('go').click()],
    ['Shift+D', 'Set done: add the reps and start the rest', () => setDone()],
    ['Shift+W', 'Whistle: half-time, then full time', () => $('ht').click()],
    ['←', 'Clock back 10 seconds', () => nudge(-10)],
    ['→', 'Clock forward 10 seconds', () => nudge(10)],
    ['Shift+←', 'Clock back 1 minute', () => nudge(-60)],
    ['Shift+→', 'Clock forward 1 minute', () => nudge(60)],
    ['Shift+E', 'Open the events list', () => showEvents(document.activeElement)],
    ['Shift+Y', 'Yellow card', 'yellow'],
    ['Shift+R', 'Red card', 'red'],
    ['Shift+H', 'Handball', 'hand'],
    ['Shift+G', 'Headed goal', 'header'],
    ['Shift+T', 'Free kick: tugging', 'tug'],
    ['Shift+L', 'Free kick: leg foul', 'legfoul'],
    ['Shift+S', 'Keeper save: hands', 'handsave'],
    ['Shift+K', 'Keeper save: legs', 'legsave'],
    ['Shift+1', 'Goal for the home team (Live score)', () => scoreGoal('h')],
    ['Shift+2', 'Goal for the away team (Live score)', () => scoreGoal('a')],
    ['Shift+Z', 'Undo the last goal or card', () => { const k = goalLog.pop(); if (k && score[k] > 0){ score[k]--; saveScore(); } }],
    ['Shift+V', 'Voice on / off', () => $('voice-btn').click()],
    ['Shift+C', 'Camera box on / off (for the stream)', () => { $('cam-on').click(); }],
    ['Shift+F', 'Full screen on / off', () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); }],
    ['C', 'Live: start webcam / stop all webcam feeds', () => $('webcam-toggle').click()],
    ['H', 'Live: hide / show controls', () => setClean(!document.body.classList.contains('clean'))],
    ['Esc', 'Done (hold timer) · close a list', null],
    ['?', 'Show / hide this list', () => { $('keys').hidden = !$('keys').hidden; }]
  ];
  const kbdHtml = k => k.split('+').map(x => '<kbd>' + esc(x) + '</kbd>').join(' + ');
  $('sheet-keys').innerHTML = $('rules-keys').innerHTML = KEYS.map(([k, what]) => `<tr><td>${kbdHtml(k)}</td><td>${esc(what)}</td></tr>`).join('');
  document.querySelectorAll('[data-keys]').forEach(b => b.onclick = () => { $('keys').hidden = false; });
  $('keys-x').onclick = () => { $('keys').hidden = true; };
  $('keys').onclick = e => { if (e.target === $('keys')) $('keys').hidden = true; };
  document.addEventListener('keydown', e => {
    if(e.defaultPrevented || e.isComposing || $('blocks-dialog').open)return;
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
    const el = document.activeElement;
    if (el && (/INPUT|SELECT|TEXTAREA/.test(el.tagName) || el.isContentEditable)) return;
    if (e.key === ' ' && el && (el.closest?.('#quick-events,#live-events,#studio,#studio-open,#sheet,#mv-events,#focus-toggle') || el.tagName === 'SUMMARY' || el.closest?.('#providers,#club-list,.jump,#md-results,.game-ball,#open-ball,.alt-actions'))) return;
    if (page !== 'play' && page !== 'live' && e.key !== '?' && e.key !== 'Escape') return;
    if (e.key === 'Escape' && !$('keys').hidden){ $('keys').hidden = true; return; }
    const arrow = { ArrowLeft: '←', ArrowRight: '→' }[e.key];
    let name = e.key === '?' ? '?' : e.key === ' ' && !e.shiftKey ? 'Space' : arrow ? (e.shiftKey ? 'Shift+' : '') + arrow : null;
    if (page === 'live' && !e.shiftKey && /^[ch]$/i.test(e.key)) name=e.key.toUpperCase();
    if (!name && e.shiftKey){   // Shift+letter / Shift+digit
      const d = /^Digit(\d)$/.exec(e.code), l = /^Key([A-Z])$/.exec(e.code);
      name = 'Shift+' + (d ? d[1] : l ? l[1] : e.key.toUpperCase());
    }
    const hit = name && KEYS.find(x => x[0] === name && x[2]);
    if (!hit) return;
    if (name === 'Space' && !$('overlay').hidden){   // Space = Done on a hold; on a waiting event, pause / play (never cancel)
      if (pendingEv){ e.preventDefault(); $('go').click(); }
      return;
    }
    e.preventDefault();
    if (name !== '?') $('keys').hidden = true;
    if (typeof hit[2] === 'string'){
      if (!$('overlay').hidden) $('ov-done').click();       // finish the hold on screen first, so its seconds count
      $('sheet').hidden = true;
      openEvent(hit[2]);
    } else hit[2]();
  });
