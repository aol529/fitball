  /* ---------- Ticker ---------- */
  // News (goals, cards, events) leads for 2 minutes, then what's next, then the event rules.
  const TK_KEY = 'fitball-ticker-v1';
  let tk = { on: true, speed: 70, pos: 'bottom' }, news = [];
  try { Object.assign(tk, JSON.parse(localStorage.getItem(TK_KEY) || '{}')); } catch (e) {}
  if (!tk.wall){ tk.wall = 1; tk.pos = 'top'; }   // the camera layout has it along the top; change it in the menu
  function tickNews(text, cls){ news.unshift({ at: Date.now(), text, cls }); news = news.slice(0, 4); drawTicker(); }
  function tickerHtml(){
    const t = secs(), min = Math.floor(t / 60), sp = (h, c) => `<span${c ? ' class="' + c + '"' : ''}>${h}</span>`;
    const out = news.filter(n => Date.now() - n.at < 120000).map(n => sp(esc(n.text), 'news'));
    const home = score.home || 'Home', away = score.away || 'Away';
    const blk = (i, at) => sp(`Next · <b>Block ${i + 1} at ${BLOCKS[i].from}'</b> ${esc(movement(i))} <small>· ${C.reps[setup.tier][i]} reps ${esc(everyText())}</small>`, 'next');
    if (half === 'pre'){
      out.push(sp(`<b>${esc(home)} v ${esc(away)}</b> ${kickoffAt && kickoffAt > Date.now() ? '· kickoff ' + esc(whenText(kickoffAt)) : '· press Kick off when the referee blows'}`));
      out.push(blk(0));
    } else if (half === 'ht'){
      out.push(sp(`<b>Half-time</b> ${esc(home)} ${score.h} – ${score.a} ${esc(away)} <small>· stretch and recover</small>`));
      out.push(blk(3));
    } else if (half === 'full'){
      out.push(sp(`<b>Full time</b> ${esc(home)} ${score.h} – ${score.a} ${esc(away)} <small>· ${stats.reps} reps${burpeeText(stats.burpees)} · ${mmss(stats.held)} held</small>`));
    } else {
      const i = blockAt(min);
      if (BLOCKS[i + 1] && !(half === 'first' && i === 2)) out.push(blk(i + 1));
    }
    EVENTS.forEach(e => out.push(sp(`${e.id === 'yellow' ? '🟨 ' : e.id === 'red' ? '🟥 ' : '⚽ '}<b>${esc(e.label)}</b> ${esc(eventDo(e, min))}${kindOf(e) === 'hold' ? ' <small>· ' + holdOf(e) + ' s in stoppage time</small>' : ''}`)));
    return out.join('');
  }
  function drawTicker(){
    document.querySelectorAll('.ticker').forEach(box => {
      box.hidden = !tk.on;
      if (!tk.on || !box.getClientRects().length) return;
      const run = box.firstElementChild, h = tickerHtml();
      if (run.dataset.v === h && run.dataset.sp === String(tk.speed)) return;
      run.dataset.v = h; run.dataset.sp = tk.speed; run.innerHTML = h + h;
      // Same speed however long the strip is.
      requestAnimationFrame(() => { const v = matchMedia('(prefers-reduced-motion: reduce)').matches ? Math.min(tk.speed, 30) : tk.speed; run.style.animationDuration = Math.max(10, run.scrollWidth / 2 / v) + 's'; });
    });
  }
  function drawTickerSettings(){
    $('tk-on').checked = tk.on;
    document.querySelectorAll('[data-tk]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.tk === tk.speed)));
    document.querySelectorAll('[data-tk-pos]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tkPos === tk.pos)));
    document.body.dataset.tkPos = tk.pos;   // where the strip sits on the Live page (styles/system.css)
  }
  const saveTk = () => { try { localStorage.setItem(TK_KEY, JSON.stringify(tk)); } catch (e) {} drawTickerSettings(); drawTicker(); };
  $('tk-on').onchange = () => { tk.on = $('tk-on').checked; saveTk(); };
  document.querySelectorAll('[data-tk]').forEach(b => b.onclick = () => { tk.speed = +b.dataset.tk; tk.on = true; saveTk(); });
  document.querySelectorAll('[data-tk-pos]').forEach(b => b.onclick = () => { tk.pos = b.dataset.tkPos; tk.on = true; saveTk(); dispatchEvent(new Event('resize')); });
  drawTickerSettings();
  setInterval(drawTicker, 1000);
