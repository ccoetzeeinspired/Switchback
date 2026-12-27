const fs=require('node:fs')
module.exports=dir=>{
 function patch(file,edits){
  const path=dir+file
  let s=fs.readFileSync(path,'utf8')
  for(const [a,b] of edits){
   if(s.split(a).length!==2)throw Error('Capture hook '+a)
   s=s.replace(a,()=>b)
  }
  fs.writeFileSync(path,s)
 }
 patch('Ride.java',[
  ['boolean bundle = xml.startsWith','boolean trace = xml.startsWith("{\\"format\\":\\"switchback-trace-1\\",");\n    boolean bundle = xml.startsWith'],
  ['!(bundle || csv','!(trace || bundle || csv'],
  ['(bundle ? ".ride.json"', '(trace ? ".trace.json" : bundle ? ".ride.json"']
 ])
 patch('assets/index.html',[
  ['<script src="app.js">','<script src="capture.js"></script><script src="app.js">'],
  ['<button id="start"','<label><input style="width:auto" type="checkbox" id="recordTrace" checked> Record ride diagnostics locally</label><p id="preflight">Pair the KICKR to record. Includes heart rate if available.</p><button id="start"'],
  ['id="stop" onclick="finish(true)"','id="stop" onclick="checkDiscard()"'],
  ['<div id="feedback"','<style>#traceBar:not([hidden]){display:flex;align-items:center;justify-content:space-between;gap:4px;margin:3px 0}#traceBar button{min-height:34px;padding:7px 10px}#traceBar small{font-size:11px;letter-spacing:0}#traceHR{font-size:12px}</style><div id="traceBar" hidden><button type="button" onclick="markRide()">Mark moment</button> <small id="captureState"></small><span id="traceHR"></span></div><div id="feedback"']
 ])
 patch('assets/app.js',[
  ['  roadAir=rideAir();','  roadAir=rideAir();startCapture();'],
  ['if(age>1000)return;', 'if(running&&real)capture?.event("ble",Math.round(age),w,r,hz);\n  if(age>1000)return;'],
  ['dynamics.accepted(delay);','capture?.event("ack",w,delay);dynamics.accepted(delay);'],
  ['      if (free()) native.slope','      capture?.event("send",goal,gear,grade,Math.round(dist));\n      if (free()) native.slope'],
  ['if(real) meter.resume(last,power,rpmNow(),lastData);','resetDiscard();if(real){meter.resume(last,power,rpmNow(),lastData);capture?.event("resume",power,rpmNow())}'],
  ['function pauseRide() {','function pauseRide(reason="pause") {'],
  ['  if (real) native.resetTrainer();','  if (real) native.resetTrainer();\n  if(capture){capture.event("pause",typeof reason==="string"?reason:"pause");capture.flush();if(records.length&&reason!=="end")checkpoint()}'],
  ['meter.pauses++;pauseRide();','meter.pauses++;pauseRide("telemetry");'],
  ['if (inRide && real) pauseRide();','if (inRide && real) pauseRide("disconnect");'],
  ['if (document.hidden) pauseRide();','if (document.hidden) pauseRide("hidden");'],
  ['function finish(discard) {\n  pauseRide();','function finish(discard) {\n  pauseRide("end");\n  capture?.flush();if(discard&&capture)traceStore(started,true).catch(()=>{});'],
  ['    saveSummary();','    capture?.flush();saveSummary();'],
  ['  inRide = false;\n  clickOverlay();','  capture=null;\n  inRide = false;\n  clickOverlay();'],
  ['recover().catch(() => {});','recover().catch(() => statusMsg("Could not recover ride data."));\ninitCapture();']
 ])
 patch('assets/studio.js',[
  ['gear = clamp(gear + dir, 1, 24);','gear = clamp(gear + dir, 1, 24);capture?.event("shift",gear);'],
  ['if((sec+1)%30===0 && elapsed>=sec+1)checkpoint();',[
   'capture?.event("state",gear,num(drafting,4),roadMove?.rho??null,dynamics.sent,Math.round(performance.now()-lastData));',
   'if((sec===4||(sec+1)%30===0)&&elapsed>=sec+1){capture?.flush();checkpoint()}'
  ].join('\n')],
  ['...meter.report(),hubPower','...meter.report(),trace:capture?.report(),hubPower'],
  ['  let r = enrich(snapshot());\n  samples("put", "draft", { r, rows: records.slice() }).catch(() => {});',[
   '  const r=enrich(snapshot());',
   '  samples("put","draft",{r,rows:records.slice()}).catch(()=>statusMsg("Could not save recovery checkpoint."));'
  ].join('\n')],
  ['  if (draft && !historyList.some((r) => r.started === draft.r.started)) {',[
   '  if(draft&&historyList.some(r=>r.started===draft.r.started)&&!(await samples("get",draft.r.started))){',
   '    const saved=historyList.find(r=>r.started===draft.r.started);',
   '    await samples("put",saved.started,draft.rows);',
   '    saved.recoveredRows=true;',
   '    localStorage.setItem("rides", JSON.stringify(historyList));',
   '    statusMsg("Ride totals saved. Detailed samples recovered up to the last checkpoint.");',
   '  }',
   '  if (draft && !historyList.some((r) => r.started === draft.r.started)) {'
  ].join('\n')],
  ['  samples("put", s.started, records)\n    .then(() => samples("delete", "draft"))\n    .catch(() => statusMsg("Summary saved. Per-second data unavailable."));','  saveRecording(s,records);'],
  ['      samples("delete", r.started).catch', '      if(r.precision?.trace)traceStore(r.started,true).catch(()=>{});\n      samples("delete", r.started).catch']
 ])
 patch('assets/link.js',[
  ['const rate=Math.round(1000*frames/(now-metricsStart));','const rate=Math.round(1000*frames/(now-metricsStart));if(running)capture?.event("stream",rate,Math.round(latency));'],
  ['if(interrupted)pauseRide();','if(interrupted)pauseRide("stream");']
 ])
 patch('assets/release.js',[
  ['sensorValues[i] = value;', 'if(running)capture?.event("aux",i,value);\n  sensorValues[i] = value;'],
  ['  lanW = w;', '  if(running)capture?.event("wifi",w);\n  lanW = w;'],
  ['  responseHistory(card,r);','  captureHistory(card,r);\n  responseHistory(card,r);']
 ])
}
