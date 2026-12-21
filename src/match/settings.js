  /* ---------- Settings page ---------- */
  function drawStatus(){
    $('set-status').textContent = isCustom() ? 'Using your own settings. Gold boxes are the ones you changed.' : 'Using the standard rules.';
  }
  const mark = (input, std) => input.classList.toggle('changed', input.value.trim() !== '' && input.value.trim() !== String(std));
  function drawSettings(){
    // Reps: a row per block, a column per tier. Empty = the standard.
    $('set-reps').innerHTML = '<div class="reps-row head"><span>Block</span>' + TIERS.map(t => `<span>${TIER_NAME[t]}</span>`).join('') + '</div>' +
      BLOCKS.map((b, i) => `<div class="reps-row"><span class="small">${i + 1} · ${esc(b.name)}</span>` +
        TIERS.map(t => `<input type="text" inputmode="text" data-rep="${t}" data-i="${i}" value="${esc(C.reps[t][i])}" aria-label="${esc(b.name)} reps, ${TIER_NAME[t]}">`).join('') + '</div>').join('') +
      '<p class="small muted" style="margin:6px 0 0">A number or a range like 3–5.</p>';
    // Timers: a row per setting, a column per tier.
    const timerRows = [
      ['every', 'Set every … minutes', 1, 5],
      ['holdCap', 'Hold cap (seconds)', 5, 120],
      ['burpees', 'Red card burpee cap', 1, 90]
    ];
    $('set-timers').innerHTML = '<div class="timer-row head"><span></span>' + TIERS.map(t => `<span>${TIER_NAME[t]}</span>`).join('') + '</div>' +
      timerRows.map(([k, label, min, max]) => `<div class="timer-row"><span class="small">${label}</span>` +
        TIERS.map(t => `<input type="number" min="${min}" max="${max}" data-timer="${k}" data-t="${t}" value="${esc(C[k][t])}" aria-label="${esc(label)}, ${TIER_NAME[t]}">`).join('') + '</div>').join('') +
      '<p class="small muted" style="margin:6px 0 0">The hold cap is for the handstand, headstand and plank. The other holds end when the match says so.</p>';
    // Exercises: a row per block or event, an input per equipment column.
    $('set-moves').innerHTML = MOVES.map(m => `<div class="ex-row"><b>${esc(m.label)}</b><div class="ex-kits">` +
      KITS.map(k => m.kits.includes(k)
        ? `<label>${KIT_NAME[k]}<input type="text" data-move="${m.id}" data-k="${k}" value="${esc(mv(m.id, k))}"></label>`
        : `<span class="na">${KIT_NAME[k]}: not used</span>`).join('') + '</div></div>').join('');

    $('page-settings').querySelectorAll('[data-rep]').forEach(inp => {
      const t = inp.dataset.rep, i = +inp.dataset.i, std = DEFAULTS.reps[t][i];
      mark(inp, std);
      inp.oninput = () => { mark(inp, std); setCustom(['reps', t, i], inp.value.trim() === String(std) ? '' : inp.value); };
    });
    $('page-settings').querySelectorAll('[data-timer]').forEach(inp => {
      const k = inp.dataset.timer, t = inp.dataset.t, std = DEFAULTS[k][t];
      mark(inp, std);
      inp.oninput = () => {
        mark(inp, std);
        const n = parseInt(inp.value, 10);
        if (isNaN(n)) { setCustom([k, t], ''); return; }
        const safe = Math.max(+inp.min, Math.min(+inp.max, n));
        setCustom([k, t], safe === std ? '' : safe);
      };
      inp.onblur = () => {
        if (inp.value.trim() === '') { inp.value = String(std); setCustom([k, t], ''); return; }
        const n = parseInt(inp.value, 10);
        const safe = Math.max(+inp.min, Math.min(+inp.max, Number.isFinite(n) ? n : std));
        inp.value = String(safe); mark(inp, std);
      };
    });
    $('page-settings').querySelectorAll('[data-move]').forEach(inp => {
      const id = inp.dataset.move, k = inp.dataset.k, std = DEFAULTS.moves[id][k];
      mark(inp, std);
      inp.oninput = () => { mark(inp, std); setCustom(['moves', id, k], inp.value.trim() === std ? '' : inp.value); };
    });
    drawStatus();
  }
  $('set-reset').onclick = () => {
    custom = {};
    try { localStorage.removeItem(CUSTOM_KEY); } catch (e) {}
    C = conf(); drawSettings(); drawNow(true);
  };
