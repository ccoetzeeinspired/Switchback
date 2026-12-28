// The film is a view of route distance. A slow decoder never advances the rider,
// alters the trainer command, or relaxes the PC link's normal pause checks.
window.Footage=(()=>{
 const film=$('video'),clock=$('filmClock'),csv=$('filmCSV'),note=$('filmNote')
 const preview=$('filmPreview'),editor=$('filmEditor'),strip=$('filmStrip').getContext('2d')
 const source=$('filmSource'),storage='switchback-film-v1'
 let plan=null,owner=null,clip=null,lastSeek=-Infinity,starting=false
 const explain='Save timing keeps one set of landmarks locally. Select the same route and video to restore it.'
 const mapped=()=>clock.value==='marks'
 function signature(){
  const file=$('film').files[0]
  return [Math.round(route.len*100),route.reverse===true,route.heights.length,
   routeId(route),Math.round(film.duration*100),file?.size,file?.lastModified].join('|')
 }
 function saved(){
  try{
   const record=JSON.parse(localStorage.getItem(storage))
   return record&&record.key===signature()&&typeof record.csv==='string'?record.csv:null
  }catch{return null}
 }
 function hidePreview(){
  preview.pause()
  if(preview.hasAttribute('src')){preview.removeAttribute('src');preview.load()}
  $('filmPreviewBox').hidden=true
  $('filmInspect').textContent='Find landmarks in the video'
 }
 function off(){
  if(!film.paused||starting)film.pause()
  clip=null;lastSeek=-Infinity
  film.classList.remove('filmOverlay')
  film.style.height=''
  film.hidden=true
 }
 function reset(){
  off();hidePreview()
  source.hidden=true
  plan=owner=null
  csv.value='';clock.value='whole'
  editor.hidden=true
  $('filmEnds').hidden=false
  $('syncLabel').hidden=!route?.times
  $('filmOffset').value=0;$('filmAlignState').textContent='';$('filmAuto').open=false
  $('filmGroup').value=1;$('filmMetres').value=0
  note.textContent=explain
 }
 function prepare(){
  plan=null
  if(!movieURL||editor.hidden)return false
  const mode=mapped()
  $('filmEnds').hidden=mode
  $('syncLabel').hidden=mode||!route.times
  $('filmMap').hidden=!mode
  if(!mode)hidePreview()
  const status=$('filmStatus'),fit=$('filmFit')
  strip.clearRect(0,0,600,12)
  try{
   if(owner!==route)throw Error('Select this route’s video again.')
   if(mode)plan=FilmTiming.parseCSV(csv.value,route.len,film.duration)
   else{
    const a=parseFloat($('inTime').value),b=parseFloat($('outTime').value)
    if(b>film.duration+.01)throw Error('Out time is beyond the video.')
    plan=FilmTiming.continuous(route.len,a,Math.min(b,film.duration),$('syncGPX').checked?route.times:null)
   }
   const f=FilmTiming.coverage(plan)
   $('filmClips').textContent=plan.clips+' clip'+(plan.clips===1?'':'s')
   $('filmLength').textContent=(f.length/1000).toFixed(2)+' km · '+Math.round(f.percent)+'% filmed'
   const speed=v=>Number.isFinite(v)?Math.round(v):'—'
   const pace=speed(f.slow)===speed(f.fast)?speed(f.fast):speed(f.slow)+'–'+speed(f.fast)
   const gap=route.len-f.length
   status.textContent='Recorded speed '+pace+' km/h. '+(gap>.01?(gap/1000).toFixed(2)+' km of gaps use scenery. ':'')+
    (f.slow<3||f.fast>100?'Check timing. Very slow or fast sections may skip.':'Playback follows your virtual speed.')
   for(const s of plan.spans){
    strip.fillStyle=s.clip%2?'#ff985c':'#b5e3d4'
    strip.fillRect(600*s.a/route.len,0,Math.max(.5,600*(s.b-s.a)/route.len),12)
   }
   delete fit.dataset.error
   return true
  }catch(e){
   fit.dataset.error='true'
   $('filmLength').textContent=mode?'Check landmarks':'Check timing'
   $('filmClips').textContent=''
   status.textContent=e.message
   return false
  }
 }
 function ready(){
  owner=route
  $('filmAuto').hidden=!route.coords?.length
  editor.hidden=false
  $('filmRestore').hidden=$('filmForget').hidden=saved()==null
  if(!$('filmRestore').hidden){
   clock.value='marks';csv.value=saved()
   note.textContent='Restored local landmarks. Check the first and last timestamps before riding.'
  }
  prepare()
 }
 function begin(){
  hidePreview()
  if(prepare())return true
  statusMsg('Video timing · '+$('filmStatus').textContent)
  editor.closest('details').open=true;editor.scrollIntoView({block:'center'})
  return false
 }
 $('filmInspect').onclick=()=>{
  if(!$('filmPreviewBox').hidden)return hidePreview()
  $('filmPreviewBox').hidden=false
  preview.src=movieURL
  $('filmInspect').textContent='Close preview'
 }
 $('filmMark').onclick=()=>{
  preview.pause()
  const d=$('filmMetres').valueAsNumber,c=$('filmGroup').valueAsNumber
  if(preview.readyState<1||preview.seeking){note.textContent='Wait for the frame to load.';return}
  if(!(d>=0&&d<=route.len&&Number.isSafeInteger(c)&&c>=1)){note.textContent='Check distance and clip number.';return}
  const row=[d,+preview.currentTime.toFixed(3),c].join(', ')
  csv.value=(csv.value.trim()?csv.value.trim()+'\n':'')+row
  csv.scrollTop=csv.scrollHeight
  note.textContent='Frame added at '+d+' m. Edit the list to correct a point.'
  prepare()
 }
 for(const id of ['filmClock','filmCSV','inTime','outTime','syncGPX'])$(id).addEventListener('input',prepare)
 $('filmMatch').onclick=()=>$('filmGPS').click()
 $('filmGPS').onchange=async e=>{
  const file=e.target.files[0],url=movieURL,status=$('filmAlignState')
  e.target.value=''
  if(!file)return
  try{
   status.textContent='Matching GPS points locally…'
   if(file.size>8000000)throw Error('Use a camera GPX under 8 MB.')
   const text=await file.text()
   if(url!==movieURL||inRide)return
   const result=FilmMatch.gpx(text,route,film.duration,$('filmOffset').valueAsNumber)
   FilmTiming.parseCSV(result,route.len,film.duration)
   csv.value=result;clock.value='marks';prepare()
   status.textContent='Estimated from your track. Check the first and last landmarks, especially near parallel roads.'
   note.textContent=explain
  }catch(error){status.textContent=error.message}
 }
 $('filmImport').onclick=()=>$('filmFile').click()
 $('filmFile').onchange=async e=>{
  const file=e.target.files[0],url=movieURL
  e.target.value=''
  if(!file)return
  try{
   if(file.size>300000)throw Error('Choose a timing CSV under 300 kB.')
   const text=await file.text()
   if(url!==movieURL||inRide)return
   FilmTiming.parseCSV(text,route.len,film.duration)
   csv.value=text;clock.value='marks';prepare();note.textContent='Timing imported. '+explain
  }catch(error){note.textContent='Import failed. '+error.message}
 }
 $('filmStore').onclick=()=>{
  if(!prepare())return
  try{
   localStorage.setItem(storage,JSON.stringify({key:signature(),csv:csv.value}))
   $('filmRestore').hidden=$('filmForget').hidden=false;note.textContent='Timing saved locally. Reattach the same video to restore.'
  }catch{note.textContent='Timing could not be saved. It still works for this ride.'}
 }
 $('filmForget').onclick=()=>{
  try{
   localStorage.removeItem(storage)
   $('filmRestore').hidden=$('filmForget').hidden=true
   note.textContent='Saved timing removed. The current edit is still active.'
  }catch{note.textContent='Could not remove saved timing.'}
 }
 $('filmRestore').onclick=()=>{
  const last=saved()
  if(last==null){note.textContent='Saved timing no longer matches.';return}
  csv.value=last;prepare();note.textContent='Restored saved landmarks.'
 }
 editor.closest('details').addEventListener('toggle',e=>{if(!e.target.open)hidePreview()})
 function follow(a,d,pc){
  const use=owner===a&&plan&&inRide&&!view&&!testRoute&&movieURL&&film.readyState>0
  const p=use&&FilmTiming.sample(plan,d)
  source.hidden=!use
  if(!p){
   if(clip!==null)off()
   if(use)source.textContent=(pc?'Unreal':'Scenery')+' · outside filmed section'
   return false
  }
  const now=performance.now(),enter=clip!==p.clip
  const action=FilmTiming.control(p,film.currentTime,velocity,running,enter,film.seeking,now-lastSeek)
  if(action.seek){
   film.currentTime=Math.min(p.t,Math.max(0,film.duration-.001));lastSeek=now
  }
  clip=p.clip
  // Leave the PC video in the normal flow so WebRTC frame callbacks, motion
  // tracking and the host watchdog continue even with a local clip on top.
  const overlay=pc&&$('pcVideo')
  film.classList.toggle('filmOverlay',!!overlay)
  if(overlay){
   const h=overlay.clientHeight+'px'
   if(film.style.height!==h)film.style.height=h
  }else film.style.height=''
  const waiting=film.seeking||film.readyState<2
  film.hidden=waiting&&!!overlay
  $('gl').hidden=$('road').hidden=true
  if(action.pause||waiting){
   if(!film.paused&&action.pause)film.pause()
  }else{
   if(Math.abs(film.playbackRate-action.rate)>.01)film.playbackRate=action.rate
   if(film.paused&&!starting){
    const url=movieURL
    starting=true
    film.play().catch(e=>{
     if(e.name!=='AbortError'&&inRide&&running&&url===movieURL){
      detach();statusMsg('Video unavailable. Returning to scenery.')
     }
    }).finally(()=>{starting=false})
   }
  }
  const label='Film '+p.clip+' · '+fmt(p.t)+' · '+(waiting?'syncing':action.pause?'held':action.rate.toFixed(2)+'×')
  if(label!==source.textContent)source.textContent=label
  return true
 }
 return {ready,reset,begin,follow}
})()
