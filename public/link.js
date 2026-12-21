/* Fitball Link: phone <-> computer <-> TV, with no setup.
 *
 * Each device opens a direct, encrypted WebRTC connection to the computer. A tiny relay
 * (Cloudflare, see ~/www/fitball-relay) only introduces them: it passes the connection
 * offers/answers and network candidates for one "room". Commands, state and camera video
 * then go device to device.
 *
 * The room id and a secret travel in the QR code's #fragment (never sent to any server).
 * Every offer/answer carries an HMAC made with the secret, so not even the relay can
 * impersonate a device or slip itself into the connection.
 *
 * window.FitLink = { relay, newPairing(), host(opts), join(opts) }
 */
(() => {
  const local = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
  const relay = localStorage.getItem('fitball-relay') ||
    (local ? 'ws://127.0.0.1:8790' : 'wss://fitball-relay.fitball-relay.workers.dev');
  const ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }];
  const enc = new TextEncoder();

  const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const random = (n) => b64url(crypto.getRandomValues(new Uint8Array(n)));
  function newPairing() { return { room: random(18), secret: random(24) }; }

  async function hmacKey(secret) {
    return crypto.subtle.importKey('raw', enc.encode('fitball-link/1:' + secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
  }
  async function sign(key, text) { return b64url(new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(text)))); }
  async function verify(key, text, mac) {
    try { return await crypto.subtle.verify('HMAC', key, Uint8Array.from(atob(mac.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), enc.encode(text)); }
    catch { return false; }
  }

  // The relay socket, reconnecting while the page wants it.
  function socket(room, role, onMessage, onState) {
    let ws, closed = false, timer, ping, tries = 0;
    const open = () => {
      ws = new WebSocket(relay.replace(/\/$/, '') + '/v1/room/' + room + '?role=' + role);
      ws.onopen = () => { tries = 0; onState('relay'); ping = setInterval(() => send({ ping: 1 }), 25000); };
      ws.onmessage = (e) => { try { const m = JSON.parse(e.data); if (!m.pong) onMessage(m); } catch {} };
      ws.onclose = () => {
        clearInterval(ping);
        if (closed) return;
        onState('offline');
        timer = setTimeout(open, Math.min(15000, 800 * 2 ** tries++));
      };
    };
    const send = (obj) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj)); };
    open();
    return { send, close() { closed = true; clearTimeout(timer); clearInterval(ping); try { ws.close(); } catch {} } };
  }

  // One WebRTC connection. The joiner (phone/TV) always makes the offers; the host only answers,
  // so the two sides never offer at the same time. Once the data channel is open, later
  // offers (e.g. adding the camera) go over the channel itself instead of the relay.
  function peer({ key, me, them, relaySend, offerer }) {
    const pc = new RTCPeerConnection({ iceServers: ICE });
    const handlers = { message() {}, track() {}, state() {} };
    let dc = null, open = false;
    const sendSignal = async (data) => {
      if (data.sdp) data.mac = await sign(key, them + '>' + me + ':' + data.sdp.type + ':' + data.sdp.sdp);
      if (open && dc.readyState === 'open') dc.send(JSON.stringify({ t: 'signal', data }));
      else relaySend({ to: them, data });
    };
    const setup = (channel) => {
      dc = channel;
      dc.onopen = () => { open = true; handlers.state('connected'); };
      dc.onclose = () => { open = false; handlers.state('closed'); };
      dc.onmessage = (e) => {
        let m; try { m = JSON.parse(e.data); } catch { return; }
        if (m.t === 'signal') api.signal(m.data);
        else handlers.message(m);
      };
    };
    if (offerer) setup(pc.createDataChannel('fitball', { ordered: true }));
    else pc.ondatachannel = (e) => setup(e.channel);
    pc.onicecandidate = (e) => { if (e.candidate) sendSignal({ ice: e.candidate.toJSON() }); };
    pc.ontrack = (e) => handlers.track(e);
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') handlers.state('closed');
    };
    if (offerer) pc.onnegotiationneeded = async () => {
      try { await pc.setLocalDescription(); await sendSignal({ sdp: pc.localDescription.toJSON() }); }
      catch { handlers.state('closed'); }
    };
    const api = {
      pc,
      get open() { return open; },
      on(name, fn) { handlers[name] = fn; return api; },
      send(obj) { if (open && dc.readyState === 'open') dc.send(JSON.stringify(obj)); },
      async signal(data) {
        if (data.sdp) {
          // Offers come from the joiner, answers from the host: check who signed it.
          if (!(await verify(key, me + '>' + them + ':' + data.sdp.type + ':' + data.sdp.sdp, data.mac || ''))) return handlers.state('rejected');
          await pc.setRemoteDescription(data.sdp);
          if (data.sdp.type === 'offer') { await pc.setLocalDescription(); await sendSignal({ sdp: pc.localDescription.toJSON() }); }
        } else if (data.ice) {
          try { await pc.addIceCandidate(data.ice); } catch {}
        }
      },
      close() { try { dc && dc.close(); } catch {} pc.close(); },
    };
    return api;
  }

  /* Computer side. onPeer(role, peer) is called for each device that connects ('phone' or 'tv').
     Returns { close() }. */
  async function host({ room, secret, onPeer, onState = () => {} }) {
    const key = await hmacKey(secret);
    const peers = {};
    const relaySock = socket(room, 'pc', async (m) => {
      if (m.peer && m.event === 'leave' && peers[m.peer]) { peers[m.peer].close(); delete peers[m.peer]; onState(m.peer + '-left'); return; }
      if (!m.from || !m.data) return;
      const role = m.from;
      if (m.data.sdp && m.data.sdp.type === 'offer' && peers[role] && !peers[role].open) { peers[role].close(); delete peers[role]; }
      if (!peers[role]) {
        if (!(m.data.sdp && m.data.sdp.type === 'offer')) return;
        peers[role] = peer({ key, me: 'pc', them: role, relaySend: (x) => relaySock.send(x), offerer: false });
        onPeer(role, peers[role]);
      }
      await peers[role].signal(m.data);
    }, onState);
    return { close() { Object.values(peers).forEach((p) => p.close()); relaySock.close(); } };
  }

  /* Phone / TV side. Returns the peer once created; watch peer.on('state'). */
  async function join({ room, secret, role, onState = () => {} }) {
    const key = await hmacKey(secret);
    let current = null;
    const start = () => {
      if (current) current.close();
      current = peer({ key, me: role, them: 'pc', relaySend: (x) => relaySock.send(x), offerer: true });
      ready(current);
    };
    let ready = () => {};
    const relaySock = socket(room, role, async (m) => {
      if (m.peer === 'pc' && m.event === 'join' && (!current || !current.open)) start();
      else if (m.from === 'pc' && current) await current.signal(m.data);
    }, onState);
    return {
      onPeer(fn) { ready = fn; if (current) fn(current); },
      retry: start,
      close() { if (current) current.close(); relaySock.close(); },
    };
  }

  window.FitLink = { relay, newPairing, host, join };
})();
