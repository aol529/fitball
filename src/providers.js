(()=>{
 const features = ["Upcoming fixtures", "Competition and team IDs", "Kickoff times and time zones", "Live clock and match status", "Live scores and goals", "Yellow and red cards", "Headed goals", "Free kicks and foul types", "Handballs", "Keeper saves by hands or legs", "Event IDs and corrections", "Live display and sharing rights"];
 const fields = ["Provider name", "Public documentation URL", "Leagues and competitions", "Price and request limits", "Update frequency and delay", "Setup notes"];
 const key='fitball-provider-plans-v1';
 const el=id=>document.getElementById('candidate-'+id);
 const editor=el('editor'), status=el('status');
 let rows=[], at=-1;
 function field(title,kind,parent){
   const label=document.createElement('label'),box=document.createElement(kind==='notes'?'textarea':'input');
   if(kind==='check'){box.type='checkbox';label.append(box,' '+title)}
   else{box.maxLength=kind==='notes'?900:180;box.autocomplete='off';label.append(title,box)}
   el(parent).append(label);return box;
 }
 const inputs=fields.map((f,i)=>field(f,i===5?'notes':'text','fields'));
 const checks=features.map(f=>field(f,'check','checks'));
 function render(){
   const list=el('list'); list.replaceChildren();
   if(!rows.length)list.textContent='No providers saved yet.';
   rows.forEach((r,i)=>{
     const b=document.createElement('button');b.type='button';b.disabled=!editor.hidden;
     b.textContent=(r.preferred?'★ ':'')+r.values[0]+' · '+r.support.length+'/'+features.length+' confirmed · Edit';
     b.onclick=()=>edit(i);list.append(b);
   });
   el('add').hidden=!editor.hidden;
 }
 function edit(i){
   at=i;const r=rows[i];
   inputs.forEach((v,j)=>v.value=r?.values[j]||'');
   checks.forEach((v,j)=>v.checked=!!r?.support.includes(j));
   el('choice').checked=!!r?.preferred;el('delete').hidden=!r;
   editor.hidden=false;status.textContent='';render();inputs[0].focus();
 }
 function close(){editor.hidden=true;at=-1;render()}
 function commit(next){
   try{localStorage.setItem(key,JSON.stringify(next))}catch{status.textContent='Unable to save. Check browser storage.';return}
   rows=next;close();status.textContent='Shortlist saved in this browser.';
 }
 el('add').onclick=()=>edit(-1);el('cancel').onclick=close;
 el('delete').onclick=()=>{if(at>=0&&confirm('Delete this provider from your shortlist?'))commit(rows.filter((_,i)=>i!==at))};
 editor.onsubmit=e=>{
   e.preventDefault();
   const values=inputs.map(v=>v.value.trim());
   if(!values[0]||rows.some((r,i)=>i!==at&&r.values[0].toLowerCase()===values[0].toLowerCase())){
     status.textContent='Enter a unique provider name.';inputs[0].focus();return;
   }
   const preferred=el('choice').checked;
   const next=rows.map(r=>preferred?{...r,preferred:false}:r);
   next[at<0?rows.length:at]={values,preferred,support:checks.flatMap((v,i)=>v.checked?[i]:[])};
   commit(next);
 };
 try{
   const data=JSON.parse(localStorage.getItem(key)||'[]');
   if(!Array.isArray(data)||data.some(r=>!Array.isArray(r?.values)||typeof r.values[0]!=='string'||!Array.isArray(r.support)))throw Error();
   rows=data;
 }catch{status.textContent='Could not read provider storage.';el('add').disabled=true}
 render();
})();
