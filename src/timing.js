  function parseClock(v){
    const x = String(v).trim().match(/^(\d{1,3})(?:[:.](\d{1,2}))?$/);
    if (!x || +(x[2] || 0) > 59) return NaN;
    const t = +x[1] * 60 + +(x[2] || 0);
    return t <= 130 * 60 ? t : NaN;
  }
  function fitballBlock(min,half,blocks){
    if (half === 'first' && min >= 45) return 2;
    if (half === 'second' && min >= 90) return 5;
    let i = 0;
    blocks.forEach((b, j) => { if (min >= b.from) i = j; });
    return i;
  }
