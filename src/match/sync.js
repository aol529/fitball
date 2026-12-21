// No cloud storage. Read again before merging to retain any local additions.
function syncSummary(r){
  return {at:r.at,status:r.status,reps:r.reps,held:r.held??0,burpees:r.burpees??0,
    activeSeconds:r.activeSeconds??null,line:fixtureLine(r),tier:r.tier,kit:r.kit,
    startedAt:r.startedAt,eventCount:r.eventCount};
}
function syncIdentity(r){return JSON.stringify([r.at,r.status,r.reps,r.burpees,r.held,r.line])}
function syncMerge(existing,rows){
  const ids=new Set(existing.map(r=>syncIdentity(syncSummary(r))));
  const merged=existing.slice();
  for(const row of rows){
    const key=syncIdentity(row);
    if(ids.has(key))continue;
    ids.add(key);
    const m=/^(.*?) (\d+) – (\d+) (.*)$/.exec(row.line);
    merged.push({...row,syncedLine:row.line,home:m?m[1]:'Home',away:m?m[4]:'Away',
      h:m?Number(m[2]):0,a:m?Number(m[3]):0,date:new Date(row.at).toLocaleDateString()});
  }
  return merged.sort((a,b)=>(b.at||0)-(a.at||0));
}
function savedForSync(){
  if(historyError)throw Error('Unsaved local history');
  const stored=JSON.parse(localStorage.getItem(resultKey)||'[]');
  if(!Array.isArray(stored)||stored.some(r=>!r||!Number.isFinite(r.reps)))throw Error('Unreadable saved history');
  return stored;
}
window.fitballHistory={
  snapshot:()=>savedForSync().filter(r=>Number.isSafeInteger(r.at)&&r.at>0).map(syncSummary),
  merge(rows){
    const next=syncMerge(savedForSync(),rows);
    localStorage.setItem(resultKey,JSON.stringify(next));
    results=next;historyPage=0;renderResults();
  }
};
