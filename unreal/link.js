// Executed only in the bundled companion page. Remote peers supply media, never HTML.
(() => {
 const panel=document.createElement('section');
 panel.innerHTML=`<h2>Unreal · PC link</h2>
 <div style="display:flex;gap:8px"><input id="pcHost" style="width:55%" placeholder="PC address" aria-label="PC address" inputmode="decimal">
 <input id="pcPin" style="width:42%" placeholder="8-digit code" aria-label="Pairing code" inputmode="numeric" maxlength="8"></div>
 <p id="pcStatus" role="status">Standalone · enter the details on your PC</p>
 <button id="pcConnect" class="cta">Connect to PC</button>`;
 $('start').parentNode.after(panel);
 const video=document.createElement('video');
 video.autoplay=video.muted=video.playsInline=true;
 video.id='pcVideo';video.hidden=true;
 video.style.cssText='width:100%;aspect-ratio:16/9;object-fit:cover;vertical-align:top';
 $('world').prepend(video);
 const warning=document.createElement('div');
 warning.style.cssText='background:#ffd394;color:#103b35;padding:10px;font-weight:700';
 warning.hidden=true;
 $('pause').parentNode.before(warning);
 warning.setAttribute('role','alert');
 const status=t=>$('pcStatus').textContent=t;
 let socket,peer,frame=0,seq=0,active=false,profile,deadline=0,ack=0;
 $('pcHost').value=localStorage.passHost||'';
 function drop(reason){
   if(!socket)return;
   const s=socket;socket=null;s.close();peer.close();
   video.srcObject=null;video.hidden=true;frame=ack=0;profile=null;
   $('pcConnect').textContent='Connect to PC';status(reason);
   if(active&&inRide){
     pauseRide();active=false;showScene(testRoute||route,dist,0);
     warning.textContent='PC link lost · paused. Resume for standalone riding.';
     warning.hidden=false;
   }
   active=false;
 }
 const fresh=()=>frame && performance.now()-frame<1800 && performance.now()-ack<1800;
 window.passReady=()=>!socket||!!fresh();
 window.passScene=(a)=>{
   if(!inRide||running)warning.hidden=true;
   active=!!(socket&&inRide&&!view);
   video.hidden=!active;
   if(!active){profile=null;return false;}
   if(profile!==a){
     profile=a;
     const h=a.heights,n=Math.min(5500,h.length);
     const z=Array.from({length:n},(_,i)=>+h[Math.round(i*(h.length-1)/(n-1))].toFixed(2));
     socket.send(JSON.stringify({type:'profile',len:a.len,z}));
   }
   $('video').hidden=$('road').hidden=$('gl').hidden=true;
   return true;
 };
 $('pcConnect').onclick=()=>{
   if(socket)return drop('Standalone');
   const host=$('pcHost').value.trim(),code=$('pcPin').value.trim();
   if(!/^(127\.0\.0\.1|(?:10\.\d+|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d+\.\d+)$/.test(host)||host.split('.').some(x=>+x>255||String(+x)!==x)||!/^\d{8}$/.test(code))return status('Enter a private IPv4 address and 8-digit code.');
   localStorage.passHost=host;
   if(!window.RTCPeerConnection || !video.requestVideoFrameCallback)return status('Update Android System WebView for PC streaming.');
   const pc=peer=new RTCPeerConnection({iceServers:[]});
   const s=socket=new WebSocket('ws://'+host+':8899');
   deadline=performance.now()+20000;
   $('pcConnect').textContent='Disconnect';status('Connecting…');
   const send=m=>{if(s.readyState===1)s.send(JSON.stringify(m))};
   s.onopen=()=>send({code});
   s.onclose=e=>{if(socket===s)drop(e.reason||'PC offline · check address and network')};
   pc.onicecandidate=e=>{if(e.candidate)send({type:'iceCandidate',candidate:e.candidate})};
   pc.ontrack=e=>{
     if(e.track.kind!=='video'||s!==socket)return;
     video.srcObject=new MediaStream([e.track]);
     video.play().catch(()=>{if(s===socket)drop('Video unavailable')});
     const seen=()=>{
       if(s!==socket)return;
       frame=performance.now();video.requestVideoFrameCallback(seen);
     };
     video.requestVideoFrameCallback(seen);
   };
   const pending=[];
   s.onmessage=async e=>{
    if(s!==socket)return;
    try{
     const m=JSON.parse(e.data);
     if(m.type==='ack'&&m.seq<=seq&&seq-m.seq<12)ack=performance.now();
     if(m.type==='offer'){
       await pc.setRemoteDescription({type:'offer',sdp:m.sdp});
       for(const c of pending.splice(0))await pc.addIceCandidate(c);
       await pc.setLocalDescription(await pc.createAnswer());
       send({type:'answer',sdp:pc.localDescription.sdp});
     }
     if(m.type==='iceCandidate'){
       if(!pc.remoteDescription)pending.push(m.candidate);
       else await pc.addIceCandidate(m.candidate);
     }
    }catch(err){console.warn(err);if(s===socket)drop('Could not negotiate stream')}
   };
 };
 setInterval(()=>{
   if(!socket)return;
   if(!inRide)active=false;
   if(socket.readyState===1)socket.send(JSON.stringify({type:'motion',seq:++seq,d:active?dist:0,v:active&&running?velocity:0}));
   if(fresh()){
     status('PC connected · '+video.videoWidth+' × '+video.videoHeight+' · ready to ride');
     deadline=0;
   }else if(performance.now()>deadline)drop('Stream timed out');
 },100);
})();
