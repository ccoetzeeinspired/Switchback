'use strict'
window.RoadLab=(()=>{
 const lab=createRoadLab(Engine,ForgeTunnel,Breeze,Engine.roadPhysics)
 const mode=$('roadModel'),surface=$('courseSurface'),summary=$('courseForecast')
 const course=()=>mode.value==='course'||mode.value==='courseLive'
 const cancelled=Symbol('forecast cancelled')
 let live=null,totals=null,previewId=0,goalId=0,previous=null
 function options(){
  return {temp:airValue('airTemp',18),rh:airValue('airHumidity',55),surface:surface.value,corners:true}
 }
 function active(){
  return course()&&config.opposition==='off'&&(!connected||mode.value==='courseLive')&&
   !(connected&&terrain&&$('roadResponse').value==='dynamic')
 }
 function key(){
  return JSON.stringify([mode.value,active(),options(),connected,$('powerBasis').value])
 }
 function profile(r){
  return {...r,hubPower:connected&&$('powerBasis').value==='hub'}
 }
 function start(){
  live=null;totals=null
  if(!course()||view||testRoute||raceState||dynamics.enabled||real&&mode.value!=='courseLive')return null
  const opt=options()
  live=lab.model(route,opt)
  totals={brakes:0,brakeSeconds:0,surface:live.pavement.name,mapped:live.turns.usable}
  return opt
 }
 function step(v,w,g,dt,r,shelter,a,d,player){
  if(!live)return Engine.roadStep(v,w,g,dt,r,shelter,a,d)
  const next=live.step(v,w,dt,r,shelter,d)
  if(player){
   totals.brakes+=next.brakes
   totals.brakeSeconds+=next.brakeSeconds
   if(next.brakeSeconds>0&&!(roadMove?.brakeSeconds>0))
    capture?.event('brake',Math.round(d),Math.round(v*3.6),Math.round(next.brakeTurn.target*3.6))
  }
  return next
 }
 function cue(){
  if(!live)return roadAir?' · Precision road':''
  const turn=roadMove?.turn
  if(roadMove?.brakeSeconds>0)return ' · Virtual braking'
  if(!turn||turn.metres>120||turn.target>velocity+2||turn.metres<2)return ' · '+live.pavement.name
  return ' · '+turn.side+' in '+Math.ceil(turn.metres/5)*5+' m'
 }
 function report(){
  if(totals)return {...totals,brakes:Math.round(totals.brakes),brakeSeconds:num(totals.brakeSeconds,1)}
 }
 function simulate(a,r,w){
  return active()?lab.complete(lab.model(a,options()).forecast(profile(r),w)):Pacing.simulate(a,r,w)
 }
 async function previewPower(a,r,w,stale=()=>false){
  if(stale())return null
  if(!active())return Pacing.simulate(a,r,w)
  const value=await schedule(lab.model(a,options()).forecast(profile(r),w),stale)
  return stale()||value===cancelled?null:value
 }
 async function schedule(iter,stale){
  for(;;){
   if(stale())return cancelled
   const start=performance.now()
   do{
    const state=iter.next()
    if(state.done)return state.value
   }while(performance.now()-start<8)
   await new Promise(resolve=>setTimeout(resolve,8))
  }
 }
 function describe(p){
  return p.surface+' · '+(p.usable?Math.round(p.brakeSeconds)+' s virtual braking':'No usable bend data')
 }
 const list=document.createElement('details')
 list.id='roadBends';list.hidden=true
 summary.after(list)
 function highlights(a,p){
  list.replaceChildren()
  list.hidden=!p?.highlights?.length
  if(list.hidden)return
  add('summary',list,'Preview bends')
  add('p',list,'Jump to the approaches with the most simulated braking. Speed estimates are for your virtual bike.')
  for(const zone of p.highlights){
   const label=(zone.center/1000).toFixed(2)+' km · '+zone.side+' · '+Math.round(zone.target*3.6)+' km/h'
   const jump=add('button',list,label,'wide')
   jump.type='button';jump.style.marginBottom='5px'
   jump.onclick=()=>{
    if(inRide||view||route!==a||scout.course!==a)return
    const scrub=$('scrub')
    scrub.value=Math.max(0,zone.from-25)*10000/a.len
    scrub.dispatchEvent(new Event('input'))
    $('world').scrollIntoView({block:'center'})
   }
  }
 }
 function preview(a){
  const id=++previewId
  list.hidden=true
  summary.hidden=!course()
  if(!course())return
  if(!active()){
   summary.textContent=connected&&mode.value==='course'?'Corners are set to demo only.':'Race or Dynamics controls use standard route physics.'
   return
  }
  const watts=terrain?rider.ftp*.65:null,flat=base(),limit=rider.cap
  const effort=g=>watts??clamp(Math.round(flat+g*6),50,limit)
  const riderNow=profile(ForgeRider(rider)),stamp=JSON.stringify([riderNow,key(),Breeze.get(),terrain,flat])
  const stale=()=>id!==previewId||inRide||view!==0||route!==a
  function show(p){
   highlights(a,p)
   summary.textContent=p?describe(p)+' · solo estimate':'Time exceeds the simulation range.'
   $('eta').textContent=p?'≈ '+(p.seconds>3600?timeText(p.seconds):Math.ceil(p.seconds/60)+' min'):'—'
  }
  if(previous?.a===a&&previous.stamp===stamp)return show(previous.p)
  summary.textContent='Calculating turns and road load…'
  setTimeout(async()=>{
   if(stale())return
   const p=await schedule(lab.model(a,options()).forecast(riderNow,effort),stale)
   if(stale()||p===cancelled)return
   previous={a,stamp,p};show(p)
  },40)
 }
 function cancel(){goalId++}
 async function calculate(solve,value){
  const id=++goalId,a=route,p=ForgeRider(rider)
  if(!active())return solve?Pacing.solve(a,p,value):Pacing.simulate(a,p,value)
  const model=lab.model(a,options()),r=profile(p),stamp=keyPace()
  const stale=()=>id!==goalId||inRide||route!==a||stamp!==keyPace()
  $('forecast').textContent='Calculating route…'
  const forecast=await schedule(solve?model.solve(r,value):model.forecast(r,value),stale)
  return stale()?cancelled:forecast
 }
 function reset(){
  if(view===0&&!inRide&&route){paceReset();routeInfo()}
 }
 function controls(){
  const selected=course()
  $('courseSurfaceRow').hidden=!selected
  $('courseHint').hidden=!selected
  reset()
 }
 if(!localStorage.roadModel||['course','courseLive'].includes(localStorage.roadModel))
  mode.value=localStorage.roadModel||'course'
 if(Object.prototype.hasOwnProperty.call(lab.pavements,localStorage.courseSurface))surface.value=localStorage.courseSurface
 surface.onchange=()=>localStorage.courseSurface=surface.value
 for(const input of [surface,mode,$('airTemp'),$('airHumidity'),$('powerBasis'),$('roadResponse')])
  input.addEventListener('change',controls)
 queueMicrotask(controls)
 return {start,step,report,simulate,cue,key,calculate,cancel,cancelled,preview,previewPower,reset,describe,active}
})()
