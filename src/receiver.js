function makePhoneFeed(signal){
 const el=id=>document.getElementById(id);
 let session=null,blocked='',lastPoll=0;
 const available=()=>el('pic-cam').value==='none'&&document.body.dataset.broadcast!=='audio';
 function stop(notify=true){
   const old=session;if(!old)return;
   session=null;blocked=old.id;old.pc?.close();
   for(const v of document.querySelectorAll('.phone-feed')){
     const slot=v.parentElement;v.srcObject=null;v.remove();
     if(!slot.querySelector('video'))slot.classList.remove('live');
   }
   el('phone-stop').hidden=true;el('screen-expand').hidden=true;
   if(notify)signal({id:old.id,type:'stop'}).catch(()=>{});
 }
 async function receiveFrames(id,screen=false){
   el('screen-expand').hidden=!screen||!document.fullscreenEnabled;
   el('phone-stop').textContent=screen?'Stop screen share':'Stop phone camera';
   const active=session={id,relay:true};el('phone-stop').hidden=false;
   const images=['cam-box','s-cam'].map(name=>{
     const slot=el(name),img=document.createElement('img');
     img.className='slot-video phone-feed contain';img.alt=screen?'Android screen':'Phone camera';
     slot.prepend(img);slot.classList.add('live');return img;
   });
   let last=Date.now();
   try{
     while(session===active){
       const {frame}=await signal({id,type:'frame'});
       if(session!==active)return;
       if(frame){last=Date.now();for(const image of images)image.src=frame}
       else if(Date.now()-last>5000){stop();return}
       await new Promise(r=>setTimeout(r,115));
     }
   }catch{if(session===active)stop()}
 }
 async function accept(video){
   el('phone-stop').textContent='Stop phone camera';
   const pc=new RTCPeerConnection({iceServers:[]});
   const active=session={pc,id:video.id};el('phone-stop').hidden=false;
   pc.ontrack=e=>{
     if(active!==session||e.track.kind!=='video')return;
     for(const slot of [el('cam-box'),el('s-cam')]){
       const v=document.createElement('video');
       v.className='slot-video phone-feed contain';v.muted=true;v.autoplay=true;v.playsInline=true;
       v.srcObject=new MediaStream([e.track]);slot.prepend(v);slot.classList.add('live');
       v.play().catch(()=>{if(session===active)stop()});
     }
     e.track.onended=()=>{if(active===session)stop()};
   };
   await pc.setRemoteDescription({type:'offer',sdp:video.offer});
   await pc.setLocalDescription(await pc.createAnswer());
   await new Promise(resolve=>{
     const done=()=>{clearTimeout(timer);pc.onicegatheringstatechange=null;resolve()};
     const timer=setTimeout(done,4000);
     pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete')done()};
     pc.onicegatheringstatechange();
   });
   if(session===active)await signal({id:video.id,type:'answer',sdp:pc.localDescription.sdp});
 }
 function sync(video){
   lastPoll=Date.now();
   if(!video||document.body.dataset.view!=='live'){stop(false);return}
   if(session?.id===video.id){
     if(video.relay&&!session.relay){stop(false);receiveFrames(video.id,video.screen)}
     return;
   }
   stop(false);
   if((!video.offer&&!video.relay)||video.id===blocked)return;
   if(!available()){signal({type:'stop',id:video.id}).catch(()=>{});return}
   if(!el('cam-on').checked)el('cam-on').click();
   if(video.relay){receiveFrames(video.id,video.screen);return}
   accept(video).catch(()=>{if(session?.id===video.id)stop()});
 }
 el('screen-expand').onclick=()=>{
   const image=Array.from(document.querySelectorAll('img.phone-feed')).find(img=>img.getBoundingClientRect().width>0);
   if(image&&image.requestFullscreen)image.requestFullscreen().catch(()=>{el('studio-status').textContent='Use the Creator layout to display your phone.'});
 };
 el('phone-stop').onclick=()=>stop();
 document.addEventListener('fit-stop',()=>stop());
 el('pic-cam').addEventListener('change',()=>stop(),true);
 el('webcam-toggle').addEventListener('click',e=>{if(session){e.stopImmediatePropagation();stop()}},true);
 window.addEventListener('hashchange',()=>{if(location.hash!=='#live')stop()});
 setInterval(()=>{if(session&&Date.now()-lastPoll>6000)stop()},1000);
 return {stop,sync,available};
}
