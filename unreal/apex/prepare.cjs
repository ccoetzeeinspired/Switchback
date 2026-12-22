// Reuse the 6.8 protocol and pairing flow, with an isolated client and data directory.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
function replaceOnce(src,needle,replacement) {
  if(src.split(needle).length!==2)throw Error('Unexpected Peloton source near '+needle);
  return src.replace(needle,()=>replacement);
}
function hostSource(src) {
  src=replaceOnce(src,'../Atlas65/','../Apex90/');
  src=replaceOnce(src,'Win64/Pass.exe','Win64/PassClear.exe');
  src=replaceOnce(src,'../peloton-client/','../apex-client/');
  src=replaceOnce(src,"const lan=process.argv.includes('--lan');",`const lan=process.argv.includes('--lan');
const classic=process.argv.includes('--classic');
if(process.argv.includes('--ride')&&!packaged)throw Error('Missing Apex Windows renderer. Build the packaged application before starting.');
if(!classic&&!fs.existsSync(path.join(track.project,'Saved','athlete.bin')))
 console.warn('Athlete data missing. Use Classic rider to run the previous model.');
if(classic)console.log('Classic rider selected.');`);
  src=replaceOnce(src,"'-PassHosted',","'-PassHosted',...(classic?['-ClassicRider']:[]),");
  src=replaceOnce(src,"let desktop=null;","let desktop=null,openDemo=()=>{};");
  src=replaceOnce(src,"   desktop={code:","   openDemo();\n  });\n  openDemo=()=>{\n   desktop={code:");
  src=replaceOnce(src,"  });\n });\n}\nconst send=", "  };\n });\n}\nconst send=");
  src=replaceOnce(src,'   readyHost=true;',`   readyHost=true;
   if(process.argv.includes('--demo'))openDemo();`);
  return src.replaceAll('Peloton 6.8','Apex 9.0');
}
function prepare(base=root) {
  const out=path.join(base,'out');
  const src=path.join(out,'PelotonRuntime'),runtime=path.join(out,'ApexRuntime');
  const client=path.join(out,'apex-client/assets');
  const saved=path.join(out,'Apex90/Saved');
  const read=file=>fs.readFileSync(path.join(src,file),'utf8').replaceAll('\r','');
  const host=hostSource(read('host.cjs'));
  const track=replaceOnce(read('track.cjs'),'../Atlas65','../Apex90');
  fs.mkdirSync(runtime,{recursive:true});
  fs.mkdirSync(saved,{recursive:true});
  for(const file of ['earth.rgb','palm.bin','peninsula.bin','pine.bin','streets.bin','cape.bin'])
    fs.copyFileSync(path.join(out,'Atlas65/Saved',file),path.join(saved,file));
  // Never duplicate a rider's last route, settings, host logs or pairing state.
  for(const file of ['motion.cjs','survey.cjs','builder.cjs','region.py'])
    fs.copyFileSync(path.join(src,file),path.join(runtime,file));
  fs.writeFileSync(path.join(runtime,'host.cjs'),host);
  fs.writeFileSync(path.join(runtime,'track.cjs'),track);
  fs.cpSync(path.join(out,'peloton-client/assets'),client,{recursive:true});
  for(const name of ['index.html','link.js']){
    const file=path.join(client,name);
    fs.writeFileSync(file,fs.readFileSync(file,'utf8').replaceAll('Peloton 6.8','Apex 9.0')
      .replaceAll('peloton-client','apex-client').replace("badge.textContent='PELOTON  /","badge.textContent='APEX  /"));
  }
}
if(require.main===module)prepare();
module.exports={prepare,hostSource};
