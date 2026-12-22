// Local coordinate I mirrors Spectators.inl. No precomputed map and no timers.
// Return values are unitless envelopes, independent of browser audio state.
function crowdAt(distance,length,side,speed){
 const level={applause:0,cheer:0,bell:0,pitch:1};
 if(!(length>240&&distance>=0&&distance<=length))return level;
 let bias=0;
 const edge=2*Math.floor(distance/2);
 for(let i=edge-48;i<=edge+48;i+=2){
  const left=Math.floor(length)-i;
  if(i<=0||left<=5||i===78||i===76||i%48===0||i%20===0)continue;
  const zone=(i+side*19+416)%208;
  const festival=(i>=34&&i<114)||(left<88&&left>6);
  if(!festival&&zone>=14&&!(i%5000>=4956&&i%5000<=4990))continue;
  const x=i+1-distance;
  const taper=Math.max(0,1-(x/48)**2)**2;
  const near=taper/(1+(x/6)**2);
  level.applause+=near;
  level.cheer+=taper/(1+(x/19)**2);
  bias+=near*x/Math.hypot(5,x);
  // A bell at just a few supporters rather than an unbroken metallic loop.
  if((i/2+side*11)%29===0)level.bell=Math.max(level.bell,taper/(1+(x/11)**2));
 }
 if(level.applause>0)level.pitch+=Math.min(23,Math.max(0,speed))*bias/(343*level.applause);
 level.applause=Math.tanh(level.applause*.34);
 level.cheer=Math.tanh(level.cheer*.145);
 return level;
}

function audience(ctx,voice){
 // All three loops share their samples between the left and right crowd,
 // with different starting positions and slight timing variation per side.
 const sr=16000;
 const build=seconds=>ctx.createBuffer(1,seconds*sr,sr);
 const hands=build(4),voices=build(6),bells=build(3);
 const taps=hands.getChannelData(0),calls=voices.getChannelData(0),bronze=bells.getChannelData(0);
 const tau=2*Math.PI;
 let seed=1531;
 function chance(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 // Distinct bursts of broadband palm noise with a short cup resonance.
 for(let person=0;person<9;person++){
  const cadence=.23+.21*chance(),note=760+700*chance();
  for(let at=chance()*.3;at<4;at+=cadence+.05*chance()){
   const sample=Math.floor(at*sr),loud=.4+.5*chance();
   for(let j=0;j<sr*.073;j++){
    const t=j/sr,hiss=(2*chance()-1);
    const slap=hiss*(Math.exp(-96*t)+.45*Math.exp(-440*Math.abs(t-.006)))+.34*Math.sin(tau*note*t)*Math.exp(-160*t);
    taps[(sample+j)%taps.length]+=slap*loud;
   }
  }
 }
 // A chorus of rising then descending vowel tones with irregular breath noise.
 for(let person=0;person<17;person++){
  const start=Math.floor(chance()*calls.length),pitch=182+chance()*263;
  const n=Math.floor(sr*(.72+chance()*1.17));
  let phase=0;
  for(let j=0;j<n;j++){
   const f=j/n,shape=Math.sin(Math.PI*f);
   phase+=tau*pitch*(.82+.33*shape+.01*Math.sin(33*f))/sr;
   calls[(start+j)%calls.length]+=.21*shape*(Math.sin(phase)+.52*Math.sin(2*phase)+.28*Math.sin(3*phase)+.55*(2*chance()-1));
  }
 }
 for(const hit of [.05,.247,.48,1.87,2.12]){
  const note=652+chance()*33,first=Math.floor(hit*sr);
  for(let j=0;j<sr*.63;j++){
   const t=j/sr,w=tau*t*note;
   bronze[first+j]+=.45*Math.exp(-9*t)*(Math.sin(w)+.51*Math.sin(1.504*w)+.32*Math.sin(2.37*w));
  }
 }
 function bank(side){
  const clap=voice(side*.79,side<0?0:1.4,hands),call=voice(side*.51,side<0?1.4:4.2,voices),bell=voice(side*.84,side<0?0:.6,bells);
  return (d,len,speed)=>{
   const m=crowdAt(d,len,side,speed),ratio=m.pitch*(1+side*.018);
   clap(.088*m.applause,940+1300*m.applause,ratio);
   call(.051*m.cheer,470+320*m.applause,ratio);
   bell(.051*m.bell,1080,ratio);
  };
 }
 const left=bank(-1),right=bank(1);
 return (d,len,speed)=>{left(d,len,speed);right(d,len,speed)};
}

module.exports=source=>{
 if(source.includes('const fans=audience(ctx,voice)'))throw Error('Crowd audio already staged');
 const start='function soundscape(ctx){',bind='const hub=voice(',update='const metres=(route.startKm||0)*1000+dist;';
 for(const marker of [start,bind,update])if(source.split(marker).length!==2)throw Error('Crowd audio hook changed: '+marker);
 return source.replace(start,start+'\n'+crowdAt.toString()+'\n'+audience.toString())
   .replace(bind,'const fans=audience(ctx,voice);\n   '+bind)
   .replace(update,update+'\n     fans(dist,route.cape&&!view&&!testRoute?route.len:0,v);');
};
module.exports.crowdAt=crowdAt;
module.exports.audience=audience;
