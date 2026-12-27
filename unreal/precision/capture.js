// Passive ride recorder. Never sends a trainer command or reads the pairing code.
let capture=null,discardUntil=0
function checkDiscard(){
 if(!real)return finish(true)
 if(!running&&performance.now()<discardUntil)return finish(true)
 pauseRide('discard prompt')
 discardUntil=performance.now()+6000
 $('stop').textContent='Confirm discard'
 setTimeout(()=>{if(performance.now()>=discardUntil)$('stop').textContent='Stop & discard'},6100)
}
function resetDiscard(){
 discardUntil=0
 $('stop').textContent='Stop & discard'
}
const pendingCaptures=new Map(),savingRides=new Map()
function saveRecording(s,rows){
 const task=(async()=>{
  const db=await dbReady
  if(!db)throw Error('No database')
  await new Promise((resolve,reject)=>{
   const tx=db.transaction('samples','readwrite'),store=tx.objectStore('samples')
   store.put(rows,s.started)
   const draft=store.get('draft')
   draft.onsuccess=()=>{if(draft.result?.r.started===s.started)store.delete('draft')}
   tx.oncomplete=resolve
   tx.onabort=()=>reject(tx.error)
  })
  await pendingCaptures.get(s.started)
  return true
 })().catch(()=>{statusMsg('Summary saved. Per-second data unavailable.');return false})
 savingRides.set(s.started,task)
 task.finally(()=>savingRides.delete(s.started))
}
class Capture {
 constructor(id,config,now){
  this.id=id;this.config=config;this.origin=now;this.buffer=[]
  this.bytes=0;this.parts=0;this.count=0;this.failed=false;this.full=false
  this.next=now+10000;this.markUntil=0
 }
 event(type,...fields){
  if(this.full||this.failed)return
  const row=[Math.round(performance.now()-this.origin),Math.round(elapsed*1000),type,...fields]
  this.buffer.push(row);this.count++
  if(this.buffer.length>=500||performance.now()>=this.next)this.flush()
 }
 flush(){
  if(!this.buffer.length)return
  const data=JSON.stringify(this.buffer)
  this.buffer=[];this.next=performance.now()+10000
  this.bytes+=data.length
  if(this.bytes>11000000){this.full=true;this.show();return}
  const task=samples('put',['trace',this.id,this.parts++],data)
   .catch(()=>{this.failed=true})
   .finally(()=>{this.show();if(pendingCaptures.get(this.id)===task)pendingCaptures.delete(this.id)})
  pendingCaptures.set(this.id,task)
 }
 show(){
  if(capture!==this)return
  if(!this.failed&&!this.full&&performance.now()<this.markUntil)return
  $('captureState').textContent=this.failed?'Trace write failed':this.full?'Trace limit reached':'● Recording'
 }
 report(){return {hrCoverage:Math.round(100*records.filter(row=>row[7]>0).length/Math.max(1,records.length)),zeros:records.filter(row=>row[2]===0).length,config:this.config,parts:this.parts,events:this.count,limited:this.full,failed:this.failed}}
}
function initCapture(){
 const box=$('recordTrace')
 box.checked=localStorage.recordTrace!=='off'
 const refresh=()=>{
  if(inRide){
   if(capture)capture.show()
   if(capture)$('traceHR').textContent=heart()>0?'♥ '+heart():'♥ No signal'
   return
  }
  const watts=connected&&performance.now()-lastData<2000
  const hr=aux(0)
  $('preflight').textContent=(watts?'KICKR '+power+' W':connected?'Waiting for power':'Pair KICKR')+
   ' · '+(hr>0?'♥ '+hr+' bpm':'No live heart rate')+
   (box.checked?' · Sensor data stays on this device until export.':' · Diagnostics off')
 }
 box.onchange=()=>{localStorage.recordTrace=box.checked?'on':'off';refresh()}
 window.addEventListener('DOMContentLoaded',refresh);setInterval(refresh,1000)
}
function startCapture(){
 capture=null
 resetDiscard()
 $('traceBar').hidden=true
 if(!real||!$('recordTrace').checked)return
 const bike=window.forgeBuild?.()??26
 const air=Breeze.get()
 capture=new Capture(started,{
  version:'7.3',mode:free()?'Terrain':'ERG',dynamics:dynamics.enabled,
  powerBasis:hubPower?'hub':'crank',kg:rider.weight,bikeKg:rider.bike,heightCm:rider.height,
  build:bike,position:rider.position,ftp:rider.ftp,hillFeel:rider.difficulty,ergCap:rider.cap,
  air:roadAir,headwind:rider.headwind,wind:air?{speed:air.speed,from:air.from,storm:air.storm,seed:air.seed,strength:air.strength}:null,
  courseLengthM:view?null:(testRoute||route).len
 },performance.now())
 $('traceBar').hidden=false;$('traceHR').textContent=heart()>0?'♥ '+heart():'♥ No signal';capture.show()
}
function markRide(){
 if(!capture||!inRide)return
 if(capture.full||capture.failed)return capture.show()
 capture.event('mark',Math.round(dist),gear);capture.flush()
 capture.markUntil=performance.now()+3500
 $('captureState').textContent='Marked · '+fmt(elapsed)
}
async function traceStore(id,remove=false){
 await pendingCaptures.get(id)
 const db=await dbReady
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('samples',remove?'readwrite':'readonly')
  const store=tx.objectStore('samples'),range=IDBKeyRange.bound(['trace',id,0],['trace',id,Number.MAX_SAFE_INTEGER])
  const request=remove?store.delete(range):store.getAll(range)
  tx.oncomplete=()=>resolve(request.result)
  tx.onabort=()=>reject(tx.error)
 })
}
async function traceExport(r){
 await savingRides.get(r.started)
 const parts=await traceStore(r.started)
 const rows=await samples('get',r.started)
 if(!rows?.length)throw Error('Ride samples unavailable')
 const {trace,...summary}=r.precision
 const events=parts.flatMap(p=>JSON.parse(p))
 const doc={format:'switchback-trace-1',config:trace.config,seconds:r.sec,complete:r.complete,
  partial:!!r.recoveredRows||trace.failed||trace.limited||parts.length!==trace.parts||events.length!==trace.events,
  summary,columns:csvRows(rows).split(/\r?\n/)[0].split(','),rows,
  eventColumns:['wall_ms','active_ms','kind','...values'],
  fields:{stream:['fps','round_trip_ms'],ble:['delivery_age_ms','watts','rpm','hz'],send:['goal','gear','grade_pct','distance_m'],
   ack:['goal','delay_ms'],pause:['reason'],resume:['watts','rpm'],shift:['gear'],mark:['distance_m','gear'],
   aux:['sensor','value'],wifi:['watts'],state:['gear','draft','rho','ramp_goal','packet_age_ms']},
  events}
 const data=JSON.stringify(doc)
 if(data.length>19000000)throw Error('Trace too large. Export ride CSV instead.')
 return data
}
function captureHistory(card,r){
 if(!r.precision?.trace)return
 const button=add('button',card,'Export ride diagnostics')
 const trace=r.precision.trace
 const pending=savingRides.get(r.started)
 if(pending){
  button.disabled=true;button.textContent='Saving ride…'
  pending.then(ok=>{button.disabled=!ok;button.textContent=ok?'Export ride diagnostics':'Samples unavailable'})
 }
 if(r.recoveredRows)add('p',card,'Detailed samples restored from an earlier checkpoint.')
 add('p',card,'Heart rate coverage '+trace.hrCoverage+'% · '+trace.zeros+' zero-power samples · '+r.precision.pauses+' telemetry pauses')
 const message=add('p',card,'Local recording · includes rider settings, sensor data and trainer commands. No GPS coordinates.')
 button.onclick=async()=>{
  button.disabled=true
  try{
   const data=await traceExport(r)
   if(native?.saveActivity)native.saveActivity(data)
   else{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}))
    a.download='Switchback-'+r.started+'.trace.json';a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),5000)
   }
   message.textContent=data.includes('"partial":true')?'Partial trace · some events unavailable.':'Choose a location for the diagnostics file.'
  }catch(e){message.textContent=e.message}
  finally{button.disabled=false}
 }
}
