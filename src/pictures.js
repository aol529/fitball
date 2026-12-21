/* Pictures in Fitball: the camera frame and the picture box can each show a webcam (the phone through
   "fitcam webcam" shows up as "Fitball cam") or a window/screen shared through Chrome's picker.
   Only on this computer: nothing is sent anywhere. Kept: what each one shows, the webcam, corner and size. */
(function(){
  const KEY='fitball-pictures-v1', $=id=>document.getElementById(id);
  let st={cam:'none',box:'none',dev:'',corner:'tr',size:36};
  try{ Object.assign(st, JSON.parse(localStorage.getItem(KEY)||'{}')); }catch(e){}
  const save=()=>{ try{ localStorage.setItem(KEY, JSON.stringify(st)); }catch(e){} };
  const epoch={cam:0,box:0};
  const streams={cam:null,box:null}, pic=$('s-pic');
  const frames=slot=>slot==='cam'? [$('s-cam'),$('cam-box')] : [pic];
  const sel=slot=>slot==='cam'? $('pic-cam') : $('pic-box');
  const can=!!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  const toggle=$('webcam-toggle'), pending={cam:false,box:false};
  const webcamSlots=()=>['cam','box'].filter(slot=>st[slot]==='webcam' && (streams[slot] || pending[slot]));
  function updateToggle(){
    const slots=webcamSlots();
    toggle.disabled=!can;
    toggle.textContent=slots.length ? (slots.some(s=>streams[s])?'Stop camera · C':'Cancel camera · C') : 'Start camera · C';
    toggle.setAttribute('aria-pressed',String(slots.length>0));
  }
  // C / the toggle: once the phone camera buttons have been used here, it starts and stops fitcam too.
  const usesPhone=()=>localStorage.getItem('fitball-phonecam')==='1';
  toggle.onclick=()=>{
    const slots=webcamSlots();
    if(slots.length){
      for(const slot of slots) start(slot,'none',true);
      draw();
      if(usesPhone()) $('pic-phone-off').click(); else note('Webcam stopped.');
      return;
    }
    if(usesPhone()){ $('pic-phone-on').click(); return; }
    const target=st.cam!=='window'?'cam':st.box!=='window'?'box':null;
    if(!target){note('Both sources are set to windows. Clear one before starting a webcam.');return;}
    start(target,'webcam',true);
  };
  function show(slot, stream, kind){
    streams[slot]=stream;updateToggle();
    frames(slot).forEach(f=>{
      let v=f.querySelector('video.slot-video');
      if(!stream){ if(v){ v.srcObject=null; v.remove(); } f.classList.remove('live'); return; }
      if(!v){ v=document.createElement('video'); v.className='slot-video'; v.muted=true; v.autoplay=true; v.playsInline=true; f.prepend(v); }
      v.classList.toggle('contain', kind==='window');
      v.srcObject=stream; v.play().catch(()=>{});
      f.classList.add('live');
    });
  }
  function stop(slot){
    const old=streams[slot]; show(slot, null);
    // A stream used in both places is only stopped when neither uses it.
    if(old && old!==streams.cam && old!==streams.box) old.getTracks().forEach(t=>t.stop());
  }
  async function listDevs(){
    if(!can) return [];
    const all=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput');
    $('pic-dev').innerHTML=all.map((d,i)=>'<option value="'+d.deviceId+'">'+(d.label||'Camera '+(i+1)).replace(/</g,'&lt;')+'</option>').join('');
    if(st.dev && all.some(d=>d.deviceId===st.dev)) $('pic-dev').value=st.dev;
    $('pic-dev-l').hidden=!(st.cam==='webcam'||st.box==='webcam') || !all.length;
    return all;
  }
  async function start(slot, kind, fromTap){
    // Leaving a camera-free preset can invalidate the old request.
    if(kind!=='none' && slot==='cam' && !$('cam-on').checked) $('cam-on').click();
    const version=++epoch[slot];pending[slot]=false;stop(slot);
    if(kind==='none'){ st[slot]='none'; save(); listDevs(); if(slot==='box') pic.hidden=true; return; }
    if(slot==='box') pic.hidden=false;
    st[slot]=kind; pending[slot]=kind==="webcam"; save();draw();
    try{
      let stream;
      if(kind==='window'){
        if(!fromTap){ note('Click "'+(slot==='cam'?'Camera frame':'Picture box')+'" again, or click the box, to show the window: Chrome only shares one after a click.'); return; }
        stream=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:30}, audio:false, selfBrowserSurface:'exclude', surfaceSwitching:'include'});
      } else {
        // Prefer the chosen webcam, then one called "Fitball cam" (the phone through fitcam webcam).
        let id=st.dev;
        if(!id){ const d=(await listDevs()).find(x=>/fitball cam/i.test(x.label)); if(d) id=d.deviceId; }
        if(epoch[slot]!==version)return;
        stream=await navigator.mediaDevices.getUserMedia({video:{...(id?{deviceId:{exact:id}}:{}), width:{ideal:1280}, height:{ideal:720}}, audio:false});
        if(epoch[slot]!==version){stream.getTracks().forEach(t=>t.stop());return;}
        const t=stream.getVideoTracks()[0], set=t && t.getSettings && t.getSettings();
        if(set && set.deviceId){ st.dev=set.deviceId; save(); }
      }
      if(epoch[slot]!==version||st[slot]!==kind){ stream.getTracks().forEach(t=>t.stop()); return; }   // changed meanwhile
      stream.getVideoTracks().forEach(t=>t.addEventListener('ended',()=>{ if(streams[slot]===stream){ stop(slot); note('The '+(kind==='window'?'shared window':'webcam')+' stopped. Choose it again to bring it back.'); } }));
      show(slot, stream, kind); note('');
      listDevs();
    }catch(e){
      if(epoch[slot]!==version)return;
      const why = e && e.name==='NotAllowedError' ? 'Chrome was not allowed (or you cancelled).' : e && e.name==='NotFoundError' ? 'No webcam found. For the phone, run fitcam webcam first.' : e && e.name==='OverconstrainedError' ? 'That webcam is gone. Pick another.' : 'It could not start' + (e && e.message ? ': ' + e.message : '.');
      if(e && e.name==='OverconstrainedError'){ st.dev=''; save(); }
      note(why);
    }finally{
      if(version===epoch[slot]){pending[slot]=false;updateToggle();}
    }
    draw();
  }
  function note(t){ $('pic-note').textContent = t || 'Chrome asks which window or screen to show each time the page opens. For the phone camera run fitcam webcam and pick "Fitball cam".'; }
  function draw(){
    updateToggle();
    $('pic-cam').value=st.cam; $('pic-box').value=st.box; $('pic-corner').value=st.corner; $('pic-size').value=String(st.size);
    pic.className='st-pic pic-'+st.corner+(streams.box?' live':''); pic.style.setProperty('--pic-w', st.size+'%'); pic.hidden=st.box==='none';
  }
  ['cam','box'].forEach(slot=>{
    sel(slot).onchange=()=>start(slot, sel(slot).value, true);
    // Clicking an empty frame (a window that needs choosing again) starts it.
    frames(slot).forEach(f=>f.addEventListener('click',()=>{ if(!streams[slot] && st[slot]!=='none') start(slot, st[slot], true); }));
  });
  $('pic-corner').onchange=()=>{ st.corner=$('pic-corner').value; save(); draw(); };
  $('pic-size').onchange=()=>{ st.size=+$('pic-size').value; save(); draw(); };
  $('pic-dev').onchange=()=>{ st.dev=$('pic-dev').value; save(); ['cam','box'].forEach(slot=>{ if(st[slot]==='webcam') start(slot,'webcam',true); }); };
  document.addEventListener('fit-stop',event=>{
    const all=event.detail==='all';
    for(const slot of all?['cam','box']:['cam']){
      ++epoch[slot];pending[slot]=false;stop(slot);st[slot]='none';
    }
    save();draw();$('pic-dev-l').hidden=st.box!=='webcam';
    $('pic-note').textContent=all?'Both video sources stopped.':'Camera frame source stopped.';
    if(all)$('studio-status').textContent='Both video sources stopped.';
  });
  // Phone camera buttons: fitcam:// links, opened on this computer by fitcam-link (fitcam wifi webcam / stop).
  // Then Fitball waits for the "Fitball cam" webcam and shows it, by itself.
  const wantedWebcams=()=>['cam','box'].filter(slot=>st[slot]==='webcam');
  async function pickUp(){ for(const slot of wantedWebcams()) if(!streams[slot]) await start(slot,'webcam',false); return wantedWebcams().every(slot=>streams[slot]); }
  let waiting=0;
  function openLink(url){ const a=document.createElement('a'); a.href=url; a.rel='noopener'; document.body.append(a); a.click(); a.remove(); }
  $('pic-phone-on').onclick=async()=>{
    localStorage.setItem('fitball-phonecam','1');
    if(!wantedWebcams().length){ st.cam='webcam'; save(); draw(); }
    openLink('fitcam://start');
    const mine=++waiting, until=Date.now()+40000;
    while(mine===waiting && Date.now()<until){
      note('Starting the phone camera… If Chrome asks, open "Fitball phone camera" (tick Always allow). '+Math.ceil((until-Date.now())/1000)+' s');
      if(await pickUp()){ note('Phone camera on.'); return; }
      await new Promise(r=>setTimeout(r,2500));
    }
    if(mine===waiting) note('No phone camera yet. Check the fitcam window: the phone must be on the same Wi-Fi (or plugged in by USB). Fitball shows it as soon as it starts.');
  };
  $('pic-phone-off').onclick=()=>{ waiting++; openLink('fitcam://stop'); note('Phone camera stopped. Start it again with the button.'); };
  // Whenever a webcam appears (fitcam started here or in a terminal), fill any webcam slot that's waiting.
  if(can && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange',()=>{ if(wantedWebcams().some(slot=>!streams[slot])) setTimeout(pickUp,800); });
  if(!can){ ['pic-cam','pic-box','pic-phone-on'].forEach(id=>$(id).disabled=true); note('This browser cannot show webcams or windows.'); }
  draw();
  // Webcams come back by themselves after a reload; a window needs a click (Chrome's rule).
  if(document.body.dataset.broadcast==='audio')document.dispatchEvent(new CustomEvent('fit-stop',{detail:'all'}));
  if(can) ['cam','box'].forEach(slot=>{ if(st[slot]==='webcam') start(slot,'webcam',false); else if(st[slot]==='window') note('Click the camera frame or picture box to show the window again.'); });
})();
