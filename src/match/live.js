  // Centre camera layout: the rules on the left of the Live page.
  function drawLiveRules(){
    const r = $('s-rules'), t = startedAt || half !== 'pre' ? secs() : 0, min = Math.floor(t / 60);
    r.innerHTML = '<h3>Rules' + (every(0) === every(3) ? ' · ' + esc(everyText(0)) : '') + '</h3>' + BLOCKS.map((b, i) =>
      `<div data-blk="${i}"><b>${i + 1} · ${String(b.from).padStart(2, '0')}'</b> ${esc(movement(i))} <small>${repsFor(i)} reps · ${esc(b.name)}</small></div>`).join('');
    markLiveRules(min, true);
  }
  let rulesOn = -2;
  function markLiveRules(min, force){
    const i = isLive() ? blockAt(min) : -1;
    if (i === rulesOn && !force) return;
    rulesOn = i;
    document.querySelectorAll('#s-rules [data-blk]').forEach(d => d.classList.toggle('on', +d.dataset.blk === i));
  }
  function drawLive(){
    if (page !== 'live') return;
    drawLiveRules(); drawCards();
    $('s-burp').parentElement.style.display = stats.burpees || usesBurpees() ? '' : 'none';   // no burpees in your game: no tile
    $('s-home').innerHTML = esc(score.home || 'Home') + cardsHtml('h'); $('s-away').innerHTML = cardsHtml('a') + esc(score.away || 'Away');
    $('s-h').textContent = score.h; $('s-a').textContent = score.a;
    $('s-reps').textContent = stats.reps; $('s-burp').textContent = stats.burpees; $('s-held').textContent = mmss(stats.held);
    $('s-feed').innerHTML = stats.feed.slice(0, 6).map(f =>
      `<li class="${f.cls || ''}"><small>${f.min != null ? f.min + "'" : ''}</small>${esc(f.text)}</li>`).join('') ||
      '<li class="muted">Cards, fouls and saves land here. Viewers: send a gift to add a viewer card.</li>';
  }
  $('s-home-in').value = score.home === 'Home' ? '' : score.home; $('s-away-in').value = score.away === 'Away' ? '' : score.away;
  $('s-home-in').oninput = () => { score.home = $('s-home-in').value.trim() || 'Home'; saveScore(); };
  $('s-away-in').oninput = () => { score.away = $('s-away-in').value.trim() || 'Away'; saveScore(); };
  let goalTimer;
  function celebrateGoal(team){
    const pop=$('goal-pop');pop.textContent='GOAL · '+team+' · '+score.h+' – '+score.a;
    tickNews('⚽ GOAL · '+team+' · '+(score.home||'Home')+' '+score.h+' – '+score.a+' '+(score.away||'Away'));
    pop.hidden=false;clearTimeout(goalTimer);goalTimer=setTimeout(()=>pop.hidden=true,1800);
  }
  document.querySelectorAll('[data-goal]').forEach(b => b.onclick = () => {
    const k = b.dataset.goal;
    if (+b.dataset.d > 0) return scoreGoal(k);
    if (score[k] > 0){ score[k]--; const i = goalLog.lastIndexOf(k); if (i >= 0) goalLog.splice(i, 1); saveScore(); $('goal-pop').hidden = true; }
  });
  document.querySelectorAll('[data-cardk]').forEach(b => b.onclick = () => { const k = b.dataset.cardk; score[k] = Math.max(0, (score[k] || 0) + +b.dataset.d); saveScore(); });
  // Yellow / red: the card pop-up asks whose card it was (1 = home, 2 = away). Skipping it still runs the workout.
  let teamFor = null;
  function askTeam(kind){
    teamFor = kind;
    $('ov-team-h').textContent = '1 · ' + (score.home || 'Home'); $('ov-team-a').textContent = '2 · ' + (score.away || 'Away');
    $('ov-team').hidden = false;
  }
  function pickTeam(k){ if (!teamFor) return; giveCard(teamFor, k); teamFor = null; $('ov-team').hidden = true; if (isLive() && !ovHold) $('ov-done').click(); }
  document.querySelectorAll('[data-team]').forEach(b => b.onclick = () => pickTeam(b.dataset.team));
  document.addEventListener('keydown', e => {
    if (!teamFor || $('overlay').hidden || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === '1' || e.key === '2'){ e.preventDefault(); pickTeam(e.key === '1' ? 'h' : 'a'); }
  });
  function drawCards(){
    const html = viewerCards().map(c => `<button type="button" class="gift" data-card="${c.id}"><i aria-hidden="true">${c.icon}</i>${esc(c.short)}</button>`).join('');
    if ($('s-cards').dataset.v !== html){ $('s-cards').dataset.v = html; $('s-cards').innerHTML = html; }
  }
  $('s-cards').onclick = e => {
    const b = e.target.closest('[data-card]'); if (!b) return;
    const c = viewerCards().find(x => x.id === b.dataset.card), from = $('s-from').value.trim();
    if (!window.confirm((from ? from + ' · ' : '') + c.short + '\nStart this viewer card now?')) return;
    openEvent(null, Object.assign({}, c, { from }));
    $('s-from').value = '';
  };
  $('s-go').onclick = () => $('go').click();
  $('s-ht').onclick = () => $('ht').click();
  $('s-voice').onclick = () => $('voice-btn').click();
  $('studio-open').onclick=()=>{ $('page-live').scrollTop=$('s-ctrl').offsetTop; $('studio-preview').focus({preventScroll:true}); };
  $('studio-clean').onclick=()=>setClean(true);
  function setClean(on){
    document.body.classList.toggle('clean',on);
    if(on)document.body.classList.remove('st-menu');
    $('s-show').hidden=!on;
    $('page-live').scrollTop=on?0:$('s-ctrl').offsetTop;
    window.dispatchEvent(new Event('resize'));
  }
  $('s-hide').onclick = () => setClean(true);
  $('s-show').onclick = () => setClean(false);
  $('s-bg').onchange = () => { document.body.classList.toggle('st-green', $('s-bg').value === 'green'); document.body.classList.toggle('st-clear', $('s-bg').value === 'clear'); };
  $('s-clear').onclick = () => { stats = { reps: 0, burpees: 0, held: 0, feed: [], owed: stats.owed }; saveStats(); };

  /* Live controls in tabs: Match, Viewers, Pictures, Stream. Wide screens always show one
     (the last used); narrow screens start closed and a second tap closes the open one. */
  {
    const tabs = Array.from($('st-tabs').children), KEY = 'fitball-live-tab';
    const wall = () => document.body.classList.contains('cam-wall');   // the controls are a side menu: always one tab open
    const small = () => !wall() && matchMedia('(max-width:899px),(orientation:portrait) and (max-width:1199px)').matches;
    const narrow = () => small() || (!wall() && document.body.classList.contains('st-collapsed'));
    // Collapse: on a wide screen, tuck the side panel under the picture (remembered).
    const dock = $('st-dock'), DOCK = 'fitball-live-collapsed';
    const setDock = on => {
      document.body.classList.toggle('st-collapsed', on);
      dock.textContent = on ? '◂ Expand' : 'Collapse ▸'; dock.setAttribute('aria-pressed', String(on));
      try { localStorage.setItem(DOCK, on ? '1' : '0'); } catch (e) {}
    };
    let collapsed = false; try { collapsed = localStorage.getItem(DOCK) === '1'; } catch (e) {}
    setDock(collapsed);
    /* Collapsed on a wide screen: the drawer sits just above the ticker (or the FITBALL line when
       the ticker is off) and stops below the scoreboard, so neither is covered. */
    const place = () => {
      const panes = document.querySelector('#page-live .st-panes');
      if (!document.body.classList.contains('st-collapsed') || wall() || small()){ panes.style.bottom = panes.style.maxHeight = ''; return; }
      const vis = el => el && el.offsetParent && el.getBoundingClientRect().height > 0;
      // Whatever strips sit in the top half (score, a ticker moved up) set the roof; those in the bottom half the floor.
      const st = document.querySelector('#page-live .st-stage').getBoundingClientRect(), mid = (st.top + st.bottom) / 2;
      const strips = ['.st-top', '.st-ticker', '.st-brand'].map(q => document.querySelector('#page-live ' + q)).filter(vis).map(el => el.getBoundingClientRect());
      const low = strips.filter(r => r.top >= mid), high = strips.filter(r => r.top < mid);
      if (!low.length) return;
      const floor = Math.min(...low.map(r => r.top)), ctrl = $('s-ctrl').getBoundingClientRect();
      const roof = high.length ? Math.max(...high.map(r => r.bottom)) + 8 : 12;
      let room = floor - 8 - roof; if (room < 240) room = floor - 20;   // a short window: use the full height above the ticker
      panes.style.bottom = Math.round(ctrl.bottom - floor + 8) + 'px';   // measured from the strip's bottom edge
      panes.style.maxHeight = Math.round(room) + 'px';
    };
    addEventListener('resize', () => requestAnimationFrame(place));
    const show = tab => {
      tabs.forEach(t => { const on = t === tab; t.setAttribute('aria-selected', String(on)); t.tabIndex = on || (!tab && t === tabs[0]) ? 0 : -1; $(t.getAttribute('aria-controls')).hidden = !on; });
      if (tab){ last = tab; try { localStorage.setItem(KEY, tab.id); } catch (e) {} }
      place();
    };
    tabs.forEach((t, i) => {
      t.onclick = () => show(narrow() && t.getAttribute('aria-selected') === 'true' ? null : t);
      t.onkeydown = e => {
        const to = { ArrowLeft: (i + 3) % 4, ArrowRight: (i + 1) % 4, Home: 0, End: 3 }[e.key];
        if (to === undefined) return;
        e.preventDefault(); e.stopPropagation(); show(tabs[to]); tabs[to].focus();
      };
    });
    let last = null; try { last = tabs.find(t => t.id === localStorage.getItem(KEY)); } catch (e) {}
    show(narrow() ? null : (last || tabs[0]));
    // Esc closes an open drawer (after the shortcut list, a match event or the events sheet).
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || $('page-live').hidden || !narrow() || !$('keys').hidden || !$('overlay').hidden || !$('sheet').hidden) return;
      if (tabs.some(t => t.getAttribute('aria-selected') === 'true')) show(null);
    }, true);
    dock.onclick = () => { setDock(!document.body.classList.contains('st-collapsed')); show(narrow() ? null : (last || tabs[0])); place(); };
    // Turning a phone or resizing to wide: make sure one tab is open beside the picture.
    addEventListener('resize', () => { if (!narrow() && !tabs.some(t => t.getAttribute('aria-selected') === 'true')) show(last || tabs[0]); });
  }
