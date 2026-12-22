// With one running packaged host, capture its WebRTC video in an isolated demo viewer.
// node unreal/peloton/showcase.cjs [--base] [--quick] [--hd] [--tour] [--video] [--start=105600]
'use strict';
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const args=process.argv.slice(2), has=flag=>args.includes('--'+flag);
const world=['circuit','umbrail','summit','forest','valley'].find(has);
const finale=has('final'),base=has('base'), video=has('video'), quick=has('quick');
const start=Number(args.find(s=>s.startsWith('--start='))?.slice(8)??105600);
assert.ok(start>=0&&start<=108000,'Start must be on the Cape route, in metres');
const root=path.resolve(__dirname,'../../out');
const input=path.join(root,base?'pass':'peloton-client','assets','index.html');
const logPath=path.join(__dirname,base?'../host.log':'host.log');
const run=base?'before':'after';
const dir=path.join(root,'peloton-review',run);
const report={run,date:new Date().toISOString(),frames:[],stills:[],samples:[],errors:[],passed:false};

function address(){
 const raw=fs.readFileSync(logPath);
 const log=raw.toString(raw[1]===0||raw[0]===255?'utf16le':'utf8');
 const pair=[...log.matchAll(/Switchback\s+([\d.]+)\s+Pairing code\s+(\d{8})/gi)].at(-1);
 assert.ok(pair,'No host pairing line in '+logPath);
 const url=pathToFileURL(input);
 url.hash='pass='+pair[1]+'-'+pair[2];
 return url.href;
}

