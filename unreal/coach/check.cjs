// Point at an already staged development client. Uses a disposable browser context.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const path=require('node:path'),{pathToFileURL}=require('node:url')
async function verify(dir){
 const b=await chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({viewport:{width:360,height:780}}),errors=[]
  p.setDefaultTimeout(12000)
  p.on('pageerror',e=>errors.push(e.stack))
  await p.addInitScript(()=>{
   window.simTime=100000;window.commands=[]
   window.Bike={awake(){},riding(){},hasLan:()=>false,trainerClock:()=>simTime,armTrainer:()=>42,
    target:w=>commands.push(w),resetTrainer:()=>commands.push('reset'),slope:g=>commands.push(g)}
  })
  await p.goto(pathToFileURL(path.resolve(dir,'assets/index.html')).href)
  const plan=async()=>{
   await p.evaluate(()=>$('coPlan').click())
   await p.waitForFunction(()=>!$('coPlan').disabled)
   assert.equal(await p.innerText('#coFeedback'),'')
   assert.ok(await p.locator('#coResult .co-hero').isVisible())
  }
  await p.evaluate(()=>{
   window.horizonStartAllowed=()=>true
   config.opposition='off';config.pacer=false
   tab(0);setStyle(true);$('coachPlan').open=true
  })
  await p.waitForFunction(()=>!!$('coPower').value)
  await plan()
  console.log('Initial estimate',await p.innerText('#coResult .co-hero'))
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
  await p.evaluate(()=>{$('coScope').value='all';$('coScope').dispatchEvent(new Event('input'))})
  await plan()
  assert.match(await p.innerText('#coResult'),/Whole route/i)
  await p.evaluate(()=>{$('coScope').value='time';$('coScope').dispatchEvent(new Event('input'))})
  await p.evaluate(()=>{
   paired();sensorState(0,'test',true)
   $('roadModel').value=window.RoadLab?'courseLive':'on'
   $('roadModel').dispatchEvent(new Event('change'))
   const a=makeRoute('Coach ride','Forest',40000,Array.from({length:1001},(_,i)=>Math.sin(i/30)*10))
   setRoute(a);setStyle(true)
   $('coachPlan').open=true
   $('coTime').value='15';$('coTime').dispatchEvent(new Event('input'))
  })
  await plan()
  const selected=await p.evaluate(()=>{
   const value=$('coPower').value
   $('coResult').querySelector('.co-primary').click()
   return {length:route.len,power:value}
  })
  await p.waitForFunction(()=>!!$('coPin'))
  assert.ok(selected.length>500&&selected.length<40000)
  assert.equal(await p.inputValue('#coPower'),selected.power)
  const replay=await p.evaluate(()=>{
   performance.now=()=>simTime
   const play=pin=>{
    commands.length=0
    $('coPin').checked=pin
    reading(135,84,4,simTime);startRide()
    if(!running)throw Error('Could not start ride')
    for(let i=0;i<180;i++){
     simTime+=250;reading(135,84,4,simTime)
     if(i%4===0)sensorValue(0,124)
     tick()
    }
    const result={cue:$('gapClock').textContent,dist,elapsed,commands:commands.slice()}
    finish(!pin)
    return result
   }
   const baseline=play(false)
   tab(0)
   return {baseline,withPlan:play(true),s:historyList[0]}
  })
  assert.deepEqual(replay.baseline.commands,replay.withPlan.commands)
  assert.equal(replay.baseline.dist,replay.withPlan.dist)
  assert.equal(replay.baseline.elapsed,replay.withPlan.elapsed)
  assert.ok(!replay.baseline.cue.includes('left'))
  assert.match(replay.withPlan.cue,/left/)
  assert.equal(replay.s.coach.watts,Number(selected.power))
  assert.equal(replay.s.coach.metres,replay.withPlan.dist)
  const trace=await p.evaluate(async()=>JSON.parse(await traceExport(historyList[0])).summary.coach)
  assert.deepEqual(Object.keys(trace),['watts','seconds','distance'])
  assert.equal(trace.watts,replay.s.coach.watts)
  await p.evaluate(()=>document.querySelector('.co-review').open=true)
  await p.waitForFunction(()=>document.querySelector('.co-review').innerText.includes('heart rate coverage'))
  const review=await p.innerText('.co-review')
  assert.match(review,/100% heart rate coverage/);assert.match(review,/Plan /)
  await p.getByText('Preview remaining route',{exact:true}).click()
  await p.waitForFunction(()=>view===0&&route.startKm>0&&!$('coPlan').disabled)
  assert.ok(await p.evaluate(()=>route.len<sourceRoute.len))
  await p.evaluate(()=>{
   const full=makeRoute('Coach ride','Forest',40000,Array.from({length:1001},(_,i)=>Math.sin(i/30)*10))
   setRoute(full);$('coachPlan').open=true
  })
  await p.waitForSelector('#coContinue button')
  const after=await p.evaluate(()=>{
   $('coContinue').querySelector('button').click()
   return {start:route.startKm*1000,len:route.len}
  })
  assert.ok(after.start<=replay.s.coach.metres&&after.start>replay.s.coach.metres-41)
  assert.equal(after.start+after.len,40000)
  await p.waitForFunction(()=>!$('coPlan').disabled)
  await p.evaluate(()=>{setStyle(false);$('coachPlan').open=true})
  await plan()
  assert.equal(await p.locator('#coPin').count(),0)
  await p.evaluate(()=>{tab(1);startRide()})
  assert.equal(await p.evaluate(()=>SBCoach.cue()),'')
  await p.evaluate(()=>{if(inRide)finish(true)})
  assert.deepEqual(errors,[])
  console.log('Section, active cue, unchanged trainer requests, review, continuation and ERG isolation passed.')
 }finally{await b.close()}
}
module.exports=verify
if(require.main===module)verify(process.argv[2]).catch(e=>{console.error(e);process.exitCode=1})
