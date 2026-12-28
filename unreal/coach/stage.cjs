// Apply to a staged companion, after Precision and RoadLab.
const fs=require('node:fs'),path=require('node:path')
function stage(dir){
 const assets=path.resolve(dir,'assets')
 const changes={
  'index.html':[['</html>','<link rel="stylesheet" href="coach.css"><script src="coach.js"></script><script src="coach-ui.js"></script></html>']],
  'studio.js':[['function routeInfo() {','function routeInfo() {\n  window.SBCoach?.refresh();']],
  'capture.js':[['const events=parts.flatMap(p=>JSON.parse(p))',[
   'if(r.coach?.watts)summary.coach={watts:r.coach.watts,seconds:r.coach.seconds,distance:r.coach.distance}',
   ' const events=parts.flatMap(p=>JSON.parse(p))'
  ].join('\n')]],
  'director.js':[
   ['function setupDirector() {','function setupDirector() {\n  window.SBCoach?.start();'],
   ['  $("gapClock").hidden = !labels.length;','  const cue=window.SBCoach?.cue();\n  if(cue)labels.push(cue);\n  $("gapClock").hidden = !labels.length;']
  ],
  'release.js':[
   ['    ...directorResult(),','    coach:window.SBCoach?.summary(),\n    ...directorResult(),'],
   ['function statsHistory(el, card, r) {','function statsHistory(el, card, r) {\n  window.SBCoach?.review(card,r);']
  ]
 }
 const outputs=[]
 for(const [file,pairs] of Object.entries(changes)){
  const target=path.join(assets,file)
  let s=fs.readFileSync(target,'utf8')
  for(const [from,to]of pairs){
   if(s.split(from).length!==2)throw Error('Coach hook changed in '+file+' near '+from)
   s=s.replace(from,()=>to)
  }
  outputs.push([target,s])
 }
 for(const [file,s]of outputs)fs.writeFileSync(file,s)
 for(const file of ['coach.js','coach-ui.js','coach.css'])fs.copyFileSync(path.join(__dirname,file),path.join(assets,file))
}
module.exports=stage
if(require.main===module)stage(process.argv[2])
