// Isolate the graphics experiment from Pass Preview, including all staging folders and ports.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
process.chdir(root);
const dest='out/Atlas52/';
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
const ports=s=>s.replaceAll('8997','9497').replaceAll('8998','9498').replaceAll('8999','9499');
const script=read('unreal/host.cjs').replace('../out/PassRelease/Saved/StagedBuilds','../Atlas52/Saved/Atlas').replace('../out/pass/assets','../earth-client/assets').replaceAll('Switchback Pass','Switchback Atlas 5.2');
save('out/EarthRuntime/host.cjs',ports(script).replace("'-PassHosted'",`'-PassHosted',...(process.argv.includes('--sweep')?['-PassSweep','-FORCELOGFLUSH']:[]),process.argv.includes('--eco')?'-Eco':process.argv.includes('--ultra')?'-Ultra':'-Adaptive'`));
save('out/EarthRuntime/motion.cjs',read('unreal/motion.cjs').replace(/writeUInt32LE\(option\(m\.(sun|weather),3\)/g,'writeFloatLE(clamp(m.$1,0,2)'));
save('out/EarthRuntime/track.cjs',read('unreal/track.cjs').replace('../out/PassAtlas','../Atlas52').replace('../assets/cape.js','../../assets/cape.js'));
const stage=read('unreal/stage.cjs').replace('versionCode="30"','versionCode="52"').replace("path.resolve(__dirname,'..')","path.resolve(__dirname,'../..')").replace("out/pass/","out/earth-client/").replace("require('./guard.cjs')","require('../../unreal/guard.cjs')").replaceAll('local.switchback.pass','local.switchback.atlas52').replaceAll('Switchback Pass','Switchback Atlas 5.2').replace('3.0.0-rc1','5.2.0-preview1').replace('3.0 RC1','Preview');
save('out/EarthRuntime/stage.cjs',ports(stage));
require('../../out/EarthRuntime/stage.cjs');
const app='out/earth-client/assets/app.js';
const marker='function startRide() {';
if(!read(app).includes(marker))throw Error('Missing ride entry point');
save(app,read(app).replace(marker,marker+'\n  if(window.horizonStartAllowed?.()===false)return;'));
const client='out/earth-client/assets/link.js';
save(client,ports(read(client)).replace('route, position and cadence','route, position, cadence, height, weight and kit').replace("sun:+$('pcSun').value,weather:+$('pcWeather').value","...window.horizonClock(),...window.atlasRider()").replaceAll('Switchback Pass','Switchback Atlas 5.2').replace('UNREAL  /','ATLAS  /'));
save('out/EarthRuntime/apk.ps1',read('unreal/companion.ps1').replace('Set-Location "$PSScriptRoot\\.."','Set-Location "$PSScriptRoot\\..\\.."').replace('Invoke-PassTool node unreal/stage.cjs','').replaceAll('out/pass','out/earth-client').replaceAll('Switchback-Pass.apk','Switchback-Atlas52.apk'));
if(!process.argv.includes('--warm')){
 const companion=read('unreal/horizon/companion.js').replace("$('begin').value='80';$('end').value='81';cut();","window.atlasCut();");
 const extra=read('unreal/atlas/extra.js').replace("['Atlantic coast · Finish'",`['Camps Bay · Beachfront',100.6,102.3],
  ['Sea Point · Promenade',104.9,106.6],
  ['Green Point · Finish',107.1,course.len/1000],
  ['Atlantic coast · Finish'`);
 save(client,read(client)+'\n'+companion+'\n'+extra+'\n'+read('unreal/earth/credit.js'));
 save('out/EarthRuntime/motion.cjs',read('out/EarthRuntime/motion.cjs')
   .replace('option(m.cam,4)','option(m.cam,6)')
   .replace('48+12*12','56+12*12')
   .replace(' return packet;', ' packet.writeFloatLE(clamp(m.height,110,240,175),192);\n packet.writeFloatLE(clamp(m.weight,25,220,75),196);\n return packet;'));
}
const css='out/earth-client/assets/link.css';save(css,read(css)+'\n'+read('unreal/horizon/companion.css'));
const sound='out/earth-client/assets/release.js';save(sound,read(sound).replace('Wind and interval tones','Road, weather and interval sounds'));
if(!process.argv.includes('--warm'))save(css,read(css)+'\n'+read('unreal/atlas/extra.css'));
if(!process.argv.includes('--warm')){
 save(client,read(client).replace('eyes:0,chase:1,high:2','eyes:0,chase:1,high:2,side:4,orbit:5'));
 save(sound,read(sound).replace('High chase</option>','High chase</option><option value="side">Side · PC</option><option value="orbit">Orbit · PC</option>')
   .replace('const modes = ["chase", "eyes", "high"];','const modes = ["chase","eyes","high"]; if(!$("pcVideo").hidden)modes.push("side","orbit");')
   .replace('(modes.indexOf(config.camera) + 1) % 3','(modes.indexOf(config.camera) + 1) % modes.length'));
}
if(process.argv.includes('--client'))return;
overlay('Source/Pass/CoastMode.cpp','8997','9497');
if(!process.argv.includes('--warm'))require('./integrate.cjs')({dest,read,save,overlay});
