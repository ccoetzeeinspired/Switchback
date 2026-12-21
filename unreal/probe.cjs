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
 assert.equal(await p.evaluate(()=>pcVideo.videoWidth),1280);
 console.log(await p.evaluate(()=>[pcStatus.textContent,pcVideo.videoWidth,pcVideo.currentTime]));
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
  window.Bike=new Proxy({resetTrainer:()=>window.resets++},{get:(t,k)=>t[k]||(()=>false)});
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
 assert.ok(await p.evaluate(()=>running&&real));
 await p.waitForFunction(()=>!running,null,{timeout:3600});
 assert.equal(await p.evaluate(()=>window.resets),1);
 console.log('PASS: missing motion acknowledgements request one mock trainer reset');
 assert.deepEqual(errors,[]);
 console.log('PASS: live stream, grade changes, frozen video, explicit standalone resume');
 }finally{await b.close()}
})();
