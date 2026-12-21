// Executed only in the bundled companion page. Remote peers supply media, never HTML.
(() => {
 const panel=document.createElement('section');
 panel.innerHTML=`<h2>Unreal · Peninsula</h2>
 <p>Connect on trusted Wi-Fi. Your PC receives the selected route geometry and ride position.</p>
 <div style="display:flex;gap:8px"><input id="pcHost" style="width:55%" placeholder="PC address" aria-label="PC address" inputmode="decimal">
 <input id="pcPin" style="width:42%" placeholder="8-digit code" aria-label="Pairing code" inputmode="numeric" maxlength="8"></div>
 <p id="pcStatus" role="status">Standalone · enter the details on your PC</p>
 <button id="pcConnect" class="cta">Connect to PC</button>`;
 $('preview').after(panel);
 const badge=document.createElement('div');
 badge.style.cssText='padding:10px 14px;background:#103b35;color:#f3f4eb;font-size:13px;font-weight:700';
 badge.hidden=true;
 panel.querySelector('#pcPin').type='password';
 panel.style.alignSelf='start';
 const jump=document.createElement('button');
 jump.textContent="Explore Chapman’s Peak";
 jump.style.cssText='width:100%;margin-top:10px';
 jump.hidden=true;
 jump.onclick=()=>{
   stopScout();scout.pos=Math.max(0,Math.min(route.len,(80-(route.startKm||0))*1000));
   scout.mode='air';scout.radius=630;scout.yaw=0;scoutDraw();
   $('world').scrollIntoView({block:'center',behavior:'smooth'});
 };
 $('scout').append(jump);
 const video=document.createElement('video');
 video.autoplay=video.muted=video.playsInline=true;
 video.id='pcVideo';video.hidden=true;
 video.style.cssText='width:100%;aspect-ratio:16/9;object-fit:cover;vertical-align:top';
 $('world').prepend(video);video.after(badge);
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
   badge.hidden=jump.hidden=true;
   video.srcObject=null;video.hidden=true;frame=ack=0;profile=null;
   $('pcConnect').textContent='Connect to PC';status(reason);
   if(!inRide&&!view)showScene(route,scout.pos,0);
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
   const preview=socket&&!view&&!inRide&&fresh()&&a===route;
   video.hidden=!(active||preview);
   badge.hidden=!preview;
   if(video.hidden){profile=null;jump.hidden=true;return false;}
   if(profile!==a){
     profile=a;
     const h=a.heights,n=Math.min(15000,h.length);
     const sample=(data,i)=>data[Math.round(i*(data.length-1)/(n-1))];
     const z=Array.from({length:n},(_,i)=>+sample(h,i).toFixed(2));
     const mapped=a.coords?.length>1;
     const region=mapped&&Atlas.regions.find(r=>r.name==='Cape Peninsula'&&a.coords.every(p=>r.contains(p)));
     let xy;
     if(mapped){
       const [lat,lon]=a.coords[0];
       const scale=111320*Math.cos(lat*Math.PI/180);
       xy=[];
       for(let i=0;i<n;i++){
         const p=sample(a.coords,i);
         const [x,y]=region?region.project(p):[(p[1]-lon)*scale,(lat-p[0])*111120];
         xy.push(+x.toFixed(2),+y.toFixed(2));
       }
     }
     jump.hidden=!(a.cape&&!a.reverse&&(a.startKm||0)<=80&&(a.startKm||0)+a.len/1000>80);
     badge.textContent='UNREAL  /  '+(region?'Cape Peninsula · GPX + terrain':mapped?'GPX · generated landscape':'Generated coast');
     socket.send(JSON.stringify({type:'profile',len:a.len,z,xy,cape:!!region}));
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
   const s=socket=new WebSocket('ws://'+host+':8999');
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
   if(socket.readyState===1){
     const preview=!inRide&&!view&&scout.course===route;
     if(preview&&fresh()&&(video.hidden||profile!==route))window.passScene(route);
     const cam=preview?(scout.mode==='air'?3:0):active?({eyes:0,chase:1,high:2}[config.camera]??0):0;
     socket.send(JSON.stringify({type:'motion',seq:++seq,d:active?dist:preview?scout.pos:0,
       v:active&&running?velocity:preview&&scout.playing?(cam===3?72:Math.min(14,route.len/20)):0,cam,radius:scout.radius,yaw:scout.yaw}));
   }
   if(fresh()){
     if(!deadline)return;
     $('pcPin').value='';
     status('PC connected · '+video.videoWidth+' × '+video.videoHeight+' · ready to ride');
     deadline=0;
   }else if(performance.now()>deadline)drop('Stream timed out');
 },100);
})();