async function capture(page){
 // Report actual browser video presentations. Never infer FPS from the engine cap.
 await page.evaluate(()=>{
   const times=[];
   const v=$('pcVideo');
   const sample=(t,m)=>{
     times.push({t,media:m.mediaTime,presented:m.presentedFrames});
     v.requestVideoFrameCallback(sample);
   };
   v.requestVideoFrameCallback(sample);
   const counters=()=>{
     const q=v.getVideoPlaybackQuality();
     return {time:performance.now(),frames:q.totalVideoFrames,dropped:q.droppedVideoFrames};
   };
   let first;
   window.beginSample=()=>{times.length=0;first=counters()};
   window.readSample=()=>{
     const end=counters(),a=times[0],b=times.at(-1);
     if(!a||times.length<2)throw Error('Missing video frames');
     const gaps=times.slice(1).map((s,i)=>s.t-times[i].t).sort((x,y)=>x-y);
     const quantile=f=>+gaps[Math.floor(f*(gaps.length-1))].toFixed(2);
     const seconds=(b.t-a.t)/1000;
     return {seconds:+seconds.toFixed(3),callbacks:times.length,
       fps:+((times.length-1)/seconds).toFixed(2),presented:b.presented-a.presented,
       mediaSeconds:+(b.media-a.media).toFixed(3),medianMs:quantile(.5),p95Ms:quantile(.95),
       p99Ms:quantile(.99),maxGapMs:quantile(1),decoded:end.frames-first.frames,
       dropped:end.dropped-first.dropped,stats:$('pcStats').textContent,
       connected:!!passReady()&&!v.hidden&&v.readyState>=2};
   };
   window.beginSample();
 });
 const endSample=async phase=>{
   const m=await page.evaluate(()=>window.readSample());
   report.frames.push({phase,...m});
   console.log(phase, m.fps+' fps',m.p99Ms+' ms p99',m.dropped+' dropped');
   assert.ok(m.connected&&m.mediaSeconds>0&&m.maxGapMs<1800,'Interrupted video during '+phase);
 };
 const frame=async(d,mode,sun)=>{
   const tag=d+'-'+mode+'-'+(sun?'golden':'day');
   const since=await page.evaluate(({d,mode,sun})=>{
     stopScout();
     Object.assign(scout,{pos:d,mode,yaw:0,radius:d>108000?1800:630});
     $('pcSun').value=String(sun);$('pcWeather').value='0';scoutDraw();
     return $('pcVideo').currentTime;
   },{d,mode,sun});
   // Allow motion delivery, mesh build and video buffering before sampling.
   await page.waitForTimeout(quick?550:1050);
   await page.waitForFunction(t=>passReady()&&!$('pcVideo').hidden&&$('pcVideo').currentTime>t+.4,since,{timeout:5500});
   const shot=await page.evaluate(()=>{
     const v=$('pcVideo'),c=document.createElement('canvas');
     c.width=64;c.height=36;
     const ctx=c.getContext('2d');ctx.drawImage(v,0,0,64,36);
     const pixels=ctx.getImageData(0,0,64,36).data;
     const colors=new Set(new Uint32Array(pixels.buffer)).size;
     c.width=v.videoWidth;c.height=v.videoHeight;ctx.drawImage(v,0,0);
     return {width:c.width,height:c.height,colors,png:c.toDataURL('image/png').split(',')[1]};
   });
   const {png,...metadata}=shot;
   assert.ok(metadata.colors>40,'Blank capture at '+tag);
   assert.deepEqual([shot.width,shot.height],report.size,'Resolution changed mid-run');
   fs.writeFileSync(path.join(dir,tag+'.png'),Buffer.from(png,'base64'));
   report.stills.push({tag,metres:d,mode,sun,weather:0,radius:d>108000?1800:630,yaw:0,...metadata});
   console.log('Captured',tag);
 };
 if(has('regions')){
   const inspect=async(kind,tag)=>{
    await page.waitForTimeout(1450);
    await page.waitForFunction(()=>passReady()&&!$('pcVideo').hidden,null,{timeout:5000});
    const bin=fs.readFileSync(path.join(root,'Atlas65/Saved/track.bin'));
    assert.equal(bin.readUInt32LE(8),kind,tag);
    const details=await page.evaluate(()=>({name:route.name,length:route.len,up:route.heights.reduce((s,v,i,h)=>s+(i?Math.max(0,v-h[i-1]):0),0),badge:$('pcBadge').textContent}));
    console.log(tag,kind,details.name,details.length,details.up,details.badge);
   };
   await inspect(2,'cape');
   await page.locator('#file').setInputFiles(path.join(root,'forest.gpx'));
   await inspect(1,'raw');
   await page.evaluate(()=>$('buildArea').click());
   await page.waitForFunction(()=>$('areaState').textContent.startsWith('Terrain ready'),null,{timeout:35000});
   await inspect(3,'regional');
   await frame(180,'air',0);
   await page.evaluate(()=>$('forgetPack').click());
   await inspect(1,'reset');
   await page.evaluate(()=>$('odAlps').click());
   await inspect(3,'umbrail');
   for(const d of [30,1500,3500,5500,6900])await frame(d,'air',0);
   await page.evaluate(()=>{$('odRoute').value='forest';$('odLoad').click()});
   await inspect(1,'forest');
   await page.evaluate(()=>$('hSelect').click());
   await inspect(2,'cape-return');
   await endSample('region transitions');
   return;
 }
 if(has('districts')){
   const line=await page.evaluate(()=>({length:route.len,pts:route.coords.map(([lat,lon],i)=>[+lat.toFixed(5),+lon.toFixed(5),+route.heights[i].toFixed(1)])}));
   fs.writeFileSync(path.join(dir,'../line.js'),'const route='+JSON.stringify(line));
   fs.copyFileSync(path.join(__dirname,'../pulse/gallery.html'),path.join(dir,'../index.html'));
   for(const d of [800,17500,32500,46200,51900,80400,92700,101000,105600,108500]){
    await frame(d,'road',0);
    await frame(d,'air',0);
   }
   await endSample('districts');
   return;
 }
 if(!video&&!has('endurance'))for(const d of [80000,80300,80750]){
   for(const mode of ['air','road'])for(const sun of [0,1])await frame(d,mode,sun);
 }
 if(!video&&!has('endurance'))await endSample('still sequence including PNG encoding');

 if(has('tour')){
   await page.evaluate(()=>{
     Object.assign(scout,{pos:80000,mode:'air',radius:630,yaw:0});
     $('pcSun').value='0';scoutDraw();
   });
   await page.waitForTimeout(850);
   await page.evaluate(()=>{window.beginSample();$('tour').click()});
   await page.waitForFunction(()=>{
     if(!passReady()||!scout.playing)throw Error('Tour stopped early');
     if(scout.pos<81000)return false;
     stopScout();return true;
   },null,{timeout:90000});
   report.tourMetres=await page.evaluate(()=>scout.pos-80000);
   await endSample('one kilometre aerial tour');
 }
 if(quick&&!video)return;
 if(has('cinema'))await page.evaluate(()=>{
   $('sbDirector').value='sunset';$('sbDirector').dispatchEvent(new Event('change'));
   $('sbTerrain').value='on';$('sbTerrain').dispatchEvent(new Event('change'));
   $('hDay').value='0';$('hSky').value='0';
 });
 if(has('endurance'))await page.evaluate(()=>{
   $('hDay').value='3';$('hSky').value='2';config.sound=true;
 });
 if(video)await page.evaluate(()=>{
   config.sound=true;
   const connect=AudioNode.prototype.connect;
   AudioNode.prototype.connect=function(dest,...args){
     if(dest===this.context.destination){
       window.rideMix??=this.context.createMediaStreamDestination();
       connect.call(this,window.rideMix);
     }
     return connect.call(this,dest,...args);
   };
 });
 if(video)await page.waitForTimeout(1800);
 if(world){
   report.world=await page.evaluate(id=>{
     if(window.Bike||connected||inRide)throw Error('Desktop demo only');
     if(id==='circuit'){$('brCircuit').click();if(!$('tmStorm').checked)$('tmStorm').click();$('brPlan').click();}else if(id!=='umbrail'){$('odRoute').value=id;$('odRoute').dispatchEvent(new Event('change'));}if(id!=='circuit')$(id==='umbrail'?'odAlps':'odLoad').click();
     const bike={circuit:1,umbrail:0,summit:1,forest:2,valley:0}[id];
     document.querySelector('#forgeGarage [data-index="'+bike+'"]').click();
     const code=[21,10,5][bike];window.equipBuild(code);
     if(window.forgeBike()!==bike||window.forgeBuild()!==code)throw Error('Missing bike');
     if(route.cape||!route.coords?.length)throw Error('Expected GPX');
     $('pcSun').value=id==='forest'?'1':'0';$('pcWeather').value='0';
     if(id==='circuit'){$('brWatts').value=200;$('brPlan').click()}
     return {id,bike,code,length:route.len,height:route.heights[0],points:route.coords.length};
   },world);
   console.log(report.world);
   if(world==='forest'){
    await page.waitForTimeout(1200);
    await page.evaluate(()=>$('buildArea').click());
    await page.waitForFunction(()=>$('areaState').textContent.startsWith('Terrain ready'),null,{timeout:20000});
   }
   await page.waitForTimeout(2000);
   const kind=fs.readFileSync(path.join(root,'Atlas65/Saved/track.bin')).readUInt32LE(8);
   assert.equal(kind,['umbrail','forest'].includes(world)?3:1);
 }
 if(!world&&!finale)await page.evaluate(d=>{
   stopScout();Object.assign(scout,{pos:d,mode:'road',yaw:0});scoutDraw();
   $('fromHere').click();
   $('pcSun').value=d>=100000?'0':'1';$('pcWeather').value='0';
   config.opposition='club';$('opposition').value='club';config.camera='chase';
   if(window.Bike||connected)throw Error('This is a demo-only test');
 },start);
 if(finale)await page.evaluate(()=>{
   if(window.Bike||connected||inRide)throw Error('Desktop demo only');
   config.sound=true;
   $('hSelect').click();
   $('sbDirector').value='broadcast';$('sbDirector').dispatchEvent(new Event('change'));
   $('pcSun').value='0';$('pcWeather').value='0';
   if(Math.abs(route.len-600)>1)throw Error('Wrong sprint route');
 });
 // Wait for the new route and the first acknowledged video frames.
 await page.waitForFunction(()=>passReady()&&!$('pcVideo').hidden&&$('pcVideo').readyState>=2,null,{timeout:12000});
 await page.waitForTimeout(900);
 await page.evaluate(()=>startRide());
 await page.waitForTimeout(1700);
 report.rideStartKm=await page.evaluate(()=>{
   if(!running||real||!passReady()||raceState?.field.length!==8)throw Error('Missing simulated field '+JSON.stringify([running,real,passReady(),raceState?.field?.length,route.startKm,inRide]));
   return route.startKm||0;
 });
 if(!world)assert.ok(Math.abs(report.rideStartKm-start/1000)<.04,'Unexpected section start');
 await page.evaluate(record=>{
   if(record){
     window.fragments=[];
     const rec=window.raceRecorder=new MediaRecorder(new MediaStream([
       ...$('pcVideo').srcObject.getVideoTracks(),...window.rideMix.stream.getAudioTracks()]),{
       mimeType:'video/webm;codecs=vp8,opus',videoBitsPerSecond:16000000});
     rec.ondataavailable=e=>{if(e.data.size)window.fragments.push(e.data)};
     rec.start(1000);
   }
   window.beginSample();
 },video);
 if(finale){
   await page.evaluate(()=>{
    const t0=performance.now(),s=raceState;
    if(!document.getElementById("pelotonRadio"))throw Error("Race radio missing");
    const data=window.finalReplay={samples:[],events:[],length:route.len,offset:elapsed};
    const sample=()=>{
     const t=(performance.now()-t0)/1000;
     data.samples.push({t,d:dist,w:power,rpm:cad,kph:velocity*3.6,rank:Race.rank(s,dist),draft:drafting,cam:summitCamera(),
      field:s.field.map(({name,role,d,v,action,finish,color,team,trait,lane,echelon})=>({name,role,d,v,action,finish,color,team,trait,lane,echelon}))});
     data.events=s.events.map(e=>({...e,time:Math.max(0,e.time-data.offset)}));
    };
    sample();
    const handle=setInterval(sample,200);
    const original=finish;
    finish=function(discard){
     clearInterval(handle);sample();
     data.done=!discard&&dist>=s.route.len-.5;
     pauseRide();window.endDemo=()=>original(discard);
    };
   });
   await page.waitForFunction(()=>window.finalReplay?.done,null,{timeout:145000});
   const replay=await page.evaluate(()=>window.finalReplay);
   assert.ok(replay.samples.length>100&&replay.events.length>0);
   fs.writeFileSync(path.join(dir,'../race-data.js'),'const replay='+JSON.stringify(replay));
   report.samples=replay.samples.map((x,i)=>({second:x.t,camera:x.cam,distance:x.d,peers:x.field.length,sun:0,weather:0}));
   report.events=replay.events;
   console.log('Finish',replay.samples.at(-1).rank,'events',replay.events.map(e=>e.type));
 }
 const duration=world?18:finale?0:has('opening')?38:has('cinema')?88:video?30:has('endurance')?95:9;
 for(let i=0;i<duration;i++){
   await page.waitForTimeout(1000);
   const state=await page.evaluate(({i,duration})=>{
     if(!running||real||!passReady()||$('pcVideo').hidden)throw Error('Ride stopped or disconnected');
     const v=$('pcVideo');
     const result={wind:$('windNow')?.textContent,second:i+1,distance:dist,camera:window.summitCamera?.()??config.camera,peers:sceneState().peers.length,
       width:v.videoWidth,height:v.videoHeight,mediaTime:v.currentTime,...window.horizonClock()};
     if(duration===88||duration===38)return result;
     if(duration===18){if(i===1)config.camera='side';if(i===11)config.camera='orbit';}else if(duration===30){if(i===2)config.camera='side';if(i===14)config.camera='orbit';if(i===23)config.camera='chase';}else{

     if(i+1===Math.round(duration*.30))config.camera='eyes';
     if(i+1===Math.round(duration*.55))config.camera='high';
     if(i+1===Math.round(duration*.77))config.camera='chase';}
     return result;
   },{i,duration});
   report.samples.push(state);
   if(duration>60&&(i+1)%15===0)console.log(i+1,'seconds',Math.round(state.distance),'m',state.camera,state.sun.toFixed(2),state.weather.toFixed(2));
   assert.deepEqual([state.width,state.height],report.size);
 }
 await endSample(video?'club ride with VP8 recording':'club ride');
 assert.ok(report.samples.at(-1).distance>report.samples[0].distance+5,'No forward motion');
 assert.ok(report.samples.some(s=>s.peers>0),'No rivals in view');
 if(world==='circuit')assert.ok(report.samples.every(s=>s.weather>1 && s.wind.includes('Rain')&&s.wind.includes('Clears in')),'Missing weather');
 if(world==='circuit')assert.ok(report.samples.some(s=>s.wind.includes('Plan')&&s.wind.includes('km/h')),'No live wind and plan');
 if(has('endurance')){
   assert.ok(report.samples.some(x=>x.weather>1.9&&x.sun>1.6));
   assert.ok(report.samples.at(-1).weather<1);
 }
 if(video){
   const bytes=await page.evaluate(async()=>{
     const rec=window.raceRecorder;
     await new Promise((resolve,reject)=>{
       rec.onstop=resolve;rec.onerror=()=>reject(Error('Recorder failed'));rec.stop();
     });
     window.clip=new Blob(window.fragments,{type:'video/webm'});
     return window.clip.size;
   });
   assert.ok(bytes>100000,'Empty VP8 recording');
   const dest=path.join(dir,world?world+'.webm':finale?'final.webm':has('opening')?'opening.webm':has('cinema')?'cinema.webm':'ride.webm');
   const file=fs.openSync(dest,'w');
   try{
     for(let i=0;i<bytes;i+=1048576){
       const part=await page.evaluate(offset=>new Promise((resolve,reject)=>{
         const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=reject;
         r.readAsDataURL(window.clip.slice(offset,offset+1048576));
       }),i);
       fs.writeFileSync(file,Buffer.from(part,'base64'));
     }
   }finally{fs.closeSync(file)}
   assert.equal(fs.statSync(dest).size,bytes);
   report.videoBytes=bytes;
 }
 if(!finale)await page.evaluate(()=>finish(true));else await page.evaluate(()=>window.endDemo());
}

