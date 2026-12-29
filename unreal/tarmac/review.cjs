// QA uses a disposable browser and the real local host, never Android or BLE.
'use strict'
const {grab,record,location,withHost,scrub}=require('../meridian/review.cjs')
const {out}=require('./stage.cjs')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const has=s=>process.argv.includes('--'+s)
const before=has('before')
const identity=has('identity')
const streets=identity||has('streets')
const atmosphere=has('atmosphere')||streets
const landscapes=has('landscapes')||atmosphere
const roadside=has('roadside')||landscapes
const dest=path.join(out,identity?'IdentityReview':streets?'StreetsReview':atmosphere?'AtmosphereReview':landscapes?'LandscapesReview':roadside?'RoadsideReview':'TarmacReview')
const pair=identity?['streets','identity']:streets?['atmosphere','streets']:atmosphere?['landscapes','atmosphere']:landscapes?['roadside','landscapes']:roadside?['tarmac','roadside']:['meridian','tarmac']
const folder=path.join(dest,pair[before?0:1])
const places=[
 // Id, start in metres, sun, camera, weather
 ['city',122,0,'eyes',0],
 ['peak',80000,1,'chase',0],
 ['stelvio',11480,0,'wheel',0]
]
if(landscapes){
 places[1]=['avenue',6000,0,'chase',0]
 places[2][3]='eyes'
 places.push(['valley',20000,0,'eyes',0])
}
const shots=[
 ...places.slice(0,2),
 ['rain',122,0,'eyes',2],
 ['fork',80060,1,'contact',0],
 ['water',312,0,'contact',2],
 ...places.slice(2),
 ['summit',11600,0,'contact',0]
]
if(roadside){
 shots.find(a=>a[0]==='fork').splice(1,3,80062,1,'bank')
 shots.find(a=>a[0]==='water').splice(1,3,132,0,'verge')
 shots.find(a=>a[0]==='summit').splice(1,3,11516,0,'verge')
}
if(landscapes){
 shots.find(a=>a[0]==='rain').splice(0,5,'promenade',108000,0,'eyes',0)
 shots.find(a=>a[0]==='water').splice(1,3,108085,0,'verge')
 shots.find(a=>a[0]==='summit').splice(1,3,11620,0,'chase')
 shots.find(a=>a[0]==='fork').splice(1,3,80062,1,'eyes')
}
// Keep clip IDs stable for capture, cleanup and edit lists across editions.
if(atmosphere){
 const locations={
  city:[80062,1,'eyes',0],avenue:[30000,0,'eyes',0],
  promenade:[108000,2,'eyes',0],stelvio:[11480,0,'eyes',0],
  valley:[20000,1,'eyes',0],fork:[95000,1,'chase',0],
  water:[80060,1,'bank',0],summit:[20000,0,'chase',0]
 }
 for(const s of shots)s.splice(1,4,...locations[s[0]])
}
if(streets){
 const locations={
  city:[31390,0,'eyes',0],avenue:[30771,0,'eyes',0],
  promenade:[108035,2,'eyes',0],stelvio:[72590,1,'eyes',0],
  valley:[774,0,'eyes',0],fork:[108038,1,'chase',0],
  water:[757,0,'verge',0],summit:[25710,0,'chase',0]
 }
 for(const s of shots)s.splice(1,4,...locations[s[0]])
}
if(identity){
 const {stops}=require('../identity/shots.cjs')
 for(const shot of shots){
  const [m,l,cam]=stops[shot[0]]
  shot.splice(1,4,m,l,cam,0)
 }
}
async function choose(page,name){
 await page.evaluate(pass=>{
  if(inRide)finish(true)
  if(view)tab(0)
  if(pass)$('load-stelvio').click()
  else {
   const a=book.find(a=>a.cape&&a.len>108000&&!a.reverse)
   setRoute(a,a.key)
   preview()
  }
 },(identity&&name==='alpine')||(!streets&&name==='stelvio')||(!atmosphere&&name==='summit'))
 await page.waitForTimeout(700)
}
async function confirmSection(page,metres){
 // A slow seek may still be sending valid video from a previous stop.
 // Require the actual renderer tile plus three freshly decoded frames.
 const expected=Math.floor(metres/128)
 const log=path.join(out,identity&&!before?'Identity/Saved/Identity.log':(identity||streets&&!before)?'Streets/Saved/Streets.log':'Atmosphere/Saved/Atmosphere.log')
 for(let n=0;n<60;n++){
  const tile=[...fs.readFileSync(log,'utf8').matchAll(/Roadside tile (\d+) placed /g)].at(-1)
  if(tile&&Number(tile[1])===expected){
   const initial=await page.evaluate(()=>$('pcVideo').getVideoPlaybackQuality().totalVideoFrames)
   await page.waitForFunction(prev=>$('pcVideo').getVideoPlaybackQuality().totalVideoFrames>prev+3,initial,{timeout:5500})
   console.log('Confirmed tile',expected,'at',metres)
   return
  }
  if(n===19)await page.evaluate(pos=>{stopScout();Object.assign(scout,{pos,course:route,mode:'road'});scoutDraw()},metres)
  await page.waitForTimeout(175)
 }
 throw Error('No renderer confirmation for tile '+expected)
}
async function settle(page,metres){
 // A live signal can precede the async terrain mesh after a long seek.
 // In Atmosphere we can test the actual renderer tile and the decoded
 // frame counter. A sunlit road may have no dark foreground pixels.
 await page.waitForTimeout(1600)
 if((streets||atmosphere&&!before)&&Number.isFinite(metres)){
  await confirmSection(page,metres)
  await page.waitForTimeout(310)
  return
 }
 await page.waitForFunction(()=>{
  const v=$('pcVideo')
  if(!passReady()||v.hidden||v.videoWidth<1280)return false
  const c=document.createElement('canvas')
  c.width=96;c.height=32
  const ctx=c.getContext('2d')
  ctx.drawImage(v,v.videoWidth*.2,v.videoHeight*.73,v.videoWidth*.6,v.videoHeight*.23,0,0,c.width,c.height)
  const rgba=ctx.getImageData(0,0,c.width,c.height).data
  let dark=0
  for(let i=0;i<rgba.length;i+=4)if(rgba[i]+2*rgba[i+1]+rgba[i+2]<410)dark++
  return dark>50
 },null,{polling:250,timeout:11000})
 await page.waitForTimeout(280)
}
async function ride(page,shot){
 const [name,d,sun,cam,weather]=shot
 await choose(page,name)
 await location(page,d,sun,cam,weather)
 const state=await page.evaluate(()=>[route.len,$('mLayers').textContent,scout.pos])
 assert.ok(state[0]>d&&Math.abs(state[2]-d)<2,state.join(' '))
 assert.ok(state[1].includes('Satellite colour'),state[1])
 if(landscapes||has('sample')||['city','peak','stelvio','rain'].includes(name))await settle(page,d)
 await grab(page,name+'-still',folder)
 console.log('Preview',name,Math.round(state[0]),state[2])
 if(has('sample')){
  for(const dx of [125,250,375,499]){
   await location(page,d+dx,sun,cam,weather)
   await settle(page,d+dx)
   await grab(page,name+'-'+dx,folder)
  }
  return
 }
 if((!has('movie')&&!has('quick')&&!has('probe'))||name==='valley')return
 if(streets){
  // Seek inside the simulated ride. Cutting a new route here inserts a
  // festival, two rows of fans and a start arch at every comparison point.
  await page.evaluate(start=>{
   if(connected||window.Bike||inRide||view||!route.cape||route.len<108000)throw Error('Full simulated Cape course required')
   startRide()
   if(!running||real)throw Error('Cannot seek a live ride')
   dist=start-10
  },d)
  await page.waitForFunction(start=>running&&!real&&passReady()&&dist>=start&&$('pcVideo').readyState>=2,d,{timeout:23000})
 }else{
  await page.evaluate(()=>{
   const len=route.len,position=scout.pos
   $('fromHere').click()
   if(Math.abs(route.len-(len-position))>22)throw Error('Incorrect segment')
   if(route.fineCoords&&Math.abs(route.fineCoords[0][0]-route.coords[0][0])>1e-6)throw Error('Coordinates')
   startRide()
  })
  await page.waitForFunction(()=>running&&!real&&passReady()&&dist>9&&$('pcVideo').readyState>=2,null,{timeout:23000})
 }
 const stats=await page.evaluate(()=>[config.camera,horizonClock().weather,dist,passReady(),$('pcVideo').videoWidth])
 if(streets)assert.ok(Math.abs(stats[2]-d)<2,'Late simulated course seek')
 assert.equal(stats[0],cam)
 assert.ok(Math.abs(stats[1]-weather)<.02)
 assert.equal(stats[4],1920)
 await grab(page,name,folder)
 if(has('probe')){
  for(let k=0;k<3;k++){
   const snapshot=await sample(page)
   await page.waitForTimeout(4000)
   await report(page,name+' play',snapshot)
  }
 }
 if(has('movie')){
  const snapshot=await sample(page)
  const data=await (has('native')?require('./stream.cjs').capture:record)(page,name,7,folder)
  await report(page,name+' rec',snapshot)
  fs.writeFileSync(path.join(folder,name+'.json'),JSON.stringify({start:stats[2],...(atmosphere?{distanceM:d,sun,cam,weather,...(streets?{fullCourse:true}:{})}:{}),...data}))
 }
 await page.evaluate(()=>finish(true))
}
async function setupPage(page){
 if(has('native'))await page.addInitScript(require('./stream.cjs').loopback)
 await page.addInitScript(()=>{
  const NativePeer=window.RTCPeerConnection
  window.RTCPeerConnection=class extends NativePeer{
   constructor(...args){super(...args);window.qaPeer=this}
  }
 })
}
async function sample(page){
 return page.evaluate(async()=>{
  const stats=await window.qaPeer.getStats()
  const r=[...stats.values()].find(x=>x.type==='inbound-rtp'&&x.kind==='video')
  const q=$('pcVideo').getVideoPlaybackQuality()
  return [performance.now()/1000,r.bytesReceived/125000,r.framesReceived,r.framesDecoded,r.framesDropped,r.packetsLost,r.totalDecodeTime,r.totalFreezesDuration||0,q.totalVideoFrames,q.droppedVideoFrames,r.qpSum||0]
 })
}
async function report(page,name,prev){
 const cur=await sample(page)
 const [t,b,received,decoded,drops,lost,decode,freeze,total,skip,qp]=cur.map((x,i)=>x-prev[i])
 const row=[b/t,received/t,decoded/t,drops,lost,1000*decode/decoded,freeze,total/t,skip,qp/decoded]
 console.log(name,'Mb/s rx decode drop lost ms freeze presented skip QP',row.map(v=>v.toFixed(1)).join(' '))
}
async function run(page){
 await page.waitForFunction(()=>$('pcStatus').textContent.includes('ready to ride'),null,{timeout:40000})
 await page.evaluate(()=>tab(0))
 await page.waitForTimeout(1300)
 if(identity&&has('alpine')){
  await choose(page,'alpine')
  for(const d of [100,260,480,760,1100,2250,4250,11480]){
   await location(page,d,0,'eyes',0)
   await settle(page,d)
   assert.ok(await page.evaluate(()=>!route.cape&&route.len>11480))
   await grab(page,'alpine-'+d,folder)
  }
  const log=fs.readFileSync(path.join(out,before?'Streets/Saved/Streets.log':'Identity/Saved/Identity.log'),'utf8')
  const alpine=log.slice(log.lastIndexOf('geometry 3, terrain 0'))
  if(!before){
   assert.match(alpine,/Identity tile 0 homes [1-9]\d* pitched [1-9]\d* landmarks 0/)
   assert.doesNotMatch(alpine,/Identity tile .* landmarks [1-9]/)
  }
  return
 }
 if(streets&&has('scout-streets')){
  await choose(page,'city')
  for(const item of process.env.STREET_STOPS.split(',')){
   const [metres,sun='0',cam='eyes']=item.split('-')
   const d=Number(metres)
   assert.ok(Number.isInteger(d)&&d>0&&d<108869)
   await location(page,d,Number(sun),cam,0)
   await settle(page,d)
   await grab(page,'stop-'+item,folder)
  }
  return
 }
 if(roadside&&has('tour')){
  await choose(page,'city')
  const stops=[]
  for(const km of [0.12,6,12,20,30,40,50,60,70,80,88,95,102,108]){
   const sun=atmosphere?(km>=102?2:km>=70?1:0):0
   await location(page,km*1000,sun,'eyes',0)
   await settle(page,km*1000)
   await grab(page,'km-'+km,folder)
   const label=await page.evaluate(()=>$('survey').textContent)
   const parts=label.split('·').map(s=>s.trim().split(/\s/)[0])
   stops.push({km,...(atmosphere?{light:['Daylight','Golden hour','Dusk'][sun]}:{}),height:Number(parts[1]),grade:parts[2].replace('%','')})
   console.log('Tour',label)
  }
  fs.writeFileSync(path.join(folder,'positions.json'),JSON.stringify(stops))
  return
 }
 if(has('ui')){
  await require('./ui-test.cjs')(page,folder,has('long'),roadside,landscapes)
  if(!has('sample'))return
 }
 for(const shot of shots){
  if(before&&landscapes&&!['city','avenue','stelvio','promenade','valley'].includes(shot[0]))continue
  if(before&&['contact','verge','bank'].includes(shot[3]))continue
  if(has('sample')&&!places.some(p=>p[0]===shot[0]))continue
  if(process.env.TARMAC_SHOTS&&!process.env.TARMAC_SHOTS.split(',').includes(shot[0]))continue
  await ride(page,shot)
 }
}
if(require.main===module){
 if(streets||atmosphere&&!before)process.env.SWITCHBACK_CAPTURE='1'
 fs.mkdirSync(folder,{recursive:true})
 const selected=pair[before?0:1]
 const dir=selected==='meridian'?undefined:path.join(out,selected[0].toUpperCase()+selected.slice(1)+'Runtime')
 const viewer=selected==='meridian'?undefined:path.join(out,selected+'-client/assets/index.html')
 withHost(run,dir,viewer,has('eco')?'--eco':'--hd',setupPage).catch(e=>{console.error(scrub(e.stack));process.exitCode=1})
}
module.exports={dest,shots,places,roadside,pair,landscapes,atmosphere,streets,identity}
