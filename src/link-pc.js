// Fitball Link, computer side: Settings > Connect your phone. Works from the public site in any
// modern browser; nothing to install. (The older Fitball Connect server mode on 127.0.0.1 keeps
// its own panel, so this stays off there.)
(() => {
  // Hidden until the relay is online (its address is filled in on deploy).
  if (location.hostname === '127.0.0.1' || !window.FitLink || !window.RTCPeerConnection || /REPLACE_ME/.test(window.FitLink.relay)) return;
  const $ = (id) => document.getElementById(id), txt = (id) => ($(id) ? $(id).textContent : '');
  const KEY = 'fitball-link';
  $('link').hidden = false;

  // What the phone shows, and how its buttons press the computer's buttons.
  function state() {
    if (document.body.dataset.view !== 'live') return { live: false };
    const overlay = !$('overlay').hidden;
    return { live: true, half: txt('s-half'), clock: txt('s-clock'), home: txt('s-home'), away: txt('s-away'), score: txt('s-h') + ' – ' + txt('s-a'),
      reps: txt('s-reps'), burpees: txt('s-burp'), held: txt('s-held'),
      move: txt(overlay ? 'ov-do' : 's-ring-move'), dose: overlay ? txt('ov-timer') : txt('s-ring-dose'),
      go: $('s-go').hidden ? '' : txt('s-go'), whistle: $('s-ht').hidden ? '' : txt('s-ht'),
      ask: !$('added').hidden, clean: document.body.classList.contains('clean'), overlay, team: overlay && !$('ov-team').hidden,
      duty: !overlay && document.body.classList.contains('on-duty') ? txt('s-set') : '' };
  }
  function act(cmd) {
    const s = state(); if (!s.live) return;
    const mins = /^added-(\d+)$/.exec(cmd);
    if (mins) { if (s.ask) { $('added-min').value = mins[1]; $('added-form').requestSubmit(); } return; }
    const main = { 'Kick off': 'start', Pause: 'pause', Resume: 'resume', 'Second half': 'second' };
    if (main[s.go] === cmd) return $('s-go').click();
    if (s.whistle && (s.whistle.includes('Full') ? 'finish' : 'break') === cmd) return $('s-ht').click();
    if (cmd === 'show' || cmd === 'hide') return $(cmd === 'hide' ? 's-hide' : 's-show').click();
    if (cmd === 'plus' || cmd === 'minus') return document.querySelector('#s-ctrl [data-nudge="' + (cmd === 'plus' ? 10 : -10) + '"]').click();
    if (/^[ha][+-]$/.test(cmd)) return document.querySelector('[data-goal="' + cmd[0] + '"][data-d="' + (cmd[1] === '+' ? 1 : -1) + '"]').click();
    if (s.team && (cmd === 'home' || cmd === 'away')) return $('ov-team-' + cmd[0]).click();
    if (s.overlay && cmd === 'done') return $('ov-done').click();
    if (s.duty && cmd === 'done') return $('s-set').click();
    if (!s.overlay && ['Pause', 'Resume'].includes(s.go)) {
      const btn = Array.from($('sheet-events').querySelectorAll('button')).find((b) => b.dataset.ev === cmd);
      if (btn) btn.click();
    }
  }

  // The phone's camera, shown in the camera frame (Settings preview and Live).
  let feeds = [];
  function showPhone(track) {
    clearPhone();
    for (const slot of [$('cam-box'), $('s-cam')]) {
      if (!slot) continue;
      const v = document.createElement('video');
      v.className = 'slot-video phone-feed contain'; v.muted = true; v.autoplay = true; v.playsInline = true;
      v.srcObject = new MediaStream([track]); slot.prepend(v); slot.classList.add('live'); v.play().catch(() => {});
      feeds.push(v);
    }
    track.addEventListener('ended', clearPhone);
    track.addEventListener('mute', () => setTimeout(() => { if (track.muted) clearPhone(); }, 1500));
  }
  function clearPhone() {
    for (const v of feeds) { const slot = v.parentElement; v.srcObject = null; v.remove(); if (slot && !slot.querySelector('video')) slot.classList.remove('live'); }
    feeds = [];
  }

  let session = null, ticker = null;
  const peers = {};
  const status = (m) => { $('link-status').textContent = m; };

  function draw(pairing) {
    const url = new URL('phone.html', location.href);
    url.hash = 'r=' + pairing.room + '&s=' + pairing.secret;
    $('link-qr').src = 'data:image/svg+xml,' + encodeURIComponent(window.fitQR(url.href));
    $('link-panel').hidden = false; $('link-start').hidden = true;
  }

  async function start(pairing) {
    stop(false);
    localStorage.setItem(KEY, JSON.stringify(pairing));
    draw(pairing);
    status('Scan the QR code with your phone camera.');
    session = await FitLink.host({
      room: pairing.room, secret: pairing.secret,
      onState: (s) => { if (s === 'offline') status('Offline. Reconnecting…'); else if (s === 'phone-left') { clearPhone(); status('Phone left. Scan again or reopen the page on the phone.'); } },
      onPeer: (role, p) => {
        peers[role] = p;
        p.on('state', (s) => {
          if (s === 'connected') status((role === 'tv' ? 'TV' : 'Phone') + ' connected. Open Live to control the match from it.');
          if (s === 'closed') { if (role === 'phone') clearPhone(); status((role === 'tv' ? 'TV' : 'Phone') + ' disconnected.'); }
          if (s === 'rejected') status('A device with the wrong code tried to connect and was refused.');
        });
        p.on('message', (m) => { if (role === 'phone' && m.t === 'cmd' && typeof m.cmd === 'string') act(m.cmd); });
        p.on('track', (e) => { if (role === 'phone' && e.track.kind === 'video') showPhone(e.track); });
      },
    });
    ticker = setInterval(() => {
      const s = state();
      for (const p of Object.values(peers)) if (p.open) p.send({ t: 'state', s });
    }, 400);
  }

  function stop(forget = true) {
    clearInterval(ticker); ticker = null;
    if (session) session.close(); session = null;
    for (const k of Object.keys(peers)) delete peers[k];
    clearPhone();
    if (forget) {
      localStorage.removeItem(KEY);
      $('link-panel').hidden = true; $('link-start').hidden = false; $('link-qr').removeAttribute('src');
      status('');
    }
  }

  $('link-start').onclick = () => start(FitLink.newPairing());
  $('link-new').onclick = () => start(FitLink.newPairing());
  $('link-stop').onclick = () => { stop(true); $('link-note').textContent = 'Disconnected. The old QR code no longer works.'; };
  // Stay paired across reloads: the phone reconnects by itself.
  const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (saved && saved.room && saved.secret) start(saved);
})();
