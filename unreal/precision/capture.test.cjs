const {test}=require('node:test'),assert=require('node:assert/strict')
const path=require('node:path'),{pathToFileURL}=require('node:url')
const home=path.resolve(__dirname,process.env.SWITCHBACK_TEST_CLIENT||'../../out/precision-client/assets/index.html')
test('phone field recording, heart dropout, partial save, export, recovery and discard',{skip:!require('fs').existsSync(home)},async()=>{
 const b=await require('playwright-core').chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({viewport:{width:360,height:740}}),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   window.simTime=10000
   window.Bike={awake(){},riding(){},hasLan:()=>false,trainerClock:()=>simTime,armTrainer:()=>42,
    target(){},resetTrainer(){},slope(){},saveActivity:s=>window.saved=s}
   window.begin=()=>{
    performance.now=()=>simTime
    window.horizonStartAllowed=()=>true
    paired();reading(150,80,4,simTime)
    sensorState(0,'private strap name',true);sensorValue(0,125)
    rider.name='private rider name'
    config.opposition='off';setStyle(true)
    route=makeRoute('private course','Coast',10000,[0,20,120])
    startRide();confirmed(lastGoal,55)
   }
   window.step=n=>{for(let i=0;i<n;i++){
    simTime+=250;reading(i%4?155:0,81,4,simTime);tick()
   }}
  })
  await p.goto(pathToFileURL(home).href)
  await p.evaluate(()=>{begin();step(8);sensorValue(0,145);shift(1);markRide();step(28)})
  assert.ok(await p.locator('#traceBar').isVisible())
  if(process.env.FIELD_SCREEN)await p.screenshot({path:process.env.FIELD_SCREEN,fullPage:true})
  await p.evaluate(()=>{pauseRide();simTime+=6000;reading(180,80,4,simTime);resume();step(9);finish(false)})
  await p.getByText('Export ride diagnostics',{exact:true}).first().click({timeout:3000})
  await p.waitForFunction(()=>window.saved,null,{timeout:3000})
  const raw=await p.evaluate(()=>saved)
  assert.ok(!raw.includes('private'))
  const d=JSON.parse(raw)
  const review=require('../lab/field')(raw)
  assert.equal(review.marks.length,1);assert.equal(review.shifts,1)
  assert.ok(review.coverage>0&&review.coverage<100)
  assert.equal(review.p95,55)
  if(process.env.FIELD_LAB){
   const lab=await b.newPage()
   lab.on('pageerror',e=>errors.push(e.message))
   await lab.goto(pathToFileURL(path.resolve(process.env.FIELD_LAB)).href)
   await lab.setInputFiles('#file',{name:'ride.trace.json',mimeType:'application/json',buffer:Buffer.from(raw)})
   await lab.waitForFunction(()=>run.field,null,{timeout:3000})
   await lab.selectOption('#metric','hr')
   await lab.click('#inputs button:first-child',{timeout:2000})
   assert.equal(await lab.evaluate(()=>run.rows[index].hr),145)
   await lab.close()
  }
  assert.equal(d.format,'switchback-trace-1');assert.equal(d.partial,false)
  assert.equal(d.seconds,11.25);assert.equal(d.complete,false)
  assert.equal(d.rows.length,12);assert.equal(d.rows.at(-1)[9],.25)
  assert.equal(d.rows[2][7],145);assert.equal(d.rows.at(-1)[7],0)
  assert.equal(d.events.filter(e=>e[2]==='ble').length,45)
  for(const key of ['aux','mark','send','ack','pause','resume','shift','state'])assert.ok(d.events.some(e=>e[2]===key),key)
  const id=await p.evaluate(async()=>{
   begin();step(24);await pendingCaptures.get(started)
   if(!(await samples('get','draft')))throw Error('missing checkpoint')
   return started
  })
  await p.reload()
  await p.waitForFunction(id=>historyList.some(r=>r.started===id),id,{timeout:3000})
  const recovered=await p.evaluate(async id=>JSON.parse(await traceExport(historyList.find(r=>r.started===id))),id)
  assert.equal(recovered.seconds,5);assert.equal(recovered.rows.length,5)
  assert.equal(recovered.partial,false)
  // Simulate termination after the summary commit but before the sample transaction.
  const savedAvg=await p.evaluate(async()=>{
   const r=historyList.find(x=>x.sec===11.25)
   const rows=await samples('get',r.started)
   await samples('put','draft',{r:{...r,avg:86,sec:5},rows:rows.slice(0,5)})
   await samples('delete',r.started)
   return r.avg
  })
  await p.reload()
  await p.waitForFunction(()=>historyList.some(r=>r.recoveredRows),null,{timeout:3000})
  const partial=await p.evaluate(async()=>{
   const r=historyList.find(x=>x.recoveredRows)
   return [r.avg,r.sec,JSON.parse(await traceExport(r)).partial]
  })
  assert.deepEqual(partial,[savedAvg,11.25,true])
  assert.equal(await p.evaluate(async()=>{
   begin();step(24);const id=started;checkDiscard();if(!inRide||running)throw Error("discard guard");checkDiscard()
   await new Promise(resolve=>setTimeout(resolve,100))
   return (await traceStore(id)).length
  }),0)
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})
