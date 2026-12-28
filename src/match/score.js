  /* ---------- Live: tonight's pain, the score and viewer cards ---------- */
  let page = 'play';
  const STATS_KEY = 'fwg-stats-v1', SCORE_KEY = 'fwg-score-v1';
  let stats = { reps: 0, burpees: 0, held: 0, feed: [] };
  try { Object.assign(stats, JSON.parse(localStorage.getItem(STATS_KEY) || '{}')); } catch (e) {}
  let score = { home: 'Home', away: 'Away', h: 0, a: 0, yh: 0, ya: 0, rh: 0, ra: 0 };
  try { Object.assign(score, JSON.parse(localStorage.getItem(SCORE_KEY) || '{}')); } catch (e) {}
  const saveStats = () => { try { localStorage.setItem(STATS_KEY, JSON.stringify(stats)); } catch (e) {} drawLive(); };
  const saveScore = () => { try { localStorage.setItem(SCORE_KEY, JSON.stringify(score)); } catch (e) {} renderFixture(); drawLive(); };
  function newMatchStats(){ goalLog.length = 0; stats = { reps: 0, burpees: 0, held: 0, feed: [] }; score.h = score.a = score.yh = score.ya = score.rh = score.ra = 0; goalLog.length = 0; saveScore(); saveStats(); }
  const firstNum = v => parseInt(String(v), 10) || 0;   // "3–5" counts as 3: the least you did
  function logFeed(item){ tickNews(item.text, item.cls); stats.feed.unshift(item); stats.feed = stats.feed.slice(0, 20); saveStats(); }
  const mmss = n => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
  // Viewer cards: what a gift or Super Chat adds.
  const CARD_ICON = { 'v-burp': '🔥', 'v-squat': '🦵', 'v-wall': '🧱', 'v-plank': '🪵' };
  const viewerCards = () => Object.entries(C.cards).map(([id, c]) => {
    const set = c.kind === 'set', short = c.n + (set ? ' ' : ' s ') + c.what;
    return { id, icon: c.what === DEFAULTS.cards[id].what ? CARD_ICON[id] : '🎁', short, label: 'Viewer card', kind: c.kind, what: set ? short : c.what,
      cap: c.n, burpees: set && isBurpees(c.what) ? c.n : 0, reps: set && !isBurpees(c.what) ? c.n : 0 };
  });
