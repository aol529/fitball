'use strict';
const fbMetrics=[
  ['reps','Est. reps'],['burpees','Burpees'],['held','Hold time'],['activeSeconds','Active time']
];
function fbValue(key,n){
  if(!Number.isFinite(n))return '—';
  return key==='held'||key==='activeSeconds'?Math.floor(n/60)+':'+String(n%60).padStart(2,'0'):String(n);
}
// History is newest first. A report only compares with sessions already played.
function fbReview(row,history){
  const pos=history.indexOf(row);
  const prior=pos<0||!['Full match','Partial match','Completed'].includes(row.status)?[]:
    history.slice(pos+1).filter(r=>r.status===row.status);
  return {previous:prior[0],metrics:fbMetrics.map(([key,label])=>{
    const n=row[key],prev=prior[0]?.[key];
    const best=prior.reduce((v,r)=>Number.isFinite(r[key])?Math.max(v,r[key]):v,-1);
    const delta=Number.isFinite(n)&&Number.isFinite(prev)?n-prev:null;
    return {label,value:fbValue(key,n),record:best>=0&&n>best,
      change:delta===null?'':delta===0?'Unchanged':(delta>0?'+':'−')+fbValue(key,Math.abs(delta))};
  })};
}
function fbDrawReview(target,row,history){
  const review=fbReview(row,history);
  const grid=document.createElement('div');grid.className='fb-grid';
  for(const item of review.metrics){
    const tile=document.createElement('div');
    for(const [tag,value] of [['small',item.label],['b',item.value],['span',item.change],['em',item.record?'New best':'']]){
      if(!value)continue;
      const node=document.createElement(tag);node.textContent=value;tile.append(node);
    }
    grid.append(tile);
  }
  const note=document.createElement('p');note.className='small muted';
  note.textContent=review.previous?'Compared with the previous '+(row.status==='Completed'?'legacy finish':row.status.toLowerCase())+' · '+review.previous.date+'. Best marks use the same match type.':
    row.status==='Half-time'?'First half so far. The break is excluded from active time.':
    row.status==='Stopped'?'Stopped matches stay out of records and streaks.':'First saved finish of this type. This sets your baseline.';
  target.replaceChildren(grid,note);
}

function fitballProgress(history,now=new Date()){
  const done=history.filter(r=>['Completed','Full match','Partial match'].includes(r.status));
  const day=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;
  const today=day(now),monday=today-(now.getDay()+6)%7;
  const dated=done.filter(r=>Number.isFinite(r.at)&&r.at>0&&r.at<=now.getTime());
  const days=dated.map(r=>day(new Date(r.at))),active=new Set(days);
  let cursor=active.has(today)?today:today-1,streak=0;
  while(active.has(cursor--))streak++;
  const week=Array.from({length:7},(_,i)=>monday+i>today?null:days.filter(d=>d===monday+i).length);
  const start=new Date(now.getFullYear(),now.getMonth(),1);
  const prior=new Date(now.getFullYear(),now.getMonth()-1,1);
  const priorEnd=Math.min(day(start)-1,day(prior)+now.getDate()-1);
  const sum=rows=>['reps','burpees','held'].map(key=>rows.reduce((n,r)=>n+(Number(r[key])||0),0));
  const totals=rows=>[rows.length,...sum(rows),rows.some(r=>Number.isFinite(r.activeSeconds))?
    rows.reduce((n,r)=>n+(r.activeSeconds||0),0):null];
  return {done,streak,week,totals:totals(done),
    current:totals(dated.filter(r=>r.at>=start.getTime())),
    prior:totals(dated.filter(r=>r.at>=prior.getTime()&&day(new Date(r.at))<=priorEnd)),
    priorDay:priorEnd-day(prior)+1,
    best:fbMetrics.map(([k])=>done.reduce((n,r)=>Number.isFinite(r[k])?Math.max(n,r[k]):n,-1))};
}
function renderFitballProgress(history){
  const p=fitballProgress(history),el=id=>document.getElementById('fp-'+id);
  const fmt=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
  const names=['Finishes',...fbMetrics.map(x=>x[1])];
  const value=(n,i)=>i===0?String(n):fbValue(fbMetrics[i-1][0],n);
  el('body').hidden=!p.done.length;
  document.getElementById('first-finish').hidden=!!p.done.length;
  el('note').textContent=p.done.length?'Active time includes only recorded durations. Times are in minutes and seconds.':'Finish a match to see your progress. Stopped sessions stay in history.';
  if(!p.done.length)return;
  el('totals').innerHTML=p.totals.map((n,i)=>'<div><strong>'+value(n,i)+'</strong>'+names[i]+'</div>').join('');
  el('streak').textContent=p.streak+' consecutive training '+(p.streak===1?'day':'days');
  el('mix').textContent=['Full match','Partial match','Completed'].map((status,i)=>p.done.filter(r=>r.status===status).length+' '+['full','partial','legacy'][i]).join(' · ');
  const high=Math.max(1,...p.week);
  el('week').innerHTML=p.week.map((n,i)=>'<div><b>'+(n??'–')+'</b><span><i style="height:'+((n||0)*100/high)+'%"></i></span>'+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i]+'</div>').join('');
  el('month').innerHTML='<thead><tr><th>Days</th><th>This month<br>1–'+new Date().getDate()+'</th><th>Previous<br>1–'+p.priorDay+'</th></tr></thead><tbody>'+names.map((name,i)=>'<tr><th>'+name+'</th><td>'+value(p.current[i],i)+'</td><td>'+value(p.prior[i],i)+'</td></tr>').join('')+'</tbody>';
  el('best').replaceChildren(...fbMetrics.map(([key,label],i)=>{
    const box=document.createElement('div'),name=document.createElement('small'),number=document.createElement('b'),date=document.createElement('span');
    const row=p.done.find(r=>r[key]===p.best[i]&&p.best[i]>0);
    name.textContent=label;number.textContent=row?fbValue(key,p.best[i]):'—';
    date.textContent=row?(row.date||'Undated'):'No mark yet';
    box.append(name,number,date);return box;
  }));
  const plot=()=>{
    const index=Number(el('metric').value),key=fbMetrics[index][0],rows=p.done.slice(0,8).reverse();
    const max=Math.max(1,...rows.map(r=>Number(r[key])||0));
    el('sessions').replaceChildren(...rows.map(r=>{
      const row=document.createElement('div'),label=document.createElement('small'),bar=document.createElement('span'),fill=document.createElement('i'),num=document.createElement('b');
      label.textContent=(r.date||'Undated')+' · '+(r.status==='Completed'?'Legacy':r.status.split(' ')[0]);
      const n=Number(r[key])||0;
      fill.style.width=(n*100/max)+'%';bar.append(fill);
      num.textContent=value(r[key],index+1)+(n>0&&n===p.best[index]?' ★':'');
      row.append(label,bar,num);return row;
    }));
  };
  el('metric').onchange=plot;plot();
}
