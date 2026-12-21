// The preview loads a section, but never arms a trainer or starts a ride.
(() => {
 const cape=book.find(a=>a.cape&&a.len>=81000&&!a.reverse);
 if(cape){
  const box=document.createElement('section');
  box.id='horizon';
  box.innerHTML=`<div><small>HORIZON &nbsp; / &nbsp; KM 80–81</small><h2>Chapman’s Peak</h2><p>1 km · Coastal climb · Eight virtual rivals</p></div>
  <button id="hSelect">Load showcase</button>`;
  $('pcPanel').after(box);
  $('hSelect').onclick=()=>{
   if(inRide)return;
   setRoute(cape,cape.key);
   $('begin').value='80';$('end').value='81';cut();
   config.camera='chase';$('camera').value='chase';
   config.opposition='club';$('opposition').value='club';
   $('raceHint').hidden=false;
   $('pcSun').value='1';$('pcWeather').value='0';
   $('hSelect').textContent='Reload 1 km';
   $('launch').scrollIntoView({behavior:'smooth',block:'center'});
  };
 }
 // Optional locally synthesised ambience. Use the existing gesture-unlocked audio context.
 let channels;
 function soundscape(){
  const ctx=audioCtx;
  const noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);
  const samples=noise.getChannelData(0);
  for(let j=0;j<samples.length;j++)samples[j]=Math.random()*2-1;
  function layer(cutoff,pan,offset){
   const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
   const spread=ctx.createStereoPanner();
   spread.pan.value=pan;
   src.buffer=noise;src.loop=true;
   filter.type='bandpass';filter.frequency.value=cutoff;filter.Q.value=.8;
   gain.gain.value=0;
   src.connect(filter).connect(gain).connect(spread).connect(ctx.destination);
   src.start(0,offset);
   return (level,freq)=>{
    gain.gain.setTargetAtTime(level,ctx.currentTime,.08);
    filter.frequency.setTargetAtTime(freq,ctx.currentTime,.13);
   };
  }
  return [layer(120,0,.4),layer(820,-.54,1),layer(2700,.33,2.4),layer(330,.17,3)];
 }
 setInterval(()=>{
   if(!audioCtx)return;
   const on=running&&inRide&&!document.hidden&&config.sound&&!$('pcVideo').hidden;
   if(!on&&!channels)return;
   if(!channels)channels=soundscape();
   const [tyres,wash,drizzle,group]=channels;
   const v=Math.min(25,velocity||0),metres=(route.startKm||0)*1000+dist;
   const capeCoast=route.cape&&metres>74800&&metres<87000;
   const beat=Math.sin(audioCtx.currentTime*.94)+.65*Math.sin(audioCtx.currentTime*1.35);
   tyres(on?Math.min(.115,v*.009):0,118+v*23);
   wash(on&&capeCoast ? .057+.022*beat:0,432+66*beat);
   drizzle(on&&$('pcWeather').value==='2' ? .033:0,2900+beat*320);
   group(on&&raceState?Math.min(.028,v*.004):0,365+v*28);
 },150);
})();
