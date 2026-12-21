  /* ---------- Voice ----------
     Calls out what to do through the phone's own text-to-speech, so you
     can watch the match. Settings in localStorage: on, voice, speed, and
     the ten-second warning. */
  const VOICE_KEY = 'fwg-voice-v1';
  const voice = { on: false, uri: '', rate: 1, warn: true, halfway: false, warns: null, count: false, sound: 0, soundKind: 'beep', lines: {}, beeps: true, vol: 'medium', vibrate: true, style: 'beeps',
    pitch: 1, two: false, uri2: '', rate2: 1, pitch2: 1.2, next: true };   // two: a timer voice and an exercise voice
  try { Object.assign(voice, JSON.parse(localStorage.getItem(VOICE_KEY) || '{}')); } catch (e) {}
  // Older settings had one "ten seconds" switch: it becomes the 10 s warning.
  if (!Array.isArray(voice.warns)) voice.warns = voice.warn === false ? [] : [10];
  if (!voice.lines || typeof voice.lines !== 'object') voice.lines = {};
  /* Callouts the user can reword. {fill-ins} are replaced when spoken. */
  const LINES = [
    ['set', 'Each set', '{exercise}, {reps} reps. Go.'],
    ['block', 'New block (said before the set)', 'Block {block}, {blockname}.'],
    ['halfway', 'Halfway between sets', 'Halfway. {left} to the next set.'],
    ['warning', 'Warning before a set', '{seconds} seconds.'],
    ['next', 'Next exercise (after the first warning)', 'Next: {exercise}, {reps} reps.'],
    ['kickoff', 'Kick off', 'Kick off!'],
    ['halftime', 'Half-time', 'Half-time. Stretch and recover. Drink some water.'],
    ['fulltime', 'Full time', 'Full time. Well played.'],
  ];
  const leftText = sec => { const m = Math.floor(sec / 60), r = Math.round(sec % 60);
    return [m ? m + (m === 1 ? ' minute' : ' minutes') : '', r ? r + ' seconds' : ''].filter(Boolean).join(' ') || '0 seconds'; };
  const FILL_INS = '{exercise} {reps} {block} {blockname} {time} {score} {left} {seconds}';
  function line(key, vars){
    const def = (LINES.find(l => l[0] === key) || [])[2] || '';
    const own = String(voice.lines[key] || '').trim();
    return (own || def).replace(/\{(\w+)\}/g, (m, k) => vars && vars[k] != null ? String(vars[k]) : '');
  }
  function lineVars(extra){
    const t = typeof secs === 'function' ? secs() : 0, min = Math.floor(t / 60);
    const live = half === 'first' || half === 'second';
    const i = live ? blockAt(min) : 0;
    return Object.assign({ exercise: movement(i), reps: C.reps[setup.tier][i], block: i + 1, blockname: BLOCKS[i].name,
      time: Math.floor(t / 60) + ' minutes', score: (score.home || 'Home') + ' ' + score.h + ', ' + (score.away || 'Away') + ' ' + score.a }, extra || {});
  }
  /* Sounds, made here (Web Audio). Each moment has its own: a beep to start a set, a double pip for a
     warning, short pips for 3-2-1, a falling two-tone at half-time and a fanfare at full time.
     "Beeps" switches these off; the set-time sound has its own switch and always plays. */
  const VOL = { soft: .45, medium: 1, loud: 2 };
  function tone(f, at, len, vol, type){
    const ctx = beep.ctx || (beep.ctx = new (window.AudioContext || window.webkitAudioContext)());
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type || 'sine'; o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
    const v = Math.min(.9, vol * (VOL[voice.vol] || 1));
    g.gain.setValueAtTime(v, ctx.currentTime + at); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + len);
    o.start(ctx.currentTime + at); o.stop(ctx.currentTime + at + len); return o;
  }
  const BUZZ = { set: 200, kickoff: [150, 80, 300], warn: [80, 60, 80], count: 60, halfway: 120, halftime: [200, 100, 200], fulltime: [200, 100, 200, 100, 500],
    beep: 200, double: [120, 80, 120], whistle: 300, bell: 300 };
  function buzz(kind){ if (voice.vibrate !== false && navigator.vibrate) try { navigator.vibrate(BUZZ[kind] || 200); } catch (e) {} }
  /* Sound styles: each moment played as a sport's sounds, made here (no recordings).
     A step is [wave, frequency, start s, length s]. Waves: w referee whistle (pea trill),
     b basketball buzzer, h game horn, q shot-clock beep, t swim start beep. */
  const SPORT = {
    football: { kickoff: [['w', 2900, 0, 1]], set: [['w', 2900, 0, .28]], warn: [['w', 2900, 0, .12], ['w', 2900, .2, .12]], count: [['w', 2900, 0, .08]],
      halfway: [['w', 2900, 0, .15]], halftime: [['w', 2900, 0, .7], ['w', 2900, .9, .7]], fulltime: [['w', 2900, 0, .25], ['w', 2900, .4, .25], ['w', 2900, .8, 1]] },
    rugby: { kickoff: [['w', 2650, 0, 1]], set: [['w', 2650, 0, .3]], warn: [['w', 2650, 0, .12], ['w', 2650, .2, .12]], count: [['w', 2650, 0, .08]],
      halfway: [['w', 2650, 0, .15]], halftime: [['w', 2650, 0, 1]], fulltime: [['w', 2650, 0, 1], ['w', 2650, 1.2, .25]] },
    basketball: { kickoff: [['b', 0, 0, .8]], set: [['b', 0, 0, .35]], warn: [['q', 880, 0, .1], ['q', 880, .18, .1]], count: [['q', 880, 0, .1]],
      halfway: [['b', 0, 0, .2]], halftime: [['b', 0, 0, 1.2]], fulltime: [['h', 0, 0, 1.8]] },
    swim: { kickoff: [['w', 3000, 0, 1.2], ['t', 1000, 1.6, .5]], set: [['t', 1000, 0, .45]], warn: [['w', 3000, 0, .12], ['w', 3000, .2, .12]], count: [['t', 1000, 0, .1]],
      halfway: [['w', 3000, 0, .15]], halftime: [['w', 3000, 0, 1]], fulltime: [['t', 1000, 0, .4], ['t', 1000, .6, .4]] },
  };
  const CUE_STEPS = { ref: [['w', 2900, 0, .5]], buzzer: [['b', 0, 0, .6]], startbeep: [['t', 1000, 0, .45]], horn: [['h', 0, 0, 1.2]] };
  function steps(list){
    const ctx = beep.ctx || (beep.ctx = new (window.AudioContext || window.webkitAudioContext)());
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const now = ctx.currentTime, scale = VOL[voice.vol] || 1;
    for (const [w, f, at, len] of list){
      const g = ctx.createGain(); g.connect(ctx.destination);
      const peak = Math.min(.9, ({ w: .2, b: .09, h: .09, q: .12, t: .12 }[w] || .15) * scale), t0 = now + at, t1 = t0 + len;
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(peak, t0 + .012);
      g.gain.setValueAtTime(peak, Math.max(t0 + .012, t1 - .03)); g.gain.linearRampToValueAtTime(0.0001, t1);
      const osc = (type, freq) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; o.connect(g); o.start(t0); o.stop(t1 + .02); return o; };
      if (w === 'w'){
        const o = osc('sine', f), lfo = ctx.createOscillator(), depth = ctx.createGain();
        lfo.frequency.value = 32; depth.gain.value = 190; lfo.connect(depth); depth.connect(o.frequency); lfo.start(t0); lfo.stop(t1 + .02);
        const h = ctx.createGain(); h.gain.value = .25; const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 2; depth.connect(o2.frequency); o2.connect(h); h.connect(g); o2.start(t0); o2.stop(t1 + .02);
      } else if (w === 'b'){ osc('square', 330); osc('square', 415); }
      else if (w === 'h'){ osc('sawtooth', 220); osc('sawtooth', 277); }
      else osc(w === 'q' ? 'square' : 'square', f);
    }
  }
  function sfx(kind, force){
    if (!force && voice.beeps === false) return;
    const sport = SPORT[voice.style];
    if (sport && sport[kind]){ try { steps(sport[kind]); } catch (e) {} buzz(kind); return; }
    try {
      if (kind === 'kickoff'){ tone(880, 0, .25, .22); tone(1320, .3, .5, .22); }
      else if (kind === 'warn'){ tone(1200, 0, .12, .2); tone(1200, .18, .12, .2); }
      else if (kind === 'count') tone(1046, 0, .12, .2);
      else if (kind === 'halfway') tone(1200, 0, .16, .2);
      else if (kind === 'halftime'){ tone(660, 0, .18, .22); tone(520, .22, .26, .22); }
      else if (kind === 'fulltime'){ tone(880, 0, .25, .22); tone(880, .35, .25, .22); tone(1320, .7, .7, .22); }
      else tone(880, 0, .4, .22);
    } catch (e) {}
    buzz(kind);
  }
  /* The "set time" sound: plays a chosen number of seconds after each set starts. Works with the voice and beeps off. */
  function cueSound(kind){
    if (CUE_STEPS[kind]){ try { steps(CUE_STEPS[kind]); } catch (e) {} buzz('set'); return; }
    try {
      if (kind === 'double'){ tone(988, 0, .18, .22); tone(988, .25, .18, .22); }
      else if (kind === 'whistle'){ const o = tone(2300, 0, .7, .12, 'triangle'); for (let k = 0; k < 14; k++) o.frequency.setValueAtTime(k % 2 ? 2300 : 2600, beep.ctx.currentTime + k * .05); }
      else if (kind === 'bell'){ tone(660, 0, 1.4, .25); tone(1320, 0, .9, .08); }
      else tone(880, 0, .4, .22);
    } catch (e) {}
    buzz(kind);
  }
  const canSpeak = 'speechSynthesis' in window;
  function saveVoice(){ try { localStorage.setItem(VOICE_KEY, JSON.stringify(voice)); } catch (e) {} drawVoiceBtn(); }
  const spoken = t => String(t).replace(/\([^)]*\)/g, '').replace(/(\d)\s*[–-]\s*(\d)/g, '$1 to $2').replace(/×/g, '').replace(/\s*\/\s*/g, ' or ').replace(/\s+/g, ' ').replace(/\s+([.,!?])/g, '$1').trim();
  /* who: 'time' for the timer's calls (warnings, 3-2-1, halfway); anything else is the exercise
     and match voice. With two voices on, the exercise voice uses its own voice, speed and pitch.
     Speech has one queue, so the two take turns rather than talk over each other. */
  function say(text, force, queue, who){
    if (!canSpeak || (!voice.on && !force)) return;
    try {
      if (!queue) speechSynthesis.cancel();
      const two = voice.two && who !== 'time';
      const u = new SpeechSynthesisUtterance(spoken(text));
      const v = speechSynthesis.getVoices().find(x => x.voiceURI === (two ? voice.uri2 : voice.uri));
      if (v){ u.voice = v; u.lang = v.lang; } else u.lang = 'en';
      u.rate = (two ? voice.rate2 : voice.rate) || 1;
      u.pitch = (two ? voice.pitch2 : voice.pitch) || 1;
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  function drawVoiceBtn(){
    const b = $('voice-btn');
    b.hidden = !canSpeak;
    b.textContent = voice.on ? 'Voice on' : 'Voice off';
    b.setAttribute('aria-pressed', String(voice.on));
    $('mv-voice').textContent = voice.on ? '♪' : '×';
    $('mv-voice').setAttribute('aria-label', voice.on ? 'Voice on' : 'Voice off');
    $('mv-voice').hidden = !canSpeak;
  }
  $('mv-voice').onclick = () => $('voice-btn').click();
  $('voice-btn').onclick = () => {
    voice.on = !voice.on; saveVoice();
    // Phones only start speech from a tap: this one unlocks it.
    if (voice.on) say('Voice on. I will call out each set.');
    else if (canSpeak) speechSynthesis.cancel();
  };
  // What to say at the start of a minute.
  function sayMinute(min, i, set, newBlock){
    if (!startedAt) return;
    const what = movement(i), reps = C.reps[setup.tier][i];
    const v = lineVars({ exercise: what, reps, block: i + 1, blockname: BLOCKS[i].name });
    if (newBlock) say(line('block', v) + ' ' + (set ? line('set', v) : what + ' next minute.'));
    else if (set) say(line('set', v));
  }
  function bindCues(){
    $('v-half').checked = !!voice.halfway;
    $('v-count').checked = !!voice.count;
    document.querySelectorAll('[data-warn]').forEach(b => { b.checked = voice.warns.includes(+b.dataset.warn);
      b.onchange = () => { voice.warns = [...document.querySelectorAll('[data-warn]')].filter(x => x.checked).map(x => +x.dataset.warn); saveVoice(); }; });
    $('v-half').onchange = () => { voice.halfway = $('v-half').checked; saveVoice(); };
    $('v-count').onchange = () => { voice.count = $('v-count').checked; saveVoice(); };
    $('v-sound').value = String(voice.sound || 0); $('v-sound-kind').value = voice.soundKind || 'beep';
    $('v-sound').onchange = () => { voice.sound = +$('v-sound').value || 0; saveVoice(); };
    $('v-sound-kind').onchange = () => { voice.soundKind = $('v-sound-kind').value; saveVoice(); cueSound(voice.soundKind); };
    $('v-sound-test').onclick = () => cueSound(voice.soundKind);
  }
  function drawVoiceSettings(){
    $('v-none').hidden = canSpeak;
    $('set-voice').querySelectorAll('#v-voice, #v-rate, #v-test, #v-pitch, #v-two, #v-voice2, #v-rate2, #v-pitch2, #v-two-test, #v-next').forEach(x => { x.disabled = !canSpeak; });
    $('v-style').value = SPORT[voice.style] ? voice.style : 'beeps';
    $('v-style').onchange = () => { voice.style = $('v-style').value; saveVoice(); sfx('kickoff', true); };
    $('v-beeps').checked = voice.beeps !== false; $('v-vol').value = voice.vol || 'medium'; $('v-vib').checked = voice.vibrate !== false;
    $('v-beeps').onchange = () => { voice.beeps = $('v-beeps').checked; saveVoice(); if (voice.beeps) sfx('set'); };
    $('v-vol').onchange = () => { voice.vol = $('v-vol').value; saveVoice(); sfx('set', true); };
    $('v-vib').onchange = () => { voice.vibrate = $('v-vib').checked; saveVoice(); buzz('set'); };
    $('v-beep-test').onclick = () => { ['kickoff', 'warn', 'count', 'halfway', 'halftime', 'fulltime'].forEach((k, n) => setTimeout(() => sfx(k, true), n * 1300)); };
    bindCues();
    if (!canSpeak) return;
    const fill = () => {
      const vs = speechSynthesis.getVoices().slice().sort((a, b) => (b.lang.startsWith('en') - a.lang.startsWith('en')) || a.name.localeCompare(b.name));
      $('v-voice').innerHTML = '<option value="">Phone default</option>' + vs.map(v => `<option value="${esc(v.voiceURI)}">${esc(v.name)} (${esc(v.lang)})</option>`).join('');
      $('v-voice').value = vs.some(v => v.voiceURI === voice.uri) ? voice.uri : '';
      $('v-voice2').innerHTML = $('v-voice').innerHTML;
      $('v-voice2').value = vs.some(v => v.voiceURI === voice.uri2) ? voice.uri2 : '';
    };
    fill();
    speechSynthesis.onvoiceschanged = fill;   // voices arrive late on some phones
    $('v-rate').value = voice.rate || 1;
    $('v-fill').textContent = FILL_INS;
    $('v-lines').innerHTML = LINES.map(([k, label, def]) => `<div class="v-line"><label class="small" for="vl-${k}">${esc(label)}</label>
      <div class="v-line-row"><input id="vl-${k}" data-line="${k}" maxlength="160" placeholder="${esc(def)}" value="${esc(voice.lines[k] || '')}">
      <button type="button" data-line-test="${k}" aria-label="Test: ${esc(label)}">▶</button><button type="button" data-line-reset="${k}" aria-label="Reset: ${esc(label)}">Reset</button></div></div>`).join('');
    $('v-lines').querySelectorAll('[data-line]').forEach(x => x.oninput = () => { const v = x.value.trim(); if (v) voice.lines[x.dataset.line] = v; else delete voice.lines[x.dataset.line]; saveVoice(); });
    $('v-lines').querySelectorAll('[data-line-reset]').forEach(b => b.onclick = () => { delete voice.lines[b.dataset.lineReset]; $('vl-' + b.dataset.lineReset).value = ''; saveVoice(); });
    $('v-lines').querySelectorAll('[data-line-test]').forEach(b => b.onclick = () => say(line(b.dataset.lineTest, lineVars({ left: leftText(every() * 30), seconds: 10 })), true));
    $('v-voice').onchange = () => { voice.uri = $('v-voice').value; saveVoice(); };
    $('v-rate').oninput = () => { voice.rate = parseFloat($('v-rate').value) || 1; saveVoice(); };
    // Two voices: the timer voice (above) and the exercise voice.
    const drawTwo = () => { $('v-two-box').hidden = !voice.two; $('v-voice-l').textContent = voice.two ? 'Timer voice' : 'Voice'; };
    $('v-two').checked = !!voice.two; $('v-next').checked = voice.next !== false; drawTwo();
    $('v-pitch').value = voice.pitch || 1; $('v-rate2').value = voice.rate2 || 1; $('v-pitch2').value = voice.pitch2 || 1.2;
    $('v-two').onchange = () => { voice.two = $('v-two').checked; saveVoice(); drawTwo(); };
    $('v-next').onchange = () => { voice.next = $('v-next').checked; saveVoice(); };
    $('v-voice2').onchange = () => { voice.uri2 = $('v-voice2').value; saveVoice(); };
    $('v-pitch').oninput = () => { voice.pitch = parseFloat($('v-pitch').value) || 1; saveVoice(); };
    $('v-rate2').oninput = () => { voice.rate2 = parseFloat($('v-rate2').value) || 1; saveVoice(); };
    $('v-pitch2').oninput = () => { voice.pitch2 = parseFloat($('v-pitch2').value) || 1; saveVoice(); };
    $('v-two-test').onclick = () => { const v = lineVars({ seconds: 10, exercise: movement(1), reps: C.reps[setup.tier][1] });
      say(line('warning', v), true, false, 'time'); say(line('next', v), true, true); };
    $('v-test').onclick = () => { const v = lineVars({ exercise: movement(1), reps: C.reps[setup.tier][1], block: 2, blockname: BLOCKS[1].name }); say(line('block', v) + ' ' + line('set', v), true); };
  }
