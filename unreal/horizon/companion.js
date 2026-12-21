// The preview loads a section, but never arms a trainer or starts a ride.
(() => {
 const cape=book.find(a=>a.cape&&a.len>=81000&&!a.reverse);
 if(cape){
  let selected=null,standalone=false,waiting=false;
  const message=document.createElement('p'),local=document.createElement('button');
  message.id='hRenderer';message.setAttribute('role','status');
  local.id='hLocal';local.textContent='Use standalone graphics instead';
  $('start').before(message);$('start').after(local);
  const live=()=>$('pcPanel').dataset.state==='live'&&passReady()&&!$('pcVideo').hidden;
  const needsPC=()=>selected===route&&!view&&!standalone&&!live();
  const showPanel=()=>$('pcPanel').scrollIntoView({block:'center'});
  function render(){
   const ready=live(),pairing=$('pcPanel').dataset.state==='pair';
   if(waiting&&selected===route&&!view&&ready){
    waiting=false;
    $('launch').scrollIntoView({behavior:'smooth',block:'center'});
   }
   const text=view?'':ready?'Unreal · Live PC video':pairing?'Connecting to Unreal…':
    needsPC()?'Unreal needs a PC connection. Enter the address and code from Host.':'Standalone graphics · No Unreal stream';
   if(message.textContent!==text)message.textContent=text;
   message.hidden=!!view;
   message.dataset.live=String(ready);
   local.hidden=!needsPC()||pairing;
   const label=needsPC()?(pairing?'Waiting for Unreal…':'Connect to PC for Unreal ↑'):
    connected?(free()?'Start terrain ride →':'Start ERG ride →'):
    ready?'Start Unreal demo →':view?'Start demo →':'Start standalone demo →';
   if($('start').textContent!==label)$('start').textContent=label;
  }
  local.onclick=()=>{standalone=true;waiting=false;render()};
  window.horizonStartAllowed=()=>{
   if(!needsPC()||testRoute)return true;
   render();showPanel();return false;
  };
  setInterval(()=>{if(!inRide&&!$('plan').hidden)render()},200);
  const box=document.createElement('section');
  box.id='horizon';
  box.innerHTML=`<div><small>HORIZON &nbsp; / &nbsp; KM 80–81</small><h2>Chapman’s Peak</h2><p>1 km · Coastal climb · Eight virtual rivals</p></div>
  <button id="hSelect">Load showcase</button>`;
  $('pcPanel').after(box);
  $('hSelect').onclick=()=>{
   if(inRide)return;
   if(view)tab(0);
   setRoute(cape,cape.key);
   $('begin').value='80';$('end').value='81';cut();
   config.camera='chase';$('camera').value='chase';
   config.opposition='club';$('opposition').value='club';
   $('raceHint').hidden=false;
   $('pcSun').value='1';$('pcWeather').value='0';
   selected=route;standalone=false;waiting=!live();
   $('hSelect').textContent='Reload showcase';
   render();
   if(live())$('launch').scrollIntoView({behavior:'smooth',block:'center'});
   else{
    if($('pcPanel').dataset.state!=='pair')$('pcStatus').textContent='Showcase loaded. Enter the PC address and 8-digit code from Host, then connect for Unreal graphics.';
    showPanel();
   }
  };
 }
 // The selected light and weather are the start of each optional cycle.
 // Use session time so pausing the ride freezes the atmosphere as well.
 for(const [id,label,periods] of [['hDay','Light cycle',[3,30,120]],['hSky','Weather cycle',[2,10,45]]]){
   const row=document.createElement('label'),control=document.createElement('select');
   row.textContent=label;
   control.id=id;
   control.add(new Option('Fixed','0'));
   for(const minutes of periods)control.add(new Option(minutes+' min',minutes));
   if(periods.includes(+localStorage[id]))control.value=localStorage[id];
   control.onchange=()=>{localStorage[id]=control.value};
   row.append(control);
   $('pcScene').append(row);
 }
 function track(key,period){
   let start=0,previous=-1,from=0,last,level;
   return seconds=>{
     const seed=+$(key).value,minutes=+$(period).value;
     const configKey=seed+'-'+minutes;
     if(seconds<=0||seconds<previous||last===undefined){
       start=0;from=seed;
     }else if(previous>=0&&last!==configKey){
       start=seconds;from=level;
     }
     previous=seconds;last=configKey;
     const t=Math.max(0,seconds-start);
     const target=minutes?1-Math.cos(Math.acos(1-seed)+2*Math.PI*t/(60*minutes)):seed;
     const f=Math.min(1,t/6);
     level=from+(target-from)*f*f*(3-2*f);
     return level;
   };

 }
 const daylight=track('pcSun','hDay'),weather=track('pcWeather','hSky');
 window.horizonClock=()=>{
   const t=inRide?Math.max(0,elapsed):0;
   return {sun:daylight(t),weather:weather(t)};
 };

 // The companion synthesises the sound locally, on the same audio clock as
 // the workout tones. No microphone, remote audio stream or sample downloads.
 let sound;
 function soundscape(ctx){
   const noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);
   const samples=noise.getChannelData(0);
   for(let j=0;j<samples.length;j++)samples[j]=Math.random()*2-1;
   const wind=ctx.createGain();
   if(windLevel){
     windLevel.disconnect();
     windLevel.connect(wind).connect(ctx.destination);
   }
   const voices=[];
   function voice(pan,offset,buffer=noise){
     const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
     const spread=ctx.createStereoPanner();
     spread.pan.value=pan;
     src.buffer=buffer;src.loop=true;
     filter.type='bandpass';filter.Q.value=.8;
     gain.gain.value=0;
     src.connect(filter).connect(gain).connect(spread).connect(ctx.destination);
     src.start(0,offset);
     voices.push(gain);
     return (level,hz,rate=1)=>{
       gain.gain.setTargetAtTime(level,ctx.currentTime,.055);
       filter.frequency.setTargetAtTime(hz,ctx.currentTime,.11);
       src.playbackRate.setTargetAtTime(rate,ctx.currentTime,.075);
     };
   }
   // Each tooth excites a short metallic resonance. Resampling a loop of
   // individual strikes keeps the clicks sample-accurate between BLE updates.
   function mechanism(count,frequency,decay){
     const b=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),data=b.getChannelData(0);
     for(let k=0;k<count;k++){
       const start=Math.round(k*ctx.sampleRate/count);
       const strength=.78+.15*Math.cos(k*4*Math.PI/count)+.07*Math.random();
       for(let j=start;j<Math.min(data.length,start+ctx.sampleRate*.012);j++){
         const t=(j-start)/ctx.sampleRate;
         data[j]+=strength*Math.exp(-t*decay)*(.44*Math.sin(2*Math.PI*frequency*t)+.53*samples[j]);
       }
     }
     return b;
   }
   const hub=voice(.17,0,mechanism(90,1380,720));
   const chain=voice(.24,0,mechanism(50,950,550));
   const tyres=voice(0,.4),wash=voice(-.56,1),rain=voice(.3,2.4);
   const group=[voice(-.76,.71),voice(.76,3.2)];
   let muted=true;
   return on=>{
     if(!on){
       if(muted)return;
       muted=true;
       for(const gain of voices)gain.gain.setTargetAtTime(0,ctx.currentTime,.018);
       wind.gain.setTargetAtTime(1,ctx.currentTime,.1);
       return;
     }
     muted=false;
     const v=clamp(velocity||0,0,25),rpm=clamp(rpmNow()||0,0,210);
     const wet=Math.max(0,window.horizonClock().weather-1);
     const beat=Math.sin(ctx.currentTime*.94)+.65*Math.sin(ctx.currentTime*1.35);
     const metres=(route.startKm||0)*1000+dist;
     const coast=route.cape&&metres>74800&&metres<87000;
     wind.gain.setTargetAtTime(clamp(1-1.38*drafting,.39,1),ctx.currentTime,.22);
     tyres(Math.min(.12,v*.009)*(1+.4*wet),118+v*23+wet*370);
     wash(coast ? .057+.022*beat:0,432+66*beat);
     rain(.043*wet,2900+beat*320);
     // 18 engagement points on a wheel of roughly 2.1 m circumference.
     hub(rpm<4?Math.min(.072,.016*v):0,1700+v*67,Math.max(.2,v/10.5));
     chain(Math.min(1,rpm/38)*(.019+.00006*clamp(power,0,440)),700+rpm*8,Math.max(.3,rpm/60));
     const scene=sceneState(),volume=[0,0],speed=[0,0];
     function nearby(lane,gap,bikeSpeed){
       const side=lane<-1.58?0:1;
       const amplitude=Math.min(1,bikeSpeed/8)/(1+.09*gap*gap);
       volume[side]+=amplitude;
       speed[side]+=amplitude*bikeSpeed;
     }
     for(const p of scene.peers)nearby(p.lane,p.d-dist,p.speed);
     if(scene.partner)nearby(-.53,scene.gap,scene.paceRPM/11);
     group.forEach((play,i)=>play(.039*Math.min(1.4,volume[i]),380+49*speed[i]/Math.max(.01,volume[i])));
   };
 }
 function mix(){
   if(!audioCtx)return;
   const on=running&&inRide&&!document.hidden&&config.sound&&!$('pcVideo').hidden;
   if(on&&!sound)sound=soundscape(audioCtx);
   if(sound)sound(on);
 }
 setInterval(mix,120);
 document.addEventListener('visibilitychange',mix);
})();
