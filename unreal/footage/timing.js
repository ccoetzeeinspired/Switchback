// Each anchor is [distance in metres from the selected start, local file seconds, clip id].
// Clip gaps belong to the renderer. No interpolation across a removed stop or cut.
const FilmTiming=(()=>{
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
 function parseCSV(text,len,duration){
  if(!Number.isFinite(len)||!Number.isFinite(duration)||len<=0||duration<=0)throw Error('Choose a route and a video first.')
  if(typeof text!=='string'||text.length>300000)throw Error('Use a timing file under 300,000 characters.')
  let previous
  const spans=[],clips=new Set()
  const lines=text.trim().split(/\r?\n/)
  for(let i=0;i<lines.length;i++){
   const row=lines[i].trim()
   if(!i&&/^distance_m\s*,\s*video_s(?:\s*,\s*clip)?$/i.test(row))continue
   if(!row)continue
   const cells=row.split(',').map(v=>v.trim())
   const fail=reason=>{throw Error('Line '+(i+1)+' · '+reason)}
   if(cells.length<2||cells.length>3||cells.some(v=>!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(v)||!Number.isFinite(+v)))fail('Use metres, seconds and an optional numeric clip ID.')
   const [x,s,clip=1]=cells.map(Number)
   if(!Number.isSafeInteger(clip)||clip<1)fail('Use a positive whole number for the clip.')
   if(x>len+.005||s>duration+.005)fail('Anchor lies beyond the route or the film.')
   const p={d:Math.min(x,len),t:Math.min(s,duration),clip}
   if(clip!==previous?.clip){
    if(previous&&previous.first)fail('Add a second anchor to the previous clip.')
    if(clips.has(clip))fail('Keep each clip together.')
    if(previous&&p.d<previous.d)fail('Clips cannot overlap on the road.')
    clips.add(clip)
    p.first=true
   }else{
    if(p.d<=previous.d||p.t<=previous.t)fail('Distance and time must both increase within a clip.')
    spans.push({a:previous.d,b:p.d,t:previous.t,end:p.t,rate:(p.t-previous.t)/(p.d-previous.d),clip})
    if(spans.length>10000)fail('Use up to 10,000 intervals.')
   }
   previous=p
  }
  if(!previous||previous.first)throw Error('Use at least two anchors per clip.')
  return {spans,clips:clips.size,len}
 }
 function continuous(len,from,to,times){
  if(!Number.isFinite(len)||len<=0||!(to>from&&from>=0&&Number.isFinite(to)))throw Error('Check the route and video bounds.')
  const timed=times&&times.length>1&&times.at(-1)>times[0]
  const n=timed?times.length-1:1,spans=[]
  let t=from
  for(let i=0;i<n;i++){
   const end=timed?from+(to-from)*(times[i+1]-times[0])/(times[n]-times[0]):to
   if(!Number.isFinite(end)||end<t)throw Error('GPX clock reversed. Uncheck GPX timestamps or use landmarks.')
   spans.push({a:len*i/n,b:len*(i+1)/n,t,end,rate:(end-t)*n/len,clip:1})
   t=end
  }
  return {spans,clips:1,len}
 }
 function sample(plan,d){
  // At a shared boundary the new clip wins. Do not smear a cut over neighbouring metres.
  if(!Number.isFinite(d)||d<0||d>plan.len)return null
  const spans=plan.spans
  let lo=0,hi=spans.length
  while(lo<hi){const mid=(lo+hi)>>>1;if(spans[mid].a<=d)lo=mid+1;else hi=mid}
  const s=spans[lo-1]
  if(!s||d>s.b)return null
  return {clip:s.clip,t:clamp(s.t+(d-s.a)*s.rate,s.t,s.end),end:s.end,rate:s.rate}
 }
 function coverage(plan){
  let length=0,slow=Infinity,fast=0
  for(const s of plan.spans){
   length+=s.b-s.a
   const speed=s.rate>0?3.6/s.rate:Infinity
   slow=Math.min(slow,speed)
   fast=Math.max(fast,speed)
  }
  return {length,percent:100*length/plan.len,slow,fast}
 }
 // Small errors feed back into playback rate. Large drift gets a single seek, with
 // a cooldown between corrective seeks. Transitions and stops use a tighter tolerance.
 function control(point,observed,velocity,running,enter,seeking,since){
  const drift=point.t-observed
  const pause=!running||velocity<.1||point.rate===0
  const snap=enter||pause
  const seek=!seeking&&Math.abs(drift)>(snap?.055:.9)&&(enter||since>=(pause?200:650))
  const ideal=point.rate*velocity
  const rate=clamp(ideal+(seek?0:clamp(drift*.65,-.35,.35)),.25,3.5)
  return {pause,seek,rate,drift}
 }
 return {parseCSV,continuous,sample,coverage,control}
})()
if(typeof module!=='undefined')module.exports=FilmTiming
