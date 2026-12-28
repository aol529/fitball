  /* ---------- Set done ---------- */
  // A set opens when its minute starts. "Set done" adds its reps to the match total and starts the rest.
  // Without a tap it is counted when the next set, an event or the whistle comes, so no set is lost.
  // stats.open: the set waiting to be counted. stats.rest: the set tapped done, and when (match seconds).
  const setStamp = min => half + '-' + min;
  // The set minute we are in or resting after, never before the half's start (-1 = none).
  function lastSetMin(min){
    const from = half === 'second' ? 45 : 0;
    while (min >= from && !isSetMinute(min, blockAt(min))) min--;
    return min >= from ? min : -1;
  }
  const setCounted = stamp => !!stats.counted?.includes(stamp);
  function addSet(s, tapped){
    (stats.counted || (stats.counted = [])).push(s.stamp);
    stats.reps += s.reps;
    (stats.moves || (stats.moves = {}))[s.move] = (stats.moves[s.move] || 0) + s.reps;
    // One line for the latest set, so sets never push cards and fouls out of the feed.
    stats.feed = [{ min: s.min, cls: 'set', text: (tapped ? '✓ ' : '') + s.reps + ' reps · ' + s.move + ' · ' + stats.reps + ' total' },
      ...stats.feed.filter(f => f.cls !== 'set')].slice(0, 20);
  }
  function setAt(min){
    const i = blockAt(min);
    return { stamp: setStamp(min), min, reps: firstNum(C.reps[setup.tier][i]), move: movement(i) };
  }
  function settleSet(){
    const s = stats.open;
    if (!s) return;
    stats.open = null;
    if (!setCounted(s.stamp)) addSet(s, false);
    saveStats();
  }
  function openSet(min){
    settleSet();
    if (!isSetMinute(min, blockAt(min)) || setCounted(setStamp(min))) return;
    stats.open = setAt(min); stats.rest = null; saveStats();
  }
  // Consequences took this minute: its set is not done, now or after a rewind.
  function replaceSet(min){
    settleSet();
    if (!setCounted(setStamp(min))) (stats.counted || (stats.counted = [])).push(setStamp(min));
    stats.rest = null; saveStats();
  }
  function canSetDone(min){
    const p = isLive() ? lastSetMin(min) : -1;
    return p >= 0 && replacedMin !== p && !setCounted(setStamp(p));
  }
  function setDone(){
    const t = secs(), min = Math.floor(t / 60);
    if (duty(min)) return dutyTap();
    if (!canSetDone(min)) return;
    const p = lastSetMin(min);
    if (stats.open && stats.open.stamp !== setStamp(p)) settleSet();   // the clock was moved on
    const s = stats.open || setAt(p);
    stats.open = null; addSet(s, true); stats.rest = { stamp: s.stamp, t };
    saveStats();
    say('Set done. ' + stats.reps + ' reps total. Rest.');
    drawNow();
  }
  // Resting after a tap: seconds to the next set, and how much of the rest is left (0–1). Null when not.
  function setRest(t){
    const min = Math.floor(t / 60), r = stats.rest, p = isLive() && r ? lastSetMin(min) : -1;
    if (p < 0 || r.stamp !== setStamp(p) || t < r.t) return null;
    const next = upcomingSet(min) * 60;
    return { left: next - t, part: Math.min(1, (next - t) / Math.max(1, next - r.t)) };
  }
  const restCount = left => left > 60 ? Math.floor(Math.ceil(left) / 60) + ':' + String(Math.ceil(left) % 60).padStart(2, '0') : String(Math.max(1, Math.ceil(left)));
  // Reps of one move: this match, the last saved match that had it, and the best match. Matches saved
  // before per-move reps were kept (and ones copied from the phone) have none, so they are skipped.
  function moveMarks(move){
    const past = results.map(r => r.moves?.[move]).filter(n => n > 0);
    return { now: stats.moves?.[move] || 0, last: past[0] || 0, best: past.length ? Math.max(...past) : 0 };
  }
  function drawMoveMarks(min){
    const live = isLive(), move = live ? movement(blockAt(min)) : '', m = live && moveMarks(move);
    $('s-move').hidden = !live;
    if (!live) return;
    showText('ring-record', m.best ? 'Last session ' + m.last + ' · Best ' + (m.now > m.best ? m.now + ' (new)' : m.best) + ' reps' : 'First saved match for this move');
    showText('s-move-name', move);
    showText('s-move-now', String(m.now)); showText('s-move-last', m.last ? String(m.last) : '–');
    showText('s-move-best', m.best ? String(Math.max(m.best, m.now)) : '–');
    $('s-move').classList.toggle('record', m.best > 0 && m.now > m.best);
  }
  function drawSetDone(min){
    drawMoveMarks(min);
    const owing = duty(min), on = !!owing || canSetDone(min);
    for (const id of ['mv-set', 's-set']){
      const b = $(id), text = owing ? dutyButton(owing) : on || !isLive() ? 'Set done' : replacedMin === min ? 'Consequences done' : '✓ ' + stats.reps + ' reps total';
      b.disabled = !on; showText(id, text);
    }
    $('s-set').hidden = !isLive() && !owing;
  }
  $('mv-set').onclick = $('s-set').onclick = setDone;
