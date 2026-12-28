// A desktop-only, deliberately simulated 500 m ride on the live renderer.
;(() => {
 if(window.Bike||!$('pcPanel'))return
 const cape=book.find(a=>a.cape&&a.len>108000&&!a.reverse)
 if(!cape||!$('load-stelvio'))return
 const scenes=[
  {id:'peak',name:'Chapman’s Peak',start:80,light:1,caption:'South Africa · Golden hour'},
  {id:'city',name:'Cape Town',start:.12,light:0,caption:'South Africa · City streets'},
  {id:'stelvio',name:'Passo dello Stelvio',start:11.48,light:0,caption:'Italy · Alpine climb'}
 ]
 let choice=scenes[0],busy=false
 const box=document.createElement('div')
 box.id='tarmac'
 box.innerHTML='<div class="tmPlaces" role="group" aria-label="Demo location"></div>'+
  '<div class="tmControls"><label>Camera<select id="tmView"><option value="contact">Fork camera</option><option value="eyes">Rider’s eye</option><option value="chase">Chase</option><option value="wheel">Rear wheel</option></select></label>'+
  '<label>Demo weather<select id="tmSky"><option value="0">Clear</option><option value="2">Rain</option><option value="1">Mist</option></select></label>'+
  '<button type="button" id="tmPlay">Start 500 m demo →</button></div>'+
  '<p id="tmNote" role="status" hidden></p>'
 $('pcPanel').append(box)
 const list=box.querySelector('.tmPlaces'),go=$('tmPlay'),note=$('tmNote')
 function pick(next){
  if(busy)return
  choice=next
  for(const card of list.children)card.setAttribute('aria-pressed',String(card.id==='tm-'+next.id))
  go.setAttribute('aria-label','Start 500 m demo on '+next.name)
  note.hidden=true
 }
 for(const a of scenes){
  const card=document.createElement('button')
  card.type='button'
  card.id='tm-'+a.id
  card.style.backgroundImage='linear-gradient(0deg,#00120fee,transparent 98%),url("tarmac-'+a.id+'.jpg")'
  card.innerHTML='<strong>'+a.name+'</strong><span>'+a.caption+'</span>'
  card.onclick=()=>pick(a)
  list.append(card)
 }
 pick(choice)
 const live=()=>$('pcPanel').dataset.state==='live'&&passReady()&&!$('pcVideo').hidden
 function sync(){
  box.hidden=$('library').hidden||$('pcPanel').dataset.state!=='live'
  go.disabled=busy||typeof connected==='undefined'||connected||!!window.Bike
 }
 const observer=new MutationObserver(sync)
 observer.observe($('library'),{attributes:true,attributeFilter:['hidden']})
 observer.observe($('pcPanel'),{attributes:true,attributeFilter:['data-state']})
 sync()
 go.onclick=async()=>{
  if(busy||inRide||view||connected||window.Bike||testRoute)return
  function message(text){note.hidden=false;note.textContent=text}
  if(!live())return message('Connect to the PC renderer first.')
  if(movieURL)return message('Clear the selected ride video before starting a road demo.')
  busy=true
  sync()
  const a=choice
  go.textContent='Loading road…'
  try{
   stopScout()
   if(a.id==='stelvio')$('load-stelvio').click()
   else setRoute(cape,cape.key)
   if(a.id==='stelvio'&&!/Stelvio/i.test(route.name))throw Error('Stelvio is unavailable.')
   $('begin').value=String(a.start)
   $('end').value=String(a.start+.5)
   cut()
   if(Math.abs(route.len-500)>22)throw Error('Could not load that section.')
   config.opposition=$('opposition').value='off'
   $('raceHint').hidden=true
   $('sbDirector').value='manual'
   $('sbDirector').dispatchEvent(new Event('change'))
   config.camera=$('camera').value=$('tmView').value
   $('pcSun').value=String(a.light)
   $('pcWeather').value=$('tmSky').value
   $('hDay').value=$('hSky').value='0'
   preview()
   const current=route
   // Let the PC acknowledge the changed profile. Never fall back to the
   // local renderer or start if a device, course or user action intervened.
   for(let n=0;n<60;n++){
    await new Promise(r=>setTimeout(r,100))
    if(view||inRide||route!==current||connected||window.Bike||movieURL)return
    if(n>=6&&live()&&$('pcVideo').readyState>=2&&$('mLayers').textContent.includes('Road map on PC')){
     note.hidden=true
     startRide()
     return
    }
   }
   message('The PC did not load this road. Reconnect and try again.')
  }catch(e){message(e.message)}
  finally{busy=false;go.textContent='Start 500 m demo →';sync()}
 }
})()
