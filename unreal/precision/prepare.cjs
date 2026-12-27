// Reuse the installed companion's package, pairing protocol and data directory.
const fs=require('node:fs'),path=require('node:path');
process.chdir(path.resolve(__dirname,'../..'));
const from='out/peloton-client/',dir='out/precision-client/';
const read=f=>fs.readFileSync(f,'utf8').replace(/\r/g,'');
fs.cpSync(from+'assets',dir+'assets',{recursive:true});
for(const file of ['meter.js','dynamics.js','response.js','check-ui.js','capture.js'])fs.copyFileSync(path.join(__dirname,file),dir+'assets/'+file);
function patch(file,changes){
 let s=read(from+file);
 for(const [a,b] of changes){
  if(s.split(a).length!==2)throw Error('Check '+file+' near '+a);
  s=s.replace(a,()=>b);
 }
 fs.writeFileSync(dir+file,s);
}
patch('AndroidManifest.xml',[['versionCode="68"','versionCode="73"'],['6.8.0-preview1','7.3.0-precision']]);
patch('Ride.java',[
 ['boolean csv = xml.startsWith("seconds,distance_m,power_w,");','boolean csv = xml.startsWith("seconds,distance_m,power_w,") || xml.startsWith("elapsed_ms,block,target_w,request_ms,");'],
 ['  void send(int op) {','  long controlStart;\n  void send(int op) {\n    controlStart = SystemClock.elapsedRealtime();'],
 ['js("confirmed(" + sent + ")");','js("confirmed(" + sent + "," + (SystemClock.elapsedRealtime() - controlStart) + ")");'],
 ['  public boolean hasLan()', '  public long trainerClock() { return SystemClock.elapsedRealtime(); }\n\n  @JavascriptInterface\n  public boolean hasLan()'],
 ['          if (watts >= 0) sample = arrived;', '          if (SystemClock.elapsedRealtime() - arrived > 1000 || arrived < previousPacket) return;\n          if (watts >= 0) sample = arrived;'],
 ['          long now = SystemClock.elapsedRealtime();\n          if (previousPacket', '          long now = arrived;\n          if (watts >= 0 && previousPacket'],
 ['          previousPacket = now;\n          if (now - arrived > 1000) return;', '          if (watts >= 0) previousPacket = now;'],
 ['1000.0 / period : 0) + ")"','1000.0 / period : 0) + "," + arrived + ")"'],
 ['word(v, i) / 2 : -1','Math.round(word(v, i) / 2f) : -1']
]);
patch('assets/index.html',[
 ['<section id="check">',[
  '<section id="check"><details><summary>ERG response · 100 seconds</summary>',
  '<p>Five 20-second blocks alternate low and high, ending low. Use comfortable targets 20–40 W apart. Maximum 150 W or your lower ERG cap. Warm up first. Keep the same gear and cadence throughout.</p>',
  '<div class="row"><label>Low · W<input type="number" min="50" max="130" id="stepLow" value="70"></label>',
  '<label>High · W<input type="number" min="70" max="150" id="stepHigh" value="100"></label></div>',
  '<p id="responseNote" role="status"></p><button onclick="startResponse()">Start ERG response</button>',
  '<p>See Log for settling time and raw Bluetooth samples. This test leaves calibration and FTP unchanged.</p></details>'
 ].join('\n')],
 ['Quick tests keep fixed','ERG tests keep fixed'],
 ['<button onclick="quick(100)">Start 3 × 100 m</button>\n          </div>',[
  '<button onclick="quick(100)">Start 3 × 100 m</button>',
  '</div><h3>Terrain comparison · 300 m</h3>',
  '<p>Pair the KICKR first. Ride 100 m flat, 100 m at −3% and 100 m at +3% in calm air. Both buttons start Terrain with shifting enabled and no wattage cap. Use gear 12 for a neutral comparison. Your saved mode stays unchanged.</p>',
  '<div class="row"><button onclick="terrainCheck(false)">Ride Classic</button><button onclick="terrainCheck(true)">Ride Dynamics</button></div>'
 ].join('\n')],
 ['Peloton 6.8 · Preview','Precision 7.3'],
 ['<script src="app.js">','<script src="meter.js"></script>\n  <script src="dynamics.js"></script>\n  <script src="response.js"></script>\n  <script src="check-ui.js"></script>\n  <script src="app.js">'],
 ['Power cap applies to ERG only.\n        </p>', 'Power cap applies to ERG only.\n        </p>\n        <label>Power basis for virtual speed<select id="powerBasis"><option value="crank">Crank estimate · 3.5% loss (previous)</option><option value="hub">Direct drive · use reported watts at hub</option></select></label><p>Only affects virtual speed on a trainer. Recorded watts and resistance commands stay unchanged.</p>\n        <label>Free ride physics<select id="roadModel"><option value="demo">Precision · demo only</option><option value="on">Precision · demo and trainer</option><option value="off">Previous model</option></select></label><div class="row"><label>Route air · °C<input type="number" id="airTemp" min="-20" max="50" value="18"></label><label>Humidity · %<input type="number" id="airHumidity" min="0" max="100" value="55"></label></div><p>Precision uses momentum and route elevation for virtual speed. Temperature and humidity describe the route. Applies to solo routes and pace partners with Classic controls. Reaching a hill sooner can change when resistance adjusts.</p><label>Terrain response<select id="roadResponse"><option value="classic">Classic · fixed gear steps</option><option value="dynamic">Dynamics · cadence, wind and draft</option></select></label><p>Experimental Terrain mode. Starts near level and ramps. Begin in an easy gear. Hill feel scales climbs and descents. Wind and gearing still apply at 0%. No wattage cap. ERG and assessments use classic controls.</p>']
]);
patch('assets/link.js',[["badge.textContent='PELOTON  /","badge.textContent='PRECISION  /"]]);
patch('assets/engine.js',[
 ['  function grade(a, d) {',read(__dirname+'/physics.js').split('if(typeof module')[0]+'\n  function grade(a, d) {'],
 ['  function speed(v, p, g, dt, r, drafting = 0, track=null, d=0) {',read(__dirname+'/road.js')+'\n  function speed(v, p, g, dt, r, drafting = 0, track=null, d=0) {\n    if(r.calmTest){r={...r,headwind:0};track=null;}\n    if(r.dynamicRide)return dynamicSpeed(v,p,g,dt,r,drafting,track,d);'],
 ['    draft,\n    speed,','    draft,\n    forces,\n    roadStep,\n    speed,'],
 ['0.965 * Math.max(0, p)','(r.hubPower ? 1 : 0.965) * Math.max(0, p)']]);
