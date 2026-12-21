  /* ---------- Pages ---------- */
  function showPage(){
    const want = (location.hash || '#play').slice(1);
    page = ['play', 'rules', 'settings', 'live'].includes(want) ? want : 'play';
    if (page !== 'live'){ $('s-show').hidden=true; document.body.classList.remove('clean', 'st-green', 'st-clear'); $('s-bg').value = 'dark'; }
    document.querySelectorAll('.page').forEach(p => { p.hidden = p.id !== 'page-' + page; });
    document.querySelectorAll('[data-page]').forEach(a => a.setAttribute('aria-current', a.dataset.page === page ? 'page' : 'false'));
    if(page==='play')renderResults();
    if (page === 'settings'){ drawSettings(); drawVoiceSettings(); }
    drawNow(); drawLive();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', showPage);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&page==='play')renderResults()});
