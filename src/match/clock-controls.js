  function run(on){
    if (on && !startedAt){ startedAt = Date.now(); participation.since=startedAt; keepAwake(true); }
    if (!on && startedAt){ participation.elapsed=activeMs(); participation.since=null; base = secs(); startedAt = null; keepAwake(false); }
  }

  $('go').onclick = () => {
    // Phones only allow sound that starts from a tap, so make it here.
    if (!beep.ctx){ try { beep.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
    if (half === 'pre' || half === 'full'){ half = 'first'; base = 0; startedAt = null; lastMin = -1; peek = false; rollKickoff(); run(true); beginSession(true); openSet(0); sayMinute(0, 0, true, true); }
    else if (half === 'ht'){ replacedMin=-1; half = 'second'; added = null; base = 45 * 60; lastMin = -1; peek = false; run(true); openSet(45); sayMinute(45, 3, true, true); }
    else { run(!startedAt); say(startedAt ? 'Back on.' : 'Paused.'); }
    drawNow(true);
  };
  $('ht').onclick = () => {
    if (half === 'pre'){
      // Joining a match at the break: straight to half-time; "Second half" (or Set clock) starts it.
      if (!beep.ctx){ try { beep.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
      run(false); beginSession(false); half = 'ht'; base = 45 * 60; lastMin = -1; peek = false; rollKickoff();
      say('Half-time. Stretch and recover. Tap second half when it kicks off.'); drawNow(true); return;
    }
    if (!isLive()) return;
    if (!$('overlay').hidden) $('ov-done').click();
    settleSet();
    $('sheet').hidden = true;
    run(false);
    peek = false;
    if (half === 'first'){ half = 'ht'; sfx('halftime'); say(line('halftime', lineVars()) + dutyCall()); }
    else if (half === 'second'){ half = 'full'; archiveResult(participation.fromKickoff===null?'Completed':participation.fromKickoff?'Full match':'Partial match'); sfx('fulltime'); say(line('fulltime', lineVars()) + dutyCall()); }
    drawNow(true);
    if(page==='play') $(dutyNow()?'duty':'report').scrollIntoView({block:'center'});
  };
  $('reset').onclick = () => {
    if (isLive() || half === 'ht'){
      if (!window.confirm('Stop this match and save it in history?')) return;
      if (!$('overlay').hidden) $('ov-done').click();
      settleSet(); archiveResult('Stopped');
    }
    run(false); half = 'pre'; added = null; base = 0; lastMin = -1; peek = false; rollKickoff(); drawNow(true); };
  $('ko-set').onclick = () => {
    const v = $('ko-time').value;
    if (!/^\d{2}:\d{2}$/.test(v)) { $('ko-time').focus(); return; }
    // Sound has to start from a tap, so make it now for the kickoff beep.
    if (!beep.ctx){ try { beep.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
    const d = new Date(); d.setDate(d.getDate() + (+$('ko-day').value || 0)); d.setHours(+v.slice(0, 2), +v.slice(3, 5), 0, 0);
    // Today at a time over 2 hours gone means tomorrow's match.
    if (d.getTime() < Date.now() - 2 * 3600 * 1000) d.setDate(d.getDate() + 1);
    kickoffAt = d.getTime(); saveKickoff();
    checkKickoff(); drawNow(true);
  };
  $('ko-cancel').onclick = () => { kickoffAt = null; weekly = false; saveKickoff(); keepAwake(false); drawNow(true); };
  // A calendar event with a reminder 10 minutes before kickoff: the phone's
  // calendar can ring when this page is closed, which a web page can't.
  $('ko-cal').onclick = () => {
    if (!kickoffAt) return;
    const z = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const url = /^https?:/.test(location.protocol) ? location.href.split('#')[0] + '#play' : '';
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Football Workout Game//EN', 'BEGIN:VEVENT',
      'UID:fwg-' + kickoffAt + '@football-workout-game', 'DTSTAMP:' + z(Date.now()),
      'DTSTART:' + z(kickoffAt), 'DTEND:' + z(kickoffAt + 115 * 60000), ...(weekly ? ['RRULE:FREQ=WEEKLY'] : []),
      'SUMMARY:Football Workout Game: kickoff',
      'DESCRIPTION:Open the Football Workout Game' + (url ? ' (' + url + ')' : '') + ' and keep it open: the first half starts by itself.',
      ...(url ? ['URL:' + url] : []),
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Kickoff in 10 minutes: open the Football Workout Game', 'TRIGGER:-PT10M', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = 'football-workout-kickoff.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  // ⏪ / ⏩: nudge the clock to stay in step with the TV (never before the half's start).
  function nudge(d){
    if (half !== 'first' && half !== 'second') return;
    const t = Math.max(half === 'first' ? 0 : 45 * 60, secs() + d);
    if (startedAt) startedAt = Date.now() - (t - base) * 1000; else base = t;
    drawNow(true);   // force: no set calls or beeps for the minutes skipped over
  }
  document.querySelectorAll('[data-nudge]').forEach(b => b.onclick = () => nudge(+b.dataset.nudge));
  function syncClock(prefix){
    const input=$(prefix+'sync-min'), choice=$(prefix+'sync-half');
    const t=parseClock(input.value), m=Math.floor(t/60);
    const selected=choice.value || (m<45?'first':'');
    input.setCustomValidity(isNaN(t)?'Enter a minute or m:ss up to 130:00.':selected==='second'&&m<45?'The second half starts at 45:00.':'');
    choice.setCustomValidity(selected?'':'Choose first-half stoppage time or the second half.');
    if(!input.reportValidity() || !choice.reportValidity()) return;
    if (!beep.ctx){ try { beep.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
    run(false);
    const fresh = half === 'pre' || half === 'full';
    if (fresh) beginSession(selected==='first' && t===0);
    if(half!==selected||replacedMin!==m)replacedMin=-1;
    if(half!==selected)added=null;
    half=selected;
    rollKickoff();
    base = t;
    lastMin=m;
    if(fresh) openSet(m);
    run(true);
    input.value=''; choice.value='';
    drawNow(true);
  }
  for(const prefix of ['','s-']){
    $(prefix+'sync').onclick=()=>syncClock(prefix);
    $(prefix+'sync-min').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();syncClock(prefix);}};
  }
  $("join-break").onclick=()=>$("ht").click();
