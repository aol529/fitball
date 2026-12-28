  /* ---------- The match clock ---------- */
  // half: 'pre' | 'first' | 'ht' | 'second' | 'full'. The second half starts
  // at 45:00; stoppage time keeps counting past 45:00 / 90:00 in the same block.
  // This timer is independent of the TV clock and its corrections.
  let participation = {elapsed:0, since:null, fromKickoff:null};
  function activeMs(){
    return participation.elapsed + (participation.since == null ? 0 : Math.max(0,Date.now()-participation.since));
  }
  function beginSession(fromKickoff){
    replacedMin=-1; added=null;
    participation={elapsed:0,since:startedAt?Date.now():null,fromKickoff};
    newMatchStats();
  }
  let added = null;   // minutes added to this half (added.js)
  let half = 'pre', base = 0, startedAt = null, lastMin = -1, wake = null, warnedMin = -1;
  // peek: during a half, stepped out of the match view to the full page (⋯ More).
  let peek = false;
  // A kickoff set ahead of time (ms since 1970), kept so a reload keeps it.
  // When it arrives the first half starts by itself; opened late, the clock
  // starts at the right minute. The second half still starts with a tap,
  // since half-time never lasts exactly 15 minutes.
  const KO_KEY = 'fwg-kickoff-v1', WEEKLY_KEY = 'fwg-weekly-v1', MATCH_KEY = 'fwg-match-v1';
  let kickoffAt = null;
  // "Every week": a used (or missed) kickoff comes round again 7 days later.
  let weekly = false;
  try {
    const savedTime = Number(localStorage.getItem(KO_KEY));
    if (Number.isSafeInteger(savedTime) && savedTime > 0 && savedTime < 8640000000000000) kickoffAt = savedTime;
    weekly = localStorage.getItem(WEEKLY_KEY) === '1';
  } catch (e) {}
  function saveKickoff(){
    try {
      kickoffAt ? localStorage.setItem(KO_KEY, String(kickoffAt)) : localStorage.removeItem(KO_KEY);
      weekly ? localStorage.setItem(WEEKLY_KEY, '1') : localStorage.removeItem(WEEKLY_KEY);
    } catch (e) {}
  }
  function rollKickoff(now = Date.now()){
    if (!weekly || !kickoffAt){ kickoffAt = null; saveKickoff(); return; }
    while (kickoffAt <= now) kickoffAt += 7 * 86400000;
    saveKickoff();
  }
  if (kickoffAt && Date.now() > kickoffAt + 3 * 3600 * 1000) rollKickoff();   // an old match
  // The match itself, so a reload (or a home-screen app reopened) carries on.
  try {
    const m = JSON.parse(localStorage.getItem(MATCH_KEY) || 'null');
    if (m && ['pre', 'first', 'ht', 'second', 'full'].includes(m.half)){ half = m.half; base = +m.base || 0; startedAt = m.startedAt || null; added = Number.isInteger(m.added) ? m.added : null;
      if(m.participation) participation=m.participation; }
  } catch (e) {}
  function saveMatch(){ try { localStorage.setItem(MATCH_KEY, JSON.stringify({ half, base, startedAt, added, participation })); } catch (e) {} }
  // A set kickoff may start a new match: nothing is on (a match left running for hours counts as over).
  const isLive = () => half === 'first' || half === 'second';
  const canKick = () => !isLive() || secs() > 150 * 60;
  const hhmm = ms => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  // "21:00" today, "tomorrow 21:00", or "Thursday 21:00".
  function whenText(ms){
    const d = new Date(ms), today = new Date(); today.setHours(0, 0, 0, 0);
    const days = Math.round((new Date(d).setHours(0, 0, 0, 0) - today) / 86400000);
    return (days === 0 ? 'today ' : days === 1 ? 'tomorrow ' : d.toLocaleDateString([], { weekday: 'long' }) + ' ') + hhmm(ms);
  }
  // The day list: today, tomorrow, then the next five weekdays by name.
  function fillDays(){
    const sel = $('ko-day'), keep = sel.value;
    sel.innerHTML = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() + i);
      const label = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'short' });
      return `<option value="${i}">${label}</option>`;
    }).join('');
    if (keep) sel.value = keep;
  }
  function checkKickoff(now = Date.now()){
    if (!kickoffAt) return;
    // Expire a missed kickoff even if another match is still marked live.
    // Otherwise it could unexpectedly start hours later when that match ends.
    if (now > kickoffAt + 3 * 3600 * 1000){ rollKickoff(now); return; }
    if (!canKick() || now < kickoffAt) return;
    const kickoffAtSaved=kickoffAt; half = 'first'; base = 0; startedAt = kickoffAt; lastMin = -1; peek = false;
    rollKickoff(now); beginSession(now-kickoffAtSaved<60000); openSet(Math.floor(secs()/60));
    keepAwake(true); beep('kickoff');
    const m0 = Math.floor(secs() / 60), i0 = blockAt(m0);
    say(line('kickoff', lineVars()) + ' ');
    setTimeout(() => sayMinute(m0, i0, isSetMinute(m0, i0), true), 1200);
    drawNow(true);
  }
  function drawKickoff(){
    const pending = half === 'pre' && !!kickoffAt;
    $('schedule-toggle').hidden=half!=='pre';
    $('ko-row').hidden=half!=='pre'||(!pending && $('schedule-toggle').getAttribute('aria-expanded')!=='true');
    if(pending) $('schedule-toggle').hidden=true;
    $('ko-day').hidden = $('ko-time').hidden = $('ko-set').hidden = pending;
    $('ko-status').hidden = $('ko-cal').hidden = $('ko-cancel').hidden = $('ko-weekly-l').hidden = !pending;
    if (pending) $('ko-status').innerHTML = 'starts by itself <b>' + whenText(kickoffAt) + '</b>';
    $('ko-weekly').checked = weekly;
  }
  $('ko-weekly').onchange = () => { weekly = $('ko-weekly').checked; saveKickoff(); drawNow(true); };
