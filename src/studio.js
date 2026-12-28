/* Camera dock (Settings > Streaming): makes room for the OBS camera at the side. Kept in this browser. */
(function(){
  const dock=document.getElementById('cam-dock'), box=document.getElementById('cam-box'), on=document.getElementById('cam-on'), KEY='fitball-cam-dock-v1';
  let s={on:false,side:'wall',size:420,shape:'16:9',at:'top',ratio:'fill'};
  // OBS canvas for each stream screen shape.
  const CANVAS={'16:9':[1280,720],'4:3':[960,720],'1:1':[720,720],'9:16':[720,1280]};
  const stage=document.querySelector('.st-stage'), ratioSel=document.getElementById('s-ratio'), note=document.getElementById('s-ratio-note');
  try{ Object.assign(s, JSON.parse(localStorage.getItem(KEY)||'{}')); }catch(e){}
  // Dec 2026: Live is laid out over the camera. Everyone starts there once; the other layouts stay in Settings.
  if(!s.wall){ delete s.manual; delete s.mode; delete s.autoVoice; s.wall=1; s.side='wall'; }
  const save=()=>{ try{ localStorage.setItem(KEY, JSON.stringify(s)); }catch(e){} };
  // The frame's size and place in OBS pixels, ready for OBS's Edit Transform: on a 1280 × 720 canvas filled by the
  // page, or with a stream screen shape on that shape's canvas, measured from the stage.
  const obsSize=r=>{
    const c=CANVAS[s.ratio];
    if(!c){ const k=1280/innerWidth, n=v=>Math.round(v*k); return 'OBS: '+n(r.width)+' × '+n(r.height)+' at '+n(r.left)+', '+n(r.top); }
    const g=stage.getBoundingClientRect(), k=c[0]/g.width, n=v=>Math.round(v*k);
    return 'OBS '+c[0]+' × '+c[1]+': '+n(r.width)+' × '+n(r.height)+' at '+n(r.left-g.left)+', '+n(r.top-g.top);
  };
  // How to crop the window capture down to the stage (physical pixels, Chrome in full screen).
  function cropNote(){
    const c=CANVAS[s.ratio]; note.hidden=!c || stage.offsetParent===null; if(note.hidden) return;
    const g=stage.getBoundingClientRect(), d=devicePixelRatio||1, top=g.top+document.getElementById('page-live').scrollTop, n=v=>Math.max(0,Math.round(v*d));
    note.textContent='OBS for '+s.ratio+': Settings › Video › Base canvas '+c[0]+'×'+c[1]+'. Put Chrome in full screen (F11), then on Fitball screen press Ctrl+E and crop left '+n(g.left)+', right '+n(innerWidth-g.right)+', top '+n(top)+', bottom '+n(innerHeight-g.bottom-(top-g.top))+', then Ctrl+F.';
  }
  const modes={
    stadium:['Stadium','16:9','Score, workout, totals and event feed'],
    creator:['Creator','16:9','Landscape camera and workout'],
    vertical:['Vertical','9:16','Portrait stage with camera and totals'],
    coach:['Coach','16:9','Camera, six movement blocks and timer'],
    minimal:['Minimal','16:9','Scoreboard and exercise timer'],
    audio:['Audio only','16:9','Spoken cues with a dark stage']
  };
  const frame=stage.parentNode;
  const status=document.getElementById('studio-status');
  const voiceBtn=document.getElementById('voice-btn');
  const isMode=()=>Object.prototype.hasOwnProperty.call(modes,s.mode);
  function exitMode(keepCamera=false){
    if(s.manual){
      const old=s.manual;delete s.manual;Object.assign(s,old);
      if(!s.on&&!keepCamera)document.dispatchEvent(new CustomEvent('fit-stop',{detail:'cam'}));
    }
    if(s.mode==='audio'&&s.autoVoice&&voiceBtn.getAttribute('aria-pressed')==='true')voiceBtn.click();
    delete s.autoVoice;delete s.mode;
  }
  function applyMode(name){
    if(name==='audio' && voiceBtn.hidden){
      status.textContent='Spoken cues are unavailable in this browser. Your layout is unchanged.';document.getElementById('mode-feedback').textContent=status.textContent;return;
    }
    exitMode(['creator','coach','vertical'].includes(name));
    if(modes[name]){
      s.manual={side:s.side,size:s.size,shape:s.shape,at:s.at,ratio:s.ratio,on:s.on};
      const camera=['creator','coach','vertical'].includes(name);
      Object.assign(s,{mode:name,ratio:modes[name][1],on:camera,side:'centre',shape:name==='coach'?'4:3':'16:9',size:420});
      if(!camera)document.dispatchEvent(new CustomEvent('fit-stop',{detail:name==='audio'?'all':'cam'}));
      if(name==='audio'&&voiceBtn.getAttribute('aria-pressed')!=='true'){s.autoVoice=true;voiceBtn.click()}
    }
    save();place();
  }
  for(const host of document.querySelectorAll('.mode-list')){
    for(const [id,[title,ratio,description]] of Object.entries(modes).concat([['manual',['Custom','', 'Return to your camera settings']]])){
      const btn=document.createElement('button'),label=document.createElement('b'),sub=document.createElement('small');
      btn.type='button';btn.dataset.mode=id;label.textContent=title;
      sub.textContent=(ratio&&id!=='audio'?ratio+' · ':'')+description;btn.append(label,sub);host.append(btn);
      btn.onclick=()=>applyMode(id);
    }
  }
  function studioLayout(){
    const mode=isMode()?s.mode:'manual';
    document.body.dataset.broadcast=mode;
    document.getElementById('mode-feedback').textContent=mode==='manual'?'Custom layout':modes[mode][0]+' selected';
    document.getElementById('s-voice').hidden=voiceBtn.hidden;
    document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
    const active=mode!=='manual';
    frame.classList.toggle('preset',active);
    if(active){
      const [w,h]=CANVAS[s.ratio];
      const scale=Math.min((frame.clientWidth||innerWidth)/w,(frame.clientHeight||innerHeight)/h);
      stage.style.cssText='width:'+w+'px;height:'+h+'px;transform:translate(-50%,-50%) scale('+scale+')';
    }else stage.style.cssText='';
    const audio=mode==='audio';
    document.getElementById('pic-box').disabled=audio||!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia;
    status.textContent=audio?'Dark stage · '+(voiceBtn.getAttribute('aria-pressed')==='true'?'Spoken cues on':'Turn on Voice to hear cues')+' · Keep this tab awake.':
      active?modes[mode][0]+' · '+s.ratio+(s.on?' · Select a camera below or position one in OBS.':' · Camera frame off.'):'Custom · Change the frame and screen in Settings.';
  }
  document.getElementById('studio-preview').onclick=()=>{document.getElementById('page-live').scrollTop=0;place()};
  document.getElementById('studio-stop').onclick=()=>document.dispatchEvent(new CustomEvent('fit-stop',{detail:'all'}));
  if(s.mode==='audio'&&(voiceBtn.hidden||voiceBtn.getAttribute('aria-pressed')!=='true')){exitMode();save()}
  if(window.ResizeObserver)new ResizeObserver(()=>place()).observe(frame);
  new MutationObserver(()=>{if(s.mode==='audio')studioLayout()}).observe(voiceBtn,{attributes:true,attributeFilter:['aria-pressed']});
  function place(){
    studioLayout();
    const b=document.body, cv=CANVAS[s.ratio];
    b.classList.toggle('st-ratio', !!cv); if(cv) b.style.setProperty('--st-r', cv[0]+' / '+cv[1]); else b.style.removeProperty('--st-r');
    /* A fixed stream shape is laid out at broadcast size (720 on the short side, e.g. 1280×720)
       and scaled as a whole to fit the space left by the controls, so it never squashes or
       slides under them and looks the same at any window size. */
    if(cv){
      const r=cv[0]/cv[1], w=r>=1?720*r:720, h=r>=1?720:720/r, f=frame.getBoundingClientRect();
      b.style.setProperty('--st-w', Math.round(w)+'px'); b.style.setProperty('--st-h', Math.round(h)+'px');
      b.style.setProperty('--st-k', f.width&&f.height ? Math.min(f.width/w, f.height/h).toFixed(4) : '1');
    } else ['--st-w','--st-h','--st-k'].forEach(v=>b.style.removeProperty(v));
    ratioSel.value=cv? s.ratio : 'fill';
    requestAnimationFrame(cropNote);
    const wall=!isMode()&&s.side==='wall', was=b.classList.contains('cam-wall');
    b.classList.toggle('cam-wall',wall); b.classList.toggle('wall-tall',wall&&(cv?cv[1]>=cv[0]:frame.clientHeight>frame.clientWidth));
    if(!wall)b.classList.remove('st-menu');
    if(wall!==was)setTimeout(()=>dispatchEvent(new Event('resize')));   // the controls settle into the menu or back
    b.classList.toggle('cam-right', s.on && s.side==='right'); b.classList.toggle('cam-left', s.on && s.side==='left');
    b.classList.toggle('cam-centre', s.on && s.side==='centre');
    on.checked=s.on;
    document.querySelectorAll('[data-cam]').forEach(x=>{ const [k,...v]=x.dataset.cam.split(':'); x.setAttribute('aria-pressed', String(String(s[k])===v.join(':'))); });
    if(wall){
      dock.hidden=true; b.style.setProperty('--cam-w','0px');
      const cam=document.getElementById('s-cam'); cam.style.width=cam.style.height='';
      document.getElementById('s-cam-size').textContent='';
      return;
    }
    if(s.on && s.side==='centre'){
      // The camera takes the middle of the Live page; its width follows Size, kept under 62% of the height.
      dock.hidden=true; b.style.setProperty('--cam-w','0px');
      const cam=document.getElementById('s-cam'), [a,c]=s.shape.split(':').map(Number);
      // Sized from the stage (it may be a 9:16 or square stream screen); upright stages put the camera on top, wider.
      const g=stage.getBoundingClientRect(), W=isMode()?cv[0]:g.width||innerWidth, H=isMode()?cv[1]:g.height||innerHeight, tall=H>=W;
      let w=Math.round(W*(tall? {320:0.7,420:0.8,540:0.92}[s.size]||0.8 : {320:0.34,420:0.42,540:0.5}[s.size]||0.42)), h=Math.round(w*c/a); const maxH=Math.round(H*(H>=W*1.4?0.4:tall?0.27:0.62));   // 9:16 / square / wide
      if(h>maxH){ h=maxH; w=Math.round(h*a/c); }
      if(isMode()){
        [w,h]=s.mode==='coach'?[460,345]:s.mode==='vertical'?[624,351]:[688,387];
      }
      cam.style.width=w+'px'; cam.style.height=h+'px';
      requestAnimationFrame(()=>{ const r=cam.getBoundingClientRect(); document.getElementById('s-cam-size').textContent=r.width? obsSize(r) : 'Open the Live page'; });
      return;
    }
    dock.hidden=!s.on;
    // Never more than 45% of the screen, so Fitball keeps room to work.
    const w=Math.round(Math.min(s.size, innerWidth*0.45));
    b.style.setProperty('--cam-w', w+'px');
    const [a,c]=s.shape.split(':').map(Number), inner=w-32;
    let h=Math.round(inner*c/a); const maxH=innerHeight-80; if(h>maxH){ h=maxH; }
    box.style.height=h+'px'; box.style.width=(h===maxH? Math.round(h*a/c) : inner)+'px'; box.style.alignSelf='center';
    dock.classList.toggle('at-middle', s.at==='middle'); dock.classList.toggle('at-bottom', s.at==='bottom');
    requestAnimationFrame(()=>{ const r=box.getBoundingClientRect(); document.getElementById('cam-size').textContent=obsSize(r); });
  }
  on.onchange=()=>{ const checked=on.checked;exitMode(); s.on=checked; if(!checked)document.dispatchEvent(new CustomEvent('fit-stop',{detail:'cam'}));save(); place(); };
  document.querySelectorAll('[data-cam]').forEach(x=>x.onclick=()=>{ exitMode();const [k,...v]=x.dataset.cam.split(':'); s[k]=k==='size'? Number(v[0]) : v.join(':'); if(k!=='ratio') s.on=true; save(); place(); });
  ratioSel.onchange=()=>{ exitMode();s.ratio=ratioSel.value; save(); place(); };
  addEventListener('resize',place); addEventListener('hashchange',()=>setTimeout(place,0));
  place();
})();
