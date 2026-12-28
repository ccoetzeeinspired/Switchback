// Exercise the staged phone client with a synthetic, silent, local MP4.
const assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core')
;(async()=>{
 const movie={name:'Test.mp4',mimeType:'video/mp4',buffer:require('node:child_process').execFileSync(process.env.FFMPEG||'ffmpeg',[
  '-v','error','-f','lavfi','-i','testsrc=size=320x180:rate=24:duration=4','-an','-pix_fmt','yuv420p','-c:v','libx264','-g','12','-threads','1','-movflags','frag_keyframe+empty_moov','-f','mp4','pipe:1'
 ],{windowsHide:true})}
 const b=await chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({viewport:{width:390,height:840}})
  p.setDefaultTimeout(5500)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  await p.goto(pathToFileURL(path.resolve(process.argv[2]||'out/footage-test','assets/index.html')).href)
  await p.evaluate(async()=>{
   tab(0);rider.graphics='lite'
   setRoute({...makeRoute('Anchor test','Coast',100,[0,1,2,1,0]),
    coords:Array.from({length:6},(_,i)=>[i*20*180/(Math.PI*6371000),0])})
   $('filmEditor').closest('details').open=true
  })
  await p.setInputFiles('#film',movie)
  await p.waitForFunction(()=>!$('filmEditor').hidden)
  await p.selectOption('#filmClock','marks')
  const track='<gpx><trk><trkseg>'+[0,1,2,3].map(i=>'<trkpt lat="'+i*10*180/(Math.PI*6371000)+'" lon="0"><time>2025-04-14T07:00:0'+i+'Z</time></trkpt>').join('')+'</trkseg></trk></gpx>'
  await p.setInputFiles('#filmGPS',{name:'match.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(track)})
  await p.waitForFunction(()=>$('filmLength').textContent.includes('30%'))
  assert.match(await p.inputValue('#filmCSV'),/30,3,1/)
  await p.fill('#filmCSV','')
  await p.click('#filmInspect')
  await p.waitForFunction(()=>$('filmPreview').readyState>0)
  await p.click('#filmMark')
  assert.ok((await p.inputValue('#filmCSV')).startsWith('0,'))
  await p.evaluate(()=>startRide())
  assert.equal(await p.evaluate(()=>inRide),false)
  await p.setInputFiles('#filmFile',{name:'timing.csv',mimeType:'text/csv',buffer:Buffer.from('distance_m,video_s,clip\n0,0,1\n10,1,1\n40,1.1,2\n50,2.1,2')})
  await p.waitForFunction(()=>$('filmLength').textContent.includes('20%'))
  await p.click('#filmStore')
  await p.evaluate(()=>{window.testFile=$('film').files[0];detach();const dt=new DataTransfer();dt.items.add(testFile);$('film').files=dt.files;$('film').dispatchEvent(new Event('change'))})
  await p.waitForFunction(()=>!$('filmEditor').hidden&&$('filmClock').value==='marks')
  if(process.env.FOOTAGE_SCREEN){
   await p.locator('#filmEditor').scrollIntoViewIfNeeded()
   await p.screenshot({path:process.env.FOOTAGE_SCREEN})
  }
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=390))
  const result=await p.evaluate(()=>{
   startRide()
   pauseRide()
   const stage=d=>{showScene(route,d,0);return [$('video').hidden,$('road').hidden,$('video').currentTime]}
   const first=stage(5),gap=stage(27),second=stage(46)
   return {first,gap,second,started:inRide}
  })
  if(process.env.FOOTAGE_SCREEN)await p.screenshot({path:process.env.FOOTAGE_SCREEN+'.live.png',fullPage:true})
  assert.ok(result.started)
  assert.deepEqual(result.first.slice(0,2),[false,true]);assert.deepEqual(result.gap.slice(0,2),[true,false])
  assert.deepEqual(result.second.slice(0,2),[false,true])
  await p.waitForFunction(()=>!$('video').seeking)
  const hybrid=await p.evaluate(async()=>{
   window.passScene=()=>{$('pcVideo').hidden=false;return true}
   showScene(route,46,0)
   while($('video').seeking)await new Promise(r=>setTimeout(r,15))
   showScene(route,46,0)
   const both=!$('pcVideo').hidden&&!$('video').hidden&&$('video').classList.contains('filmOverlay')
   const seconds=$('video').currentTime
   showScene(route,70,0)
   return {both,seconds,gap:!$('pcVideo').hidden&&$('video').hidden}
  })
  assert.ok(hybrid.both&&hybrid.gap)
  assert.ok(Math.abs(hybrid.seconds-1.7)<.06)
  await p.evaluate(()=>{
   // Resume at the second filmed stretch. Check the real media clock and a subsequent gap.
   dist=41;velocity=8;resume()
  })
  await p.waitForFunction(()=>!$('video').paused&&$('video').currentTime>=1.3)
  await p.evaluate(()=>{dist=65;render(0)})
  assert.ok(await p.evaluate(()=>$('video').paused&&$('video').hidden))
  await p.evaluate(()=>{finish(true);detach()})
  assert.deepEqual(errors,[])
  console.log('Verified local film, GPX alignment, preview, CSV, invalid start guard, saved timing, PC overlay handoff and mobile layout.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
