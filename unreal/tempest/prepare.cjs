const fs=require('node:fs'),path=require('node:path');
process.chdir(path.resolve(__dirname,'../..'));
const source='out/breeze-client/assets/',dir='out/tempest-client/assets/',runtime='out/TempestRuntime/',lab='out/tempest-review/';
const read=f=>fs.readFileSync(f,'utf8').replace(/\r/g,'');
const here=f=>read('unreal/tempest/'+f);
const write=(f,v)=>fs.writeFileSync(f,v);
const convert=text=>text.replaceAll('breeze-client','tempest-client').replaceAll('BreezeRuntime','TempestRuntime')
 .replaceAll('atlas66','atlas67').replaceAll('Switchback-Atlas66','Switchback-Atlas67')
 .replaceAll('Breeze 6.6','Tempest 6.7').replaceAll('BREEZE 6.6','TEMPEST 6.7')
 .replaceAll('BREEZE    6.6','TEMPEST    6.7').replaceAll('BREEZE  /','TEMPEST  /')
 .replace('versionCode="66"','versionCode="67"').replace('6.6.0-preview1','6.7.0-preview1');
for(const folder of [runtime,lab])fs.mkdirSync(folder,{recursive:true});
fs.cpSync(source,dir,{recursive:true});
for(const f of ['Ride.java','AndroidManifest.xml'])write(dir+'../'+f,convert(read(source+'../'+f)));
for(const f of ['host.cjs','track.cjs','motion.cjs','apk.ps1','region.py','builder.cjs','survey.cjs'])write(runtime+f,convert(read('out/BreezeRuntime/'+f)));
function patch(src,from,to){
 if(!src.includes(from))throw Error('Missing source fragment '+from.slice(0,60));
 return src.replace(from,()=>to);
}
function weather(x){
 x=patch(x,read('unreal/breeze/wind.js').split('\nif(typeof module')[0].trim(),here('wind.js').split('\nif(typeof module')[0].trim());
 return patch(x,'.005+ForgeTunnel.spec(model).crr','.005+ForgeTunnel.spec(model).crr+(field?.crr||0)');
}
function ui(x){
 for(const f of ['plot.js','panel.js'])x=patch(x,read('unreal/breeze/'+f).trim(),here(f).trim());
 return convert(x);
}
write(dir+'engine.js',weather(read(source+'engine.js')));
write(dir+'index.html',convert(read(source+'index.html')));
write(dir+'race.js',require('./draft.cjs')(read(source+'race.js')));
let ride=patch(read(source+'release.js'),'Engine.draft(odometer - dist)','Breeze.get()?Race.windSlip(route,dist,odometer-dist,0,velocity):Engine.draft(odometer-dist)');
ride=patch(ride,'...config,\n    live: inRide,',"...config,\n    weather: ['clear','mist','rain'][window.tempestSky?.(distance)]??config.weather,\n    live: inRide,");
ride=patch(ride,"if(ForgeTunnel.valid(r.buildCode))","if(r.windField?.storm)add('p',card,'Storm '+r.windField.seed+' at '+r.windField.strength+'% intensity');if(ForgeTunnel.valid(r.buildCode))");
write(dir+'release.js',ride);
let link=ui(read(source+'link.js'));
link=patch(link,'window.horizonClock=()=>{',here('sky.js')+'\n window.horizonClock=()=>{');
link=patch(link,'weather:weather(t)','weather:window.tempestSky(dist)??weather(t)');
write(dir+'link.js',link);
for(const f of ['index.html','Switchback Wind Lab.html']){
 let page=weather(ui(read('out/breeze-review/'+f))).replace('Wind <i>lab.</i>','Storm <i>lab.</i>');
 write(lab+f.replace('Wind Lab','Storm Lab'),page);
}
for(const id of ['forest','summit','umbrail'])for(const ext of ['jpg','mp4']){
 const f=id+'.'+ext,src='out/breeze-review/'+f;
 if(fs.existsSync(src)&&!fs.existsSync(lab+f))fs.linkSync(src,lab+f);
}
