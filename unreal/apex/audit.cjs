// Run offscreen on a dedicated motion port without changing a rider's track.
const fs=require('node:fs'),path=require('node:path'),udp=require('node:dgram').createSocket('udp4');
const out=path.resolve(__dirname,'../../out'),base=path.join(out,'Apex90/Saved');
const motion=require(path.join(out,'ApexRuntime/motion.cjs'));
const dir=fs.mkdtempSync(path.join(out,'road-audit-'));
console.log(dir);
for(const name of ['peninsula.bin','earth.rgb','palm.bin','pine.bin','streets.bin','athlete.bin'])
 fs.linkSync(path.join(base,name),path.join(dir,name));
async function run(){
const browser=await require('playwright-core').chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage();
 await page.goto(require('node:url').pathToFileURL(path.join(out,'apex-client/assets/index.html')).href);
 const course=await page.evaluate(()=>odysseyProfile(book.find(a=>a.cape&&a.len>100000&&!a.reverse),window.odRegions?.()||Atlas.regions));
 const track=require(path.join(out,'ApexRuntime/track.cjs')).encode(course);
 fs.writeFileSync(path.join(dir,'track.bin'),track);
}finally{await browser.close()}
const exe=path.join(base,'Atlas/Windows/Pass/Binaries/Win64/PassClear.exe');
const child=require('node:child_process').spawn(exe,[
 '-PassData='+dir,'-abslog='+path.join(dir,'audit.log'),'-AuditClearance','-PassHosted','-FORCELOGFLUSH',
 '-unattended','-nosplash','-NoSound','-RenderOffscreen','-ForceRes','-ResX=1280','-ResY=720'
],{windowsHide:true,stdio:'ignore'});
let seq=0;
const timer=setInterval(()=>{
 const shots=fs.readdirSync(dir).filter(name=>name.endsWith('.png')).length;
 const d=[485,508,529][Math.min(shots,2)];
 if(seq%20===0)udp.send(Buffer.from([1]),10198,'127.0.0.1');
 udp.send(motion({d,cam:1,v:0,seq:++seq,rpm:80},1),10198,'127.0.0.1');
},50);
const timeout=setTimeout(()=>child.kill(),90000);
child.once('exit',code=>{
 clearInterval(timer);clearTimeout(timeout);udp.close();
 const images=fs.readdirSync(dir).filter(name=>name.endsWith('.png'));
 console.log(images);
 if(code!==0||images.length!==3){process.exitCode=1;return}
 const result=require('node:child_process').spawnSync('python',[path.join(__dirname,'clearance.py'),
  ...['track.bin','streets.bin','audit.log'].map(n=>path.join(dir,n))],{stdio:'inherit'});
 process.exitCode=result.status??1;
});
}
run().catch(e=>{console.error(e);process.exitCode=1});
