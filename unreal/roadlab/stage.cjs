'use strict'
const fs=require('node:fs'),path=require('node:path')
// Apply only to a fresh Precision 7.3 staging tree. Fail before writing if an anchor changes.
module.exports=function stage(dir){
 const root=path.resolve(dir,'assets'),output=new Map()
 function patch(name,edits){
  const file=path.join(root,name)
  let content=fs.readFileSync(file,'utf8').replace(/\r/g,'')
  for(const [needle,change]of edits){
   if(content.split(needle).length!==2)throw Error('Road model hook '+name+' near '+needle)
   content=content.replace(needle,()=>change)
  }
  output.set(file,content)
 }
 patch('index.html',[
  ['<select id="roadModel">','<select id="roadModel"><option value="course">Corners + surface · demo only</option><option value="courseLive">Corners + surface · demo and trainer</option>'],
  ['<div class="row"><label>Route air',[
    '<label id="courseSurfaceRow" hidden>Road surface<select id="courseSurface">',
    '<option value="sealed">Asphalt</option><option value="smooth">Smooth tarmac</option>',
    '<option value="coarse">Chip seal</option><option value="loose">Packed gravel</option></select></label>',
    '<p id="courseHint" hidden>GPS bends slow your virtual bike automatically. Rain lowers corner speed. Choose the surface for the entire route. Braking never commands the trainer.</p>',
    '<div class="row"><label>Route air'
  ].join('')],
  ['<p id="source" class="muted"></p>','<p id="source" class="muted"></p><p id="courseForecast" hidden></p>'],
  ['</html>','<script src="routeLab.js"></script></html>']
 ])
 patch('engine.js',[['    roadStep,','    roadStep,\n    roadPhysics:RoadPhysics,']])
 patch('app.js',[
  ['  roadAir=rideAir();','  roadAir=RoadLab.start()??rideAir();'],
  ['  connected = true;\n  cad = -1;', '  connected = true;\n  window.RoadLab?.reset();\n  cad = -1;'],
  ['  connected = false;\n  lastData', '  connected = false;\n  window.RoadLab?.reset();\n  lastData'],
  ['guidance(a, progress)+(roadAir?" · Precision road":"")','guidance(a, progress)+RoadLab.cue()']
 ])
 patch('studio.js',[
  ['$("eta").textContent = "≈ " + estimate(a);','$("eta").textContent = window.RoadLab?.active()?"…":"≈ " + estimate(a);'],
  ['  drawMap(a);','  window.RoadLab?.preview(a);\n  drawMap(a);'],
  ['    precision:real?','    roadStats:window.RoadLab?.report(),\n    precision:real?']
 ])
 patch('release.js',[
  ['const pace=Engine.roadStep(', 'const pace=RoadLab.step('],
  ['roadMove=Engine.roadStep(', 'roadMove=RoadLab.step('],
  ['hubPower,roadAir},drafting,route,dist);','hubPower,roadAir},drafting,route,dist,true);'],
  ['  captureHistory(card,r);',[
    '  if(r.roadStats){',
    '   const data=r.roadStats;',
    '   add("p",card,data.surface+" · "+(data.mapped?data.brakeSeconds+" s virtual braking · "+(data.brakes/1000).toFixed(1)+" kJ dissipated":"No usable bend data"));',
    '  }',
    '  captureHistory(card,r);'
  ].join('\n')]
 ])
 patch('capture.js',[
  ["fields:{stream:","fields:{brake:['distance_m','speed_kmh','turn_kmh'],stream:"],
  ['const {trace,...summary}=r.precision','const {trace,...summary}=r.precision\n summary.roadStats=r.roadStats']
 ])
 patch('director.js',[
  ['return JSON.stringify([Breeze.get(),window.forgeBuild?.()??26,','return JSON.stringify([window.RoadLab?.key(),Breeze.get(),window.forgeBuild?.()??26,'],
  ['function calculate(solve) {','async function calculate(solve) {'],
  ['    const p = solve\n      ? Pacing.solve(route, ForgeRider(rider), +$("finishBy").value * 60)\n      : Pacing.simulate(route, ForgeRider(rider), +$("soloWatts").value);',
   '    const p = await RoadLab.calculate(solve,solve?+$("finishBy").value*60:+$("soloWatts").value);\n    if(p===RoadLab.cancelled)return;\n    box.replaceChildren();'],
  ['    if (percent > 100)','    if(p.routePhysics)add("p",box,RoadLab.describe(p));\n    if (percent > 100)'],
  ['function clearForecast() {','function clearForecast() {\n  window.RoadLab?.cancel();']
 ])
 const scripts=['model.js','client.js'].map(file=>fs.readFileSync(path.join(__dirname,file),'utf8'))
 output.set(path.join(root,'routeLab.js'),scripts.join('\n;\n'))
 for(const [file,data] of output)fs.writeFileSync(file,data)
}