patch('assets/app.js',[
 ['  startExtras();','  roadMove=null;roadAir=null;\n  startExtras();\n  roadAir=rideAir();'],
 ['    dist += velocity * dt;', '    dist += roadMove?.distance ?? velocity * dt;'],
 ['  $("details").textContent = guidance(a, progress);','  $("details").textContent = guidance(a, progress)+(roadAir?" · Precision road":"");'],
 ['    record(dt, grade);','    if(roadAir)ascent+=positiveGain(a,before,dist);\n    record(dt, grade);'],
 ['  running = false;\n  passSession = 0;', '  running = false;\n  testRoute?.response?.interrupt();\n  passSession = 0;'],
 ['  toolbar();\n  recordStart();','  recordStart();\n  toolbar();'],
 ['    progress = clamp((view ? elapsed : dist) / a.len, 0, 1),','    progress = a.response?elapsed/100:clamp((view ? elapsed : dist) / a.len, 0, 1),'],
 ['? [70, 52, 88][i]', '? a.response ? a.response.levels[Math.min(4,Math.floor((elapsed+dt)/20))] : [70, 52, 88][i]'],
 ['  if (testRoute) {\n    $("title")','  if(a.response)responseDisplay(a.response,Math.min(4,Math.floor(elapsed/20)));\n  else if (testRoute) {\n    $("title")'],
 ['  stats(\n    testRoute','  if(!a.response)stats(\n    testRoute'],
 ['  if (view ? elapsed >= plan.len : dist >= (testRoute || route).len)', '  if (testRoute?.response ? elapsed>=100-1e-8 : view ? elapsed >= plan.len : dist >= (testRoute || route).len)'],
 ['function quick(m) {',[
  'function terrainCheck(useDynamics){',
  '  if(inRide)return;',
  '  if(!connected||!native?.slope)return statusMsg("Pair a trainer before starting a Terrain comparison.");',
  '  testRoute={...makeRoute("Terrain comparison · "+(useDynamics?"Dynamics":"Classic"),"Coast",300,[0,0,-3,0]),segment:100,comparison:useDynamics};',
  '  startRide();',
  '  if(!inRide)testRoute=null;',
  '}',
  'function quick(m) {'
 ].join('\n')],
 ['$("controls").hidden = !!testRoute;', '$("controls").hidden = !!testRoute && testRoute.comparison==null;'],
 ['  running = true;', '  dynamics.reset();\n  if(real)lastGoal=acknowledged=null;\n  running = true;'],
 ['now - lastData > 4500) {\n      pauseRide();', 'now - lastData > 2500 || meter.gap) {\n      pauseRide();'],
 ['function confirmed(w) {','let roadAir=null,roadMove=null,meter,hubPower=false,dynamics=new RideDynamics();\nfunction confirmed(w,delay) {\n  if(running && real){dynamics.accepted(delay);testRoute?.response?.confirm(performance.now(),w);}\n  if (running && real && w===lastGoal) meter.command(performance.now(),w);'],
 ['function reading(w, r, hz) {',[
  'function reading(w, r, hz, stamp) {',
  '  const age=stamp==null?0:Math.max(0,native.trainerClock()-stamp);',
  '  const at=performance.now()-age;',
  '  if(age>1000)return;',
  '  if(w>=0 && at<lastData-2) w=-1;',
  '  if(r>=0 && at<lastRPM-2) r=-1;',
  '  if(real && running)meter.push(at,w,aux(1)??r);',
  '  if(real && running && w>=0)testRoute?.response?.sample(at,w,aux(1)??(r>=0?r:at-lastRPM<=1500?cad:null));'
 ].join('\n')],
 ['lastData = performance.now();','lastData = at;'],['lastRPM = performance.now();','lastRPM = at;'],
 ['  recordStart();','  dynamics=new RideDynamics(real&&!view&&free()&&(testRoute?.comparison??($("roadResponse").value==="dynamic")));\n  meter=new RideMeter();hubPower=real && $("powerBasis").value==="hub";\n  recordStart();'],
 ['  last = performance.now();','  last = performance.now();\n  if(real) meter.resume(last,power,rpmNow(),lastData);'],
 ['if (goal !== lastGoal && acknowledged !== goal) acknowledged = null;', 'if(goal!==lastGoal){testRoute?.response?.request(now,goal);acknowledged=null;meter.command(now,null);}'],
 ['let now = performance.now(),\n    dt = Math.min(1, (now - last) / 1000);','let now = performance.now(), dt = (now-last)/1000;\n  if(real && (dt>1.5 || now-lastData>2500 || meter.gap)){meter.pauses++;pauseRide();return passWarning("Telemetry gap. Paused. Check power before resuming. Resistance unconfirmed.");}\n  dt = real ? Math.min(dt,view?Math.max(0,plan.len-elapsed):Infinity) : Math.min(1,dt);'],
 ['  if (real && now - lastData > 4500) {\n    pauseRide();\n    return passWarning("Power signal lost. Paused. Resistance unconfirmed.");\n  }\n',''],
 ['  elapsed += dt;','  if(!real) elapsed += dt;'],
 ['  let goal = free()',[
  '  if(dynamics.enabled && running && real && !view && free()){',
  '    const road=Engine.forces({...ForgeRider(rider),calmTest:testRoute?.comparison!=null},grade,a,dist);',
  '    try {',
  '      const force=RideDynamics.load(road,grade,rider.difficulty,gear,rpmNow(),velocity,drafting);',
  '      load=dynamics.request(performance.now(),dt,gear,force);',
  '    }catch { pauseRide();return passWarning("Invalid road data. Ride paused. Resistance unconfirmed."); }',
  '  }',
  '  let goal = free()'
 ].join('\n')],
 ['if (now >= nextSend || (goal !== lastGoal && (testRoute || now >= nextSend - 750)))', 'if (now >= nextSend || (goal !== lastGoal && (dynamics.enabled || testRoute || now >= nextSend - 750)))'],
 ['? num(load / 100, 2) + "% load"','? num(load / 100, 2) + "% load" + (dynamics.enabled && dynamics.current ? (dynamics.current.limited? " · limit":" · "+dynamics.current.ratio.toFixed(2)+"×"):"")'],
 ['  if (dt) {\n    updateGhost();',[
  '  if(dt && real){',
  '    const latest=power;',
  '    const end=a.response?Math.min(last,meter.cursor+1000*(100-elapsed)):view?Math.min(last,meter.cursor+1000*(plan.len-elapsed)):last;',
  '    updateGhost();',
  '    try {meter.advance(end,(step,w,row,t)=>{',
  '      power=w;elapsed=t;',
  '      const before=dist, v0=velocity;',
  '      motion(step,grade);',
  '      dist+=roadMove?.distance ?? (v0+velocity)*.5*step;',
  '      if(!view)dist=Math.min(dist,a.len);',
  '      energy+=step*w;zoneTimes[zone(w)]+=step;peak=Math.max(peak,w);',
  '      if(!view)ascent+=positiveGain(a,before,dist);',
  '      guideStep(before,step);',
  '      if(row)saveBin(row,grade);',
  '    });} finally {power=latest;}',
  '    if(raceState)window.pulseStory?.capture(raceState,dist);',
  '    record(0,grade);',
  '  } else if (dt) {',
  '    updateGhost();'
 ].join('\n')],
 ['  if (!discard) saveSummary();','  if (!discard) {\n    if(real&&meter.partial())saveBin(meter.partial(),meter.grade||0);\n    saveSummary();\n  }'],
 ['packetRate.toFixed(1) + " Hz', '(lanActive && now-lanTime<600?"Wi-Fi display · ":"")+"BLE "+packetRate.toFixed(1) + " Hz'],
 ['  if(dt && real){','  if(dt && real){\n    meter.grade=grade;\n    if(!rpmNow())meter.push(last,-1,0);'],
 ['now() - lastData > 4000) {','now() - lastData > 2000) {'],
 ['now() - lastData > 4000))','now() - lastData > 2000))']
]);
patch('assets/clicks.js',[
 ['if (testRoute) return;', 'if (testRoute && testRoute.comparison==null) return;'],
 ['running && !testRoute && !document.hidden','running && (!testRoute||testRoute.comparison!=null) && !document.hidden']
]);
patch('assets/studio.js',[
 ['  ascent += Math.max(0, (velocity * dt * grade) / 100);','  if(!roadAir)ascent += Math.max(0, (velocity * dt * grade) / 100);'],
 ['complete: view ? elapsed >= a.len','complete: a.response?elapsed>=100-1e-8:view ? elapsed >= a.len'],
 ['  const s = enrich(snapshot());','  const s = enrich(snapshot());\n  if(testRoute?.response)samples("put","response-"+started,testRoute.response.csv()).catch(()=>statusMsg("Response trace unavailable."));'],
 ['      samples("delete", r.started)', '      if(r.precision?.response)samples("delete","response-"+r.started).catch(()=>{});\n      samples("delete", r.started)'],
 ['return !testRoute && ((terrain','return testRoute?.comparison!=null || !testRoute && ((terrain'],
 ['free() ? "Terrain" : view ? "Workout"','free() ? (dynamics.enabled?"Dynamics":"Terrain") : view ? "Workout"'],
 ['function record(dt, grade) {',[
  'function saveBin([sec,w,c,dt,accepted],grade){',
  '  records.push([sec,Math.round(dist),w,c,num(velocity,2),num(grade,1),Math.round(ascent),heart()||0,aux(2),dt,accepted!=null&&accepted<1000?accepted:null,accepted>=1000?(accepted-2000)/100:null]);',
  '  if(dynamics.enabled && dynamics.current){',
  '    const f=dynamics.current;',
  '    records[records.length-1].push(gear,+f.ratio.toFixed(4),num(f.hill/100,3),num(f.gearOffset/100,3),num(f.environment/100,3),f.target/100,dynamics.sent/100,Number(f.limited));',
  '  }',
  '  if((sec+1)%30===0 && elapsed>=sec+1)checkpoint();',
  '}',
  'function record(dt, grade) {'
 ].join('\n')],
 ['  peak = Math.max(peak, power);','  if(!real){\n  peak = Math.max(peak, power);'],
 ['  let rpmDiff = rpmNow()', '  }\n  let rpmDiff = rpmNow()'],
 ['    sec: elapsed,','    precision:real?{...meter.report(),hubPower,roadAir,dynamics:dynamics.report(),response:testRoute?.response?.report()}:undefined,\n    sec: elapsed,'],
 ['iso(s) +','iso(r.precision?Math.min(s+1,r.sec):s) +']
]);
patch('assets/transfer.js',[
 ['check(Array.isArray(row) && row.length >= 7 && row.length <= 9);',[
  'check(Array.isArray(row) && ((row.length>=7&&row.length<=9)||row.length===12||row.length===20));',
  '    if(row.length>=12){',
  '      check(range(row[9],0,1)&&(row[10]===null||range(row[10],50,300))&&(row[11]===null||range(row[11],-6,8)));',
  '      if(row.length===20)check(Number.isInteger(row[12])&&range(row[12],1,24)&&range(row[13],0,3)&&range(row[14],-20,20)&&range(row[15],-6,6)&&range(row[16],-1.5,1.5)&&range(row[17],-6,8)&&range(row[18],-6,8)&&[0,1].includes(row[19]));',
  '    }'
 ].join('\n')]
]);
patch('assets/release.js',[
 ['    paceSpeed = Engine.speed(paceSpeed, config.paceW, g, dt, {',[
  '    if(roadAir){',
  '      const pace=Engine.roadStep(paceSpeed,config.paceW,g,dt,{...rider,weight:74,bike:9,height:178,roadAir},0,route,odometer);',
  '      paceSpeed=pace.v;odometer+=pace.distance;',
  '    }else{',
  '    paceSpeed = Engine.speed(paceSpeed, config.paceW, g, dt, {'
 ].join('\n')],
 ['    odometer += paceSpeed * dt;', '    odometer += paceSpeed * dt;\n    }'],
 ['  velocity = Engine.speed(',[
  '  if(roadAir){',
  '    roadMove=Engine.roadStep(velocity,power,Engine.grade(route,dist),dt,{...ForgeRider(rider),hubPower,roadAir},drafting,route,dist);',
  '    velocity=roadMove.v;',
  '  }else velocity = Engine.speed('
 ].join('\n')],
 ['function csvRows(rows) {','function csvRows(rows) {\n  const extra=rows.some(row=>row.length>=12),dynamic=rows.some(row=>row.length===20);'],
 ['ascent_m,heart_bpm,meter_w";','ascent_m,heart_bpm,meter_w"+(extra?",duration_s,accepted_erg_w,accepted_grade_pct":"")+(dynamic?",gear,gear_ratio_relative,hill_pct,gear_delta_pct,environment_delta_pct,desired_pct,requested_pct,slope_limited":"");'],
 ['Array.from({ length: 9 }, (_, i) => (Number.isFinite(r[i])','Array.from({ length: dynamic?20:extra?12:9 }, (_, i) => (Number.isFinite(r[i])'],
 ['sensorTimes[i] = performance.now();','sensorTimes[i] = performance.now();\n  if(real && running && i===1)meter.push(sensorTimes[i],-1,value);'],
 ['velocity, power, grade, dt, ForgeRider(rider)','velocity, power, grade, dt, {...ForgeRider(rider),hubPower,dynamicRide:dynamics.enabled,calmTest:!!testRoute?.response||testRoute?.comparison!=null}'],
 ['function statsHistory(el, card, r) {',[
  'function statsHistory(el, card, r) {',
  '  responseHistory(card,r);',
  '  if(r.precision){',
  '    const p=r.precision,info=add("details",card);',
  '    add("summary",info,"Trainer accuracy & signal");',
  '    add("p",info,"Bluetooth · "+p.packets+" power readings · longest gap "+p.maxGap+" ms · "+p.late+" delayed updates");',
  '    add("p",info,p.holds+" s using power older than 1.5 s · "+p.pauses+" telemetry pauses");',
  '    add("p",info,"Virtual speed uses "+(p.hubPower?"hub watts":"a 3.5% drivetrain loss")+". Saved watts use Bluetooth, including zeroes.");',
  '    if(p.roadAir)add("p",info,"Precision road · route elevation · "+p.roadAir.temp+" °C · "+p.roadAir.rh+"% humidity");',
  '    const u=p.dynamics;',
  '    if(u?.count)add("p",info,u.count+" control confirmations · mean "+u.mean+" ms · 95th percentile ≤ "+u.p95+" ms (command to Bluetooth confirmation, not physical response)");',
  '    if(u?.enabled)add("p",info,"Dynamics · "+u.shifts+" shifts · "+u.clipped+" s at the requested slope limits");',
  '    if(p.steady>=10)add("p",info,"Steady ERG · "+p.steady+" s pedalling after 5 s settling · mean error "+p.bias+" W · mean absolute error "+p.mae+" W. Compares reported watts with accepted targets.");',
  '  }'
 ].join('\n')]
]);
fs.appendFileSync(dir+'assets/app.js','\n$("powerBasis").value=localStorage.powerBasis==="hub"?"hub":"crank";$("powerBasis").onchange=e=>localStorage.powerBasis=e.target.value;\n$("roadResponse").value=localStorage.roadResponse==="dynamic"?"dynamic":"classic";$("roadResponse").onchange=e=>localStorage.roadResponse=e.target.value;\n');
fs.appendFileSync(dir+'assets/app.js','\n'+read(__dirname+'/air.js'));
require('./capture-patch.cjs')(dir);
fs.writeFileSync(dir+'apk.ps1',read('out/PelotonRuntime/apk.ps1').replaceAll('peloton-client','precision-client').replaceAll('Switchback-Atlas68','Switchback-Precision').replace(/Copy-Item .*/, ''));
