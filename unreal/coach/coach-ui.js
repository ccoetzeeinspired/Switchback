// Mounted after the companion scripts. Only an explicit section choice changes the route.
window.SBCoach=(()=>{
 const C=RouteCoach
 const km=d=>(d/1000).toFixed(2)+' km'
 const mins=s=>Math.round(s/60)+' min'
 const watch=s=>fmt(Math.round(s))
 const w=x=>Math.round(x)+' W'
 const pct=x=>Math.round(100*x)+'%'
 const section=document.createElement('details')
 section.id='coachPlan'
 section.innerHTML=`
 <summary>Ride coach · Plan by time</summary>
 <div class="co-intro">How much time do you have?</div>
 <div class="co-row">
  <label>Minutes<input type="number" min="5" step="1" max="720" id="coTime" value="30"></label>
  <label>Distance<select id="coScope"><option value="time">Time budget</option><option value="all">Whole route</option></select></label>
 </div>
 <div class="co-row">
  <label>Effort<select id="coMode"><option value="auto">Personal</option><option value="easy">Easier</option><option value="custom">Custom</option></select></label>
  <label>Power · W<input type="number" min="30" max="650" step="1" id="coPower" disabled></label>
 </div>
 <p id="coReason"></p>
 <button type="button" id="coPlan">Preview my ride →</button>
 <div id="coFeedback" role="status"></div>
 <div id="coResult"></div>
 <div id="coContinue"></div>`
 $('parts').before(section)
 const scope=$('coScope'),minutes=$('coTime'),mode=$('coMode'),watts=$('coPower')
 const feedback=$('coFeedback'),result=$('coResult'),resumeBox=$('coContinue')
 const origins=new WeakMap()
 let offer=null,active=null,working=false,activeOrigin=null
 const budget=()=>scope.value==='all'?null:Number(minutes.value)*60
 function profile(){
  return JSON.stringify([keyPace(),window.RoadLab?.key?.(),terrain,connected,$('powerBasis').value,
   $('roadModel').value,$('airTemp').value,$('airHumidity').value,config.opposition])
 }
 function button(parent,label,action){
  const b=add('button',parent,label);b.type='button';b.onclick=action;return b
 }
 function reset(message=''){
  offer=null;result.replaceChildren();feedback.textContent=message
 }
 function recommend(){
  minutes.disabled=scope.value==='all'
  watts.disabled=mode.value!=='custom'
  const s=C.suggestion(historyList,rider.ftp,budget())
  if(watts.disabled)watts.value=Math.max(30,Math.round(s.watts*(mode.value==='easy'?.85:1)))
  const reason=mode.value==='custom'?'Your chosen power.':
   s.count>=3?'Median average power as a share of FTP over '+s.count+' KICKR rides. Bounded to 45–65% FTP.':
    'Starting estimate at 60% FTP. '+s.count+' of 3 qualifying rides.'
  $('coReason').textContent=reason+(mode.value==='easy'?' Easier uses 15% less.':'')+
   (mode.value==='custom'?'':' Uses up to 8 recent rides of '+mins(s.minSeconds)+' or longer over 42 days.')+
   ' Check your saved FTP of '+w(rider.ftp)+' in Rider.'
 }
 function refresh(){
  if(offer&&(offer.track!==route||offer.key!==profile()))reset('Settings changed. Preview again for updated numbers.')
  if(!section.open)return
  recommend()
  resumeBox.replaceChildren()
  const next=C.continuation(historyList,C.identity(route,routeId(route)),route)
  if(!next)return
  add('p',resumeBox,'Your last KICKR effort covered the first '+km(next.d)+' of this route.')
  button(resumeBox,'Continue from '+km(next.d),()=>select(next.index,route.heights.length-1))
 }
 function select(i,j){
  if(inRide||view||working)return
  if(movieURL){feedback.textContent='Clear your attached video before changing sections.';return}
  const plannedWatts=offer?.plan?.watts
  const prior=origins.get(route)??{source:C.identity(route,routeId(route)),offset:0}
  const part=C.section(route,i,j)
  origins.set(part,{source:prior.source,offset:prior.offset+route.len*i/(route.heights.length-1)})
  window.clearForgeTrial?.();window.worksReset?.()
  detach();route=part;reset();preview()
  if(i)scope.value='time'
  else{scope.value='all';mode.value='custom';watts.value=plannedWatts}
  recommend()
  calculate()
 }
 function calculate(){
  if(working||inRide||view)return
  recommend()
  reset()
  if(!minutes.disabled&&(!minutes.value||!minutes.checkValidity())){
   feedback.textContent='Choose 5 to 720 whole minutes.';return
  }
  if(!watts.value||!watts.checkValidity()||+watts.value<30||+watts.value>650){
   feedback.textContent='Choose 30 to 650 whole watts.';return
  }
  const track=route,key=profile(),target=+watts.value,limit=budget()
  working=true;$('coPlan').disabled=true;feedback.textContent='Reading the road…'
  setTimeout(async()=>{
   try{
    const stale=()=>inRide||view||route!==track||key!==profile()||target!==+watts.value||limit!==budget()
    if(stale())return reset()
    const r=ForgeRider(rider)
    const forecast=window.RoadLab?.previewPower?await window.RoadLab.previewPower(track,r,target,stale):
     (window.RoadLab?.simulate??Pacing.simulate)(track,r,target)
    if(stale())return reset()
    const plan=C.plan(track,forecast,limit)
    offer={plan,track,key}
    feedback.textContent=''
    renderPlan(plan,forecast)
   }catch(err){reset(err.message)}
   finally{working=false;$('coPlan').disabled=false}
  },25)
 }
 function chart(plan,track,parent){
  const canvas=add('canvas',parent)
  canvas.width=760;canvas.height=140
  canvas.setAttribute('role','img')
  canvas.setAttribute('aria-label',km(plan.distance)+' of '+km(track.len)+' selected on the elevation profile.')
  const ctx=canvas.getContext('2d'),h=track.heights,n=h.length-1
  let low=Infinity,high=-Infinity
  for(const z of h){low=Math.min(low,z);high=Math.max(high,z)}
  const step=Math.max(1,Math.floor(n/1400))
  ctx.beginPath()
  for(let i=0;i<=n;i+=step)ctx.lineTo(760*i/n,115-(h[i]-low)*100/Math.max(15,high-low))
  ctx.lineTo(760,115-(h[n]-low)*100/Math.max(15,high-low))
  ctx.lineTo(760,140);ctx.lineTo(0,140);ctx.closePath()
  ctx.fillStyle='#41635d';ctx.fill()
  const at=760*plan.distance/track.len
  ctx.save();ctx.clip();ctx.fillStyle='#ff864e';ctx.fillRect(0,0,at,140);ctx.restore()
  ctx.fillStyle='#fff';ctx.fillRect(Math.min(at,757),0,3,140)
 }
 function row(parent,values){
  const line=add('div',parent,null,'co-line')
  for(const v of values)add('span',line,v)
 }
 function renderPlan(plan,forecast){
  const full=plan.whole,target=plan.watts
  const hero=add('div',result,null,'co-hero')
  add('small',hero,full?'Whole route':'Within your time limit')
  add('b',hero,km(plan.distance)+' · '+Math.round(plan.up)+' m ↑')
  add('div',hero,watch(plan.seconds)+' · '+w(target)+' · '+pct(target/rider.ftp)+' FTP')
  chart(plan,route,hero)
  const surface=forecast.routePhysics?forecast.surface+' · ':''
  add('p',result,surface+'Solo estimate at steady power. Stops, drafting and changes in effort affect distance.')
  if(target>rider.ftp)add('p',result,'Above your saved FTP. Check this target before using it.')
  const history=C.suggestion(historyList,rider.ftp,600),longest=history.longest
  if(plan.seconds>Math.max(1800,longest*1.2)){
   const shorter=longest?Math.min(720,Math.floor(longest/60)):30
   const reference=longest?'Longest recent qualifying KICKR ride · '+mins(longest)+'. This plan goes beyond your recent durations.':
    'No qualifying KICKR ride of ten minutes or longer in the last 42 days. This distance assumes steady effort throughout.'
   add('p',result,reference)
   button(result,'Preview '+shorter+' minutes instead',()=>{
    scope.value='time';minutes.value=shorter;calculate()
   })
  }
  if(plan.hardest)add('p',result,'High climbing demand from '+km(plan.hardest.from)+' to '+km(plan.hardest.to)+' · '+Math.round(plan.hardest.up)+' m ↑ over five minutes.')
  const splits=add('details',result)
  add('summary',splits,'Time checks')
  row(splits,['Clock','Distance','Climbed'])
  for(const s of plan.milestones)row(splits,[watch(s.t),km(s.d),Math.round(s.up)+' m'])
  if(!full){
   if(plan.section){
    button(result,'Select first '+km(plan.section.d),()=>select(0,plan.section.index)).className='co-primary'
    add('p',result,'Rounds down to a route sample. Choose a section → Reset restores the original route.')
   }else add('p',result,'The planned distance is shorter than two route intervals. Increase time to select a section.')
  }
  if(!terrain||config.opposition!=='off'){
   add('p',result,'For optional live cues choose Free ride and Terrain, then preview again. Trainer targets stay unchanged.')
   return
  }
  const label=add('label',result,null,'co-pin')
  const pin=add('input',label);pin.id='coPin';pin.type='checkbox'
  label.append('Show pacing cues on my next ride')
  add('p',result,'A ±10% band around '+w(target)+' and a time reminder. You decide when to stop. No automatic shifts or resistance changes.')
 }
 function start(){
  active=null;activeOrigin=null
  if(view||testRoute)return
  activeOrigin=origins.get(route)??{source:C.identity(route,routeId(route)),offset:0}
  const pin=$('coPin')
  if(!pin?.checked)return
  pin.checked=false
  if(!free()||raceState||offer?.track!==route||offer.key!==profile())return
  active=offer.plan
 }
 function cue(){
  if(!active||!inRide)return ''
  const left=active.seconds-elapsed
  if(left<=0)return 'Plan time reached · Save when ready'
  const [low,high]=C.band(active.watts)
  const recent=records.slice(-20)
  const ahead=recent.length>=10&&recent.reduce((sum,r)=>sum+r[2],0)/recent.length>high
  const text=Engine.grade(route,dist)<-3?'Descent · coast if preferred':ahead?'Above plan · '+w(active.watts):low+'–'+w(high)
  return text+' · '+watch(left)+' left'
 }
 function summary(){
  if(!activeOrigin||view||testRoute)return null
  return {...activeOrigin,metres:dist,watts:active?.watts,seconds:active?.seconds,distance:active?.distance}
 }
 // Reopen archived courses even if the GPX was never saved to the route library.
 async function continueRide(r,button){
  button.disabled=true
  try{
   if(movieURL)throw Error('Clear the video in Ride first')
   const saved=await samples('get','course-'+r.started)
   if(inRide||view!==2||cinema.open||!button.isConnected)return
   if(!saved)throw Error('Course unavailable')
   const original={...saved,...makeRoute(saved.name,saved.type,saved.len,saved.heights)}
   const full=book.find(a=>C.identity(a,routeId(a))===r.coach?.source)
   const a=full??original
   const metres=(full?r.coach.offset:0)+(r.coach?.metres??Number(r.km)*1000)
   const n=a.heights.length-1,i=Math.floor(n*metres/a.len)
   if(!(i>=1&&i<=n-2))throw Error('Too little road left to continue')
   if(inRide||view!==2||movieURL||working)return
   setRoute(a,full?.key??'')
   section.open=true
   select(i,n)
   requestAnimationFrame(()=>section.scrollIntoView({block:'start'}))
  }catch(error){button.textContent=error.message}
  finally{button.disabled=false}
 }
 function review(card,r){
  if(r.mode!=='KICKR'||!r.started||r.precision?.response)return
  const box=add('details',card,null,'co-review')
  add('summary',box,'Ride coach · Effort review')
  let loaded=false
  box.ontoggle=async()=>{
   if(!box.open||loaded)return
   loaded=true
   const status=add('p',box,'Reading this ride…')
   try{
    if(typeof savingRides!=='undefined')await savingRides.get(r.started)
    const rows=await samples('get',r.started)
    const report=C.review(rows,r)
    if(!report)throw Error('No second-by-second data saved for this ride.')
    const plan=r.coach
    status.textContent=w(report.watts)+' average · '+watch(report.seconds)+' recorded · '+pct(report.coverage)+' heart rate coverage'
    if(report.interrupted)add('p',box,'Power interruptions or incomplete rows. Treat these splits as partial evidence.')
    if(report.inBand!=null)add('p',box,'Plan '+w(plan.watts)+' · '+pct(report.inBand)+' of recorded time within ±10%. Includes coasting. Planned '+km(plan.distance)+' in '+watch(plan.seconds)+'.')
    if(report.seconds>300)add('p',box,'Opening five minutes · '+w(report.opening)+(report.opening>1.1*report.watts?' · Higher than your ride average. Compare the opening gradient before changing your pace.':''))
    row(box,['Until','Distance','Power','HR'])
    for(const s of report.splits)row(box,[watch(s.start+s.t),km(s.d),w(s.j/s.t),s.hrTime>=.75*s.t?Math.round(s.beats/s.hrTime):'—'])
    if(r.courseReplay&&report.terrain.length>1){
     add('p',box,'Power includes coasting. Cadence includes only pedalling. Grades from ±2% count as hills.')
     row(box,['Terrain','Time','Power','Cadence'])
     for(const s of report.terrain)row(box,[s.label,watch(s.t),w(s.j/s.t),s.turning?Math.round(s.rev/s.turning)+' rpm':'—'])
    }
    const h=report.paired
    if(h)add('p',box,'At similar power and cadence near '+w(h.watts)+', late heart rate was '+(h.delta>0?'+':'')+Math.round(h.delta)+' bpm relative to the start. Median across '+h.pairs+' matched minute pairs. Temperature and conditions can differ.')
    else if(report.coverage>0)add('p',box,'No matched heart rate comparison. Needs 12 minutes, reliable power and three pairs of steady minutes at similar power and cadence.')
    else add('p',box,'Pair a heart rate strap under Sensors to compare early and late efforts.')
    if(r.courseReplay&&!r.complete&&Number(r.km)>=.1&&!r.imported){
     const next=button(box,'Preview remaining route',()=>continueRide(r,next))
     next.className='widebutton'
    }
   }catch(err){status.textContent=err.message;loaded=false}
  }
 }
 const shortcut=button($('review').parentElement,'Plan my route by time',()=>{
  tab(0);section.open=true
  requestAnimationFrame(()=>section.scrollIntoView({block:'start'}))
 })
 shortcut.className='widebutton'
 $('review').after(shortcut)
 section.ontoggle=observe(refresh)
 // Changes to trainer pairing and surface can update routeInfo without a full preview.
 for(const id of ['powerBasis','roadResponse','roadModel','airTemp','airHumidity','courseSurface'])
  $(id)?.addEventListener('change',observe(refresh))
 for(const el of [mode,minutes,scope,watts])el.oninput=()=>{reset();recommend()}
 $('coPlan').onclick=calculate
 // A malformed history item must never interrupt the trainer control loop.
 function observe(fn){
  return (...args)=>{
   try{return fn(...args)}
   catch{active=null;activeOrigin=null;reset('Ride coach unavailable. Your ride can continue.')}
  }
 }
 return {refresh:observe(refresh),start:observe(start),cue:observe(cue),summary:observe(summary),review:observe(review)}
})()
