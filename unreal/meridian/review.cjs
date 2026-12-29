// Local loopback only. Capture the actual WebRTC stream in a disposable companion.
'use strict'
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const {spawn,execFileSync}=require('node:child_process')
const {pathToFileURL}=require('node:url')
const {runtime}=require('./stage.cjs')
const dest=path.resolve(runtime,'../MeridianReview')
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const scrub=s=>String(s).replace(/#pass=[^\s]+/g,'#pass=***').replace(/\b\d{8}\b/g,'***')
const arg=x=>process.argv.includes('--'+x)
async function connect(host,client){
 const url=pathToFileURL(client)
 let log=''
 host.stdout.on('data',b=>log+=b.toString())
 host.stderr.on('data',b=>console.error(scrub(b)))
 for(let i=0;i<480;i++){
  if(host.exitCode!==null)throw Error('Host exited before pairing')
  const pin=log.match(/Switchback\s+127\.0\.0\.1\s+Pairing code\s+(\d{8})/)
  if(pin&&log.includes('Unreal connected.')){
   url.hash='pass=127.0.0.1-'+pin[1];return url.href
  }
  await sleep(250)
 }
 throw Error('Renderer did not connect')
}
async function grab(page,tag,folder=dest){
 const snapshot=await page.evaluate(()=>{
  const c=document.createElement('canvas'),v=$('pcVideo')
  c.width=v.videoWidth;c.height=v.videoHeight
  c.getContext('2d').drawImage(v,0,0)
  return c.toDataURL('image/jpeg',.94).split(',')[1]
 })
 fs.writeFileSync(path.join(folder,tag+'.jpg'),Buffer.from(snapshot,'base64'))
}
async function record(page,name,seconds,folder=dest){
 const stats=await page.evaluate(async seconds=>{
  const v=$('pcVideo'),stream=new MediaStream(v.srcObject.getVideoTracks())
  const pick=['video/webm;codecs=vp8','video/webm;codecs=vp9'].find(t=>MediaRecorder.isTypeSupported(t))
  const rec=new MediaRecorder(stream,{mimeType:pick,videoBitsPerSecond:19000000})
  const data=[],frames=[],d=dist
  rec.ondataavailable=e=>{if(e.data.size)data.push(e.data)}
  const done=new Promise((r,j)=>{rec.onstop=r;rec.onerror=()=>j(Error('Video error'))})
  const tick=t=>{frames.push(t);if(rec.state==='recording')v.requestVideoFrameCallback(tick)}
  rec.start(500);v.requestVideoFrameCallback(tick)
  await new Promise(r=>setTimeout(r,1000*seconds))
  rec.stop();await done
  if(!running||real||!passReady()||v.hidden||dist<=d)throw Error('Interrupted local ride')
  window.clip=new Blob(data,{type:'video/webm'})
  return {bytes:clip.size,fps:+(frames.length/seconds).toFixed(1),metres:Math.round(dist-d)}
 },seconds)
 assert.ok(stats.fps>0&&stats.bytes>100000)
 const fd=fs.openSync(path.join(folder,name+'.webm'),'w')
 try{
  for(let offset=0;offset<stats.bytes;offset+=1048576){
   const chunk=await page.evaluate(offset=>new Promise((r,j)=>{
    const reader=new FileReader()
    reader.onload=()=>r(reader.result.split(',')[1]);reader.onerror=j
    reader.readAsDataURL(window.clip.slice(offset,offset+1048576))
   }),offset)
   fs.writeFileSync(fd,Buffer.from(chunk,'base64'))
  }
 }finally{fs.closeSync(fd)}
 console.log(name,stats)
 return stats
}
async function location(page,d,light,cam,weather=0){
 await page.evaluate(({d,light,cam,weather})=>{
  if(inRide)finish(true)
  if(view)tab(0)
  if(connected||window.Bike)throw Error('Only a desktop demo may be captured')
  stopScout()
  if(d>0){Object.assign(scout,{pos:d,mode:'road',yaw:0});scoutDraw()}
  $('pcSun').value=String(light)
  $('pcWeather').value=String(weather)
  config.sound=false
  $('sbDirector').value='manual';$('sbDirector').dispatchEvent(new Event('change'))
  config.opposition=$('opposition').value='off'
  config.camera=$('camera').value=cam
  rider.cadence=88
 },{d,light,cam,weather})
 await page.waitForFunction(()=>passReady()&&!$('pcVideo').hidden&&$('mLayers').textContent.includes('Road map'),null,{timeout:14000})
 await page.waitForTimeout(1100)
}
const plan=[
 ['city',122,0,'chase',6],
 ['coast',35500,0,'eyes',6],
 ['south',56300,1,'side',6],
 ['peak',80000,1,'chase',8],
 ['alpine',960,0,'chase',7],
 ['pass',3800,0,'eyes',6],
 ['stelvio',11480,0,'chase',7],
 ['tourmalet',13120,1,'chase',7],
]
async function hybrid(page){
 await location(page,0,0,'chase')
 const film={name:'handoff.mp4',mimeType:'video/mp4',buffer:execFileSync(process.env.FFMPEG||'ffmpeg',[
  '-v','error','-f','lavfi','-i','color=c=0xE813DF:size=640x360:rate=30:duration=7','-an','-pix_fmt','yuv420p',
  '-c:v','libx264','-threads','1','-movflags','frag_keyframe+empty_moov','-f','mp4','pipe:1'
 ],{windowsHide:true})}
 await page.evaluate(()=>$('filmEditor').closest('details').open=true)
 await page.setInputFiles('#film',film)
 await page.waitForFunction(()=>!$('filmEditor').hidden)
 await page.selectOption('#filmClock','marks')
 await page.setInputFiles('#filmFile',{name:'timing.csv',mimeType:'text/csv',buffer:Buffer.from('0,0,1\n25,3,1\n50,3.1,2\n75,6,2')})
 await page.waitForTimeout(500)
 await page.evaluate(()=>startRide())
 await page.waitForFunction(()=>running&&!real&&passReady()&&!$('video').hidden&&$('video').currentTime>0)
 for(const [d,expected] of [[5,true],[32,false],[53,true],[93,false]]){
  await page.evaluate(d=>{dist=d;velocity=6;render(0)},d)
  await page.waitForTimeout(400)
  const state=await page.evaluate(()=>[!$('video').hidden,!$('pcVideo').hidden,passReady(),running,$('pcVideo').currentTime])
  assert.deepEqual(state.slice(0,4),[expected,true,true,true])
  const im=await page.locator('#world').screenshot()
  const sample=execFileSync(process.env.FFMPEG||'ffmpeg',['-loglevel','error','-f','image2pipe','-i','pipe:',
   '-vf','crop=iw/8:ih/8:iw/3:ih/4,scale=1:1','-pix_fmt','rgb24','-frames:v','1','-f','rawvideo','pipe:1'],{input:im,windowsHide:true})
  assert.equal(sample[0]>190&&sample[1]<65&&sample[2]>170,expected)
  console.log('Live handoff',d,expected?'local film':'Unreal','RTC media time',state[4])
 }
 await page.evaluate(()=>{finish(true);detach()})
}
async function run(page){
 await page.waitForFunction(()=>$('pcStatus').textContent.includes('ready to ride'),null,{timeout:35000})
 await page.evaluate(()=>tab(0))
 await page.waitForTimeout(1050)
 if(arg('hybrid'))return hybrid(page)
 let swiss=false
 for(const [name,d,light,cam,seconds] of plan){
  if(arg('mountains')&&['city','coast','south','peak'].includes(name))continue
  if(!swiss&&name==='alpine'){
   await page.evaluate(()=>{if(inRide)finish(true);$('odAlps').click()})
   swiss=true
  }
  if(name==='stelvio'||name==='tourmalet'){
   await page.evaluate(slug=>{if(inRide)finish(true);$('load-'+slug).click()},name)
   await page.waitForTimeout(650)
  }
  await location(page,d,light,cam)
  const routeInfo=await page.evaluate(()=>[route.len,$('mLayers').textContent,$('mJumps').textContent])
  assert.ok(routeInfo[1].includes('Satellite colour'),routeInfo[1])
  assert.ok(swiss?routeInfo[0]<18000&&routeInfo[0]>d:routeInfo[0]>108000)
  console.log(name,routeInfo.slice(0,2))
  if(!arg('movie')){
   await grab(page,name)
   continue
  }
  await page.evaluate(()=>{
   const len=route.len,position=scout.pos
   $('fromHere').click()
   if(Math.abs(route.len-(len-position))>22)throw Error('Incorrect ride segment')
   if(route.fineCoords&&Math.abs(route.fineCoords[0][0]-route.coords[0][0])>1e-6)throw Error('Centreline mismatch')
   startRide()
  })
  await page.waitForFunction(()=>running&&!real&&passReady()&&dist>3&&$('pcVideo').readyState>=2,null,{timeout:18000})
  await page.waitForTimeout(1700)
  await grab(page,name)
  await record(page,name,seconds)
  await page.evaluate(()=>finish(true))
  // Restore the original course between shots, including after a section cut.
  await page.evaluate(swiss=>{
   if(swiss)$('odAlps').click()
   else {const a=book.find(a=>a.cape&&a.len>108000&&!a.reverse);setRoute(a,a.key);preview()}
  },swiss)
  await page.waitForTimeout(700)
 }
}
function encode(){
 const ff=process.env.FFMPEG||'ffmpeg'
 const go=(...cmd)=>execFileSync(ff,['-v','error','-nostdin','-y',...cmd],{cwd:dest,windowsHide:true})
 fs.writeFileSync(path.join(dest,'labels.ass'),require('./titles.cjs')(plan))
 fs.writeFileSync(path.join(dest,'list.txt'),plan.map(([n])=>"file '"+n+".webm'").join('\n'))
 go('-f','concat','-safe','1','-i','list.txt','-map','0:v:0','-an','-vf','fps=60,ass=labels.ass',
    '-c:v','libx264','-crf','19','-threads','5','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart','Meridian.mp4')
 go('-xerror','-i','Meridian.mp4','-f','null','-')
}
async function withHost(visit,dir=runtime,client=path.join(runtime,'../meridian-client/assets/index.html'),mode='--hd',setupPage){
 const host=spawn(process.execPath,[path.join(dir,'host.cjs'),'--ride',...[mode].flat()],{windowsHide:true})
 const shutdown=()=>{if(host.exitCode===null&&!host.stdin.destroyed)host.stdin.end('q\n')}
 host.stdin.on('error',()=>{})
 process.once('SIGINT',shutdown);process.once('SIGTERM',shutdown)
 let b
 try{
  const address=await connect(host,client)
  b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  const page=await b.newPage({viewport:{width:1920,height:1080}})
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  if(setupPage)await setupPage(page)
  await page.goto(address)
  try{await visit(page)}catch(e){
   console.error(scrub(await page.evaluate(()=>[$('pcStatus').textContent,$('mLayers').textContent,route.len,view,inRide,running,dist])))
   throw e
  }finally{if(errors.length)console.error(scrub(errors))}
  assert.deepEqual(errors,[])
 }finally{shutdown();if(b)await b.close()}
}
async function main(){
 if(arg('encode'))return encode()
 fs.mkdirSync(dest,{recursive:true})
 await withHost(run)
 if(arg('movie'))encode()
}
module.exports={grab,record,location,withHost,scrub}
if(require.main===module)main().catch(e=>{console.error(scrub(e.stack));process.exitCode=1})
