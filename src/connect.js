(()=>{
 if(location.hostname!=='127.0.0.1')return;
 const $=id=>document.getElementById(id),txt=id=>$(id).textContent;
 $('connect').hidden=false;
 let syncStep='snapshot';
 let key='',timer,code='',approve=false;
 function state(){
   if(document.body.dataset.view!=='live')return {live:false};
   const overlay=!$('overlay').hidden;
   return {live:true,available:phoneFeed.available(),half:txt('s-half'),clock:txt('s-clock'),home:txt('s-home'),away:txt('s-away'),score:txt('s-h')+' – '+txt('s-a'),
     reps:txt('s-reps'),burpees:txt('s-burp'),held:txt('s-held'),
     move:txt(overlay?'ov-do':'s-ring-move'),dose:overlay?txt('ov-timer'):txt('s-ring-dose'),
     go:$('s-go').hidden?'':txt('s-go'),whistle:$('s-ht').hidden?'':txt('s-ht'),
     clean:document.body.classList.contains('clean'),overlay,team:overlay&&!$('ov-team').hidden};
 }
 function act(cmd){
   const s=state();if(!s.live)return;
   const main={'Kick off':'start','Pause':'pause','Resume':'resume','Second half':'second'};
   if(main[s.go]===cmd)return $('s-go').click();
   if(s.whistle&&(s.whistle.includes('Full')?'finish':'break')===cmd)return $('s-ht').click();
   if(cmd==='show'||cmd==='hide')return $(cmd==='hide'?'s-hide':'s-show').click();
   if(cmd==='plus'||cmd==='minus')return document.querySelector('#s-ctrl [data-nudge="'+(cmd==='plus'?10:-10)+'"]').click();
   if(/^[ha][+-]$/.test(cmd))return document.querySelector('[data-goal="'+cmd[0]+'"][data-d="'+(cmd[1]==='+'?1:-1)+'"]').click();
   if(s.team&&(cmd==='home'||cmd==='away'))return $('ov-team-'+cmd[0]).click();
   if(s.overlay&&cmd==='done')return $('ov-done').click();
   if(!s.overlay&&['Pause','Resume'].includes(s.go)){
    const btn=Array.from($('sheet-events').querySelectorAll('button')).find(b=>b.dataset.ev===cmd);
    if(btn)btn.click();
   }
 }
 async function post(action,video){
   const r=await fetch(['snapshot','read','saved'].includes(action)?'/sync':video?.type==='frame'?'/frames':'/connect',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,key,code,video,state:state()}),keepalive:action==='leave'});
   if(!r.ok)throw Error(r.status);return r.json();
 }
 const phoneFeed=makePhoneFeed(video=>post('video',video));
 function close(msg){
   syncStep='snapshot';$('sync-warning').hidden=true;$('pair-confirm').textContent='Approve phone';
   phoneFeed.stop(false);
   clearTimeout(timer);key='';code='';approve=false;
   $('pair-panel').hidden=true;$('pair-create').disabled=false;$('pair-qr').removeAttribute('src');$('pair-link').value='';
   $('pair-status').textContent=msg;
 }
 async function poll(){
   const owner=key;
   try{
     const action=approve?'approve':'poll';approve=false;
     const data=await post(action);if(key!==owner)return;
     code=data.code||'';
     $('pair-invite').hidden=!!code;$('pair-confirm').hidden=!code||data.ready;
     if(data.history){
       $('sync-warning').hidden=false;
       $('pair-confirm').textContent='Approve history sync';
       if(!data.ready)$('pair-status').textContent='Check code '+code+' on Android before sharing history.';
       else {
         $('pair-status').textContent='Syncing saved sessions…';
         const response=await post(syncStep,syncStep==='snapshot'?window.fitballHistory.snapshot():undefined);
         if(owner!==key)return;
         syncStep='read';
         if(response.done){
           const msg='Sync complete · '+response.counts.desktop+' added here · '+response.counts.phone+' added on Android.';
           close(msg);return;
         }
         if(response.rows){window.fitballHistory.merge(response.rows);syncStep='saved'}
       }
       timer=setTimeout(poll,500);return;
     }
     $('pair-status').textContent=data.ready?(data.screen?'Screen sender paired. Open Live, then start sharing on Android.':'Connected. Open Live to use the remote.'):code?(data.screen?'Android screen · ':'Remote · ')+'Approve only if your phone shows '+code+'.':'Scan on your phone within two minutes.';
     phoneFeed.sync(data.video);data.queue.forEach(x=>act(x.cmd));timer=setTimeout(poll,350);
   }catch{if(key===owner){post('leave').catch(()=>{});close('Connection or storage error. Check both devices and pair again.')}}
 }
 $('pair-create').onclick=async()=>{
   $('pair-create').disabled=true;
   try{
     const d=await post('create');key=d.key;
     $('pair-qr').src='data:image/svg+xml,'+encodeURIComponent(d.qr);$('pair-link').value=d.url;
     $('pair-hint').textContent=d.url.startsWith('https:')?'HTTPS · For history sync or screen sharing, copy the invitation into Android Settings before pairing.':'HTTP · unencrypted controls only. See CAMERA.md to enable video.';
     $('pair-panel').hidden=false;poll();
   }catch(e){close(e.message==='409'?'Another tab is paired. Disconnect there first.':'Start the Fitball Connect server to pair.')}
 };
 $('pair-confirm').onclick=()=>{approve=true};
 function leave(){phoneFeed.stop(false);if(key)post('leave').catch(()=>{});close('Disconnected.')}
 $('pair-end').onclick=leave;window.addEventListener('pagehide',leave);
})();