(async()=>{
 fs.mkdirSync(dir,{recursive:true});
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1920,height:1080}});
 const watchdog=setTimeout(()=>browser.close().catch(()=>{}),finale||has('cinema')||has('tour')||has('sweep')||has('endurance')?195000:105000);
 page.on('pageerror',e=>report.errors.push(e.message));
 try{
   await page.goto(address(),{timeout:20000});
   await page.waitForFunction(()=>$('pcStatus').textContent.includes('ready to ride'),null,{timeout:22000});
   report.size=await page.evaluate(()=>{
     if(!route.cape||route.len<81000||window.Bike||connected||location.hash)throw Error('Expected local Cape Town demo');
     return [$('pcVideo').videoWidth,$('pcVideo').videoHeight];
   });
   if(video||has('hd'))assert.deepEqual(report.size,[1920,1080],'Start the host in 1080p mode');
   if(!base){
     const prior=path.resolve(dir,'../before/metrics.json');
     if(fs.existsSync(prior)){
       const baseline=JSON.parse(fs.readFileSync(prior,'utf8'));
       if(baseline.passed)assert.deepEqual(report.size,baseline.size,'Match the baseline host resolution');
     }
   }
   if(has('sweep')){
     const file=path.join(root,'Atlas65/Saved/Atlas/Windows/Pass/Saved/Logs/Pass.log');
     for(let sec=0;sec<160;sec++){
       await page.waitForTimeout(1000);
       const done=fs.readFileSync(file,'utf8').match(/Horizon traversal complete: (\d+) sections/);
       if(done){report.sections=Number(done[1]);break}
       assert.ok(await page.evaluate(()=>passReady()&&!$('pcVideo').hidden),'Stream lost during traversal');
     }
     console.log('Sections',report.sections);
     assert.equal(report.sections,await page.evaluate(()=>Math.ceil(route.len/128)));
   }else if(has('button')&&!base){
     await page.locator('#hSelect').click({timeout:5000});
     await page.waitForFunction(()=>$('start').textContent.includes('Start Unreal demo')&&!$('pcVideo').hidden,null,{timeout:5000});
     await page.evaluate(()=>{config.sound=true});
     await page.locator('#start').click({timeout:5000});
     await page.waitForFunction(()=>running&&!real&&passReady()&&raceState?.field.length===8&&dist>1,null,{timeout:8500});
     for(const weather of [2,1,0]){
       await page.selectOption('#pcWeather',String(weather),{force:true,timeout:2000});
       await page.waitForTimeout(900);
     }
     const state=await page.evaluate(()=>{
       const values=[route.startKm,route.len,audioCtx?.state,$('pcVideo').hidden];
       pauseRide();return [...values,running];
     });
     console.log('Showcase after pause',state);
     assert.ok(Math.abs(state[0]-105.6)<.02&&Math.abs(state[1]-600)<20);
     assert.deepEqual(state.slice(2),['running',false,false]);
     await page.evaluate(()=>{resume()});
     await page.waitForFunction(()=>running,null,{timeout:6000});
     const lost=await page.evaluate(()=>{
       window.passLost();return [running,$('pcVideo').hidden];
     });
     assert.deepEqual(lost,[false,true]);
     await page.waitForTimeout(800);
     await page.goto('about:blank');
     await page.goto(address());
     await page.waitForFunction(()=>$('pcStatus').textContent.includes('ready to ride'),null,{timeout:20000});
     console.log('Simulated loss paused the demo and a fresh viewer reconnected.');
   }else await capture(page);
   assert.deepEqual(report.errors,[]);
   report.passed=true;
 }catch(e){
   console.log('Stream status',await page.evaluate(()=>document.getElementById('pcStatus')?.textContent).catch(()=>''));
   report.failure=e.message.replace(/#pass=[^\s]+/g,'#pass=[redacted]');
   throw Error(report.failure);
 }finally{
   clearTimeout(watchdog);
   fs.writeFileSync(path.join(dir,world?world+'.json':finale?'final.json':has('opening')?'opening.json':has('cinema')?'cinema.json':has('regions')?'regions.json':has('districts')?'districts.json':has('endurance')?'endurance.json':has('sweep')?'sweep.json':has('button')?'button.json':video?'video.json':'metrics.json'),JSON.stringify(report,null,2));
   await browser.close();
 }
 console.log('Saved',dir);
})().catch(e=>{console.error(e.message);process.exitCode=1});
