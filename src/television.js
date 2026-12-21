(()=>{
 if(location.hostname!=='127.0.0.1')return;
 const el=id=>document.getElementById(id),txt=id=>el(id).textContent;
 let owner='',timer;
 async function call(action,data={}){
   const res=await fetch('/display',{method:'POST',headers:{'Content-Type':'application/json'},
     body:JSON.stringify({action,key:owner,...data}),keepalive:action==='leave'});
   if(!res.ok)throw Error(String(res.status));return res.json();
 }
 function snapshot(){
   if(document.body.dataset.view!=='live')return {live:false};
   const event=!el('overlay').hidden,waiting=event&&el('ov-timer').classList.contains('waiting');
   const css=getComputedStyle(document.documentElement),colour=name=>css.getPropertyValue('--'+name).trim();
   return {live:true,home:txt('s-home'),away:txt('s-away'),score:txt('s-h')+' – '+txt('s-a'),
     clock:txt('s-clock'),half:txt('s-half'),block:txt('s-ring-label'),paused:txt('s-go')==='Resume',
     move:txt(event?'ov-do':'s-ring-move'),dose:event?(waiting?'Up next':txt('ov-event')):txt('s-ring-dose'),
     count:event?(el('ov-timer').hidden?'':txt('ov-timer')):txt('s-ring-count'),
     event:event?(waiting?'Next minute':'Match event'):'',
     cue:txt(event?'ov-until':'s-ring-sub').replace(/^sec left$/i,''),reps:txt('s-reps'),burpees:txt('s-burp'),held:txt('s-held'),
     homeColour:colour('home'),awayColour:colour('away'),accent:colour('accent')};
 }
 function reset(message){
   clearTimeout(timer);owner='';el('tv-form').hidden=false;el('tv-linked').hidden=true;
   el('tv-note').textContent=message;
 }
 async function push(){
   const key=owner;
   try{await call('push',{state:snapshot()});if(key===owner)timer=setTimeout(push,300)}
   catch{if(key===owner)reset('TV connection ended. Pair again to reconnect.')}
 }
 el('tv-form').onsubmit=async e=>{
   e.preventDefault();el('tv-pair').disabled=true;
   try{
     const result=await call('pair',{code:el('tv-pin').value.trim()});
     owner=result.key;el('tv-pin').value='';el('tv-form').hidden=true;el('tv-linked').hidden=false;
     el('tv-note').textContent='TV paired. Open Live to display the workout.';push();
   }catch(err){reset(err.message==='409'?'A TV is already connected. Disconnect it first.':'Check the TV code or request a new one.')}
   finally{el('tv-pair').disabled=false}
 };
 function leave(){if(owner)call('leave').catch(()=>{});reset('TV disconnected.')}
 el('tv-end').onclick=leave;window.addEventListener('pagehide',leave);
 call('address').then(data=>{el('tv-settings').hidden=false;el('tv-address').textContent=data.address}).catch(()=>{});
})();
