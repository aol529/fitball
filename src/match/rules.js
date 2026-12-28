  /* ---------- The standard rules, as data ---------- */
  const BLOCKS = [
    { from: 0,  name: 'Squat' },
    { from: 15, name: 'Vertical pull' },
    { from: 30, name: 'Horizontal push' },
    { from: 45, name: 'Hinge / Lunge' },
    { from: 60, name: 'Horizontal pull' },
    { from: 75, name: 'Vertical push' }
  ];
  // Exercise rows. kits: which equipment columns the row has.
  const MOVES = [
    { id: 'b1',  label: 'Block 1 · Squat', kits: KITS },
    { id: 'b2',  label: 'Block 2 · Vertical pull (with a bar)', kits: ['loaded'] },
    { id: 'b2f', label: 'Block 2 without a bar · flyes pick', kits: ['body', 'minimal'] },
    { id: 'b2s', label: 'Block 2 without a bar · shrugs pick', kits: ['body', 'minimal'] },
    { id: 'b3',  label: 'Block 3 · Horizontal push', kits: KITS },
    { id: 'b4d', label: 'Block 4 · deadlift pick', kits: KITS },
    { id: 'b4l', label: 'Block 4 · lunge pick', kits: KITS },
    { id: 'b5',  label: 'Block 5 · Horizontal pull', kits: KITS },
    { id: 'b6',  label: 'Block 6 · Vertical push', kits: KITS },
    { id: 'yellow',   label: 'Yellow card', kits: KITS },
    { id: 'tug',      label: 'Free kick, tugging', kits: KITS },
    { id: 'legfoul',  label: 'Free kick, leg foul', kits: KITS },
    { id: 'hand',     label: 'Handball', kits: KITS },
    { id: 'header',   label: 'Headed goal', kits: KITS },
    { id: 'handsave', label: 'Keeper save, hands', kits: KITS },
    { id: 'legdrops', label: 'Keeper save, legs · leg drops pick', kits: KITS },
    { id: 'legbugs',  label: 'Keeper save, legs · dead bugs pick', kits: KITS },
    { id: 'red',      label: 'Red card', kits: KITS }
  ];
  const all = v => ({ loaded: v, body: v, minimal: v });
  const DEFAULTS = {
    reps: {
      beginner: ['4', '2–3', '3', '3', '3', '3'],
      regular:  ['8', '3–5', '5', '5', '5', '5'],
      strong:   ['12', '5–8', '8', '8', '8', '8']
    },
    every:   { beginner: 2, regular: 2, strong: 1 },
    holdCap: { beginner: 15, regular: 30, strong: 45 },
    burpees: { beginner: 15, regular: 30, strong: 45 },
    moves: {
      b1:  { loaded: 'Barbell squat', body: 'Bodyweight squat', minimal: 'Chair squat' },
      b2:  { loaded: 'Pull-up or pulldown' },
      b2f: { body: 'Bent-over shoulder flyes', minimal: 'Bent-over shoulder flyes (backpack or bottles)' },
      b2s: { body: 'Shrugs', minimal: 'Shrugs (backpack or bottles)' },
      b3:  { loaded: 'Bench press or dips', body: 'Push-ups or dips', minimal: 'Wall push-ups' },
      b4d: { loaded: 'Deadlift', body: 'Single-leg RDL or backpack deadlift', minimal: 'Glute bridge' },
      b4l: all('Lunges'),
      b5:  { loaded: 'Barbell row', body: 'Inverted row under a table', minimal: 'Backpack row' },
      b6:  { loaded: 'Overhead press', body: 'Pike push-ups', minimal: 'Wall pike push-ups' },
      yellow:   all('Wall sit'),
      tug:      { loaded: 'Dead hang', body: 'Towel hang from a doorframe', minimal: 'Backpack held overhead' },
      legfoul:  all('Horse stance'),
      hand:     all('Handstand'),
      header:   all('Headstand'),
      handsave: { loaded: 'Plank', body: 'Plank', minimal: 'Knee plank' },
      legdrops: all('Leg drops'),
      legbugs:  all('Dead bugs'),
      red:      all('Burpees')
    },
    // How each event is done: 'hold' (n seconds, 0 = your tier's hold time), 'set' (n reps) or
    // 'left' (one rep per minute left in the match, up to your tier's cap).
    doses: {
      yellow: { kind: 'hold', n: 0 }, tug: { kind: 'hold', n: 0 }, legfoul: { kind: 'hold', n: 0 }, hand: { kind: 'hold', n: 0 },
      header: { kind: 'hold', n: 0 }, handsave: { kind: 'hold', n: 0 }, legdrops: { kind: 'set', n: 8 }, legbugs: { kind: 'set', n: 8 },
      red: { kind: 'left', n: 0 }
    },
    // Viewer cards on Live: what a gift or Super Chat adds.
    cards: {
      'v-burp': { what: 'burpees', kind: 'set', n: 10 }, 'v-squat': { what: 'squats', kind: 'set', n: 20 },
      'v-wall': { what: 'Wall sit', kind: 'hold', n: 30 }, 'v-plank': { what: 'Plank', kind: 'hold', n: 45 }
    }
  };
  const clone = o => JSON.parse(JSON.stringify(o));
