  function milestones(rows){
    const n=rows.length;
    const badge=n>=10?'Matchday veteran':n>=5?'Five finishes':'First full time';
    return badge+' · Best estimated reps '+Math.max(...rows.map(r=>r.reps))+' · Longest total hold '+mmss(Math.max(...rows.map(r=>r.held)));
  }
  const durationLabel=r=>Number.isFinite(r.activeSeconds)?mmss(r.activeSeconds)+' active · ':'';
  function reportLine(r){return durationLabel(r)+r.reps+' estimated reps · '+r.burpees+' burpees · '+mmss(r.held)+' held';}
  function fixtureLine(r){return r.home+' '+r.h+' – '+r.a+' '+r.away;}
  async function shareResult(r){
    const marks=fbReview(r,results).metrics.filter(x=>x.record).map(x=>x.label);
    const text=['Fitball · '+r.status+' · '+r.date,fixtureLine(r),reportLine(r),marks.length?'New best for this match type · '+marks.join(', '):''].filter(Boolean).join('\n');
    if(navigator.share)try{await navigator.share({text});return;}catch(e){if(e.name==='AbortError')return;}
    window.prompt('Copy your match report',text);
  }
  function saveCard(r){
    const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1080;
    const c=canvas.getContext('2d'),style=getComputedStyle(document.documentElement);
    c.fillStyle=style.getPropertyValue('--bg').trim();c.fillRect(0,0,1080,1080);
    c.fillStyle=style.getPropertyValue('--shirt').trim();c.fillRect(0,196,1080,450);
    c.textAlign='center';c.fillStyle='white';
    function line(t,y,size){c.font='700 '+size+'px oswald, sans-serif';c.fillText(t,540,y,970)}
    line('FITBALL   /   '+r.status.toUpperCase(),122,58);
    line(r.home+'   v   '+r.away,311,62);line(r.h+' – '+r.a,555,206);
    const items=fbReview(r,results).metrics;
    items.forEach((item,i)=>{
      const x=150+260*i;
      c.fillStyle='white';c.font='700 62px oswald, sans-serif';c.fillText(item.value,x,768,226);
      c.font='600 28px plex_sans, sans-serif';c.fillText(item.label,x,823,232);
      if(item.record){c.fillStyle='#ffcf58';c.fillText('NEW BEST',x,879,225)}
    });
    c.fillStyle='white';line(r.date,988,36);
    const a=document.createElement('a');a.download='Fitball-match.png';a.href=canvas.toDataURL();a.click();
  }
  $("report-progress").onclick=()=>{ $("progress-title").focus({preventScroll:true}); $("progress-title").scrollIntoView({block:"start"}); };
  function showReport(){
    const full=half==='full', visible=full||half==='ht';
    $('report').hidden=!visible;
    if(!visible)return;
    const stored=full&&(participation.reportAt?results.find(x=>x.at===participation.reportAt):results[0]);
    if(full&&participation.reportAt&&!stored){$('report').hidden=true;return}
    const r=stored&&finished(stored)?stored:
      {...score,activeSeconds:participation.fromKickoff===null?null:Math.floor(activeMs()/1000),status:full?'Full time':'Half-time',date:new Date().toLocaleDateString(),reps:stats.reps,burpees:stats.burpees,held:stats.held};
    $('report-stage').textContent=full?r.status:'Half-time';
    $('report-score').textContent=fixtureLine(r);
    fbDrawReview($('report-stats'),r,results);
    $('report-send').onclick=()=>shareResult(r);$('save-card').onclick=()=>saveCard(r);
  }
