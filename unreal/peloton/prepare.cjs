const fs=require('node:fs'),path=require('node:path');
process.chdir(path.resolve(__dirname,'../..'));
const source='out/tempest-client/assets/',dir='out/peloton-client/assets/',runtime='out/PelotonRuntime/',lab='out/peloton-review/';
const read=f=>fs.readFileSync(f,'utf8').replace(/\r/g,'');
const here=f=>read('unreal/peloton/'+f);
const write=(f,v)=>fs.writeFileSync(f,v);
const convert=text=>text.replaceAll('tempest-client','peloton-client').replaceAll('TempestRuntime','PelotonRuntime')
 .replaceAll('atlas67','atlas68').replaceAll('Switchback-Atlas67','Switchback-Atlas68')
 .replaceAll('Tempest 6.7','Peloton 6.8').replaceAll('TEMPEST 6.7','PELOTON 6.8')
 .replaceAll('TEMPEST    6.7','PELOTON    6.8').replaceAll('TEMPEST  /','PELOTON  /')
 .replace('versionCode="67"','versionCode="68"').replace('6.7.0-preview1','6.8.0-preview1');
for(const folder of [runtime,lab])fs.mkdirSync(folder,{recursive:true});
fs.cpSync(source,dir,{recursive:true});
for(const f of ['Ride.java','AndroidManifest.xml'])write(dir+'../'+f,convert(read(source+'../'+f)));
for(const f of ['host.cjs','track.cjs','motion.cjs','apk.ps1','region.py','builder.cjs','survey.cjs'])write(runtime+f,convert(read('out/TempestRuntime/'+f)));
const race=require('./race.cjs')(read(source+'race.js'));
write(dir+'race.js',race);
write(dir+'index.html',convert(read(source+'index.html')));
write(dir+'release.js',read(source+'release.js').replace('window.breezeHUD?.();','window.breezeHUD?.();window.pelotonRadio?.();'));
const calls="leadout:'starts the lead-out',train:'joins the sprint train',relay:'takes a turn',pursuit:'leads the pursuit',attack:'attacks'";
write(dir+'link.js',convert(read(source+'link.js')).replaceAll("attack:'attacks'",calls)+'\n;'+here('radio.js'));
for(const f of ['index.html','Switchback Storm Lab.html']){
 const page=convert(read('out/tempest-review/'+f)).replace('Storm <i>lab.</i>','Race <i>lab.</i>');
 const at=page.lastIndexOf('</script>');
 if(at<0)throw Error('Missing studio scripts');
 const extra=['',race,here('simulate.js'),here('lab.js')].join('\n;\n');
 write(lab+f.replace('Storm Lab','Race Lab'),page.slice(0,at)+extra+page.slice(at));
}
for(const id of ['forest','summit','umbrail'])for(const ext of ['jpg','mp4']){
 const f=id+'.'+ext,src='out/tempest-review/'+f;
 if(fs.existsSync(src)&&!fs.existsSync(lab+f))fs.linkSync(src,lab+f);
}
write(lab+'replay.html',here('replay.html'));
