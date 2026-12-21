(() => {
// Colour themes. Plain colour names only: no club names, crests or short codes, so Fitball
// carries no football club trademarks. Older saved club choices are moved to the matching theme.
const clubs=[["red-white", "RW", "Red & White", "EF0107", "FFFFFF"], ["claret-sky", "CS", "Claret & Sky", "670E36", "95BFE5"], ["red-black", "RB", "Red & Black", "DA291C", "151515"], ["blue-white", "BW", "Blue & White", "0057B8", "FFFFFF"], ["royal-gold", "RG", "Royal & Gold", "034694", "DBA111"], ["sky-navy", "SN", "Sky & Navy", "6CABDD", "1C2C5B"], ["navy-red", "NR", "Navy & Red", "1B458F", "C4122E"], ["deep-blue", "DB", "Deep Blue & White", "003399", "FFFFFF"], ["white-black", "WB", "White & Black", "FFFFFF", "111111"], ["amber-black", "AB", "Amber & Black", "FFAE00", "171717"], ["white-gold", "WG", "White & Gold", "FFFFFF", "FFCD00"], ["red-teal", "RT", "Red & Teal", "C8102E", "00B2A9"], ["red-yellow", "RY", "Red & Yellow", "DA291C", "FBE122"], ["black-white", "KW", "Black & White", "171717", "FFFFFF"], ["midnight-white", "MW", "Midnight & White", "132257", "FFFFFF"], ["green-white", "GW", "Green & White", "03643D", "FFFFFF"], ["blue-ice", "BI", "Blue & Ice", "153984", "80E2FF"]];
const renamed={"arsenal": "red-white", "brentford": "red-white", "forest": "red-white", "sunderland": "red-white", "villa": "claret-sky", "bournemouth": "red-black", "brighton": "blue-white", "chelsea": "royal-gold", "coventry": "sky-navy", "city": "sky-navy", "palace": "navy-red", "everton": "deep-blue", "ipswich": "deep-blue", "fulham": "white-black", "hull": "amber-black", "leeds": "white-gold", "liverpool": "red-teal", "united": "red-yellow", "newcastle": "black-white", "spurs": "midnight-white", "gor": "green-white", "leopards": "blue-ice"};
(()=>{try{const t=localStorage.getItem('fitball-club-v1');if(renamed[t])localStorage.setItem('fitball-club-v1',renamed[t]);
for(const [o,n] of Object.entries(renamed))for(const kind of ['palette','badge']){const v=localStorage.getItem('fitball-'+kind+'-'+o);
if(v!==null){if(localStorage.getItem('fitball-'+kind+'-'+n)===null)localStorage.setItem('fitball-'+kind+'-'+n,v);localStorage.removeItem('fitball-'+kind+'-'+o)}}}catch{}})();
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
    const k=null; // team names are the user's own; colours come from the theme (home) and blue (away)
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
