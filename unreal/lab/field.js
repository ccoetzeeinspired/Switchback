// Inspect the original observations. No simulation or automatic parameter fitting.
function fieldRide(text){
 const doc=JSON.parse(text)
 const valid=Number.isFinite
 if(doc?.format!=='switchback-trace-1'||!Array.isArray(doc.rows)||!doc.rows.length||
    !Array.isArray(doc.events)||!valid(doc.seconds)||doc.seconds<=0)throw Error('Expected a Switchback diagnostics export.')
 let work=0,hrSeconds=0,bpm=0,total=0,packets=0,shifts=0
 const marks=[],pauses=[],delays=[],braking=[]
 const rows=doc.rows.map((a,i)=>{
  if(!Array.isArray(a)||a[0]!==i||!a.slice(0,8).every(valid)||!valid(a[9])||a[9]<=0||a[9]>1)throw Error('Invalid ride samples.')
  const [t,d,p,rpm,speed,g,gain,heart,,dt,erg,grade]=a
  work+=p*dt;total+=dt
  if(heart>0){hrSeconds+=dt;bpm+=dt*heart}
  return {t,d,p,rpm,v:speed*3.6,g,gain,hr:heart>0?heart:null,erg:valid(erg)?erg:null,
   grade:valid(grade)?grade:null,gear:null,fps:null,rtt:null,age:null,ack:null,ble:0,dt}
 })
 for(const event of doc.events){
  if(!Array.isArray(event)||!valid(event[1]))throw Error('Invalid event timeline.')
  const [,ms,type,x,y]=event,at=Math.min(rows.length-1,Math.max(0,Math.floor(ms/1000))),r=rows[at]
  if(type==='stream'&&valid(x)&&valid(y)){r.fps=x;r.rtt=y}
  if(type==='mark')marks.push(at)
  if(type==='brake'&&valid(x)&&valid(y)&&valid(event[5]))braking.push({at,d:x,approach:y,limit:event[5]})
  if(type==='pause'&&x!=='end')pauses.push(at)
  if(type==='ble'&&valid(y)&&y>=0){packets++;r.ble++}
  if(type==='shift')shifts++
  if(type==='ack'&&valid(y)){delays.push(y);r.ack=Math.max(y,r.ack??0)}
  if(type==='state'){
   const bin=rows[Math.max(0,Math.min(rows.length-1,Math.ceil(ms/1000)-1))]
   if(valid(x))bin.gear=x
   if(valid(event[7]))bin.age=event[7]
  }
 }
 delays.sort((a,b)=>a-b)
 const coach=typeof RouteCoach!=='undefined'?RouteCoach:require('../coach/coach')
 const w=doc.summary?.coach?.watts
 const goal=valid(w)&&w>=30&&w<=650?w:null
 const review=coach.review(doc.rows,{sec:doc.seconds,recoveredRows:doc.partial,coach:{watts:goal},
   precision:{pauses:pauses.length,holds:doc.summary?.holds}})
 const road=doc.summary?.roadStats
 const braked=valid(road?.brakeSeconds)&&road.brakeSeconds>=0&&road.brakeSeconds<=total+1?road.brakeSeconds:null
 const dissipated=valid(road?.brakes)&&road.brakes>=0?road.brakes/1000:null
 if(goal)for(const r of rows)r.goal=goal
 return {field:true,review,goal,braking,braked,dissipated,name:'KICKR ride review',rows,t:total,work:work/1000,avg:work/total,marks,pauses,packets,shifts,
  hr:hrSeconds?bpm/hrSeconds:null,coverage:100*hrSeconds/total,p95:delays[Math.ceil(delays.length*.95)-1],
  partial:!!doc.partial,complete:!!doc.complete,terrain:doc.config?.mode==='Terrain'}
}
if(typeof module!=='undefined')module.exports=fieldRide
