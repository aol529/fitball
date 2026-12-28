  /* ---------- Match view: the ring, and every button in thumb reach ---------- */
  const RING = 2 * Math.PI * 92;
  $('ring-arc').style.strokeDasharray = RING; $('s-ring-arc').style.strokeDasharray = RING;
  const stoppage = inStoppage;
  // Paint a ring (ids with prefix p: '' for the match view, 's-' for Live).
  function paintRing(p, t, min){
    if (!isLive()){
      const k = kickoffAt && kickoffAt - Date.now();
      $(p + 'ring-arc').style.strokeDashoffset = RING; 
      $(p + 'ring-label').textContent = half === 'ht' ? 'Half-time' : half === 'full' ? 'Full time' : 'Before kickoff';
      $(p + 'ring-label').classList.remove('stop');
      $(p + 'ring-move').textContent = half === 'ht' ? 'Stretch and recover' : half === 'full' ? 'Well played' : movement(0);
      $(p + 'ring-dose').textContent = half === 'pre' ? 'Kickoff' : '';
      $(p + 'ring-dose').style.color = 'var(--gold)';
      $(p + 'ring-count').textContent = half === 'pre' && k > 0 ? fmt(k / 1000 % 3600) : '';
      $(p + 'ring-sub').textContent = half === 'pre' ? (k > 0 ? 'starts by itself ' + whenText(kickoffAt) : 'when the referee blows') : '';
      return;
    }
    const owing = duty(min);
    if (owing) return paintDuty(p, owing);
    const i = blockAt(min), rest = setRest(t), set = !rest && replacedMin!==min && isSetMinute(min, i), left = rest ? rest.left : 60 - (t % 60);
    const ni = blockAt(min + 1), setNext = isSetMinute(min + 1, ni);
    const color = set ? 'var(--pitch)' : (setNext || rest) && left <= 10 ? 'var(--gold)' : 'var(--muted)';
    const arc = $(p + 'ring-arc');
    arc.style.transition = left>59.5 || !startedAt || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'none' : 'stroke-dashoffset .24s linear';
    arc.style.stroke = color;
    arc.style.strokeDashoffset = RING * (1 - (rest ? rest.part : left / 60));
    $(p + 'ring-label').textContent = stoppage(min) ? 'Stoppage · block ' + (i + 1) : 'Block ' + (i + 1) + ' · ' + BLOCKS[i].name;
    $(p + 'ring-label').classList.toggle('stop', stoppage(min));
    $(p + 'ring-move').textContent = movement(i);
    $(p + 'ring-dose').textContent = set ? C.reps[setup.tier][i] + ' reps' : 'Rest';
    $(p + 'ring-dose').style.color = color;
    $(p + 'ring-count').textContent = rest ? restCount(left) : Math.min(60, Math.max(1, Math.ceil(left)));
    $(p + 'ring-sub').textContent = !startedAt ? 'Paused' : set ? 'sec left' : rest ? 'to next set' : setNext ? 'next set: ' + C.reps[setup.tier][ni] + ' reps' : 'seconds';
  }
  function drawLiveClock(t, min){
    if (page !== 'live') return;
    $('s-half').textContent = $('half').textContent;
    $('s-report-link').hidden=half!=='ht'&&half!=='full';
    $('s-clock').textContent = clockText(t);
    paintRing('s-', t, min);
    markLiveRules(min); drawPlan(min);
    $('s-go').textContent = $('go').textContent; $('s-go').hidden = $('go').hidden;
    $('s-ht').textContent = (stoppage(min) ? '🔔 ' : '') + $('ht').textContent; $('s-ht').hidden = $('ht').hidden;
    $('s-voice').textContent = $('voice-btn').textContent;
  }
