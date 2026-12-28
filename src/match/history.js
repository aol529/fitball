  const finished=r=>['Completed','Full match','Partial match'].includes(r.status);
  let historyPage=0, historyError=false;
  $('older-prev').onclick=()=>{historyPage--;renderResults()};
  $('older-next').onclick=()=>{historyPage++;renderResults()};
  const resultKey = 'fitball-results-v1';
  let results = [];
  try {
    const data = JSON.parse(localStorage.getItem(resultKey));
    if (Array.isArray(data)) results = data.filter(r => r && Number.isFinite(r.reps));
  } catch {}
  function selectedHistory(){
    const status=$('history-status').value||'All';
    const days=Number($('history-period').value)||0;
    const today=new Date(), start=new Date(today);
    start.setHours(0,0,0,0);start.setDate(start.getDate()-days+1);
    return results.filter(r=>(status==='All'||status===r.status)&&
      (!days||(Number.isFinite(r.at)&&r.at>=start.getTime()&&r.at<=today.getTime())));
  }
  function historyCSV(rows){
    const quote=v=>{
      let text=String(v??'').replace(/[\r\n\t]/g,' ');
      if(/^\s*[=+@-]/.test(text))text="'"+text;
      return '"'+text.replace(/"/g,'""')+'"';
    };
    return '\uFEFFFinished UTC,Local date,Result,Score,Estimated reps,Burpees,Hold seconds,Active seconds\r\n'+rows.map(r=>{
      const date=new Date(r.at);
      const known=Number.isFinite(r.at)&&Number.isFinite(date.getTime());
      return [known?date.toISOString().slice(0,19)+'Z':'',known?
        [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-'):r.date,
        r.status,fixtureLine(r),r.reps,r.burpees,r.held,r.activeSeconds].map(quote).join(',');
    }).join('\r\n');
  }
  $('history-status').onchange=$('history-period').onchange=()=>{historyPage=0;renderResults()};
  $('history-export').onclick=()=>{
    const rows=selectedHistory();
    if(!rows.length){renderResults();return}
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([historyCSV(rows)],{type:'text/csv;charset=utf-8'}));
    link.download='Fitball-history.csv';document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),10000);
  };
  // Deleting history: one match (its Delete button) or every match the filters show. Asks first; can't be undone.
  function saveResults(){
    try{localStorage.setItem(resultKey,JSON.stringify(results));historyError=false}
    catch{historyError=true}
    renderResults();
  }
  const filtered=()=>($('history-status').value||'All')!=='All'||Number($('history-period').value)>0;
  $('history-delete').onclick=()=>{
    const shown=selectedHistory(); if(!shown.length) return;
    const what=filtered()? 'these '+shown.length+' matches' : 'all '+shown.length+' saved matches';
    if(!window.confirm('Delete '+what+' from your history? Progress, records and trophies are worked out again without them. This can\'t be undone.')) return;
    results=results.filter(r=>!shown.includes(r)); saveResults();
  };
  function renderResults(){
    if(half==='full')showReport();
    $('latest').textContent=results.length?'Last session · '+results[0].date+' · '+fixtureLine(results[0])+' · '+results[0].reps+' est. reps':'';
    if(typeof renderFitballProgress==='function')renderFitballProgress(results);
    $('md-total').textContent = results.length ?
      results.length+' matches · '+results.reduce((n,r)=>n+r.reps,0)+' reps · '+results.filter(finished).length+' completed' :
      'Your first match will appear here after full time or reset.';
    if(historyError) $('md-total').textContent+=' · Changes could not be saved on this device.';
    const complete=results.filter(finished);
    if(complete.length) $('md-total').textContent+=' · '+milestones(complete);
    const today=new Date(),q=Math.floor(today.getMonth()/3);
    const count=complete.filter(r=>{const d=new Date(r.at);return d.getFullYear()===today.getFullYear()&&Math.floor(d.getMonth()/3)===q}).length;
    $('md-total').textContent+=' · Q'+(q+1)+' finishes '+count+' · '+(count>=10?'🏆 Gold':count>=5?'Silver':count>=1?'Bronze':'First trophy at 1 finish');
    const shown=selectedHistory();
    const pages=Math.ceil(shown.length/20);
    historyPage=Math.max(0,Math.min(historyPage,pages-1));
    $('history-nav').hidden=pages<2;
    $('page-num').textContent='Page '+(historyPage+1)+' of '+pages;
    $('older-prev').disabled=!historyPage;
    $('older-next').disabled=historyPage>=pages-1;
    const total=k=>shown.reduce((sum,r)=>sum+(Number(r[k])||0),0);
    $('history-export').disabled=!shown.length;
    $('history-delete').disabled=!shown.length;
    $('history-delete').textContent=filtered()? 'Delete these ('+shown.length+')' : 'Delete all';
    $('history-summary').textContent=shown.length?
      shown.length+' of '+results.length+' matches · '+total('reps')+' estimated reps'+burpeeText(total('burpees'))+' · '+mmss(total('held'))+' held':
      results.length?'No matches for these filters. Try All dates.':'No saved matches yet.';
    $('md-results').replaceChildren(...shown.slice(historyPage*20,historyPage*20+20).map(r=>{
      const row=document.createElement('div'), title=document.createElement('b'), detail=document.createElement('small');
      row.className='result';
      title.textContent=fixtureLine(r);
      detail.textContent=r.date+' · '+r.status+' · '+durationLabel(r)+r.reps+' reps'+burpeeText(r.burpees)+' · '+mmss(r.held)+' held';
      row.append(title,detail);
      const review=document.createElement('details'),summary=document.createElement('summary'),panel=document.createElement('div');
      summary.textContent='Match report';review.append(summary,panel);
      review.ontoggle=()=>{if(review.open)fbDrawReview(panel,r,results)};
      row.append(review);
      const send=document.createElement('button');send.type='button';send.textContent='Share report';
      send.onclick=()=>shareResult(r);row.append(send);
      const png=document.createElement('button');png.textContent='Save PNG card';png.onclick=()=>saveCard(r);row.append(png);
      const del=document.createElement('button');del.type='button';del.className='del';del.textContent='Delete';
      del.setAttribute('aria-label','Delete '+title.textContent+', '+r.date);
      del.onclick=()=>{ if(!window.confirm('Delete '+title.textContent+' ('+r.date+') from your history? This can\'t be undone.')) return; results=results.filter(x=>x!==r); saveResults(); };
      row.append(del);return row;
    }));
  }
  function archiveResult(status){
    results.unshift({...score,tier:first.setup.tier,kit:first.setup.kit,status,activeSeconds:participation.fromKickoff===null?null:Math.floor(activeMs()/1000),at:Date.now(),date:new Date().toLocaleDateString(),reps:stats.reps,burpees:stats.burpees,held:stats.held,moves:{...stats.moves}});
    if(status!=='Stopped')participation.reportAt=results[0].at;
    historyPage=0; saveResults();
  }
  renderResults();
