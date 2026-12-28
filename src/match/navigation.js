  /* ---------- Pages ---------- */
  function showPage(){
    const want = (location.hash || '#play').slice(1);
    page = ['play', 'rules', 'progress', 'history', 'settings', 'live'].includes(want) ? want : 'play';
    document.body.dataset.view=page;document.body.classList.toggle("pregame",page==="play"&&half==="pre");
    if (page !== 'live'){ $('s-show').hidden=true; document.body.classList.remove('clean', 'st-green', 'st-clear'); $('s-bg').value = 'dark'; }
    document.querySelectorAll('.page').forEach(p => { p.hidden = p.id !== 'page-' + page; });
    document.querySelectorAll('[data-page]').forEach(a => a.setAttribute('aria-current', a.dataset.page === page ? 'page' : 'false'));
    if(['play','progress','history'].includes(page))renderResults();
    if (page !== 'settings') editHalf = 0;
    if (page === 'settings'){ drawSettings(); drawVoiceSettings(); }
    if (page === 'play') drawSetup();   // names changed in Settings
    if (page === 'rules') drawRules();
    drawNow(); drawLive();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', showPage);
  // Matchday in the menu goes back to the match, also from its own More page.
  document.querySelector('.pages [data-page=play]').addEventListener('click', () => { if (peek){ peek = false; drawNow(); } });
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&['play','progress','history'].includes(page))renderResults()});
