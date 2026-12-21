  /* ---------- Voice ----------
     Calls out what to do through the phone's own text-to-speech, so you
     can watch the match. Settings in localStorage: on, voice, speed, and
     the ten-second warning. */
  const VOICE_KEY = 'fwg-voice-v1';
  const voice = { on: false, uri: '', rate: 1, warn: true, halfway: false, warns: null, count: false, sound: 0, soundKind: 'beep', lines: {} };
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
  /* The "set time" sound: plays a chosen number of seconds after each set starts. Works with the voice off. */
  function cueSound(kind){
    try {
      const ctx = beep.ctx || (beep.ctx = new (window.AudioContext || window.webkitAudioContext)());
      const tone = (f, at, len, vol, type) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type || 'sine'; o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
        g.gain.setValueAtTime(vol, ctx.currentTime + at); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + len); o.start(ctx.currentTime + at); o.stop(ctx.currentTime + at + len); return o; };
      if (kind === 'double'){ tone(988, 0, .18, .22); tone(988, .25, .18, .22); }
      else if (kind === 'whistle'){ const o = tone(2300, 0, .7, .12, 'triangle'); for (let k = 0; k < 14; k++) o.frequency.setValueAtTime(k % 2 ? 2300 : 2600, ctx.currentTime + k * .05); }
      else if (kind === 'bell'){ tone(660, 0, 1.4, .25); tone(1320, 0, .9, .08); }
      else tone(880, 0, .4, .22);
    } catch (e) {}
    if (navigator.vibrate) navigator.vibrate(kind === 'double' ? [120, 80, 120] : 200);
  }
  const canSpeak = 'speechSynthesis' in window;
  function saveVoice(){ try { localStorage.setItem(VOICE_KEY, JSON.stringify(voice)); } catch (e) {} drawVoiceBtn(); }
  const spoken = t => String(t).replace(/\([^)]*\)/g, '').replace(/(\d)\s*[–-]\s*(\d)/g, '$1 to $2').replace(/×/g, '').replace(/\s*\/\s*/g, ' or ').replace(/\s+/g, ' ').replace(/\s+([.,!?])/g, '$1').trim();
  function say(text, force, queue){
    if (!canSpeak || (!voice.on && !force)) return;
    try {
      if (!queue) speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(spoken(text));
      const v = speechSynthesis.getVoices().find(x => x.voiceURI === voice.uri);
      if (v){ u.voice = v; u.lang = v.lang; } else u.lang = 'en';
      u.rate = voice.rate || 1;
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
  function drawVoiceSettings(){
    $('v-none').hidden = canSpeak;
    $('set-voice').querySelectorAll('select, input, button').forEach(x => { x.disabled = !canSpeak; });
    if (!canSpeak) return;
    const fill = () => {
      const vs = speechSynthesis.getVoices().slice().sort((a, b) => (b.lang.startsWith('en') - a.lang.startsWith('en')) || a.name.localeCompare(b.name));
      $('v-voice').innerHTML = '<option value="">Phone default</option>' + vs.map(v => `<option value="${esc(v.voiceURI)}">${esc(v.name)} (${esc(v.lang)})</option>`).join('');
      $('v-voice').value = vs.some(v => v.voiceURI === voice.uri) ? voice.uri : '';
    };
    fill();
    speechSynthesis.onvoiceschanged = fill;   // voices arrive late on some phones
    $('v-rate').value = voice.rate || 1;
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
    $('v-fill').textContent = FILL_INS;
    $('v-lines').innerHTML = LINES.map(([k, label, def]) => `<div class="v-line"><label class="small" for="vl-${k}">${esc(label)}</label>
      <div class="v-line-row"><input id="vl-${k}" data-line="${k}" maxlength="160" placeholder="${esc(def)}" value="${esc(voice.lines[k] || '')}">
      <button type="button" data-line-test="${k}" aria-label="Test: ${esc(label)}">▶</button><button type="button" data-line-reset="${k}" aria-label="Reset: ${esc(label)}">Reset</button></div></div>`).join('');
    $('v-lines').querySelectorAll('[data-line]').forEach(x => x.oninput = () => { const v = x.value.trim(); if (v) voice.lines[x.dataset.line] = v; else delete voice.lines[x.dataset.line]; saveVoice(); });
    $('v-lines').querySelectorAll('[data-line-reset]').forEach(b => b.onclick = () => { delete voice.lines[b.dataset.lineReset]; $('vl-' + b.dataset.lineReset).value = ''; saveVoice(); });
    $('v-lines').querySelectorAll('[data-line-test]').forEach(b => b.onclick = () => say(line(b.dataset.lineTest, lineVars({ left: leftText(every() * 30), seconds: 10 })), true));
    $('v-voice').onchange = () => { voice.uri = $('v-voice').value; saveVoice(); };
    $('v-rate').oninput = () => { voice.rate = parseFloat($('v-rate').value) || 1; saveVoice(); };
    $('v-test').onclick = () => { const v = lineVars({ exercise: movement(1), reps: C.reps[setup.tier][1], block: 2, blockname: BLOCKS[1].name }); say(line('block', v) + ' ' + line('set', v), true); };
  }
