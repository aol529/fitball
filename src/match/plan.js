  /* ---------- Live over the camera: the workout list, the ring as a button, the ☰ menu ---------- */
  // Eight steps: three blocks and stoppage time, twice. The other Live layouts keep their own list (s-rules).
  const PLAN = [0, 1, 2, 'first', 3, 4, 5, 'second'];
  // The step being done (-1 = none yet), and how many are behind you.
  function planStep(min){
    if (half === 'pre') return { on: -1, done: 0 };
    if (!isLive()){
      const end = half === 'ht' ? 3 : 7;
      return dutyNow() ? { on: end, done: end } : { on: -1, done: end + 1 };
    }
    const on = inStoppage(min) ? (half === 'first' ? 3 : 7) : PLAN.indexOf(blockAt(min));
    return { on, done: on };
  }
  // Beside stoppage time: what's saved for it, and the minutes added.
  function planNote(which){
    const mine = which === 'first' ? half === 'first' || half === 'ht' : half === 'second' || half === 'full';
    const n = mine ? owedLeft().length : 0;
    return [mine && isLive() && added != null ? '+' + added + ' min' : '', n ? n + ' to do' : ''].filter(Boolean).join(' · ');
  }
  function drawPlan(min){
    const { on, done } = planStep(min);
    const html = PLAN.map((p, i) => {
      const block = typeof p === 'number', note = block ? BLOCKS[p].name + ' · ' + C.reps[setup.tier][p] + ' reps' : planNote(p);
      return `<li class="${i === on ? 'on' : i < done ? 'done' : ''}${block ? '' : ' stop'}"${i === on ? ' aria-current="step"' : ''}><b>${i + 1}</b><i>${block ? String(BLOCKS[p].from).padStart(2, '0') + "'" : ''}</i>` +
        `<span>${block ? esc(movement(p)) : 'Stoppage time'}${note ? `<small>${esc(note)}</small>` : ''}</span></li>`;
    }).join('');
    if ($('s-plan-list').dataset.v !== html){ $('s-plan-list').dataset.v = html; $('s-plan-list').innerHTML = html; }
    const last = !isLive() && results[0];
    $('s-last').hidden = !last;
    if (last) showText('s-last', (half === 'full' ? 'Result' : 'Last result') + ' · ' + fixtureLine(last) + ' · ' + reportLine(last));
    const act = ringAction(min);
    $('s-ring-btn').disabled = !act; $('s-ring-btn').setAttribute('aria-label', act ? act.textContent : 'Workout timer'); $('s-ring-btn').title = act ? act.textContent : '';
  }
  // Tapping the ring presses the button that comes next: kick off, resume, set done, start a hold, second half.
  function ringAction(min){
    if (isLive() && !startedAt) return $('s-go');
    if (isLive() || dutyNow()) return $('s-set').disabled ? null : $('s-set');
    return half === 'full' ? null : $('s-go');
  }
  $('s-ring-btn').onclick = () => ringAction(Math.floor(secs() / 60))?.click();
  function openMenu(on){
    document.body.classList.toggle('st-menu', on);
    $('st-menu').setAttribute('aria-expanded', String(on));
    (on ? $('st-close') : $('st-menu')).focus({ preventScroll: true });
  }
  $('st-menu').onclick = () => openMenu(true);
  $('st-close').onclick = () => openMenu(false);
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || page !== 'live' || !document.body.classList.contains('st-menu') || !$('keys').hidden || !$('overlay').hidden || !$('sheet').hidden) return;
    openMenu(false);
  }, true);
