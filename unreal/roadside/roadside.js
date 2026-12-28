// The simulator can use a favourite or the full route behind the current
// section. The ordinary trainer start button and pairing path are separate.
;(()=>{
 if(window.Bike||!$('pcPanel'))return
 const cape=book.find(a=>a.cape&&a.len>108000&&!a.reverse)
 const scenes=[
  {id:'peak',name:'Chapman’s Peak',start:80,light:1,lens:'bank',caption:'South Africa · Golden hour'},
  {id:'city',name:'Cape Town',start:.12,light:0,lens:'verge',caption:'South Africa · City streets'},
  {id:'stelvio',name:'Passo dello Stelvio',start:11.48,light:0,lens:'verge',caption:'Italy · Alpine climb'}
 ].filter(a=>a.id==='stelvio'?$('load-stelvio'):cape)
 const panel=$('pcPanel'),box=document.createElement('div')
 box.id='tarmac'
 box.innerHTML='<div class="tmPlaces" role="group" aria-label="Demo location"></div>'+
  '<details id="rsPick"><summary>Choose a start on your route</summary>'+
  '<strong id="rsName"></strong><div class="rsStart">'+
  '<label>Start · km<input type="number" inputmode="decimal" min="0" step=".001" id="rsKm"></label>'+
  '<label><span id="rsReadout"></span><input type="range" id="rsPosition" aria-label="Demo position in metres" min="0" step="1"></label></div>'+
  '<p id="rsShort" hidden>Choose a route at least 500 m long with enough elevation samples.</p></details>'+
  '<div class="tmControls"><label>Camera<select id="tmView"><option value="verge">Left verge</option><option value="bank">Right verge</option><option value="contact">Fork camera</option><option value="eyes">Rider’s eye</option><option value="chase">Chase</option><option value="wheel">Rear wheel</option></select></label>'+
  '<label>Demo weather<select id="tmSky"><option value="0">Clear</option><option value="2">Rain</option><option value="1">Mist</option></select></label>'+
  '<button type="button" id="tmPlay">Start 500 m demo →</button></div>'+
  '<p id="tmNote" role="status" hidden></p>'
 panel.append(box)
 const list=box.querySelector('.tmPlaces'),go=$('tmPlay'),note=$('tmNote'),lens=$('tmView')
 const section=$('rsPick'),km=$('rsKm'),slider=$('rsPosition')
 let choice=scenes[0],chosen=false,busy=false,course,latest
 const live=()=>panel.dataset.state==='live'&&passReady()&&!$('pcVideo').hidden
 const blocked=()=>typeof connected==='undefined'||connected||!!window.Bike||!!testRoute
 const message=text=>{note.textContent=text;note.hidden=!text}
 function sync(){
  box.hidden=$('library').hidden||panel.dataset.state!=='live'
  go.disabled=busy||blocked()||(section.open?(!course||km.disabled||!km.value||!km.validity.valid||!sectionAt(course,km.valueAsNumber).ok):!choice)
 }
 function sectionAt(a,start){
  const step=a.len/(a.heights.length-1)
  const i=Math.round(start*1000/step),j=Math.round((start+.5)*1000/step)
  const length=(j-i)*step
  return {i,j,begin:i*step,end:j*step,length,ok:i>=0&&j<a.heights.length&&j-i>=2&&Math.abs(length-500)<=22}
 }
 function previewDistance(){
  const valid=km.value&&km.validity.valid&&!km.disabled
  const pos=Math.round(km.valueAsNumber*1000)
  if(valid){
   slider.value=String(pos)
   const part=sectionAt(course,pos/1000)
   const grade=Engine.grade(course,part.begin)
   $('rsReadout').textContent=part.ok?
    (part.begin/1000).toFixed(3)+'–'+(part.end/1000).toFixed(3)+' km  ·  '+Math.round(part.length)+' m  ·  '+(grade>0?'+':'')+grade.toFixed(1)+'% start':
    'Too few points here. Choose another start.'
  }else $('rsReadout').textContent='Choose 0 to '+km.max+' km'
  sync()
 }
 function track(){
  if(!section.open||!sourceRoute||sourceRoute===course)return
  course=sourceRoute
  latest=Math.floor(course.len-500)
  const viable=latest>=0&&course.heights?.length>=3
  $('rsName').textContent=course.name+'  ·  '+(course.len/1000).toFixed(2)+' km'
  $('rsShort').hidden=viable
  km.disabled=slider.disabled=!viable
  slider.max=String(Math.max(0,latest))
  km.max=String(Math.max(0,latest)/1000)
  const from=route===course?scout.pos:((route.startKm||0)-(course.startKm||0))*1000
  km.value=String(Math.max(0,Math.min(latest,Math.round(from||0)))/1000)
  previewDistance()
 }
 function highlight(){
  for(const card of list.children)card.setAttribute('aria-pressed',String(!section.open&&card.id==='tm-'+choice?.id))
  go.setAttribute('aria-label','Start 500 m demo on '+(section.open?course?.name:choice?.name))
  message('')
  sync()
 }
 function pick(next){
  if(busy)return
  choice=next
  section.open=false
  if(!chosen)lens.value=next.lens
  highlight()
 }
 lens.onchange=()=>{chosen=true}
 for(const a of scenes){
  const card=document.createElement('button')
  card.type='button'
  card.id='tm-'+a.id
  card.style.backgroundImage='linear-gradient(0deg,#00120fee,transparent 98%),url("roadside-'+a.id+'.jpg")'
  card.innerHTML='<strong>'+a.name+'</strong><span>'+a.caption+'</span>'
  card.onclick=()=>pick(a)
  list.append(card)
 }
 section.ontoggle=()=>{course=null;track();highlight()}
 km.oninput=previewDistance
 slider.oninput=()=>{km.value=String(+slider.value/1000);previewDistance()}
 if(choice)pick(choice)
 else section.open=true
 const observer=new MutationObserver(sync)
 observer.observe($('library'),{attributes:true,attributeFilter:['hidden']})
 observer.observe(panel,{attributes:true,attributeFilter:['data-state']})
 new MutationObserver(()=>{if(section.open&&course!==sourceRoute){track();highlight()}})
   .observe($('title'),{childList:true})
 sync()
 go.onclick=async()=>{
  if(busy||inRide||view||blocked())return
  if(!live())return message('Connect to the PC renderer first.')
  if(movieURL)return message('Clear the selected ride video before starting a road demo.')
  if(section.open&&(course!==sourceRoute||km.disabled||!km.value||!km.validity.valid))return message('Choose a valid start distance.')
  const a=section.open?{id:'custom',start:km.valueAsNumber,light:Number($('pcSun').value)}:choice
  if(!a)return
  busy=true
  sync()
  message('')
  go.textContent='Loading road…'
  try{
   stopScout()
   if(a.id==='stelvio')$('load-stelvio').click()
   else if(a.id!=='custom')setRoute(cape,cape.key)
   if(a.id==='stelvio'&&!/Stelvio/i.test(route.name))throw Error('Stelvio is unavailable.')
   if(!sectionAt(sourceRoute,a.start).ok)throw Error('This route has too few samples for a 500 m section here.')
   $('begin').value=String(a.start)
   $('end').value=String(a.start+.5)
   const old=route
   cut()
   if(route===old||Math.abs(route.len-500)>22)throw Error('Could not load that section.')
   config.opposition=$('opposition').value='off'
   $('raceHint').hidden=true
   $('sbDirector').value='manual'
   $('sbDirector').dispatchEvent(new Event('change'))
   config.camera=$('camera').value=lens.value
   $('pcSun').value=String(a.light)
   $('pcWeather').value=$('tmSky').value
   $('hDay').value=$('hSky').value='0'
   preview()
   const current=route
   for(let n=0;n<130;n++){
    await new Promise(r=>setTimeout(r,100))
    if(view||inRide||route!==current||blocked()||movieURL)return
    if(n>=6&&live()&&$('pcVideo').readyState>=2&&window.roadsideLoaded(current)){
     startRide()
     return
    }
   }
   message('The PC did not load this road. Reconnect and try again.')
  }catch(e){message(e.message)}
  finally{busy=false;go.textContent='Start 500 m demo →';sync()}
 }
})()
