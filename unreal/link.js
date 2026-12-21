// Executed only in the bundled companion page. Remote peers supply media, never HTML.
(() => {
 const panel=document.createElement('section');
 panel.id='pcPanel';
 panel.innerHTML=`<div><h2>Switchback Pass</h2>
 <p id="pcStatus" role="status">Enter the address and code shown on your PC.</p>
 <p id="pcStats" hidden></p></div>
 <div class="pcOptions" id="pcLogin">
 <label>PC address<input id="pcHost" placeholder="192.168.1.2" autocomplete="off" inputmode="decimal"></label>
 <label>Pairing code<input id="pcPin" placeholder="8 digits" type="password" autocomplete="off" inputmode="numeric" maxlength="8"></label></div>
 <div class="pcOptions" id="pcScene" hidden>
 <label>Light<select id="pcSun"><option value="0">Daylight</option><option value="1">Golden hour</option><option value="2">Dusk</option></select></label>
 <label>Weather<select id="pcWeather"><option value="0">Clear</option><option value="1">Mist</option><option value="2">Rain</option></select></label></div>
 <button id="pcConnect">Connect to PC</button>
 <p id="pcHelp">Use trusted Wi-Fi. The PC receives your preview and ride data, including route, position and cadence.</p>`;
 $('plan').prepend(panel);
 const badge=document.createElement('div');
 badge.id='pcBadge';
 badge.hidden=true;
 for(const id of ['pcSun','pcWeather']){
   const control=$(id);
   control.value=/^[012]$/.test(localStorage[id])?localStorage[id]:'0';
   control.onchange=()=>{localStorage[id]=control.value};
 }
 for(const input of [$('pcHost'),$('pcPin')]){
   input.onkeydown=e=>{if(e.key==='Enter'){
     e.preventDefault();e.stopPropagation();
     if(input===$('pcHost'))$('pcPin').focus();else $('pcConnect').click();
   }};
 }
 const jump=document.createElement('button');
 jump.textContent="Explore Chapman’s Peak";
 jump.id='pcJump';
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
 $('world').prepend(video);video.after(badge);
 const warning=document.createElement('div');
 warning.id='pcAlert';
 const hud=document.createElement('div');
 hud.id='pcHud';hud.hidden=true;
 $('pause').before(warning);$('pause').after(hud);
 warning.setAttribute('role','alert');
 const sent=new Float64Array(16);
 let lastSeq=0,metricsStart=0,frames=0,latency=0;
 function state(mode){
   panel.dataset.state=mode;
   $('pcConnect').textContent=mode==='live'?'Disconnect':mode==='pair'?'Cancel':'Connect to PC';
   $('pcLogin').hidden=$('pcHelp').hidden=mode==='live';
   $('pcHost').disabled=$('pcPin').disabled=mode==='pair';
   $('pcScene').hidden=$('pcStats').hidden=mode!=='live';
   if(mode==='live'){
     metricsStart=performance.now();frames=0;
     hud.textContent=$('pcStats').textContent='Measuring stream…';
   }else hud.hidden=true;
 }
 function measure(now){
   if(now-metricsStart<1000)return;
   const rate=Math.round(1000*frames/(now-metricsStart));
   hud.textContent=$('pcStats').textContent=rate+' fps  ·  '+Math.round(latency)+' ms round trip';
   frames=0;metricsStart=now;
 }
 const status=t=>$('pcStatus').textContent=t;
 let socket,peer,frame=0,seq=0,active=false,profile,deadline=0,ack=0;
 $('pcHost').value=localStorage.passHost||'';
 function drop(reason){
   if(!socket)return;
   const s=socket;socket=null;
   const interrupted=active&&inRide;
   if(interrupted)pauseRide();
   s.close();peer.close();
   badge.hidden=jump.hidden=true;
   video.srcObject=null;video.hidden=true;frame=ack=0;profile=null;
   state('off');status(reason);
   if(!inRide&&!view)showScene(route,scout.pos,0);
   if(interrupted){
     active=false;showScene(testRoute||route,dist,0);
     warning.textContent='PC link lost · paused. Resume for standalone riding.';
     warning.hidden=false;
   }
   active=false;
 }
 window.passLost=()=>drop('Stream interrupted · reconnect to continue on PC.');
 const fresh=()=>socket?.readyState===1 && frame && ack && performance.now()-frame<1800 && performance.now()-ack<1800;
 window.passReady=()=>!!view||!socket||!!fresh();
 window.passScene=(a)=>{
   if(!inRide||running)warning.hidden=true;
   active=!!(socket&&inRide&&!view);
   hud.hidden=!active;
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
     if(socket.readyState!==1){drop('PC offline');return false}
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
   lastSeq=seq;latency=0;frames=0;
   let pc,s;
   try{
     pc=peer=new RTCPeerConnection({iceServers:[]});
     s=socket=new WebSocket('ws://'+host+':8999');
   }catch{
     pc?.close();return status('PC streaming unavailable · check your network permissions.');
   }
   deadline=performance.now()+20000;
   state('pair');status('Waiting for the PC…');
   const send=m=>{if(s.readyState===1)s.send(JSON.stringify(m))};
   s.onopen=()=>{if(s===socket){send({code});status('Waiting for Unreal video…')}};
   pc.onconnectionstatechange=()=>{
     if(s===socket&&pc.connectionState==='failed')drop('Video link failed · check your private network.');
   };
   s.onclose=e=>{if(socket===s)drop(({
     4001:'Incorrect code · check the host window.',
     4002:'PC busy or starting · close any other viewer and retry.',
     4003:'Cannot load this route · try another route.'
   })[e.code]||'PC offline · check the address, host and Wi-Fi.')};
   pc.onicecandidate=e=>{if(e.candidate)send({type:'iceCandidate',candidate:e.candidate})};
   pc.ontrack=e=>{
     if(e.track.kind!=='video'||s!==socket)return;
     video.srcObject=new MediaStream([e.track]);
     video.play().catch(()=>{if(s===socket)drop('Video unavailable')});
     const seen=()=>{
       if(s!==socket)return;
       frames++;frame=performance.now();video.requestVideoFrameCallback(seen);
     };
     video.requestVideoFrameCallback(seen);
   };
   const pending=[];
   s.onmessage=async e=>{
    if(s!==socket)return;
    try{
     const m=JSON.parse(e.data);
     if(m.type==='ack'&&Number.isSafeInteger(m.seq)&&m.seq>lastSeq&&m.seq<=seq&&seq-m.seq<12){
       const now=performance.now(),rtt=now-sent[m.seq%16];
       if(rtt<1200){
         latency=latency?latency*.75+rtt*.25:rtt;
         lastSeq=m.seq;ack=now;
       }
     }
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
 // The host issues a single-use code valid only from its own address.
 const direct=/^#pass=([0-9.]+)-(\d{8})$/.exec(location.hash);
 if(!window.Bike&&direct){
   try{history.replaceState(null,'',location.href.split('#')[0])}catch{}
   tab(0);
   $('pcHost').value=direct[1];$('pcPin').value=direct[2];
   $('pcConnect').click();
 }
 // Fixed roster slots prevent a passing rider from inheriting another bike's motion.
 function fieldMotion(){
   if(!active)return {rpm:0,field:[]};
   const scene=sceneState();
   const field=[];
   const cadence=x=>running&&Number.isFinite(x)?Math.min(220,Math.max(0,x)):0;
   const place=(index,d,lane,rpm)=>{
     if(!Number.isFinite(d)||d<0||d>route.len||Math.abs(d-dist)>150)return;
     while(field.length<index)field.push([2000000,0,0]);
     field[index]=[d,lane,cadence(rpm)];
   };
   for(const p of scene.peers)place(p.id,p.d,p.lane,p.rpm);
   if(scene.partner)place(8,dist+scene.gap,-.53,scene.paceRPM);
   if(scene.ghost)place(9,scene.ghost.d,-2.8,scene.ghost.rpm);
   return {rpm:cadence(scene.rpm),kit:scene.kit,field};
 }
 setInterval(()=>{
   if(!socket)return;
   if(!inRide)active=false;
   if(socket.readyState===1){
     const preview=!inRide&&!view&&scout.course===route;
     if(preview&&fresh()&&(video.hidden||profile!==route))window.passScene(route);
     const cam=preview?(scout.mode==='air'?3:0):active?({eyes:0,chase:1,high:2}[config.camera]??0):0;
     if(socket.bufferedAmount>800000)return drop('Network congested · reconnect on stronger Wi-Fi.');
     sent[++seq%16]=performance.now();
     socket.send(JSON.stringify({type:'motion',seq,...fieldMotion(),sun:+$('pcSun').value,weather:+$('pcWeather').value,d:active?dist:preview?scout.pos:0,
       v:active&&running?velocity:preview&&scout.playing?(cam===3?72:Math.min(14,route.len/20)):0,cam,radius:scout.radius,yaw:scout.yaw}));
   }
   if(fresh()){
     if(!deadline)return measure(performance.now());
     state('live');
     $('pcPin').value='';
     status('PC connected · '+video.videoWidth+' × '+video.videoHeight+' · ready to ride');
     deadline=0;
   }else if(performance.now()>deadline)drop('Stream timed out · check that the host is running and both devices share Wi-Fi.');
 },100);
})();
