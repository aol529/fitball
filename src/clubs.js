(() => {
const clubs=[
 [
  "arsenal",
  "ARS",
  "Arsenal",
  "EF0107",
  "FFFFFF"
 ],
 [
  "villa",
  "AVL",
  "Aston Villa",
  "670E36",
  "95BFE5"
 ],
 [
  "bournemouth",
  "BOU",
  "AFC Bournemouth",
  "DA291C",
  "151515"
 ],
 [
  "brentford",
  "BRE",
  "Brentford",
  "E30613",
  "FFFFFF"
 ],
 [
  "brighton",
  "BHA",
  "Brighton & Hove Albion",
  "0057B8",
  "FFFFFF"
 ],
 [
  "chelsea",
  "CHE",
  "Chelsea",
  "034694",
  "DBA111"
 ],
 [
  "coventry",
  "COV",
  "Coventry City",
  "77BBE5",
  "173A64"
 ],
 [
  "palace",
  "CRY",
  "Crystal Palace",
  "1B458F",
  "C4122E"
 ],
 [
  "everton",
  "EVE",
  "Everton",
  "003399",
  "FFFFFF"
 ],
 [
  "fulham",
  "FUL",
  "Fulham",
  "FFFFFF",
  "111111"
 ],
 [
  "hull",
  "HUL",
  "Hull City",
  "FFAE00",
  "171717"
 ],
 [
  "ipswich",
  "IPS",
  "Ipswich Town",
  "0044AA",
  "FFFFFF"
 ],
 [
  "leeds",
  "LEE",
  "Leeds United",
  "FFFFFF",
  "FFCD00"
 ],
 [
  "liverpool",
  "LIV",
  "Liverpool",
  "C8102E",
  "00B2A9"
 ],
 [
  "city",
  "MCI",
  "Manchester City",
  "6CABDD",
  "1C2C5B"
 ],
 [
  "united",
  "MUN",
  "Manchester United",
  "DA291C",
  "FBE122"
 ],
 [
  "newcastle",
  "NEW",
  "Newcastle United",
  "171717",
  "FFFFFF"
 ],
 [
  "forest",
  "NFO",
  "Nottingham Forest",
  "DD0000",
  "FFFFFF"
 ],
 [
  "sunderland",
  "SUN",
  "Sunderland",
  "EB172B",
  "FFFFFF"
 ],
 [
  "spurs",
  "TOT",
  "Tottenham Hotspur",
  "132257",
  "FFFFFF"
 ],
 [
  "gor",
  "GOR",
  "Gor Mahia",
  "03643D",
  "FFFFFF"
 ],
 [
  "leopards",
  "AFC",
  "AFC Leopards",
  "153984",
  "80E2FF"
 ]
];
const id=x=>document.getElementById(x), root=document.documentElement.style;
const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
const memory=new Map();
const get=k=>memory.has(k)?memory.get(k):read(k);
function save(k,v){
  memory.set(k,v);
  try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);return true}catch{return false}
}
const themeKey='fitball-club-v1';
const palette=k=>'fitball-palette-'+k[0],badge=k=>'fitball-badge-'+k[0];
const hex=/^[0-9a-f]{12}$/i;
function colours(k){
  const pair=get(palette(k));
  return hex.test(pair)?[pair.slice(0,6),pair.slice(6)]:k.slice(3);
}
function mix(a,b,t){
  return '#'+[0,2,4].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
}
function mark(node,k){
  node.textContent='';
  if(!k)return;
  const token=document.createElement('span'),[a,b]=colours(k);
  token.className='crest';token.setAttribute('aria-hidden','true');
  token.style.background='linear-gradient(120deg,#'+a+' 50%,#'+b+' 50%)';
  const src=get(badge(k));
  if(src&&src.startsWith('data:image/png;base64,')){
    const img=new Image();img.alt='';img.src=src;token.append(img);
  }else{const short=document.createElement('b');short.textContent=k[1];token.append(short)}
  node.append(token);
}
let active=clubs.find(k=>k[0]===read(themeKey))||clubs[0];
function fixture(){
  for(const side of ['home','away']){
    const name=(document.activeElement===id('s-'+side+'-in') ? id('s-'+side+'-in') : id('quick-'+side)).value.trim().toLowerCase();
    const k=clubs.find(row=>row.slice(0,3).some(v=>v.toLowerCase()===name));
    root.setProperty('--'+side,k?mix(colours(k)[0],'000000',.56):side==='home'?'var(--shirt)':'#154292');
    mark(id('badge-'+side),k);
  }
}
function paint(saved=true){
  const [a,b]=colours(active),bg=mix('08090c',a,.09);
  const rgb=a.match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  const dark=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722<.04;
  const tint=mix('141619',a,.08);
  const vars={shirt:mix(a,'000000',.56),trim:mix(b,'ffffff',.64),accent:mix(dark?b:a,'ffffff',.62),bg,surface:tint,glass:tint+'ed',wash:'#'+a+'22'};
  for(const [key,val] of Object.entries(vars))root.setProperty('--'+key,val);
  document.querySelector('meta[name="theme-color"]').content=bg;
  id('club-label').textContent=active[2];
  id('kit-primary').value='#'+a;id('kit-secondary').value='#'+b;
  mark(id('active-badge'),active);
  for(const btn of id('club-list').querySelectorAll('button')){
    const k=clubs.find(row=>row[0]===btn.dataset.club);
    btn.setAttribute('aria-pressed',String(k===active));mark(btn.firstChild,k);
  }
  fixture();
  id('club-status').textContent=saved?'Your theme is independent of the teams on the scoreboard.':'Storage unavailable or full. Changes apply only to this tab.';
}
clubs.forEach((k,i)=>{
  const list=id('club-list');
  if(i===0||i===20){const heading=document.createElement('h3');heading.textContent=i?'Kenya':'Premier League · 2026/27';list.append(heading)}
  const btn=document.createElement('button');btn.type='button';btn.dataset.club=k[0];
  btn.append(document.createElement('span'),document.createTextNode(k[2]));
  btn.onclick=()=>{active=k;paint(save(themeKey,k[0]));const group=list.closest('details');group.open=false;group.querySelector('summary').focus()};
  list.append(btn);
});
id('kit-save').onclick=()=>paint(save(palette(active),id('kit-primary').value.slice(1)+id('kit-secondary').value.slice(1)));
id('kit-reset').onclick=()=>paint(save(palette(active),null));
id('kit-remove').onclick=()=>paint(save(badge(active),null));
id('kit-file').onchange=async e=>{
  const file=e.target.files[0],target=active;e.target.value='';if(!file)return;
  const url=URL.createObjectURL(file);
  try{
    if(file.size>5242880||!['image/png','image/jpeg'].includes(file.type))throw Error();
    const img=new Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=url});
    const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
    const scale=128/Math.max(img.width,img.height),w=img.width*scale,h=img.height*scale;
    canvas.getContext('2d').drawImage(img,(128-w)/2,(128-h)/2,w,h);
    paint(save(badge(target),canvas.toDataURL('image/png')));
  }catch{id('club-status').textContent='Choose a valid PNG or JPEG up to 5 MB.'}
  finally{URL.revokeObjectURL(url)}
};
document.addEventListener('input',e=>{if(/^(quick-(home|away)|s-(home|away)-in)$/.test(e.target.id))fixture()});
window.addEventListener('load',fixture);
window.addEventListener('hashchange',()=>setTimeout(fixture,0));
paint();
})();
