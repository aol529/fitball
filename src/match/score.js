  /* ---------- Live: tonight's pain, the score and viewer cards ---------- */
  let page = 'play';
  const STATS_KEY = 'fwg-stats-v1', SCORE_KEY = 'fwg-score-v1';
  let stats = { reps: 0, burpees: 0, held: 0, feed: [] };
  try { Object.assign(stats, JSON.parse(localStorage.getItem(STATS_KEY) || '{}')); } catch (e) {}
  let score = { home: 'Arsenal', away: 'Away', h: 0, a: 0, yh: 0, ya: 0, rh: 0, ra: 0 };
  try { Object.assign(score, JSON.parse(localStorage.getItem(SCORE_KEY) || '{}')); } catch (e) {}
  const saveStats = () => { try { localStorage.setItem(STATS_KEY, JSON.stringify(stats)); } catch (e) {} drawLive(); };
  const saveScore = () => { try { localStorage.setItem(SCORE_KEY, JSON.stringify(score)); } catch (e) {} renderFixture(); drawLive(); };
  function newMatchStats(){ goalLog.length = 0; stats = { reps: 0, burpees: 0, held: 0, feed: [] }; score.h = score.a = score.yh = score.ya = score.rh = score.ra = 0; goalLog.length = 0; saveScore(); saveStats(); }
  const firstNum = v => parseInt(String(v), 10) || 0;   // "3–5" counts as 3: the least you did
  function countSet(min){
    const stamp=half+'-'+min;
    if(stats.counted?.includes(stamp))return;
    const i = blockAt(min); if (isSetMinute(min, i)){
      (stats.counted || (stats.counted=[])).push(stamp);
      stats.reps += firstNum(C.reps[setup.tier][i]); saveStats(); } }
  function logFeed(item){ tickNews(item.text, item.cls); stats.feed.unshift(item); stats.feed = stats.feed.slice(0, 20); saveStats(); }
  const mmss = n => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
  // Viewer cards: what a gift or Super Chat adds.
  const CARDS = [
    { id: 'v-burp', icon: '🔥', short: '10 burpees', label: 'Viewer card', kind: 'set', what: '10 burpees', burpees: 10 },
    { id: 'v-squat', icon: '🦵', short: '20 squats', label: 'Viewer card', kind: 'set', what: '20 squats', reps: 20 },
    { id: 'v-wall', icon: '🧱', short: '30 s wall sit', label: 'Viewer card', kind: 'hold', what: 'Wall sit', until: 'for 30 seconds', capped: true, cap: 30 },
    { id: 'v-plank', icon: '🪵', short: '45 s plank', label: 'Viewer card', kind: 'hold', what: 'Plank', until: 'for 45 seconds', capped: true, cap: 45 }
  ];
