// A standing start on the opening section of the selected route. Keep
// original sample spacing so the grade and weather stay tied to distance.
function heat(physics,race,course,rider,watts,level,limit,solo=false){
 const len=Math.min(course.len,limit);
 const route={...course,len};
 for(const key of ['heights','coords']){
  const series=course[key];
  if(!series?.length||len===course.len)continue;
  const n=Math.max(1,Math.ceil(len*(series.length-1)/course.len));
  route[key]=Array.from({length:n+1},(_,j)=>{
   const x=(series.length-1)*(len/course.len)*(j/n),i=Math.floor(x),a=series[i],b=series[i+1]??a;
   if(key==='heights')return a+(b-a)*(x-i);
   let delta=b[1]-a[1];
   if(Math.abs(delta)>180)delta-=Math.sign(delta)*360;
   return [a[0]+(b[0]-a[0])*(x-i),a[1]+delta*(x-i)];
  });
 }
 const s=race.start(route,rider,level);
 s.pelotonOff=solo;
 let d=0,v=0,finish=null,last=0;
 const frames=[],events=[];
 for(let i=0;i<18000;i++){
  const draft=race.step(s,.1,d);
  if(finish===null){
   v=physics.speed(v,watts,physics.grade(route,d),.1,rider,draft,route,d);
   if(d+v*.1>=len)finish=s.clock-.1+(len-d)/v;
   d=Math.min(len,d+v*.1);
  }
  if(last!==s.sequence){
   events.push(...s.events.filter(e=>e.seq>last).map(e=>({...e,frame:frames.length})));last=s.sequence;
  }
  const done=finish!==null&&s.field.every(b=>b.finish!==null);
  if(i%10===0||done||i===17999){
   const rows=s.field.map(b=>({name:b.name,team:b.team,x:b.d,lane:b.lane,finish:b.finish,
    action:b.action,color:b.color,energy:Math.round(100*b.reserve/b.capacity),echelon:!!b.echelon}));
   rows.push({name:'You',team:'Independent',x:d,lane:-1.58,finish,action:finish!==null?'Finished':watts+' W',color:0xffffff});
   rows.sort((a,b)=>b.x-a.x||(a.finish??Infinity)-(b.finish??Infinity));
   frames.push({time:s.clock,rows});
   if(done)break;
  }
 }
 return {frames,events,len,seconds:finish};
}
if(typeof module!=='undefined')module.exports=heat;
