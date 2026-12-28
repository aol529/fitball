  // Keep the minute timer independent of the interval between sets.
  function upcomingSet(min){
    let next=min+1;
    while(!isSetMinute(next,blockAt(next))) next++;
    return next;
  }
  function showText(id,value){
    const node=$(id);
    if(node.textContent!==value) node.textContent=value;
  }
  function paintWorkout(t,min){
    drawEventHints(min);
    const owing=duty(min);
    if(owing) return paintDuty('',owing);
    $('ring-label').classList.remove('stop');
    const i=blockAt(min), rest=setRest(t), left=rest?rest.left:60-t%60, replaced=replacedMin===min;
    const work=!replaced && !rest && isSetMinute(min,i);
    const next=upcomingSet(min), j=blockAt(next), until=Math.ceil(next*60-t);
    const end=lastMinute();
    const state=!startedAt?'Paused':replaced?'Consequences done':work?'Work':'Recover';
    const tone=!startedAt?'var(--gold)':work?'var(--pitch)':until<=10?'var(--gold)':'var(--muted)';
    const arc=$('ring-arc');
    arc.style.transition=left>59.5||!startedAt||matchMedia('(prefers-reduced-motion: reduce)').matches?'none':'stroke-dashoffset .24s linear';
    arc.style.stroke=tone;
    arc.style.strokeDashoffset=RING*(1-(rest?rest.part:left/60));
    showText('ring-label',state+' · '+BLOCKS[i].name);
    showText('ring-move',replaced?'Rest until next set':work?movement(i):'Rest');
    showText('ring-dose',replaced?'Consequences done':work?repsFor(i)+' reps':rest?'Set done':'Catch your breath');
    $('ring-dose').style.color=tone;
    showText('ring-count',rest?restCount(left):String(Math.ceil(left)));
    showText('ring-sub',startedAt?(rest?'to next set':'sec left'):'paused');
    showText('up-label',next>=end?'Next set if play continues':'Next set in');
    showText('up-move',movement(j)+' · '+repsFor(j)+' reps');
    showText('up-time',fmt(until));
    $('up-time').style.color=until<=10?'var(--gold)':'var(--text)';
  }
  function drawEventHints(min){
    const key=[min,half,setup.kit,setup.leg,setup.tier,C.holdCap[setup.tier],C.burpees[setup.tier]].join('/');
    if($('mv-events').dataset.cue!==key){
      $('mv-events').dataset.cue=key;
      document.querySelectorAll('#mv-events [data-ev],#sheet-events [data-ev]').forEach(btn=>{
        const e=EVENTS.find(x=>x.id===btn.dataset.ev);
        const hint=eventHint(e,min);
        let label=btn.querySelector('small');
        if(!label){label=document.createElement('small');btn.append(label)}
        label.textContent=hint;
        btn.setAttribute('aria-label',e.label+', '+hint);
      });
    }
  }
  $('focus-toggle').onclick=()=>{
    const on=$('mv').classList.toggle('quiet');
    $('focus-toggle').setAttribute('aria-pressed',String(on));
    $('focus-toggle').textContent=on?'Exit focus':'Focus';
  };
  function drawMatchView(t, min){
    drawLiveClock(t, min);
    const live = isLive(), show = live && !peek && page === 'play';
    $('mv').hidden = !show;
    $('back-match').hidden = !(live && page !== 'live' && !show);
    document.body.style.overflow = show ? 'hidden' : '';
    if (!show) return;
    $('mv-half').textContent = (half === 'first' ? 'First half · ' : 'Second half · ') + minuteText(min) + (startedAt ? '' : ' · paused');
    $('mv-clock').textContent = clockText(t);
    paintWorkout(t,min);
    $('mv-pause').textContent = startedAt ? 'Pause' : 'Resume';
    const w = $('mv-whistle');
    w.textContent = (stoppage(min) ? '🔔 ' : '') + (half === 'second' ? 'Full time' : 'Half-time');
    w.classList.toggle('whistle', stoppage(min));
  }
  $('mv-pause').onclick = () => $('go').click();
  $('mv-whistle').onclick = () => $('ht').click();
  let eventSource;
  function showEvents(source){
    if(!$('sheet').hidden || !$('overlay').hidden)return;
    eventSource=source;
    $('sheet').hidden=false;
    $('sheet-x').focus({preventScroll:true});
    $('sheet-x').parentElement.parentElement.scrollTop=0;
  }
  for(const id of ['mv-ev','live-events','quick-events']) $(id).onclick=()=>showEvents($(id));
  $('sheet-x').onclick=()=>{
    $('sheet').hidden=true;
    eventSource?.focus({preventScroll:true});
  };
  $('ev-edit').onclick=()=>{$('sheet').hidden=true;editHalf=rulesNow()===second?2:1;try{localStorage.setItem('fitball-settings-tab','tab-Train')}catch(e){}$('tab-Train').click();setTimeout(()=>$('events-edit')?.scrollIntoView(),50)};
  $('sheet').onclick=e=>{if(e.target===$('sheet'))$('sheet-x').click()};
  $('sheet').addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.stopPropagation();$('sheet-x').click()}
    if(e.key!=='Tab')return;
    const buttons=$('sheet').querySelectorAll('button,a'),last=buttons[buttons.length-1];
    if(e.shiftKey&&e.target===buttons[0]){e.preventDefault();last.focus()}
    else if(!e.shiftKey&&e.target===last){e.preventDefault();buttons[0].focus()}
  });
  $('mv-more').onclick = () => { peek = true; drawNow(); window.scrollTo(0, 0); };
  $('back-match').onclick = () => { peek = false; if (location.hash && location.hash !== '#play') location.hash = '#play'; drawNow(); };
  // Full screen hides the browser's bars (not offered where the browser can't).
  const fsOk = !!document.documentElement.requestFullscreen;
  $('mv-full').hidden = !fsOk;
  $('mv-full').onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen().catch(() => {});
  };
  // The ring glides between the quarter-second redraws.
  (function frame(){
    if (startedAt && (!$('mv').hidden || page === 'live')){ const t = secs(); drawMatchView(t, Math.floor(t / 60)); }
    requestAnimationFrame(frame);
  })();

  document.querySelectorAll('.jump [data-target]').forEach(b => b.onclick = () => { if(b.dataset.target.endsWith('-title')){location.hash=b.dataset.target.split('-')[0];return}
    const t = $(b.dataset.target); t.focus({ preventScroll: true }); t.scrollIntoView({ block: 'start' }); });
