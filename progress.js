'use strict';
function fitballProgress(history,now=new Date()){
  const done=history.filter(r=>r.status==='Completed');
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
  const totals=rows=>[rows.length,...sum(rows)];
  return {done,streak,week,totals:totals(done),
    current:totals(dated.filter(r=>r.at>=start.getTime())),
    prior:totals(dated.filter(r=>r.at>=prior.getTime()&&day(new Date(r.at))<=priorEnd)),
    priorDay:priorEnd-day(prior)+1,
    best:['reps','burpees','held'].map(k=>Math.max(0,...done.map(r=>Number(r[k])||0)))};
}
function renderFitballProgress(history){
  const p=fitballProgress(history),el=id=>document.getElementById('fp-'+id);
  const fmt=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
  const names=['Finishes','Est. reps','Burpees','Hold time'];
  const value=(n,i)=>i===3?fmt(n):String(n);
  el('body').hidden=!p.done.length;
  el('note').textContent=p.done.length?'Completed sessions among the last 20 matches. Undated entries count only towards totals, records and session bars.':'Finish a match to see your progress. Stopped sessions stay in history.';
  if(!p.done.length)return;
  el('totals').innerHTML=p.totals.map((n,i)=>'<div><strong>'+value(n,i)+'</strong>'+names[i]+'</div>').join('');
  el('streak').textContent=p.streak+' consecutive training '+(p.streak===1?'day':'days');
  const high=Math.max(1,...p.week);
  el('week').innerHTML=p.week.map((n,i)=>'<div><b>'+(n??'–')+'</b><span><i style="height:'+((n||0)*100/high)+'%"></i></span>'+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i]+'</div>').join('');
  el('month').innerHTML='<thead><tr><th>Days</th><th>This month<br>1–'+new Date().getDate()+'</th><th>Previous<br>1–'+p.priorDay+'</th></tr></thead><tbody>'+names.map((name,i)=>'<tr><th>'+name+'</th><td>'+value(p.current[i],i)+'</td><td>'+value(p.prior[i],i)+'</td></tr>').join('')+'</tbody>';
  el('best').textContent=p.best[0]+' estimated reps · '+p.best[1]+' burpees · '+fmt(p.best[2])+' held';
  const plot=()=>{
    const index=Number(el('metric').value),key=['reps','burpees','held'][index],rows=p.done.slice(0,8).reverse();
    const max=Math.max(1,...rows.map(r=>Number(r[key])||0));
    el('sessions').replaceChildren(...rows.map(r=>{
      const row=document.createElement('div'),label=document.createElement('small'),bar=document.createElement('span'),fill=document.createElement('i'),num=document.createElement('b');
      label.textContent=r.date||'Undated';
      const n=Number(r[key])||0;
      fill.style.width=(n*100/max)+'%';bar.append(fill);
      num.textContent=value(n,index+1)+(n>0&&n===p.best[index]?' ★':'');
      row.append(label,bar,num);return row;
    }));
  };
  el('metric').onchange=plot;plot();
}
