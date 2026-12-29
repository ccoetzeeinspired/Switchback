// QA uses a disposable browser and the real local host, never Android or BLE.
'use strict'
const {grab,record,location,withHost,scrub}=require('../meridian/review.cjs')
const {out}=require('./stage.cjs')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const has=s=>process.argv.includes('--'+s)
const before=has('before')
const landscapes=has('landscapes')
const roadside=has('roadside')||landscapes
const dest=path.join(out,landscapes?'LandscapesReview':roadside?'RoadsideReview':'TarmacReview')
const pair=landscapes?['roadside','landscapes']:roadside?['tarmac','roadside']:['meridian','tarmac']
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
 },['stelvio','summit'].includes(name))
 await page.waitForTimeout(700)
}
async function settle(page){
 // A live signal can precede the async terrain mesh after a long seek.
 // For these daylight presets check for a dark foreground, distinct from
 // the bright sky and open sea. This check never gates an actual ride.
 await page.waitForTimeout(1600)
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
 if(landscapes||has('sample')||['city','peak','stelvio','rain'].includes(name))await settle(page)
 await grab(page,name+'-still',folder)
 console.log('Preview',name,Math.round(state[0]),state[2])
 if(has('sample')){
  for(const dx of [125,250,375,499]){
   await location(page,d+dx,sun,cam,weather)
   await settle(page)
   await grab(page,name+'-'+dx,folder)
  }
  return
 }
 if((!has('movie')&&!has('quick')&&!has('probe'))||name==='valley')return
 await page.evaluate(()=>{
  const len=route.len,position=scout.pos
  $('fromHere').click()
  if(Math.abs(route.len-(len-position))>22)throw Error('Incorrect segment')
  if(route.fineCoords&&Math.abs(route.fineCoords[0][0]-route.coords[0][0])>1e-6)throw Error('Coordinates')
  startRide()
 })
 await page.waitForFunction(()=>running&&!real&&passReady()&&dist>9&&$('pcVideo').readyState>=2,null,{timeout:23000})
 const stats=await page.evaluate(()=>[config.camera,horizonClock().weather,dist,passReady(),$('pcVideo').videoWidth])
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
  fs.writeFileSync(path.join(folder,name+'.json'),JSON.stringify({start:stats[2],...data}))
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
 if(roadside&&has('tour')){
  await choose(page,'city')
  const stops=[]
  for(const km of [0.12,6,12,20,30,40,50,60,70,80,88,95,102,108]){
   await location(page,km*1000,0,'eyes',0)
   await settle(page)
   await grab(page,'km-'+km,folder)
   const label=await page.evaluate(()=>$('survey').textContent)
   const parts=label.split('·').map(s=>s.trim().split(/\s/)[0])
   stops.push({km,height:Number(parts[1]),grade:parts[2].replace('%','')})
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
 fs.mkdirSync(folder,{recursive:true})
 const selected=pair[before?0:1]
 const dir=selected==='meridian'?undefined:path.join(out,selected[0].toUpperCase()+selected.slice(1)+'Runtime')
 const viewer=selected==='meridian'?undefined:path.join(out,selected+'-client/assets/index.html')
 withHost(run,dir,viewer,has('eco')?'--eco':'--hd',setupPage).catch(e=>{console.error(scrub(e.stack));process.exitCode=1})
}
module.exports={dest,shots,places,roadside,pair,landscapes}
