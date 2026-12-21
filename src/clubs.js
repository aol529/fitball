(() => {
  const kits = [["arsenal", "Arsenal", "CC1031", "FFFFFF", "090F20"], ["chelsea", "Chelsea", "1046A6", "FFDC63", "06132C"], ["liverpool", "Liverpool", "A10F29", "74E5CF", "190B13"], ["city", "Manchester City", "22678C", "A0E2FF", "071B2A"], ["united", "Manchester United", "AF171C", "FFCA52", "150F10"], ["newcastle", "Newcastle United", "303644", "FFFFFF", "0D0E11"], ["gor", "Gor Mahia", "03643D", "A3FFD1", "041E18"], ["leopards", "AFC Leopards", "153984", "C9DBFF", "080E26"]];
  function fixtureColours(){
    for(const side of ['home','away']){
      const name=document.getElementById('quick-'+side).value.trim().toLowerCase();
      const kit=kits.find(([code,label])=>name===code||name===label.toLowerCase());
      document.documentElement.style.setProperty('--'+side,kit?'#'+kit[2]:side==='home'?'var(--shirt)':'#1752b8');
    }
  }
  document.addEventListener('input',fixtureColours);
  window.addEventListener('load',fixtureColours);
  window.addEventListener('hashchange',fixtureColours);
  const key = 'fitball-club-v1';
  const list = document.getElementById('club-list');
  function selectClub(id, persist) {
    const [code,name,shirt,trim,bg] = kits.find(k=>k[0]===id) || kits[0];
    const style=document.documentElement.style;
    style.setProperty('--shirt','#'+shirt);
    style.setProperty('--trim','#'+trim);
    style.setProperty('--bg','#'+bg);
    document.querySelector('meta[name="theme-color"]').content='#'+bg;
    for(const button of list.children) button.setAttribute('aria-pressed',String(button.dataset.club===code));
    let message=name+' colours active.';
    if(persist) try { localStorage.setItem(key,code); } catch { message+=' Storage unavailable. This change lasts until reload.'; }
    document.getElementById('club-status').textContent=message;
  }
  for(const [id,name,shirt,trim] of kits){
    const button=document.createElement('button');
    button.type='button';button.dataset.club=id;button.textContent=name;
    button.style.setProperty('--kit','#'+shirt);button.style.setProperty('--edge','#'+trim);
    button.onclick=()=>selectClub(id,true);
    list.append(button);
  }
  let saved;
  try {saved=localStorage.getItem(key)} catch {}
  selectClub(saved,false);
})();
