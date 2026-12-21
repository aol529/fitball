  // How to play: open for newcomers; once closed it stays closed (open it again any time).
  (function(){
    const d = document.getElementById('how-to-play'), KEY = 'fwg-howto-closed-v1';
    if (!d) return;
    try { if (localStorage.getItem(KEY)) d.open = false; } catch (e) {}
    d.addEventListener('toggle', () => { try { d.open ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, '1'); } catch (e) {} });
  })();
