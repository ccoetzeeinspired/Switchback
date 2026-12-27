const {test}=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const home=path.resolve(__dirname,'../../out/precision-client/assets/index.html');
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
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
});
