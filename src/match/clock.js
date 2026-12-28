  const secs = () => base + (startedAt ? (Date.now() - startedAt) / 1000 : 0);
  const fmt = t => String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  const blockAt = min => fitballBlock(min,half,BLOCKS);
  const every = () => Math.max(1, C.every[setup.tier] || 1);
  const isSetMinute = (min, i) => (min - BLOCKS[i].from) % every() === 0;
  const everyText = () => every() === 1 ? 'every minute' : 'every ' + every() + ' minutes';

  function drawNow(force){
    if (force) {
      saveMatch();
      document.querySelectorAll('#events [data-ev]').forEach(btn=>{
        const e=EVENTS.find(item=>item.id===btn.dataset.ev);
        btn.querySelector('span').textContent=e.kind==='hold' ? mv(e.id,setup.kit)+' · '+C.holdCap[setup.tier]+'s' : e.id==='red' ? mv('red',setup.kit)+' · '+C.burpees[setup.tier]+' max' : eventDo(e,0);
      });
    }
    const t = secs(), min = Math.floor(t / 60);
    $('clock').textContent = fmt(t);
    const live = half === 'first' || half === 'second';
    $('mini-clock').hidden = !live || page === 'play';
    $('mini-clock').textContent = fmt(t);
    drawKickoff();
    $('half').textContent = { pre: kickoffAt ? 'Kickoff ' + whenText(kickoffAt) : 'Ready', first: 'First half' + (min >= 45 ? ' · stoppage' : ''), ht: 'Half-time',
      second: 'Second half' + (min >= 90 ? ' · stoppage' : ''), full: 'Full time' }[half];
    drawMatchView(t, min); drawSetDone(min); drawDuty();
    $('go').textContent = half === 'pre' ? 'Kick off' : half === 'ht' ? 'Second half' : startedAt ? 'Pause' : 'Resume';
    const rail=$('md-line'), step=half==='pre'?-1:half==='full'?6:half==='ht'?3:blockAt(min);
    const key=half+step;
    if(force||rail.dataset.key!==key) updateDay(step);
    if(rail.dataset.key!==key){
      rail.dataset.key=key;
      rail.innerHTML=BLOCKS.map((_,i)=>'<i class="'+(i<step?'played':i===step&&half!=='ht'?'active':'')+'">'+(i+1)+'</i>').join('');
      $('mv-pitch').innerHTML=rail.innerHTML;
    }
    if(force || !$('report').hidden || half==='ht'||half==='full') showReport();
    $('go').hidden = half === 'full';
    $('ht').textContent = half === 'second' ? 'Full time' : 'Half-time';
    $('ht').hidden = !live && half !== 'pre';   // before kickoff it starts Fitball at half-time
    $('ht').title = half === 'pre' ? 'Joining at the break? Start Fitball at half-time' : '';
    drawLiveClock(t, min);   // the Live page copies these buttons: refresh it now, not on the next tick
    document.querySelectorAll('[data-nudge]').forEach(b => { b.hidden = !live; });
    $('custom-note').hidden = !isCustom();
    const now = $('now');
    if (half === 'ht' || half === 'full'){
      now.classList.add('rest');
      $('now-block').textContent = half === 'ht' ? 'Half-time' : 'Full time';
      $('now-move').textContent = half === 'ht' ? 'Stretch and recover' : 'Well played';
      $('now-dose').textContent = half === 'ht' ? 'Loosen hips, shoulders and back. Drink water.' : 'Stretch, drink water, and tell someone how it went.';
      $('now-bar').style.width = '0';
      $('now-next').textContent = half === 'full' && kickoffAt ? 'Next match starts by itself ' + whenText(kickoffAt) + (weekly ? ' (every week).' : '.') : '';
      return;
    }
    const i = blockAt(min), b = BLOCKS[i], set = isSetMinute(min, i) && !setRest(t), reps = C.reps[setup.tier][i];
    now.classList.toggle('rest', !set && half !== 'pre');
    const end = i === 2 ? '45' : i === 5 ? '90' : String(b.from + 15);
    $('now-block').textContent = 'Block ' + (i + 1) + ' · ' + String(b.from).padStart(2, '0') + '–' + end + ' · ' + b.name;
    $('now-move').textContent = movement(i);
    $('now-dose').textContent = half === 'pre' ? reps + ' reps ' + everyText() : set ? reps + ' reps now, then rest' : 'Rest this minute';
    $('now-bar').style.width = (half === 'pre' ? 0 : (t % 60) / 60 * 100) + '%';
    const nb = BLOCKS[i + 1];
    const left = kickoffAt ? Math.max(0, (kickoffAt - Date.now()) / 1000) : 0;
    $('now-next').textContent = half === 'pre' ? (kickoffAt ? 'Starts by itself in ' + (left >= 86400 ? Math.floor(left / 86400) + 'd ' : '') + (left >= 3600 ? Math.floor(left % 86400 / 3600) + 'h ' : '') + fmt(left % 3600) + '. Keep this page open, or add the alarm to your calendar.' : 'Press Kick off when the referee blows, or set the kickoff time.') : nb && !(half === 'first' && i === 2)
      ? 'Next: ' + nb.name + ' at ' + nb.from + ':00' : '';
    if (startedAt && min !== lastMin){
      const owing = duty(min);   // stoppage time goes to the consequences first
      if (owing){ replacedMin = min; replaceSet(min); }
      const replaced = replacedMin === min;
      if (lastMin !== -1){
        if (!replaced){ if (set){ beep(); openSet(min); } sayMinute(min, i, set, blockAt(lastMin) !== i); }
        // 45:00 / 90:00, and again 5 minutes on: don't train through the whistle.
        const end = half === 'first' ? 45 : 90;
        if (min === end || min === end + 5)
          say((min === end ? 'Stoppage time.' : 'Still playing?') + (owing ? ' ' + owedLeft().length + ' to do. First: ' + owing.what + '.' : '') + ' Tap ' + (end === 45 ? 'half-time' : 'full time') + ' when the whistle goes.', false, true);
      }
      lastMin = min;
      if (min !== replacedMin) replacedMin = -1;   // that minute is over
    }
    if (force) lastMin = min;
    timedCues(t);
  }

  /* Timed cues between sets: the sound N seconds after a set starts, the halfway call,
     warnings before the next set and a 3-2-1 count. Each fires once, as the clock passes it
     (not when the clock is nudged past it). */
  let cueT = -1;
  function timedCues(t){
    const live = startedAt && (half === 'first' || half === 'second');
    // A gap of more than 8 s is a nudge (±10 s, ±1 min) or a long sleep: skip those cues rather than fire a burst.
    if (!live || cueT < 0 || t < cueT || t - cueT > 8){ cueT = live ? t : -1; return; }
    const prevT = cueT; cueT = t;
    const min = Math.floor(t / 60);
    let p = min; while (p > min - 4 && !isSetMinute(p, blockAt(p))) p--;
    let n = min + 1; while (n < min + 5 && !isSetMinute(n, blockAt(n))) n++;
    if (!isSetMinute(p, blockAt(p)) || !isSetMinute(n, blockAt(n))) return;
    const gap = (n - p) * 60, start = p * 60, next = n * 60;
    const evAt = m => !!duty(m) || replacedMin === m;
    const hit = T => prevT < T && T <= t;
    if (voice.sound > 0 && voice.sound < gap && !evAt(p) && hit(start + voice.sound)) cueSound(voice.soundKind);
    if (evAt(n)) return;
    if (voice.halfway && hit(start + gap / 2)){
      sfx('halfway');
      say(line('halfway', lineVars({ left: leftText(gap / 2), exercise: movement(blockAt(n)), reps: C.reps[setup.tier][blockAt(n)] })), false, true, 'time');
    }
    // The timer voice says the warning; after the first (longest) one the exercise voice says what's next.
    const first = Math.max(...voice.warns.filter(w => w < gap));
    for (const w of voice.warns) if (w < gap && hit(next - w)){
      const v = lineVars({ seconds: w, exercise: movement(blockAt(n)), reps: C.reps[setup.tier][blockAt(n)] });
      sfx('warn'); say(line('warning', v), false, false, 'time');
      if (voice.next !== false && w === first && w > 4) say(line('next', v), false, true);
    }
    if (voice.count) for (const c of [3, 2, 1]) if (hit(next - c)){ sfx('count'); say(String(c), false, false, 'time'); }
  }

  function beep(kind){ sfx(kind || 'set'); }
  async function keepAwake(on){
    try {
      if (on && 'wakeLock' in navigator && !wake) wake = await navigator.wakeLock.request('screen');
      if (!on && wake){ await wake.release(); wake = null; }
    } catch (e) {}
  }
