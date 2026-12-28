  /* ---------- Settings page ---------- */
  function drawStatus(){
    $('set-status').textContent = isCustom() ? 'Using your own settings. Gold boxes are the ones you changed.' : 'Using the standard rules.';
  }
  const mark = (input, std) => input.classList.toggle('changed', input.value.trim() !== '' && input.value.trim() !== String(std));
  const tabs=Array.from($('prefs-tabs').children);
  function selectPanel(selected){
    tabs.forEach(tab=>{
      const active=tab===selected;
      tab.tabIndex=active?0:-1;
      tab.setAttribute('aria-selected',String(active));
      $(tab.getAttribute('aria-controls')).hidden=!active;
    });
    try{localStorage.setItem('fitball-settings-tab',selected.id)}catch(e){}   // reopen on the last tab
  }
  tabs.forEach((tab,i)=>{
    tab.onclick=()=>selectPanel(tab);
    tab.onkeydown=e=>{
      const dest={ArrowLeft:(i+3)%4,ArrowRight:(i+1)%4,Home:0,End:3}[e.key];
      if(dest===undefined)return;
      e.stopPropagation();e.preventDefault();tabs[dest].click();tabs[dest].focus();
    };
  });
  selectPanel(tabs.find(t=>{try{return t.id===localStorage.getItem('fitball-settings-tab')}catch(e){return false}})||tabs[0]);
  $('club-search').oninput=e=>{
    const list=$('club-list'),q=e.target.value.trim().toLowerCase();
    let matches=0;
    for(const item of list.children){
      if(item.tagName==='H3'){item.hidden=!!q;continue}
      item.hidden=!item.textContent.toLowerCase().includes(q);
      if(!item.hidden)matches++;
    }
    $('no-clubs').hidden=matches>0;
  };
  let editTier;
  function pickTier(tier){
    editTier=tier;
    for(const b of $('edit-tier').children)b.setAttribute('aria-pressed',String(b.dataset.level===tier));
    for(const input of $('set-reps').querySelectorAll('input'))input.hidden=input.dataset.rep!==tier;
    for(const input of $('set-timers').querySelectorAll('[data-timer]'))input.parentElement.hidden=input.dataset.t!==tier;
  }
  for(const tier of TIERS){
    const b=document.createElement('button');b.type='button';b.dataset.level=tier;b.textContent=TIER_NAME[tier];
    b.onclick=()=>pickTier(tier);$('edit-tier').append(b);
  }
  document.querySelectorAll('input[type=checkbox]').forEach(el=>el.setAttribute('role','switch'));
  function drawSettings(){
    // Reps: a row per block, a column per tier. Empty = the standard.
    $('set-reps').innerHTML = '<div class="reps-row head"><span>Block</span>' + TIERS.map(t => `<span>${TIER_NAME[t]}</span>`).join('') + '</div>' +
      BLOCKS.map((b, i) => `<div class="reps-row"><span class="small">${i + 1} · ${esc(b.name)}</span>` +
        TIERS.map(t => `<input type="text" inputmode="text" data-rep="${t}" data-i="${i}" value="${esc(C.reps[t][i])}" aria-label="${esc(b.name)} reps, ${TIER_NAME[t]}">`).join('') + '</div>').join('') +
      '<p class="small muted" style="margin:6px 0 0">A number or a range like 3–5.</p>';
    // Timers: a row per setting, a column per tier.
    const timerRows = [
      ['every', 'Set every … minutes', 1, 5],
      ['holdCap', 'Hold time (seconds)', 5, 120],
      ['burpees', 'Red card: most reps', 1, 90]
    ];
    $('set-timers').innerHTML = '<div class="timer-row head"><span></span>' + TIERS.map(t => `<span>${TIER_NAME[t]}</span>`).join('') + '</div>' +
      timerRows.map(([k, label, min, max]) => `<div class="timer-row"><span class="small">${label}</span>` +
        TIERS.map(t => `<input type="number" min="${min}" max="${max}" data-timer="${k}" data-t="${t}" value="${esc(C[k][t])}" aria-label="${esc(label)}, ${TIER_NAME[t]}">`).join('') + '</div>').join('') +
      '<p class="small muted" style="margin:6px 0 0">The hold time is for holds without their own seconds. The most reps is for events set to one per minute left.</p>';
    for(const number of $('set-timers').querySelectorAll('[data-timer]')){
      const row=document.createElement('div'),slider=document.createElement('input');
      row.className='timer-edit';slider.type='range';slider.min=number.min;slider.max=number.max;slider.value=number.value;
      slider.setAttribute('aria-label',number.getAttribute('aria-label'));
      number.replaceWith(row);row.append(slider,number);
      slider.oninput=()=>{number.value=slider.value;number.dispatchEvent(new Event('input',{bubbles:true}))};
      for(const event of ['input','blur'])number.addEventListener(event,()=>queueMicrotask(()=>slider.value=number.value));
    }
    pickTier(editTier||setup.tier);
    // Exercises: a row per block or event, an input per equipment column.
    const KINDS = [['hold', 'Hold'], ['set', 'Reps'], ['left', 'One per minute left']];
    const dose = (list, id, kinds) => `<div class="ex-dose"><label>How<select data-dose="${list}" data-id="${id}">` +
      kinds.map(([k, l]) => `<option value="${k}">${l}</option>`).join('') + `</select></label><label><span></span><input type="number" min="1" max="300" data-n="${list}" data-id="${id}"></label></div>`;
    $('set-moves').innerHTML = MOVES.map(m => (m.id === 'yellow' ? '<h3 id="events-edit">Match events</h3>' : '') + `<div class="ex-row"><b>${esc(m.label)}</b>${C.doses[m.id] ? dose('doses', m.id, KINDS) : ''}<div class="ex-kits">` +
      KITS.map(k => m.kits.includes(k)
        ? `<label>${KIT_NAME[k]}<input type="text" data-move="${m.id}" data-k="${k}" value="${esc(mv(m.id, k))}"></label>`
        : `<span class="na">${KIT_NAME[k]}: not used</span>`).join('') + '</div></div>').join('') + '<h3>Viewer cards on Live</h3>' +
      Object.keys(C.cards).map((id, i) => `<div class="ex-row"><b>Card ${i + 1}</b>${dose('cards', id, KINDS.slice(0, 2))}<label class="small muted">Exercise<input type="text" data-card-name="${id}" value="${esc(C.cards[id].what)}"></label></div>`).join('');
    // How an event or a viewer card is done: a hold or reps, and how many. An empty box is the usual number.
    const number = id => $('set-moves').querySelector('[data-n][data-id="' + id + '"]');
    function drawDose(list, id){
      const d = C[list][id], std = DEFAULTS[list][id], inp = number(id), sel = $('set-moves').querySelector('[data-dose][data-id="' + id + '"]');
      sel.value = d.kind; sel.classList.toggle('changed', d.kind !== std.kind);
      inp.parentElement.hidden = d.kind === 'left';
      inp.previousElementSibling.textContent = d.kind === 'hold' ? 'Seconds' : 'Reps';
      inp.placeholder = d.kind === 'hold' ? "your tier's hold time" : '';
      if (document.activeElement !== inp) inp.value = d.n || '';
      inp.classList.toggle('changed', d.n !== std.n);
    }
    $('set-moves').querySelectorAll('[data-dose]').forEach(sel => {
      const list = sel.dataset.dose, id = sel.dataset.id, inp = number(id);
      drawDose(list, id);
      sel.onchange = () => { setCustom([list, id, 'n'], ''); setCustom([list, id, 'kind'], sel.value === DEFAULTS[list][id].kind ? '' : sel.value); drawDose(list, id); };
      inp.oninput = () => { const n = parseInt(inp.value, 10); setCustom([list, id, 'n'], n >= 1 ? Math.min(300, n) : ''); drawDose(list, id); };
      inp.onblur = () => drawDose(list, id);
    });
    $('set-moves').querySelectorAll('[data-card-name]').forEach(inp => {
      const id = inp.dataset.cardName, std = DEFAULTS.cards[id].what;
      mark(inp, std);
      inp.oninput = () => { mark(inp, std); setCustom(['cards', id, 'what'], inp.value.trim() === std ? '' : inp.value); };
    });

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
  // The Rules page shows the exercises in use, not only the standard ones.
  function drawRules(){
    const row = (name, get) => `<tr><td data-label="Movement">${name}</td>` + KITS.map(k => `<td data-label="${KIT_NAME[k]}">${esc(get(k))}</td>`).join('') + '</tr>';
    const or = (a, b) => k => mv(a, k) + ' or ' + mv(b, k);
    $('rules-moves').innerHTML = '<tr><th>Movement</th>' + KITS.map(k => `<th>${KIT_NAME[k]}</th>`).join('') + '</tr>' +
      row('Squat', k => mv('b1', k)) + row('Vertical pull', k => k === 'loaded' ? mv('b2', k) : or('b2f', 'b2s')(k)) + row('Horizontal push', k => mv('b3', k)) +
      row('Hinge / Lunge', or('b4d', 'b4l')) + row('Horizontal pull', k => mv('b5', k)) + row('Vertical push', k => mv('b6', k));
    $('rules-events').innerHTML = '<tr><th>Event</th><th>You do</th></tr>' + EVENTS.map(e => `<tr><td>${esc(e.label)}</td><td>${esc(eventRule(e))}</td></tr>`).join('');
  }
  $('set-reset').onclick = () => {
    custom = {};
    try { localStorage.removeItem(CUSTOM_KEY); } catch (e) {}
    C = conf(); drawSettings(); drawNow(true);
  };
