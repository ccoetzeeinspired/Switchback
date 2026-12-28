const {test}=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const home=path.resolve(__dirname,process.env.SWITCHBACK_TEST_CLIENT||'../../out/precision-client/assets/index.html');
test('Android client replay: power burst, ERG, pause, signal loss, save, export and reload',{skip:!require('fs').existsSync(home)},async()=>{
 const browser=await require('playwright-core').chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   window.simTime=10000;
   window.commands=[];
   window.Bike={awake(){},riding(){},hasLan:()=>false,trainerClock:()=>window.simTime,armTrainer:()=>42,
    target:(...a)=>commands.push(a),resetTrainer:()=>commands.push('reset'),slope:(...a)=>commands.push(a)};
  });
  await p.goto(pathToFileURL(home).href);
  const data=await p.evaluate(()=>{
   performance.now=()=>window.simTime;
   paired();reading(100,80,4,simTime);quick(100);
   if(!running)throw Error($('note').textContent+' '+$('pcAlert').textContent);
   confirmed(70);
   simTime+=250;reading(500,90,4,simTime);
   simTime+=250;reading(0,0,4,simTime);
   simTime+=500;tick();
   const first=[energy,peak,elapsed,records[0]];
   pauseRide();simTime+=8000;reading(70,90,4,simTime);resume();confirmed(70);
   for(let i=0;i<80;i++){simTime+=250;reading(70,90,4,simTime);tick()}
   simTime+=2600;tick();
   const result={first,paused:!running,energy,elapsed,commands,summary:enrich(snapshot()),csv:csvRows(records),tcx:tcx(snapshot(),records)};
   finish(false);
   return result;
  });
  assert.deepEqual(data.first.slice(0,3),[150,500,1]);
  assert.deepEqual(data.first[3].slice(2,4),[150,43]);
  assert.ok(data.paused);assert.equal(data.elapsed,21);assert.equal(data.energy,1550);
  assert.equal(data.summary.precision.pauses,1);
  assert.equal(data.summary.precision.mae,0);assert.ok(data.summary.precision.steady>=14);
  assert.equal(data.commands.at(-1),'reset');
  assert.equal(data.csv.split('\r\n').length,22);assert.match(data.tcx,/<Watts>150<\/Watts>/);
  await p.evaluate(()=>savingRides.get(historyList[0].started))
  await p.reload();assert.equal(await p.evaluate(()=>historyList[0].avg),74);
  const terrain=await p.evaluate(()=>{
   performance.now=()=>window.simTime;
   window.horizonStartAllowed=()=>true;
   paired();reading(200,85,4,simTime);
   $('powerBasis').value='hub';$('powerBasis').onchange({target:$('powerBasis')});
   setStyle(true);
   route=makeRoute('Calibration','Coast',1000,[0,70]);
   rider.difficulty=50;startRide();
   const first=lastGoal;confirmed(first);
   for(let i=0;i<4;i++){simTime+=250;reading(200,85,4,simTime);tick()}
   shift(1);const shifted=lastGoal;
   simTime+=250;reading(1200,120,4,simTime-1500);tick();
   const result={first,shifted,hubPower,power,ascent,dist,csv:csvRows(records)};
   finish(false);return result;
  });
  assert.equal(terrain.first,2350);
  assert.equal(terrain.shifted,2384);
  assert.equal(terrain.hubPower,true);
  assert.equal(terrain.power,200);
  assert.ok(terrain.dist>0&&Math.abs(terrain.ascent-terrain.dist*.07)<1e-6);
  assert.match(terrain.csv,/,1,,3.5$/);
  const trials=await p.evaluate(()=>{
   window.simTime+=1000;
   rider.difficulty=50;rider.headwind=30;
   function trial(on){
    reading(185,85,4,simTime);
    terrainCheck(on);
    if(!running||!free()||$("controls").hidden)throw Error('Comparison failed to start');
    const requests=[];
    let prior;
    for(let j=0;running&&j<400;j++){
     if(lastGoal!==prior){
      prior=lastGoal;requests.push(prior-2000);confirmed(prior,45);
     }
     simTime+=250;reading(185,85,4,simTime);tick();
    }
    if(running)throw Error('Comparison did not finish');
    return {requests,s:historyList[0],response:$("roadResponse").value,csv:csvRows(records)};
   }
   const classic=trial(false),dynamic=trial(true);
   $("roadResponse").value="dynamic";$("roadResponse").onchange({target:$("roadResponse")});
   setStyle(true);reading(160,80,4,simTime);startRide();
   const started=dynamics.enabled;
   for(let i=0;i<24;i++){simTime+=250;reading(160,80,4,simTime);tick()}
   shift(1);simTime+=300;tick();
   const effect=dynamics.current.environment, shifts=dynamics.shifts;
   finish(true);
   quick(50);
   const erg=[dynamics.enabled,lastGoal];finish(true);
   return {classic,dynamic,started,effect,shifts,erg};
  });
  assert.deepEqual(trials.classic.requests,[0,-150,150]);
  assert.ok(trials.dynamic.requests.includes(-150)&&trials.dynamic.requests.includes(150));
  assert.equal(trials.dynamic.response,'classic');
  assert.equal(trials.dynamic.s.ascent,3);
  assert.match(trials.dynamic.csv,/gear_delta_pct,environment_delta_pct/);
  assert.ok(trials.dynamic.csv.split('\r\n').every(r=>r.split(',').length===20));
  assert.ok(trials.classic.csv.split('\r\n').every(r=>r.split(',').length===12));
  assert.equal(trials.dynamic.s.precision.dynamics.p95,50);
  assert.equal(trials.dynamic.s.precision.dynamics.enabled,true);
  assert.equal(trials.started,true);assert.ok(trials.effect>0);
  assert.equal(trials.shifts,1);assert.deepEqual(trials.erg,[false,70]);
  const response=await p.evaluate(async()=>{
   const old=historyList.find(r=>r.precision?.dynamics?.enabled&&r.name.includes('comparison'));
   const bundle=await makeBundle(old), parsed=parseBundle(bundle);
   const invalid=JSON.parse(bundle);invalid.rows[0][12]=100;
   let rejected=false;try{parseBundle(JSON.stringify(invalid))}catch{rejected=true}
   performance.now=()=>window.simTime;
   rider.cap=90;reading(70,85,4,simTime);startResponse();
   if(running)throw Error('cap ignored');
   rider.cap=150;startResponse();
   const levels=[];
   for(let n=0;running&&n<401;n++){
    if(levels.at(-1)!==lastGoal){levels.push(lastGoal);confirmed(lastGoal,50)}
    simTime+=250;
    const powerNow=levels.length>1&&n%80<5?levels.at(-2):lastGoal;
    reading(powerNow,85,4,simTime);tick();
   }
   const s=historyList[0],data=await samples('get','response-'+s.started);
   const trace=data.split('\r\n');
   return {levels,complete:s.complete,seconds:s.sec,steps:s.precision.response.steps,trace:trace.length,
    rejected,columns:parsed.rows[0].length,last:commands.at(-1)};
  });
  assert.deepEqual(response.levels,[70,100,70,100,70]);
  assert.equal(response.seconds,100);assert.equal(response.complete,true);
  assert.equal(response.trace,401);assert.equal(response.last,'reset');
  assert.equal(response.steps.length,4);
  for(const s of response.steps)assert.equal(s.settled,1500);
  assert.equal(response.columns,20);assert.equal(response.rejected,true);
  await p.reload();
  await p.evaluate(()=>{tab(2);window.Bike.saveActivity=s=>window.savedTrace=s});
  const item=p.getByText('Export response CSV',{exact:true}).first();
  await item.evaluate(e=>e.closest('details').open=true);
  await item.click({timeout:3000});
  await p.waitForFunction(()=>window.savedTrace?.startsWith('elapsed_ms,block,target_w,request_ms,'),null,{timeout:3000});
  const demo=await p.evaluate(()=>{
   performance.now=()=>window.simTime
   window.horizonStartAllowed=()=>true
   config.opposition='off';config.pacer=true
   route=makeRoute('Demo','Coast',1000,[0,50])
   startRide()
   for(let i=0;i<40;i++){simTime+=250;tick()}
   const data={active:!!roadAir,dist,ascent,real,velocity}
   finish(true)
   return data
  })
  assert.equal(demo.real,false);assert.equal(demo.active,true)
  assert.ok(demo.dist>0&&demo.velocity>0&&Math.abs(demo.ascent-demo.dist*.05)<1e-6)
  const runs=await p.evaluate(()=>{
   performance.now=()=>window.simTime
   window.horizonStartAllowed=()=>true
   paired();setStyle(true);config.opposition='off';config.pacer=false
   $('roadResponse').value='classic'
   function run(mode,alt){
    $('roadModel').value=mode
    route=makeRoute('Air test','Coast',5000,[alt,alt])
    reading(200,85,4,simTime)
    startRide()
    const start=commands.length-1
    for(let i=0;i<240;i++){simTime+=250;reading(200,85,4,simTime);tick()}
    const result={active:!!roadAir,dist,energy,elapsed,requests:commands.slice(start),rho:roadMove?.rho}
    finish(true)
    return result
   }
   const previous=run('demo',0),sea=run('on',0),high=run('on',2000)
   $('roadResponse').value='dynamic'
   const dynamicsRun=run('on',0)
   return {previous,sea,high,dynamicsRun}
  })
  assert.equal(runs.previous.active,false)
  assert.equal(runs.dynamicsRun.active,false)
  assert.ok(runs.sea.active&&runs.sea.rho>runs.high.rho&&runs.high.dist>runs.sea.dist)
  for(const run of [runs.previous,runs.sea,runs.high]){
   assert.equal(run.elapsed,60);assert.equal(run.energy,12000)
   assert.deepEqual(run.requests,runs.previous.requests)
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
});
