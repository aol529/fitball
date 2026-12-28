  drawSetup();
  if (startedAt) keepAwake(true);
  showPage();
  drawNow(true);
  fillDays();
  drawVoiceBtn();
  checkKickoff();
  setInterval(() => {
    checkKickoff();
    // Keep the screen on only in the last 30 minutes before a kickoff.
    if (canKick() && kickoffAt && kickoffAt - Date.now() < 30 * 60000 && !wake) keepAwake(true);
    if (startedAt || kickoffAt) drawNow();
    dutyTick();
  }, 250);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && startedAt) keepAwake(true); });
