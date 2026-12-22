// Local, simulated ride through the packaged host and actual WebRTC companion.
// node unreal/apex/capture.cjs [--ffmpeg=path] [--start=80000] [--eco] [--classic]
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn,execFileSync}=require('node:child_process');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const args=process.argv.slice(2),has=k=>args.includes('--'+k);
const option=(k,def)=>args.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)??def;
const root=path.resolve(__dirname,'../../out');
const dest=path.join(root,'apex-review',has('classic')?'classic':'genesis');
const start=Number(option('start',80000));
const shots=[[0,'chase'],[4,'side'],[11,'orbit'],[19,'wheel'],[23,'chase']];
const ff=option('ffmpeg','ffmpeg');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const redact=s=>String(s).replace(/#pass=[^\s]+/g,'#pass=[redacted]').replace(/\b\d{8}\b/g,'[redacted]');

async function connect(host){
 const url=pathToFileURL(path.join(root,'apex-client/assets/index.html'));
 let log='';
 host.stdout.on('data',b=>{log+=b.toString()});
 host.stderr.on('data',b=>console.error(redact(b)));
 for(let i=0;i<600;i++){
  if(host.exitCode!==null)throw Error('Local host exited before pairing');
  const pin=log.match(/Switchback\s+127\.0\.0\.1\s+Pairing code\s+(\d{8})/);
  if(pin&&log.includes('Unreal connected.')){
   url.hash='pass=127.0.0.1-'+pin[1];return url.href;
  }
  await sleep(200);
 }
 throw Error('Local renderer did not report ready within 120 seconds');
}

async function ride(page){
 await page.waitForFunction(()=>$('pcStatus').textContent.includes('ready to ride'),null,{timeout:25000});
 await page.evaluate(d=>{
  if(window.Bike||connected||inRide||!route.cape||location.hash)throw Error('Local desktop Cape demo required');
  stopScout();Object.assign(scout,{pos:d,mode:'road',yaw:0});scoutDraw();
  $('fromHere').click();
  $('sbDirector').value='manual';$('sbDirector').dispatchEvent(new Event('change'));
  $('pcSun').value='1';$('pcWeather').value='0';
  config.opposition='club';$('opposition').value='club';config.camera='chase';
  rider.cadence=85;config.sound=true;
  const connect=AudioNode.prototype.connect;
  AudioNode.prototype.connect=function(dest,...opts){
   if(dest===this.context.destination){
    window.rideMix??=this.context.createMediaStreamDestination();
    connect.call(this,window.rideMix);
   }
   return connect.call(this,dest,...opts);
  };
 },start);
 await page.waitForTimeout(1800);
 await page.evaluate(()=>startRide());
 await page.waitForFunction(()=>running&&!real&&passReady()&&dist>4&&raceState?.field.length===8&&
   !$('pcVideo').hidden&&$('pcVideo').readyState>=2&&window.rideMix,null,{timeout:30000});
 await page.waitForTimeout(2500);
 const result=await page.evaluate(async({start,shots})=>{
  if(Math.abs(route.startKm-start/1000)>.04)throw Error('Wrong route section');
  const v=$('pcVideo'),stream=new MediaStream([...v.srcObject.getVideoTracks(),...window.rideMix.stream.getAudioTracks()]);
  const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8,opus',videoBitsPerSecond:18000000});
  const chunks=[],samples=[],times=[];
  rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  const done=new Promise((resolve,reject)=>{rec.onstop=resolve;rec.onerror=()=>reject(Error('Recorder failed'))});
  const sample=t=>{times.push(t);if(rec.state==='recording')v.requestVideoFrameCallback(sample)};
  const before=v.getVideoPlaybackQuality();
  rec.start(1000);v.requestVideoFrameCallback(sample);
  const t0=performance.now();
  for(let i=0;i<108;i++){
   await new Promise(resolve=>setTimeout(resolve,Math.max(0,t0+i*250-performance.now())));
   if(!running||real||!passReady()||v.hidden)throw Error('Stream lost during demo');
   const t=i/4;
   config.camera=shots.findLast(([from])=>from<=t)[1];
   // Raise cadence in the simulated rider only, never in the native trainer.
   rider.cadence=Math.round(85+35*Math.max(0,Math.min(1,(t-5)/2,(17-t)/2)));
   samples.push({t,camera:summitCamera(),distance:dist,cadence:cad,watts:power,kmh:velocity*3.6,
    peers:sceneState().peers.length,media:v.currentTime});
  }
  rec.stop();await done;
  const after=v.getVideoPlaybackQuality();
  window.clip=new Blob(chunks,{type:'video/webm'});
  const stats={bytes:clip.size,seconds:(performance.now()-t0)/1000,width:v.videoWidth,height:v.videoHeight,
   fps:1000*(times.length-1)/(times.at(-1)-times[0]),maxGapMs:Math.max(...times.slice(1).map((t,i)=>t-times[i])),
   dropped:after.droppedVideoFrames-before.droppedVideoFrames,decoded:after.totalVideoFrames-before.totalVideoFrames,
   samples,startKm:route.startKm};
  finish(true);return stats;
 },{start,shots});
 const {samples,bytes}=result;
 assert.ok(bytes>100000&&result.fps>0&&result.maxGapMs<1800,'Interrupted stream');
 assert.ok(samples.at(-1).distance-samples[0].distance>40&&samples.some(x=>x.peers>0));
 assert.deepEqual(samples.filter((s,i)=>!i||samples[i-1].camera!==s.camera).map(s=>s.camera),shots.map(s=>s[1]));
 assert.ok(samples.some(s=>s.cadence>116)&&samples.at(-1).cadence<95);
 assert.deepEqual([result.width,result.height],has('eco')?[1280,720]:[1920,1080]);
 const file=fs.openSync(path.join(dest,'ride.webm'),'w');
 try{
  for(let pos=0;pos<bytes;pos+=1048576){
   const chunk=await page.evaluate(offset=>new Promise((resolve,reject)=>{
    const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=reject;
    reader.readAsDataURL(window.clip.slice(offset,offset+1048576));
   }),pos);
   fs.writeFileSync(file,Buffer.from(chunk,'base64'));
  }
 }finally{fs.closeSync(file)}
 fs.writeFileSync(path.join(dest,'metrics.json'),JSON.stringify(result,null,2));
 console.log('Captured',result.fps.toFixed(1),'video callbacks/s, dropped',result.dropped,'of',result.decoded);
}

function encode(){
 const run=(...cmd)=>execFileSync(ff,['-nostdin','-y','-v','error',...cmd],{cwd:dest});
 run('-i','ride.webm','-map','0:v','-map','0:a','-c:v','libx264','-crf','15','-threads','6','-preset','fast',
  '-pix_fmt','yuv420p','-fps_mode','vfr','-c:a','aac','-b:a','192k','-movflags','+faststart','Apex.mp4');
 // The null muxer rounds VFR timestamps to integer frame ticks. Resample
 // only this decode check to avoid duplicate ticks. The master stays VFR.
 run('-xerror','-i','Apex.mp4','-vf','fps=60','-f','null','-');
 for(const [t,name] of [[2,'chase'],[5.5,'seated'],[9,'standing'],[15,'orbit'],[21,'wheel'],[25,'coast']])
  run('-ss',String(t),'-i','Apex.mp4','-frames:v','1','-q:v','2',name+'.jpg');
 console.log('Saved',dest);
}

(async()=>{
 assert.ok(Number.isInteger(start)&&start>=0&&start<=107000);
 execFileSync(ff,['-version']);
 if(has('encode'))return encode();
 fs.mkdirSync(dest,{recursive:true});
 const host=spawn(process.execPath,[path.join(root,'ApexRuntime/host.cjs'),'--ride',has('eco')?'--eco':'--hd',
   ...(has('classic')?['--classic']:[])],{windowsHide:true});
 const shutdown=()=>{if(host.exitCode===null&&!host.stdin.destroyed)host.stdin.end('q\n')};
 host.stdin.on('error',()=>{});
 process.once('SIGINT',shutdown);process.once('SIGTERM',shutdown);
 let browser,watchdog;
 try{
  const address=await connect(host);console.log('Local host ready');
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  watchdog=setTimeout(()=>browser.close().catch(()=>{}),95000);
  const page=await browser.newPage({viewport:{width:1920,height:1080}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(address);await ride(page);assert.deepEqual(errors,[]);
 }finally{
  clearTimeout(watchdog);shutdown();if(browser)await browser.close();
 }
 encode();
})().catch(e=>{console.error(redact(e.stack));process.exitCode=1});
