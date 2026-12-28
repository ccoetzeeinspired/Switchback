const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const base=path.resolve(__dirname,'../../out/precision-client/assets')
const scratch=path.resolve(__dirname,'../../out/roadlab-test')
test('route forecast, pace partner, mobile controls, telemetry and 7.3 fallback',{skip:!fs.existsSync(base),timeout:90000},async t=>{
 fs.mkdirSync(scratch,{recursive:true})
 const target=fs.mkdtempSync(path.join(scratch,'test-'))
 t.after(()=>{
  if(path.dirname(fs.realpathSync(target))===fs.realpathSync(scratch))fs.rmSync(target,{recursive:true,force:true})
 })
 fs.cpSync(base,path.join(target,'assets'),{recursive:true})
 require('./stage.cjs')(target)
 const browser=await require('playwright-core').chromium.launch({channel:'chrome'})
 t.after(()=>browser.close())
 const page=await browser.newPage({viewport:{width:390,height:850}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(()=>{
  window.ms=10000;window.requests=[]
  window.Bike={awake(){},riding(){},hasLan:()=>false,trainerClock:()=>ms,armTrainer:()=>33,
   target:w=>requests.push(w),slope:g=>requests.push(g),resetTrainer(){}}
 })
 await page.goto(pathToFileURL(path.join(target,'assets/index.html')).href)
 assert.deepEqual(errors,[])
 const data=await page.evaluate(async()=>{
  window.horizonStartAllowed=()=>true
  config.opposition='off'
  config.pacer=true
  tab(0)
  const a=makeRoute('Switchback · physics','Coast',1600,[100,75,40,0])
  a.coords=Array.from({length:81},(_,i)=>[Math.min(i,40)*20/111195,Math.max(i-40,0)*20/111195])
  setRoute(a)
  setStyle(true)
  $('soloWatts').value=220
  await calculate(false)
  const first=forecast
  $('finishBy').value=(first.seconds+.02)/60
  await calculate(true)
  const solved=forecast.watts
  const sig=RoadLab.key()
  $('courseSurface').value='loose'
  $('courseSurface').dispatchEvent(new Event('change'))
  const invalidated=forecast===null&&sig!==RoadLab.key()
  const estimate=await RoadLab.previewPower(a,ForgeRider(rider),220)
  const cancelled=await RoadLab.previewPower(a,ForgeRider(rider),220,()=>true)
  $('courseSurface').value='sealed'
  $('courseSurface').dispatchEvent(new Event('change'))
  return {selected:$('roadModel').value,seconds:first.seconds,brakeSeconds:first.brakeSeconds,
    gravel:estimate.seconds,solved,invalidated,cancelled}
 })
 assert.equal(data.selected,'course')
 assert.ok(data.gravel>data.seconds&&data.brakeSeconds>0&&data.invalidated)
 assert.equal(data.solved,220);assert.equal(data.cancelled,null)
 await page.waitForFunction(()=>$('courseForecast').textContent.includes('virtual braking'),null,{timeout:10000})
 const preview=await page.evaluate(()=>{
  $('roadBends').querySelector('button').click()
  return {station:scout.pos,inRide,requests:requests.length}
 })
 assert.ok(preview.station>400&&preview.station<800&&!preview.inRide&&!preview.requests)
 const rides=await page.evaluate(()=>{
  performance.now=()=>ms
  function run(mode){
   $('roadModel').value=mode
   if(connected)reading(200,85,4,ms)
   requests.length=0
   startRide()
   if(!running)throw Error('Start failed')
   const controls=lastGoal,active=!!roadAir?.corners
   for(let i=0;i<28;i++){
    ms+=250
    if(connected)reading(200,85,4,ms)
    tick()
   }
   const startDistance=dist,pace=odometer
   dist=740;odometer=747;velocity=paceSpeed=18
   for(let i=0;i<20;i++){
    ms+=250
    if(connected)reading(200,85,4,ms)
    tick()
   }
   const report=snapshot().roadStats
   const result={active,controls,startDistance,pace,report,energy,first:requests[0],v:velocity,pacer:paceSpeed}
   finish(true);tab(0)
   return result
  }
  const demo=run('course')
  paired()
  const fallback=run('course'),legacy=run('off'),live=run('courseLive')
  $('roadResponse').value='dynamic'
  const dynamic=run('courseLive')
  return {demo,fallback,legacy,live,dynamic}
 })
 assert.ok(rides.demo.active&&rides.live.active)
 assert.ok(rides.demo.pace>7&&rides.live.pace>7)
 assert.ok(rides.demo.pacer<14&&rides.live.pacer<14)
 assert.ok(rides.live.report.brakeSeconds>0&&rides.live.v<14)
 assert.ok(!rides.fallback.active&&!rides.dynamic.active)
 assert.equal(rides.legacy.startDistance,rides.fallback.startDistance)
 assert.equal(rides.legacy.energy,rides.live.energy)
 assert.equal(rides.legacy.controls,rides.live.controls)
 assert.equal(rides.legacy.first,rides.live.first)
 const measured=await page.evaluate(()=>{
  const track=book.find(a=>a.cape&&a.len>100000&&!a.reverse)
  if(!track)return []
  const lab=createRoadLab(Engine,ForgeTunnel,Breeze,Engine.roadPhysics),opts={temp:18,rh:55,surface:'sealed'}
  const rider={weight:75,bike:9,height:175,position:'Hoods',headwind:0,forgeModel:26,hubPower:false}
  return [null,{speed:15,from:315,storm:true}].map(field=>{
   Breeze.set(field)
   const model=lab.model(track,opts)
   const pred=lab.complete(model.forecast(rider,200))
   let d=0,v=0,sec=0,brakes=0
   while(d<track.len&&sec<50000){
    const next=model.step(v,200,.1,rider,0,d)
    sec+=.1*Math.min(1,(track.len-d)/next.distance)
    d+=next.distance;v=next.v;brakes+=next.brakeSeconds
   }
   return {predicted:pred.seconds,actual:sec,brakes}
  })
 })
 for(const run of measured){
  assert.ok(Math.abs(run.predicted-run.actual)<3)
  assert.ok(run.brakes>0)
  t.diagnostic('Cape 200 W · '+run.predicted.toFixed(2)+' s preview, '+run.actual.toFixed(2)+' s replay, '+run.brakes.toFixed(2)+' s braking')
 }
 assert.deepEqual(errors,[])
})
