// Exercise the packaged renderer end to end. Never connects to a Bluetooth device.
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const base=path.resolve(__dirname,'../out/pass');
const log=fs.readFileSync(__dirname+'/host.log','utf8');
const [,host,code]=log.match(/Switchback\s+([\d.]+)\s+Pairing code\s+(\d{8})/);
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1360,height:768}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const stats=[];
 try{
  const address=pathToFileURL(path.join(base,'assets/index.html'));
  address.hash='pass='+host+'-'+code;
  await page.goto(address.href);
  await page.waitForFunction(()=>pcStatus.textContent.includes('ready to ride'),null,{timeout:18000});
  assert.ok(await page.evaluate(()=>!!route.cape&&!location.hash&&!window.Bike));
  await page.waitForTimeout(950);
  await page.screenshot({path:path.join(base,'connected.png')});
  await page.evaluate(()=>{
   $('pcJump').click();$('fromHere').click();
   $('pcSun').value='1';config.opposition='club';config.camera='chase';startRide();
   window.gaps=[];window.nFrames=0;window.prev=0;
   const sample=t=>{
    if(window.prev)window.gaps.push(t-window.prev);
    window.prev=t;window.nFrames++;
    pcVideo.requestVideoFrameCallback(sample);
   };
   pcVideo.requestVideoFrameCallback(sample);
  });
  const capture=process.argv.includes('--capture');
  if(capture){
   await page.waitForTimeout(850);
   await page.evaluate(()=>{
    window.clips=[];
    window.rec=new MediaRecorder(pcVideo.srcObject,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:9500000});
    rec.ondataavailable=e=>clips.push(e.data);rec.start(1000);
   });
  }
  for(let i=0;i<24;i++){
   await page.waitForTimeout(1000);
   const s=await page.evaluate(i=>{
    if(i===7)config.camera='high';
    if(i===12)config.camera='eyes';
    if(i===17)config.camera='chase';
    return [running,dist,pcStats.textContent,sceneState().peers.length,pcVideo.videoWidth];
   },i);
   assert.ok(s[0]&&s[4]>=1280);
   stats.push(s);
   if(i===6)await page.screenshot({path:path.join(base,'race-demo.png')});
  }
  if(capture){
   const buffer=await page.evaluate(async()=>{
    await new Promise(resolve=>{rec.onstop=()=>resolve();rec.stop()});
    return new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(new Blob(clips))});
   });
   fs.writeFileSync(path.join(base,'race.webm'),Buffer.from(buffer,'base64'));
  }
  assert.ok(stats.at(-1)[1]>stats[1][1]+20);
  await page.evaluate(()=>{pauseRide();config.camera='chase'});
  await page.waitForTimeout(500);
  assert.ok(await page.evaluate(()=>passReady()&&!running));
  await page.evaluate(()=>{resume();finish(true);tab(0);$('pcSun').value='0';});
  console.log('Race, cameras and pause passed',stats.at(-1));
  // Sample 33 course locations covering the entire route, with different skies.
  await page.evaluate(()=>{
   const original=book.find(a=>a.key==='personal');if(original)setRoute(original,'personal');
   scout.mode='air';scout.radius=680;
  });
  assert.ok(await page.evaluate(()=>route.len>108000));
  for(let i=0;i<=32;i++){
   await page.evaluate(i=>{
    scout.pos=route.len*i/32;scout.yaw=i*.51;scout.mode=i%2?'road':'air';
    if(i%4===0){$('pcSun').value=String((i/4)%3);$('pcWeather').value=String(Math.floor(i/12)%3)}
    scoutDraw();
   },i);
   await page.waitForTimeout(760);
   const state=await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=48;c.height=27;
    const ctx=c.getContext('2d');ctx.drawImage(pcVideo,0,0,48,27);
    const data=ctx.getImageData(0,0,48,27).data;
    return [passReady(),pcVideo.hidden,new Set(new Uint32Array(data.buffer)).size,scout.pos];
   });
   assert.ok(state[0]&&!state[1]&&state[2]>40,'Blank or interrupted view '+JSON.stringify(state));
  }
  await page.evaluate(()=>{
   $('pcSun').value='0';$('pcWeather').value='0';$('pcJump').click();$('tour').click();
  });
  await page.waitForTimeout(30000);
  const report=await page.evaluate(()=>{
   stopScout();gaps.sort((a,b)=>a-b);
   return {position:scout.pos,frames:nFrames,medianMs:gaps[Math.floor(gaps.length*.5)],p99Ms:gaps[Math.floor(gaps.length*.99)],worstMs:gaps.at(-1),stats:pcStats.textContent,connected:!!passReady()};
  });
  assert.ok(report.connected&&report.position>=81700);
  assert.deepEqual(errors,[]);
  console.log('33 views and continuous tour passed',report);
  fs.writeFileSync(path.join(base,'endurance.json'),JSON.stringify({stats,report},null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
