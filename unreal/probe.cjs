const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const assert=require('node:assert/strict');
 const p=await b.newPage({viewport:{width:1280,height:720}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>console.log(m.text().slice(0,200)));
 p.on('pageerror',console.error);
 await p.goto(require('url').pathToFileURL(path.resolve(__dirname,'../out/pass/assets/index.html')).href);
 const [,host,code]=fs.readFileSync(__dirname+'/host.log','utf8').match(/Switchback\s+([\d.]+)\s+Pairing code\s+(\d{8})/);
 await p.evaluate(([host,code])=>{tab(0);$('pcHost').value=host;$('pcPin').value=code;$('pcConnect').click()},[host,code]);
 await p.waitForFunction(()=>pcStatus.textContent.includes('ready to ride'),null,{timeout:15000});
 assert.equal(await p.evaluate(()=>pcVideo.videoWidth),process.argv.includes('--hd')?1920:1280);
 const capture=async name=>{
   const data=await p.evaluate(()=>{
    const c=document.createElement('canvas');c.width=960;c.height=540;
    c.getContext('2d').drawImage(pcVideo,0,0,960,540);return c.toDataURL().split(',')[1];
   });
   const image=Buffer.from(data,'base64');
   assert.ok(image.length>15000,'missing landscape '+name);
   fs.writeFileSync('out/pass/'+name+'.png',image);
 };
 console.log(await p.evaluate(()=>[pcStatus.textContent,pcVideo.videoWidth,pcVideo.currentTime]));
 if(!process.argv.includes('--guard')&&await p.evaluate(()=>!!route.cape)){
  console.log(await p.evaluate(()=>[route.len,route.coords.length,route.heights.length]));
  for(const [d,mode] of [[0,'road'],[80000,'air'],[80000,'road'],[82000,'road']]){
   if(mode==='air')await p.getByText('Explore Chapman’s Peak',{exact:true}).click();
   else await p.evaluate(([d,mode])=>{scout.pos=d;scout.mode=mode;scoutDraw()},[d,mode]);
   await p.waitForTimeout(750);
   assert.ok(await p.evaluate(()=>!pcVideo.hidden&&passReady()));
   await capture(mode+d);
  }
 }
 if(!process.argv.includes('--guard')&&await p.evaluate(()=>!!route.cape)){
   await p.evaluate(()=>{
    $('pcJump').click();$('fromHere').click();
    config.camera='chase';config.opposition='club';$('opposition').value='club';
    $('pcSun').value='1';startRide();
   });
   await p.waitForTimeout(850);
   assert.ok(await p.evaluate(()=>running&&!pcVideo.hidden&&route.len<30000&&route.len>27000&&raceState?.field.length===8));
   await p.waitForTimeout(1300);
   await capture('bunch');
   await p.screenshot({path:'out/pass/race.png'});
   console.log(await p.evaluate(()=>[pcStats.textContent,sceneState().peers.length,Math.round(dist)]));
   await p.evaluate(()=>{cycleCamera();$('pcWeather').value='2';$('pcSun').value='2'});
   await p.waitForTimeout(900);await capture('rain');
   await p.evaluate(()=>{cycleCamera();$('pcWeather').value='1';$('pcSun').value='0'});
   await p.waitForTimeout(900);await capture('mist');
   await p.evaluate(()=>{$('pcWeather').value='0';config.camera='chase';finish(true);tab(0)});
 }
 await p.evaluate(()=>quick(100));
 await p.waitForTimeout(1300);
 console.log(await p.evaluate(()=>[running,dist,pcVideo.hidden,pcStatus.textContent,pcVideo.getVideoPlaybackQuality().totalVideoFrames]));
 await p.screenshot({path:'out/pass/ui.png'});
 assert.ok(await p.evaluate(()=>running&&dist>0&&!pcVideo.hidden));
 for(const [m,g] of [[145,'-3.0%'],[240,'+3.0%']]){
  await p.evaluate(x=>{dist=x},m);
  await p.waitForTimeout(850);
  assert.equal(await p.evaluate(()=>$('gradient').textContent),g);
  await p.screenshot({path:'out/pass/'+m+'.png'});
 }
 await p.setViewportSize({width:844,height:390});
 await p.waitForTimeout(500);
 await p.screenshot({path:'out/pass/phone.png'});
 await p.evaluate(()=>pcVideo.srcObject.getVideoTracks()[0].stop());
 await p.waitForFunction(()=>!running,null,{timeout:5000});
 assert.ok(await p.evaluate(()=>pcVideo.hidden&&inRide));
 await p.evaluate(()=>resume());
 assert.ok(await p.evaluate(()=>running&&pcVideo.hidden));
 await p.evaluate(()=>finish(true));
 await p.addInitScript(()=>{
  window.resets=0;
  window.Bike=new Proxy({armTrainer:()=>1,resetTrainer:()=>window.resets++},{get:(t,k)=>t[k]||(()=>false)});
  const WS=window.WebSocket;
  window.WebSocket=class extends WS {
   constructor(url){
    super(url);
    this.addEventListener('message',e=>{
     if(window.noAck&&JSON.parse(e.data).type==='ack')e.stopImmediatePropagation();
    });
   }
  };
 });
 await p.reload();
 await p.evaluate(([host,code])=>{tab(0);$('pcHost').value=host;$('pcPin').value=code;$('pcConnect').click()},[host,code]);
 await p.waitForFunction(()=>pcStatus.textContent.includes('ready to ride'),null,{timeout:15000});
 await p.evaluate(()=>{
  connected=true;lastData=performance.now();
  quick(50);window.noAck=true;
 });
 const mocked=await p.evaluate(()=>({running,real,connected,live:inRide,ready:passReady(),hidden:document.hidden,alert:pcAlert.textContent,note:$('note').textContent,session:passSession}));
 assert.ok(mocked.running&&mocked.real,JSON.stringify(mocked));
 await p.waitForFunction(()=>!running,null,{timeout:3600});
 assert.equal(await p.evaluate(()=>window.resets),1);
 console.log('PASS: missing motion acknowledgements request one mock trainer reset');
 assert.deepEqual(errors,[]);
 console.log('PASS: live stream, grade changes, frozen video, explicit standalone resume');
 }finally{await b.close()}
})();
