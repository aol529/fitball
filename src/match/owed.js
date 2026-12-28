  /* ---------- Consequences: what the match owes you ---------- */
  // A match event during a half is saved here and done in that half's stoppage time (45+ / 90+), one at a
  // time, instead of the block's sets. Whatever is left at the whistle is finished in the break, or after
  // full time. stats.owed: [{ n, label, min, what, hold (seconds, 0 = a set), burpees, reps, cls, done }]
  const inStoppage = min => (half === 'first' && min >= 45) || (half === 'second' && min >= 90);
  const owedLeft = () => (stats.owed || []).filter(o => !o.done);
  let owedRun = null;   // the hold being held: { n, t0 }. Not kept over a reload: the hold starts again.
  function duty(min){
    const next = owedLeft()[0];
    return next && (half === 'ht' || half === 'full' || (isLive() && inStoppage(min))) ? next : null;
  }
  const dutyNow = () => duty(Math.floor(secs() / 60));
  const dutyRunning = o => !!(o && owedRun && owedRun.n === o.n);
  const dutySecs = () => (Date.now() - owedRun.t0) / 1000;
  const dutyText = o => o.what + (o.hold ? ' · ' + o.hold + ' s' : '');
  const dutyButton = o => !o.hold ? 'Done' : dutyRunning(o) ? 'Down early' : 'Start hold';
  function owe(e, min){
    const what = eventDo(e, min), list = stats.owed || (stats.owed = []);
    const o = { n: list.reduce((n, x) => Math.max(n, x.n), 0) + 1, label: e.label, min, what, done: false,
      hold: e.kind === 'hold' ? C.holdCap[setup.tier] : 0, burpees: e.id === 'red' ? firstNum(what) : 0,
      reps: e.id === 'legsave' ? firstNum(what) : 0, cls: e.id === 'yellow' ? 'yellow' : e.id === 'red' ? 'red' : '' };
    list.push(o);
    logFeed({ min, text: e.label + ': ' + dutyText(o) + (inStoppage(min) ? '' : ' in stoppage time'), cls: o.cls });
    return o;
  }
  // Tapped by mistake: take it off the list.
  function dropOwed(n){
    stats.owed = (stats.owed || []).filter(o => o.n !== n || o.done);
    if (owedRun && owedRun.n === n) owedRun = null;
    saveStats(); drawNow();
  }
  // The main button: start a hold, come down early, or finish a set.
  function dutyTap(){
    const o = dutyNow();
    if (!o) return;
    if (!o.hold) return finishDuty(o, 0);
    if (!dutyRunning(o)){ owedRun = { n: o.n, t0: Date.now() }; beep(); say('Hold. ' + o.hold + ' seconds.'); drawNow(); return; }
    if (dutySecs() >= 1) finishDuty(o, Math.floor(dutySecs()));   // under a second is a double tap
  }
  function finishDuty(o, held){
    o.done = true; owedRun = null;
    stats.held += held; stats.burpees += o.burpees; stats.reps += o.reps;
    // Its line in the feed becomes a tick, so the feed doesn't show it twice.
    logFeed({ min: o.min, text: '✓ ' + o.what + (held ? ' · ' + held + ' s' : ''), cls: o.cls });
    if (half === 'full'){   // the match is already in history: add the work to it
      const saved = results.find(r => r.at === participation.reportAt);
      if (saved){ saved.reps = stats.reps; saved.burpees = stats.burpees; saved.held = stats.held; saveResults(); }
    }
    const next = dutyNow();
    say((held && held >= o.hold ? 'Time. Come down. ' : 'Done. ') + (next ? 'Next: ' + next.what + '.' : 'All consequences done.'));
    drawNow();
  }
  // Called four times a second: ends a hold that has run its time.
  function dutyTick(){
    const o = dutyNow();
    if (owedRun && !dutyRunning(o)) owedRun = null;   // the clock was moved out of stoppage, or it was removed
    if (o && dutyRunning(o) && dutySecs() >= o.hold){ beep('warn'); finishDuty(o, o.hold); }
    drawDuty();
  }
  // What the rings show: label, exercise, dose, number, what the number is, and how much of the circle is left (0–1).
  function dutyView(o){
    const left = owedLeft().length, on = dutyRunning(o), s = on ? Math.max(0, o.hold - dutySecs()) : o.hold;
    return { label: o.label + " " + o.min + "' · " + left + ' to do', move: o.what,
      dose: !o.hold ? 'One set' : on ? 'Hold' : 'Get set',
      count: String(o.hold ? Math.ceil(s) : firstNum(o.what) || 1), sub: o.hold ? (on ? 'sec left' : 'sec hold') : 'reps',
      part: o.hold ? s / o.hold : 1, next: owedLeft()[1] };
  }
  function paintDuty(p, o){
    const v = dutyView(o), arc = $(p + 'ring-arc');
    arc.style.transition = 'none'; arc.style.stroke = 'var(--gold)'; arc.style.strokeDashoffset = RING * (1 - v.part);
    showText(p + 'ring-label', p ? o.label : v.label); $(p + 'ring-label').classList.add('stop');
    showText(p + 'ring-move', v.move); showText(p + 'ring-dose', v.dose); $(p + 'ring-dose').style.color = 'var(--gold)';
    showText(p + 'ring-count', v.count); showText(p + 'ring-sub', v.sub + (p ? ' · ' + owedLeft().length + ' to do' : ''));
    if (p) return;
    showText('up-label', 'Then'); showText('up-time', '');
    showText('up-move', v.next ? dutyText(v.next) : isLive() ? 'Back to ' + movement(blockAt(Math.floor(secs() / 60))) : 'Recover');
  }
  // The list in the events pop-up, the "saved" chip in the match view, and the card for the break and full time.
  function drawDuty(){
    const o = dutyNow(), left = half === 'pre' ? [] : owedLeft(), off = !isLive() && !!o;
    document.body.classList.toggle('on-duty', !!o);
    $('mv-owed').hidden = !left.length; showText('mv-owed', left.length + ' saved');
    $('duty').hidden = !off;
    if (off){
      const v = dutyView(o);
      showText('duty-label', v.label); showText('duty-move', v.move); showText('duty-count', o.hold ? v.count + ' s' : 'Once');
      showText('duty-btn', dutyButton(o)); showText('duty-next', v.next ? 'Then: ' + dutyText(v.next) : 'Last one, then recover.');
    }
    $('s-set').hidden = !isLive() && !o;
    if (off && page === 'live'){ paintDuty('s-', o); $('s-set').disabled = false; showText('s-set', dutyButton(o)); }
    const key = left.map(x => x.n).join() + half;
    if ($('owed-list').dataset.key === key) return;
    $('owed-list').dataset.key = key;
    $('owed-box').hidden = !left.length;
    $('owed-list').replaceChildren(...left.map(x => {
      const li = document.createElement('li'), text = document.createElement('span'), del = document.createElement('button');
      text.textContent = x.min + "' " + x.label + ' · ' + dutyText(x);
      del.type = 'button'; del.textContent = 'Remove'; del.setAttribute('aria-label', 'Remove ' + text.textContent);
      del.onclick = () => dropOwed(x.n);
      li.append(text, del); return li;
    }));
  }
  // Added to the half-time and full-time call when some are left.
  const dutyCall = () => { const o = dutyNow(); return o ? ' First finish your consequences: ' + owedLeft().length + ' to do.' : ''; };
  $('duty-btn').onclick = dutyTap;
  $('mv-owed').onclick = () => showEvents($('mv-owed'));
