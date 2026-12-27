// Reuse the installed companion's package, pairing protocol and data directory.
const fs=require('node:fs'),path=require('node:path');
process.chdir(path.resolve(__dirname,'../..'));
const from='out/peloton-client/',dir='out/precision-client/';
const read=f=>fs.readFileSync(f,'utf8').replace(/\r/g,'');
fs.cpSync(from+'assets',dir+'assets',{recursive:true});
fs.copyFileSync(__dirname+'/meter.js',dir+'assets/meter.js');
function patch(file,changes){
 let s=read(from+file);
 for(const [a,b] of changes){
  if(s.split(a).length!==2)throw Error('Check '+file+' near '+a);
  s=s.replace(a,()=>b);
 }
 fs.writeFileSync(dir+file,s);
}
patch('AndroidManifest.xml',[['versionCode="68"','versionCode="69"'],['6.8.0-preview1','6.9.0-precision']]);
patch('Ride.java',[
 ['  public boolean hasLan()', '  public long trainerClock() { return SystemClock.elapsedRealtime(); }\n\n  @JavascriptInterface\n  public boolean hasLan()'],
 ['          if (watts >= 0) sample = arrived;', '          if (SystemClock.elapsedRealtime() - arrived > 1000 || arrived < previousPacket) return;\n          if (watts >= 0) sample = arrived;'],
 ['          long now = SystemClock.elapsedRealtime();\n          if (previousPacket', '          long now = arrived;\n          if (watts >= 0 && previousPacket'],
 ['          previousPacket = now;\n          if (now - arrived > 1000) return;', '          if (watts >= 0) previousPacket = now;'],
 ['1000.0 / period : 0) + ")"','1000.0 / period : 0) + "," + arrived + ")"'],
 ['word(v, i) / 2 : -1','Math.round(word(v, i) / 2f) : -1']
]);
patch('assets/index.html',[
 ['Peloton 6.8 · Preview','Precision 6.9'],
 ['<script src="app.js">','<script src="meter.js"></script>\n  <script src="app.js">'],
 ['Power cap applies to ERG only.\n        </p>', 'Power cap applies to ERG only.\n        </p>\n        <label>Precision 6.9 · Power basis for virtual speed<select id="powerBasis"><option value="crank">Crank estimate · 3.5% loss (previous)</option><option value="hub">Direct drive · use reported watts at hub</option></select></label><p>Only affects virtual speed on a trainer. Recorded watts and resistance commands stay unchanged.</p>']
]);
patch('assets/link.js',[["badge.textContent='PELOTON  /","badge.textContent='PRECISION  /"]]);
patch('assets/engine.js',[['0.965 * Math.max(0, p)','(r.hubPower ? 1 : 0.965) * Math.max(0, p)']]);
patch('assets/app.js',[
 ['  running = true;', '  if(real)lastGoal=acknowledged=null;\n  running = true;'],
 ['now - lastData > 4500) {\n      pauseRide();', 'now - lastData > 2500 || meter.gap) {\n      pauseRide();'],
 ['function confirmed(w) {','let meter,hubPower=false;\nfunction confirmed(w) {\n  if (running && real && w===lastGoal) meter.command(performance.now(),w);'],
 ['function reading(w, r, hz) {',[
  'function reading(w, r, hz, stamp) {',
  '  const age=stamp==null?0:Math.max(0,native.trainerClock()-stamp);',
  '  const at=performance.now()-age;',
  '  if(age>1000)return;',
  '  if(w>=0 && at<lastData-2) w=-1;',
  '  if(r>=0 && at<lastRPM-2) r=-1;',
  '  if(real && running)meter.push(at,w,aux(1)??r);'
 ].join('\n')],
 ['lastData = performance.now();','lastData = at;'],['lastRPM = performance.now();','lastRPM = at;'],
 ['  recordStart();','  meter=new RideMeter();hubPower=real && $("powerBasis").value==="hub";\n  recordStart();'],
 ['  last = performance.now();','  last = performance.now();\n  if(real) meter.resume(last,power,rpmNow(),lastData);'],
 ['if (goal !== lastGoal && acknowledged !== goal) acknowledged = null;', 'if(goal!==lastGoal){acknowledged=null;meter.command(now,null);}'],
 ['let now = performance.now(),\n    dt = Math.min(1, (now - last) / 1000);','let now = performance.now(), dt = (now-last)/1000;\n  if(real && (dt>1.5 || now-lastData>2500 || meter.gap)){meter.pauses++;pauseRide();return passWarning("Telemetry gap. Paused. Check power before resuming. Resistance unconfirmed.");}\n  dt = real ? Math.min(dt,view?Math.max(0,plan.len-elapsed):Infinity) : Math.min(1,dt);'],
 ['  if (real && now - lastData > 4500) {\n    pauseRide();\n    return passWarning("Power signal lost. Paused. Resistance unconfirmed.");\n  }\n',''],
 ['  elapsed += dt;','  if(!real) elapsed += dt;'],
 ['  if (dt) {\n    updateGhost();',[
  '  if(dt && real){',
  '    const latest=power;',
  '    const end=view?Math.min(last,meter.cursor+1000*(plan.len-elapsed)):last;',
  '    updateGhost();',
  '    try {meter.advance(end,(step,w,row,t)=>{',
  '      power=w;elapsed=t;',
  '      const before=dist, v0=velocity;',
  '      motion(step,grade);',
  '      dist+=(v0+velocity)*.5*step;',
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
patch('assets/studio.js',[
 ['function record(dt, grade) {',[
  'function saveBin([sec,w,c,dt,accepted],grade){',
  '  records.push([sec,Math.round(dist),w,c,num(velocity,2),num(grade,1),Math.round(ascent),heart()||0,aux(2),dt,accepted!=null&&accepted<1000?accepted:null,accepted>=1000?(accepted-2000)/100:null]);',
  '  if((sec+1)%30===0 && elapsed>=sec+1)checkpoint();',
  '}',
  'function record(dt, grade) {'
 ].join('\n')],
 ['  peak = Math.max(peak, power);','  if(!real){\n  peak = Math.max(peak, power);'],
 ['  let rpmDiff = rpmNow()', '  }\n  let rpmDiff = rpmNow()'],
 ['    sec: elapsed,','    precision:real?{...meter.report(),hubPower}:undefined,\n    sec: elapsed,'],
 ['iso(s) +','iso(r.precision?Math.min(s+1,r.sec):s) +']
]);
patch('assets/release.js',[
 ['function csvRows(rows) {','function csvRows(rows) {\n  const extra=rows.some(row=>row.length>=12);'],
 ['ascent_m,heart_bpm,meter_w";','ascent_m,heart_bpm,meter_w"+(extra?",duration_s,accepted_erg_w,accepted_grade_pct":"");'],
 ['Array.from({ length: 9 }, (_, i) => (Number.isFinite(r[i])','Array.from({ length: extra?12:9 }, (_, i) => (Number.isFinite(r[i])'],
 ['sensorTimes[i] = performance.now();','sensorTimes[i] = performance.now();\n  if(real && running && i===1)meter.push(sensorTimes[i],-1,value);'],
 ['velocity, power, grade, dt, ForgeRider(rider)','velocity, power, grade, dt, {...ForgeRider(rider),hubPower}'],
 ['function statsHistory(el, card, r) {',[
  'function statsHistory(el, card, r) {',
  '  if(r.precision){',
  '    const p=r.precision,info=add("details",card);',
  '    add("summary",info,"Trainer accuracy & signal");',
  '    add("p",info,"Bluetooth · "+p.packets+" power readings · longest gap "+p.maxGap+" ms · "+p.late+" delayed updates");',
  '    add("p",info,p.holds+" s using power older than 1.5 s · "+p.pauses+" telemetry pauses");',
  '    add("p",info,"Virtual speed uses "+(p.hubPower?"hub watts":"a 3.5% drivetrain loss")+". Saved watts use Bluetooth, including zeroes.");',
  '    if(p.steady>=10)add("p",info,"Steady ERG · "+p.steady+" s pedalling after 5 s settling · mean error "+p.bias+" W · mean absolute error "+p.mae+" W. Compares reported watts with accepted targets.");',
  '  }'
 ].join('\n')]
]);
fs.appendFileSync(dir+'assets/app.js','\n$("powerBasis").value=localStorage.powerBasis==="hub"?"hub":"crank";$("powerBasis").onchange=e=>localStorage.powerBasis=e.target.value;\n');
fs.writeFileSync(dir+'apk.ps1',read('out/PelotonRuntime/apk.ps1').replaceAll('peloton-client','precision-client').replaceAll('Switchback-Atlas68','Switchback-Precision').replace(/Copy-Item .*/, ''));
