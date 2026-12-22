const fs=require('node:fs'),path=require('node:path');
process.chdir(path.resolve(__dirname,'../..'));
const dir='out/breeze-client/assets/',runtime='out/BreezeRuntime/';
const read=f=>fs.readFileSync(f,'utf8').replace(/\r/g,'');
const write=(f,v)=>fs.writeFileSync(f,v);
const convert=text=>text.replaceAll('works-client','breeze-client').replaceAll('WorksRuntime','BreezeRuntime')
 .replaceAll('atlas65','atlas66').replaceAll('Switchback-Atlas65','Switchback-Atlas66')
 .replaceAll('Works 6.5','Breeze 6.6').replaceAll('WORKS 6.5','BREEZE 6.6')
 .replace('versionCode="65"','versionCode="66"').replace('6.5.0-preview1','6.6.0-preview1');
fs.mkdirSync(runtime,{recursive:true});
fs.cpSync('out/works-client/assets',dir,{recursive:true});
for(const f of ['Ride.java','AndroidManifest.xml'])write(dir+'../'+f,convert(read('out/works-client/'+f)));
for(const f of ['host.cjs','track.cjs','motion.cjs','apk.ps1','region.py','builder.cjs','survey.cjs'])write(runtime+f,convert(read('out/WorksRuntime/'+f)));
const change=(name,from,to)=>{
 const file=dir+name,source=read(file);
 if(!source.includes(from))throw Error(name+' missing '+from);
 write(file,source.replace(from,()=>to));
};
for(const f of ['index.html','link.js'])write(dir+f,convert(read(dir+f)));
const wind=require('./wind.js');
write(dir+'engine.js','const Breeze=('+wind.toString()+')();if(typeof window!=="undefined")window.Breeze=Breeze;\n'+read(dir+'engine.js')+'\nif(typeof module!=="undefined")module.exports.Breeze=Breeze;\n');
change('engine.js','drafting = 0) {','drafting = 0, track=null, d=0) {');
change('engine.js','const model=r.forgeModel;',`const model=r.forgeModel;
    const field=Breeze.get()&&track&&!track.blocks?Breeze.sample(track,d):null;
    const lateral=field?field.cross/3.6:0;`);
change('engine.js','wind = r.headwind / 3.6','wind = (field?field.head:r.headwind) / 3.6');
change('engine.js','0.6125 * area * air * Math.abs(air)','(Math.abs(lateral)>1e-8?Breeze.force(ForgeTunnel,r,model,air,lateral):0.6125 * area * air * Math.abs(air))');
change('pacing.js','physics.speed(v, watts, g, dt, r)','physics.speed(v, watts, g, dt, r,0,a,d)');
change('race.js','b.profile,cover);','b.profile,cover,a,b.x);');
change('release.js','ForgeRider(rider), drafting);','ForgeRider(rider), drafting,route,dist);');
change('release.js','height: 178,\n    });','height: 178,\n    },0,route,odometer);');
change('release.js','window.updateBoard?.();','window.updateBoard?.();window.breezeHUD?.();');
change('release.js','buildCode:window.forgeBuild','windField:Breeze.get(), buildCode:window.forgeBuild');
change('release.js','if(ForgeTunnel.valid(r.buildCode))',`if(r.windField&&Number.isFinite(r.windField.speed)&&Number.isFinite(r.windField.from))add('p',card,'Wind '+r.windField.speed+' km/h from '+r.windField.from+'°');if(ForgeTunnel.valid(r.buildCode))`);
change('studio.js','function speedStep(v, w, g, dt) {','function speedStep(v, w, g, dt, track,d) {');
change('studio.js','dt, ForgeRider(rider));','dt, ForgeRider(rider),0,track,d);');
change('studio.js','ds / 5 / Math.max(1, v)));','ds / 5 / Math.max(1, v)),a,ds*(i+k/5));');
change('director.js','return JSON.stringify([window.forgeBuild','return JSON.stringify([Breeze.get(),window.forgeBuild');
change('app.js','function preview() {','function preview() {\n  window.refreshBreeze?.();');
change('link.js','WORKS  /','BREEZE  /');
if(!process.argv.includes('--core')){
 const scripts=['plot.js','pace.js','panel.js'].map(f=>read('unreal/breeze/'+f)).join('\n;\n');
 write(dir+'link.js',read(dir+'link.js')+'\n;window.breezeCircuit='+JSON.stringify(require('./circuit.cjs')())+';\n'+scripts);
}
