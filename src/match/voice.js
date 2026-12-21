  /* ---------- Voice ----------
     Calls out what to do through the phone's own text-to-speech, so you
     can watch the match. Settings in localStorage: on, voice, speed, and
     the ten-second warning. */
  const VOICE_KEY = 'fwg-voice-v1';
  const voice = { on: false, uri: '', rate: 1, warn: true };
  try { Object.assign(voice, JSON.parse(localStorage.getItem(VOICE_KEY) || '{}')); } catch (e) {}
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
    b.textContent = voice.on ? '🔊 Voice on' : '🔈 Voice off';
    b.setAttribute('aria-pressed', String(voice.on));
    $('mv-voice').textContent = voice.on ? '🔊' : '🔈';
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
    if (newBlock) say('Block ' + (i + 1) + ', ' + BLOCKS[i].name + '. ' + (set ? what + ', ' + reps + ' reps. Go.' : what + ' next minute.'));
    else if (set) say(what + ', ' + reps + ' reps. Go.');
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
    $('v-warn').checked = voice.warn !== false;
    $('v-voice').onchange = () => { voice.uri = $('v-voice').value; saveVoice(); };
    $('v-rate').oninput = () => { voice.rate = parseFloat($('v-rate').value) || 1; saveVoice(); };
    $('v-warn').onchange = () => { voice.warn = $('v-warn').checked; saveVoice(); };
    $('v-test').onclick = () => say('Block 2, Vertical pull. ' + movement(1) + ', ' + C.reps[setup.tier][1] + ' reps. Go.', true);
  }
