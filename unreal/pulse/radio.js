// Only observes simulated riders. Never writes to the trainer or rider targets.
;(()=>{
 const calls={attack:'attacks',chase:'leads the chase',breakaway:'opens a gap',caught:'is caught',sprint:'starts sprinting',finish:'crosses the line'};
 const label=e=>e.name+' '+calls[e.type];
 let current,held=null,lastSeq=-1,until=0,next=0;
 const events=s=>s?.events||[];
 function broadcast(s,d,t){
  if(s!==current||t<1){current=s;held=null;lastSeq=-1;until=next=0}
  if(!s)return 'chase';
  const left=s.route.len-d;
  if(left<32)return 'finish';
  if(left<90)return 'chase';
  const eligible=b=>b&&b.finish==null&&b.d>=d-2&&b.d<=d+65;
  if(held!==null&&t<until&&eligible(s.field[held]))return 'follow'+held;
  held=null;
  if(t>=next&&t>6){
   const event=events(s).slice().reverse().find(e=>e.seq>lastSeq&&s.clock-e.time<6&&['attack','chase','breakaway','sprint'].includes(e.type)&&eligible(s.field[e.id]));
   const leader=s.field.filter(eligible).sort((a,b)=>b.d-a.d)[0];
   const target=event?s.field[event.id]:t>=next+7?leader:null;
   if(target){
    held=target.id;until=t+5.8;next=until+9;
    lastSeq=events(s).at(-1)?.seq??lastSeq;
    return 'follow'+held;
   }
  }
  const q=t%38;
  return q<12?'chase':q<19?'side':q<28?'crane':q<33?'wheel':'lead';
 }
 window.pulseShot=broadcast;
 window.pulseCall=label;
 const hud=document.createElement('div');
 hud.id='sbRadio';hud.hidden=true;$('sbCues').before(hud);
 const live=document.createElement('span'),story=document.createElement('b');
 hud.append(live,story);
 function update(){
  const s=raceState;
  hud.hidden=!(s&&inRide&&!view&&!testRoute&&$('sbDirector').value==='broadcast'&&!$('pcVideo').hidden);
  if(hud.hidden)return;
  const shot=window.summitCamera(),focus=shot.startsWith('follow')?s.field[Number(shot.slice(6))]:null;
  const recent=events(s).filter(e=>calls[e.type]&&s.clock-e.time<4.5).at(-1);
  live.textContent='P'+Race.rank(s,dist)+' / '+(s.field.length+1);
  story.textContent=focus?focus.name+' · '+focus.role+' · '+focus.action:recent?label(recent):s.route.len-dist<100?'Final '+Math.ceil(s.route.len-dist)+' m':drafting>.01?'In the draft · '+Math.round(drafting*100)+'%':'Race radio';
 }
 setInterval(update,220);
 window.pulseLog=(card,r)=>{
  if(!r.race?.radio?.length)return;
  const details=add('details',card);details.className='pulseLog';
  add('summary',details,'Race radio · '+r.race.radio.length+' moves');
  for(const e of r.race.radio){
   if(!calls[e.type])continue;
   const row=add('div',details);add('small',row,fmt(e.time));add('span',row,label(e));add('small',row,(e.metres/1000).toFixed(2)+' km');
  }
 };
})();
