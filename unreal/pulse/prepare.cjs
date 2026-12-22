// Isolate the graphics experiment from Pass Preview, including all staging folders and ports.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
process.chdir(root);
const dest='out/Atlas62/';
const read=f=>fs.readFileSync(f,'utf8').replace(/\r/g,'');
const save=(f,x)=>{fs.mkdirSync(path.dirname(f),{recursive:true});if(!fs.existsSync(f)||read(f)!==x)fs.writeFileSync(f,x)};
const overlay=(file,from,to)=>{
 const a=read(dest+file);
 if(!a.includes(from))throw Error('Pass integration changed: '+from);
 save(dest+file,a.replace(from,to));
};
fs.mkdirSync(dest+'Content/Pass',{recursive:true});
if(!process.argv.includes('--client'))for(const dir of ['Config','Source'])fs.cpSync('unreal/'+dir,dest+dir,{recursive:true});
if(!process.argv.includes('--client'))for(const file of ['Pass.uproject','build.ps1'])fs.copyFileSync('unreal/'+file,dest+file);
const ports=s=>s.replaceAll('8997','9897').replaceAll('8998','9898').replaceAll('8999','9899');
const script=read('unreal/host.cjs').replace('../out/PassRelease/Saved/StagedBuilds','../Atlas62/Saved/Atlas').replace('../out/pass/assets','../pulse-client/assets').replaceAll('Switchback Pass','Switchback Velum 6.2');
save('out/PulseRuntime/host.cjs',ports(script).replace("'-PassHosted'",`'-PassHosted',...(process.argv.includes('--sweep')?['-PassSweep','-FORCELOGFLUSH']:[]),process.argv.includes('--eco')?'-Eco':process.argv.includes('--ultra')?'-Ultra':'-Adaptive'`));
save('out/PulseRuntime/motion.cjs',read('unreal/motion.cjs').replace(/writeUInt32LE\(option\(m\.(sun|weather),3\)/g,'writeFloatLE(clamp(m.$1,0,2)'));
save('out/PulseRuntime/track.cjs',read('unreal/track.cjs').replace('../out/PassAtlas','../Atlas62').replace('../assets/cape.js','../../assets/cape.js'));
const stage=read('unreal/stage.cjs').replace('versionCode="30"','versionCode="62"').replace("path.resolve(__dirname,'..')","path.resolve(__dirname,'../..')").replace("out/pass/","out/pulse-client/").replace("require('./guard.cjs')","require('../../unreal/guard.cjs')").replaceAll('local.switchback.pass','local.switchback.atlas62').replaceAll('Switchback Pass','Switchback Velum 6.2').replace('3.0.0-rc1','6.2.0-preview1').replace('3.0 RC1','Preview');
save('out/PulseRuntime/stage.cjs',ports(stage));
require('../../out/PulseRuntime/stage.cjs');
const app='out/pulse-client/assets/app.js';
const marker='function startRide() {';
if(!read(app).includes(marker))throw Error('Missing ride entry point');
save(app,read(app).replace(marker,marker+'\n  if(window.horizonStartAllowed?.()===false)return;'));
const client='out/pulse-client/assets/link.js';
save(client,ports(read(client)).replace('route, position and cadence','route, position, cadence, height, weight and kit').replace("sun:+$('pcSun').value,weather:+$('pcWeather').value","...window.horizonClock(),...window.atlasRider()").replaceAll('Switchback Pass','Switchback Velum 6.2').replace('UNREAL  /','VELUM  /'));
save('out/PulseRuntime/apk.ps1',read('unreal/companion.ps1').replace('Set-Location "$PSScriptRoot\\.."','Set-Location "$PSScriptRoot\\..\\.."').replace('Invoke-PassTool node unreal/stage.cjs','').replaceAll('out/pass','out/pulse-client').replaceAll('Switchback-Pass.apk','Switchback-Atlas62.apk'));
if(!process.argv.includes('--warm')){
 const companion=read('unreal/horizon/companion.js').replace("$('begin').value='80';$('end').value='81';cut();","window.atlasCut();");
 const extra=read('unreal/atlas/extra.js')
  .replace('ATLAS &nbsp;', 'VELUM &nbsp;')
  .replace("Math.round(climb)+' m climbing'","Math.round(climb)+' m up / '+Math.round(climb+z[0]-z.at(-1))+' m down'")
  .replace('const sections=[',"const sections=[['Promenade / Final 600 m',105.6,106.2],['Chapman\\'s Peak / Sunset descent',83.2,85.2],").replace("['Atlantic coast · Finish'",`['West bend / Sunset',79.5,80.1],\n  ['Sea Point / Promenade sprint',105.6,106.6],\n  ['Camps Bay · Beachfront',100.6,102.3],
  ['Sea Point · Promenade',104.9,106.6],
  ['Green Point · Finish',107.1,course.len/1000],
  ['Atlantic coast · Finish'`);
 save(client,read(client)+'\n'+companion+'\n'+extra+'\n'+read('unreal/earth/credit.js'));
 save('out/PulseRuntime/motion.cjs',read('out/PulseRuntime/motion.cjs')
   .replace('option(m.cam,4)','option(m.cam,18)')
   .replace('48+12*12','56+12*12')
   .replace(' return packet;', ' packet.writeFloatLE(clamp(m.height,110,240,175),192);\n packet.writeFloatLE(clamp(m.weight,25,220,75),196);\n return packet;'));
}
const css='out/pulse-client/assets/link.css';save(css,read(css)+'\n'+read('unreal/horizon/companion.css'));
const sound='out/pulse-client/assets/release.js';save(sound,read(sound).replace('Wind and interval tones','Road, weather and interval sounds'));
if(!process.argv.includes('--warm'))save(css,read(css)+'\n'+read('unreal/atlas/extra.css'));
if(!process.argv.includes('--warm')){
 save(client,read(client).replace('eyes:0,chase:1,high:2','eyes:0,chase:1,high:2,side:4,orbit:5,lead:6,crane:7,wheel:8,finish:9,...Object.fromEntries(Array.from({length:8},(_,i)=>["follow"+i,10+i]))'));
 save(sound,read(sound).replace('High chase</option>','High chase</option><option value="side">Side · PC</option><option value="orbit">Orbit · PC</option><option value="lead">Lead</option><option value="crane">Crane</option><option value="wheel">Wheel</option>')
   .replace('const modes = ["chase", "eyes", "high"];','const modes = ["chase","eyes","high"]; if(!$("pcVideo").hidden)modes.push("side","orbit","lead","crane","wheel");')
   .replace('(modes.indexOf(config.camera) + 1) % 3','(modes.indexOf(config.camera) + 1) % modes.length'));
}
if(!process.argv.includes('--warm')){
 save(client,read(client).replace('[config.camera]??0','[window.summitCamera?.()??config.camera]??0')
  .replace('metres>74800&&metres<87000','((metres>74800&&metres<87000)||(metres>100100&&metres<108300))')
  +'\n'+read('unreal/pulse/director.js'));
 save(css,read(css)+'\n'+read('unreal/summit/director.css')+'\n'+read('unreal/summit/tour.css'));
 save(client,read(client)+'\n'+read('unreal/summit/tour.js'));
 save(client,require('../velum/audio.cjs')(read(client)));
 save(client,require('./crowd.cjs')(read(client)));
 const dir='out/pulse-client/assets/';
 require('./bunch.cjs')({read,save,dir});
 save(client,read(client)+'\n'+read('unreal/pulse/radio.js'));
 save(css,read(css)+'\n'+read('unreal/pulse/radio.css'));
 save(sound,read(sound).replace('race: Race.results(raceState, dist),','race: raceState ? {...Race.results(raceState, dist),radio: (raceState.events||[]).slice(-24)} : null,').replace('showSectors(card, r);','showSectors(card, r);window.pulseLog?.(card,r);'));
 require('./wardrobe.cjs')({read,save,dir});
 require('./story.cjs')({read,save,dir});
 save(dir+'studio.js',read(dir+'studio.js').replace('courseReplay: !view && !testRoute,','tourSpan: !view && !testRoute ? window.summitSpan?.(a,dist) : null,\n      courseReplay: !view && !testRoute,'));
 save(dir+'transfer.js',read(dir+'transfer.js').replace('courseReplay: !!track,','tourSpan: window.summitSpan?.(track,distance),\n    courseReplay: !!track,'));
}
if(process.argv.includes('--client'))return;
overlay('Source/Pass/CoastMode.cpp','8997','9897');
if(!process.argv.includes('--warm'))require('./integrate.cjs')({dest,read,save,overlay});
