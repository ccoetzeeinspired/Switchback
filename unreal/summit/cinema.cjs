// Only include the movie timeline. Host logs and viewer codes are private.
const fs=require('node:fs'),path=require('node:path');
const out=path.resolve(__dirname,'../../out/summit-review');
const clips={};
for(const [key,name] of [['sea','video'],['cape','cinema']]){
 const report=JSON.parse(fs.readFileSync(path.join(out,'after',name+'.json')));
 if(!report.passed)throw Error('Capture failed');
 const dt=report.frames[0].seconds/report.samples.length;
 clips[key]={start:report.rideStartKm,rows:report.samples.map((s,i)=>[
  +(dt*i).toFixed(3),Math.round(s.distance),s.camera,+s.sun.toFixed(2)
 ])};
 if(new Set(clips[key].rows.map(a=>a[2])).size<(key==='sea'?3:5))throw Error('Missing shots');
}
fs.writeFileSync(path.join(out,'shots.js'),'const clips='+JSON.stringify(clips));
for(const f of ['cinema.html','motion.html'])fs.copyFileSync(path.join(__dirname,f),path.join(out,f));
