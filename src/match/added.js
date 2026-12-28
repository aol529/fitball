  /* ---------- The countdown and the minutes added ---------- */
  // Each half runs down from 45:00. At 00:00 a pop-up asks how many minutes the referee added, and those run
  // down too. Behind it the match minute (secs) still counts up, so blocks and events keep their minutes.
  // added: minutes added to this half, or null until you've said (schedule.js keeps it over a reload).
  const endMin = () => half === 'first' ? 45 : 90;
  const needAdded = min => isLive() && inStoppage(min) && added == null;
  const lastMinute = () => endMin() + (added || 0);
  function clockText(t){
    if (!isLive()) return half === 'full' ? '00:00' : '45:00';
    const end = (t < endMin() * 60 ? endMin() : lastMinute()) * 60, left = end - t;
    return left >= 0 ? fmt(Math.ceil(left)) : added == null ? '00:00' : '+' + fmt(-left);   // + = past the added time
  }
  // "12'" in the half, "45+2'" after it.
  const minuteText = min => inStoppage(min) ? endMin() + '+' + (min - endMin()) + "'" : min + "'";
  const whistleText = () => ' Tap ' + (half === 'first' ? 'half-time' : 'full time') + ' when the whistle goes.';
  const todoText = () => { const o = dutyNow(); return o ? ' ' + owedLeft().length + ' to do. First: ' + o.what + '.' : ''; };
  // Said once as the clock passes each point: the end of the half, the end of the added time, 5 minutes past it.
  function sayEnd(min){
    if (min === endMin() && added == null){ beep('warn'); say('45 minutes up. How many minutes added?', false, true); }
    else if (min === lastMinute() && min >= endMin()){ beep('warn'); say('Added time is up.' + todoText() + whistleText(), false, true); }
    else if (min === lastMinute() + 5) say('Still playing?' + whistleText(), false, true);
  }
  let changingAdded = false, addedFrom = null;
  function setAdded(n){
    if (!isLive() || !Number.isInteger(n) || n < 0 || n > 30) return false;
    added = n; changingAdded = false; saveMatch();
    say(n + (n === 1 ? ' minute' : ' minutes') + ' added.' + todoText());
    drawNow();
    return true;
  }
  function drawAdded(min){
    if (!isLive() || !inStoppage(min)) changingAdded = false;
    const show = needAdded(min) || changingAdded, box = $('added');
    for (const id of ['mv-added', 's-added']){
      $(id).hidden = !isLive() || !inStoppage(min) || added == null;
      showText(id, '+' + (added || 0) + ' min');
    }
    if (box.hidden !== show) return;   // already right
    box.hidden = !show;
    if (!show){ addedFrom?.focus?.({ preventScroll: true }); addedFrom = null; return; }
    addedFrom = document.activeElement;
    $('sheet').hidden = $('keys').hidden = true;
    $('added-title').textContent = (half === 'first' ? 'First half' : 'Second half') + ': 45 minutes up';
    $('added-min').value = changingAdded ? added : '';
    $('added-cancel').hidden = !changingAdded;
    // On a phone the buttons come first; focusing the box would open the keyboard over them.
    (matchMedia('(pointer:coarse)').matches ? $('added-quick').firstElementChild : $('added-min')).focus({ preventScroll: true });
  }
  $('added-quick').innerHTML = Array.from({ length: 10 }, (_, i) => `<button type="button" data-added="${i + 1}" aria-label="${i + 1} added">${i + 1}</button>`).join('');
  $('added-quick').onclick = e => { const n = e.target.dataset.added; if (n) setAdded(+n); };
  $('added-form').onsubmit = e => { e.preventDefault(); const v = $('added-min').value.trim(); if (/^\d+$/.test(v)) setAdded(+v); };
  $('added-cancel').onclick = () => { changingAdded = false; drawNow(); };
  $('mv-added').onclick = $('s-added').onclick = () => { changingAdded = true; drawNow(); };
  // While it's open the game's shortcuts wait, and Tab stays inside.
  document.addEventListener('keydown', e => {
    if ($('added').hidden) return;
    e.stopPropagation();
    const inside = $('added').contains(document.activeElement);
    if (e.key === 'Escape' && changingAdded) $('added-cancel').click();
    else if (e.key === 'Tab'){
      const list = [...$('added').querySelectorAll('button,input')].filter(x => !x.hidden), i = list.indexOf(document.activeElement);
      e.preventDefault(); list[(i + (e.shiftKey ? -1 : 1) + list.length) % list.length].focus();
    } else if (!inside){ e.preventDefault(); $('added-min').focus(); }
  }, true);
