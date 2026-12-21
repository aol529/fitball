  // Panel boundaries follow the six patches on the original ball.
  const panels=[
    '29% 40%,51% 33%,70% 42%,65% 69%,35% 69%',
    '10% 13%,30% 2%,46% 17%,38% 35%,19% 35%',
    '54% 17%,70% 2%,90% 13%,81% 35%,62% 35%',
    '71% 48%,85% 40%,100% 52%,93% 69%,76% 74%',
    '40% 71%,60% 71%,70% 91%,50% 100%,30% 91%',
    '0% 52%,15% 40%,29% 48%,24% 74%,7% 69%'
  ];
  let previewIndex=null, dayState='';
  function describeBlock(i){
    return BLOCKS[i].from+'–'+(BLOCKS[i].from+15)+' min · '+movement(i)+' · '+C.reps[setup.tier][i]+' reps '+everyText();
  }
  function previewBlock(i){
    previewIndex=i;
    for(const id of ['ball-note','plan-note']) $(id).textContent=describeBlock(i);
    document.querySelectorAll('.game-ball button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.zone===i)));
  }
  for(const id of ['main-ball','tiny-ball','plan-ball']){
    panels.forEach((polygon,i)=>{
      const el=document.createElement(id==='tiny-ball'?'span':'button');
      el.style.clipPath='polygon('+polygon+')'; el.dataset.zone=i;
      if(id!=='tiny-ball')el.onclick=()=>previewBlock(i);
      $(id).append(el);
    });
  }
  function updateDay(step){
    const pre=half==='pre', live=isLive();
    $('page-play').dataset.stage=half;
    $("join-break").hidden=!pre;
    document.body.classList.toggle("pregame",pre && page==="play");
    $('md-stage').textContent=({pre:'Matchday',ht:'Half-time',full:'Full time'})[half]||'Block '+(step+1)+' / 6';
    $('fixture-panel').hidden=pre;
    $('md-teams').hidden=!pre;
    $('join-toggle').textContent=pre?'Join match':'Sync clock';
    $('mv-step').textContent='Block '+(step+1)+' / 6';
    if(dayState!==half+step){
      dayState=half+step;
      previewIndex=null;
      $('join-panel').hidden=true;
      $('join-toggle').setAttribute('aria-expanded','false');
      $('schedule-toggle').setAttribute('aria-expanded',String(pre&&!!kickoffAt));
    }
    document.querySelectorAll('[data-zone]').forEach(el=>{
      const i=+el.dataset.zone;
      el.className=pre?'':i<step?'past':live&&i===step?'current':'future';
      if(el.tagName==='BUTTON'){
        el.setAttribute('aria-label',describeBlock(i));
        el.setAttribute('aria-pressed','false');
      }
    });
    if(previewIndex!==null||live)previewBlock(previewIndex===null?step:previewIndex);
    else $('ball-note').textContent=pre?'Tap a figure to preview a block.':half==='ht'?'Next · '+describeBlock(3):'Full time · Six blocks on the match clock.';
  }
  $('open-ball').onclick=()=>{previewBlock(blockAt(Math.floor(secs()/60)));$('blocks-dialog').showModal()};
  $('close-ball').onclick=()=>$('blocks-dialog').close();
  for(const side of ['home','away']){
    $('quick-'+side).oninput=e=>{
      const field=$('s-'+side+'-in');field.value=e.target.value;field.oninput();
    };
  }
  for(const name of ['join','schedule']){
    const btn=$(name+'-toggle'), panel=$(btn.getAttribute('aria-controls'));
    btn.onclick=()=>{
      panel.hidden=!panel.hidden;
      btn.setAttribute('aria-expanded',String(!panel.hidden));
      if(!panel.hidden)$(name==='join'?'sync-half':'ko-day').focus();
    };
  }
