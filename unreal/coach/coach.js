// Local, advisory planning and post-ride comparisons. No trainer interface.
const RouteCoach=(()=>{
 const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
 const valid=Number.isFinite
 const median=values=>{
  if(!values.length)return null
  const a=values.slice().sort((x,y)=>x-y),m=Math.floor(a.length/2)
  return a.length%2?a[m]:(a[m]+a[m-1])/2
 }

 // Start from comparable durations. Quantities below are product defaults,
 // not a fitness test, readiness score or a physiological prescription.
 function suggestion(history,ftp,budget,now=Date.now()){
  if(!valid(ftp)||ftp<40||ftp>600)throw Error('Check your FTP in Rider.')
  const minSeconds=budget?clamp(budget*.5,600,3600):1800
  const eligible=history.filter(x=>x?.mode==='KICKR'&&!x.imported&&valid(x.started)&&x.started<=now&&
   now-x.started<=42*86400000&&valid(x.sec)&&x.sec>=minSeconds&&
   valid(x.avg)&&x.avg>0&&valid(x.ftp)&&x.ftp>=40&&x.ftp<=600&&
   !x.recoveredRows&&!x.precision?.response&&
   !(x.precision?.holds>x.sec*.01)&&!(x.precision?.pauses>1))
   .sort((a,b)=>b.started-a.started).slice(0,8)
  const sample=median(eligible.map(x=>x.avg/x.ftp))
  const fraction=eligible.length>=3?clamp(sample,.45,.65):.60
  return {count:eligible.length,minSeconds,sample,longest:Math.max(0,...eligible.map(x=>x.sec)),watts:Math.max(30,Math.round(ftp*fraction))}
 }

 function distanceAt(forecast,t){
  const times=forecast.times
  if(t<=0)return 0
  if(t>=forecast.seconds)return forecast.len
  let i=0,j=times.length-1
  while(j-i>1){
   const m=(i+j)>>1
   if(times[m]<=t)i=m
   else j=m
  }
  return forecast.len*(i+(t-times[i])/(times[j]-times[i]))/(times.length-1)
 }
 function timeAt(forecast,d){
  const times=forecast.times,n=times.length-1
  const x=clamp(d/forecast.len,0,1)*n,i=Math.min(n-1,Math.floor(x))
  return times[i]+(times[i+1]-times[i])*(x-i)
 }
 function climbProfile(a){
  const h=a.heights,n=h.length-1,sums=new Float64Array(h.length)
  for(let i=1;i<=n;i++)sums[i]=sums[i-1]+Math.max(0,h[i]-h[i-1])
  return d=>{
   const x=clamp(d/a.len,0,1)*n,i=Math.min(n-1,Math.floor(x))
   return sums[i]+(sums[i+1]-sums[i])*(x-i)
  }
 }
 function plan(track,f,budget){
  if(!f||!valid(f.seconds)||f.seconds<=0||f.len!==track.len||
   !(f.times?.length>=2)||!valid(track.len)||track.len<=0||!(track.heights?.length>=2)||
   !valid(f.watts)||f.watts<30||f.watts>650||
   (budget!=null&&(!valid(budget)||budget<=0)))throw Error('Unable to estimate this route. Check your power and route.')
  const n=track.heights.length-1,gain=climbProfile(track)
  const seconds=Math.min(budget??Infinity,f.seconds),distance=distanceAt(f,seconds)
  // Round down to a route station so we do not promise an extra segment.
  const index=Math.min(n,Math.floor(distance*n/track.len+1e-8))
  const milestones=[]
  const steps=seconds<60?1:4
  for(let i=1;i<=steps;i++){
   const t=seconds*i/steps,d=distanceAt(f,t)
   milestones.push({t,d,up:gain(d)})
  }
  let hardest=null
  if(seconds>=300){
   for(let t=300;t<=seconds;t+=30){
    const from=distanceAt(f,t-300),to=distanceAt(f,t),up=gain(to)-gain(from)
    if(up>=15&&(!hardest||up>hardest.up))hardest={from,to,up}
   }
  }
  const whole=seconds===f.seconds
  return {watts:f.watts,seconds,distance,whole,up:gain(distance),milestones,hardest,
   section:!whole&&index>=2&&index<n?{index,d:index*track.len/n,t:timeAt(f,index*track.len/n)}:null}
 }
 function section(a,from,to){
  const n=a.heights.length-1
  if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to>n||to-from<2)
   throw Error('This section needs at least two route intervals.')
  const step=a.len/n,heights=a.heights.slice(from,to+1)
  const gain=Math.round(heights.reduce((v,h,i)=>v+(i?Math.max(0,h-heights[i-1]):0),0))
  const segment={...a,heights,gain,len:(to-from)*step,
   name:a.name+' · '+(step*from/1000).toFixed(2)+'–'+(step*to/1000).toFixed(2)+' km',
   leg:null,coords:a.coords?.slice(from,to+1),times:a.times?.slice(from,to+1),
   startKm:(a.startKm||0)+step*(a.reverse?n-to:from)/1000}
  if(a.fineCoords){
   const stride=(a.fineCoords.length-1)/n
   segment.fineCoords=a.fineCoords.slice(from*stride,to*stride+1)
  }
  return segment
 }
 // The standard routeId can coincide for flat GPX courses with the same name.
 // Add a compact geometry fingerprint for continuation on freshly recorded rides.
 function identity(track,routeId){
  let tag=track.reverse?17:31
  for(const p of track.coords??[]){
   tag=Math.imul(tag,31)+Math.round(p[0]*1e5)|0
   tag=Math.imul(tag,31)+Math.round(p[1]*1e5)|0
  }
  return routeId+'|'+tag
 }
 function continuation(history,id,track){
  const n=track.heights.length-1
  if(n<3||!(track.len>0))return null
  const rides=history.filter(r=>r?.mode==='KICKR'&&!r.imported&&r.started>0&&
   (r.coach?.source===id||r.routeId===id)).sort((a,b)=>b.started-a.started)
  if(!rides.length)return null
  const x=rides[0]
  const metres=x.coach?.source===id?x.coach.offset+x.coach.metres:Number(x.km)*1000
  const i=Math.floor(n*metres/track.len)
  return valid(metres)&&metres>=100&&i>=1&&i<=n-2?{index:i,d:track.len*i/n}:null
 }
 const band=watts=>[Math.round(.9*watts),Math.round(1.1*watts)]
 // Match stable one-minute windows from the opening and closing thirds
 // without reusing a minute. Report only a comparison at similar workloads.
 function compareHR(windows,seconds){
  if(seconds<720)return null
  const early=[],late=[]
  for(const x of windows){
   if(!x||x.t<59.99||x.hrTime<54||x.turning<54)continue
   const w=x.j/x.t
   if(w<40||x.p2/x.t-w*w>(w*.15)**2)continue
   const point={w,c:x.rev/x.turning,bpm:x.beats/x.hrTime}
   if(x.start+60<=seconds/3)early.push(point)
   else if(x.start>=seconds*2/3)late.push(point)
  }
  const pairs=[]
  for(const a of early){
   let cost=Infinity,index=-1
   for(let i=0;i<late.length;i++){
    const b=late[i],dw=Math.abs(a.w-b.w),dc=Math.abs(a.c-b.c)
    if(dw>Math.max(8,.05*a.w)||dc>8)continue
    if(dw+dc<cost){index=i;cost=dw+dc}
   }
   if(index!==-1)pairs.push([a,late.splice(index,1)[0]])
  }
  if(pairs.length<3)return null
  return {pairs:pairs.length,delta:median(pairs.map(([a,b])=>b.bpm-a.bpm)),
   watts:median(pairs.map(([a,b])=>(a.w+b.w)/2))}
 }
 function review(rows,ride){
  if(!Array.isArray(rows)||!rows.length)return null
  const target=ride.coach?.watts,range=target?band(target):null
  const minutes=[],splits=[],terrain=[]
  let seconds=0,j=0,hrTime=0,beats=0,inBand=0,startW=0
  for(const r of rows){
   if(!Array.isArray(r)||!valid(r[2])||r[2]<0)return null
   const dt=valid(r[9])?r[9]:Math.min(1,ride.sec-seconds)
   if(!(dt>0&&dt<=1))continue
   const p=r[2],c=r[3],hr=r[7],hasHR=valid(hr)&&hr>0&&hr<=300
   const road=r[5]>=2?2:r[5]<=-2?0:1
   const part=terrain[road]??={label:['Downhill','Rolling','Uphill'][road],t:0,j:0,rev:0,turning:0}
   part.t+=dt;part.j+=p*dt
   if(valid(c)&&c>0){part.turning+=dt;part.rev+=dt*c}
   const idx=Math.floor(seconds/60)
   const m=minutes[idx]??={start:60*idx,t:0,j:0,p2:0,hrTime:0,turning:0,rev:0,beats:0}
   m.t+=dt;m.j+=p*dt;m.p2+=p*p*dt
   if(valid(c)&&c>0){m.turning+=dt;m.rev+=dt*c}
   if(hasHR){hrTime+=dt;beats+=hr*dt;m.hrTime+=dt;m.beats+=hr*dt}
   if(range&&p>=range[0]&&p<=range[1])inBand+=dt
   if(seconds<300)startW+=p*Math.min(dt,300-seconds)
   const k=Math.floor(seconds/Math.max(60,Math.ceil(ride.sec/4)))
   const s=splits[k]??={start:seconds,t:0,j:0,beats:0,hrTime:0,d:0}
   s.t+=dt;s.j+=p*dt;s.d=r[1]
   if(hasHR){s.hrTime+=dt;s.beats+=hr*dt}
   seconds+=dt;j+=p*dt
  }
  if(!seconds)return null
  const interrupted=!!ride.recoveredRows||Math.abs(ride.sec-seconds)>1||
   !!ride.precision?.pauses||ride.precision?.holds>seconds*.01
  return {seconds,watts:j/seconds,opening:startW/Math.min(300,seconds),hr:hrTime?beats/hrTime:null,
   inBand:range?inBand/seconds:null,coverage:hrTime/seconds,splits,terrain:terrain.filter(Boolean),interrupted,
   paired:interrupted?null:compareHR(minutes,seconds)}
 }
 return {suggestion,distanceAt,timeAt,climbProfile,plan,section,identity,continuation,band,review}
})()
if(typeof module!=='undefined')module.exports=RouteCoach
