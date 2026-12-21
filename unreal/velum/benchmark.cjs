// Local browser-only fixture. Never launches a workout or talks to BLE.
const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const old=process.argv.includes('--baseline'),id=old?'baseline':'preview';
const dir=path.resolve(__dirname,'../../out/velum-review',id);
const log=fs.readFileSync(path.join(__dirname,old?'baselineHost.log':'host.log'),'utf8').replaceAll('\0','');
const match=log.match(/Switchback\s+([\d.]+)\s+Pairing code\s+(\d{8})/);
assert.ok(match);
const client=path.resolve(__dirname,'../../out',old?'summit-client':'velum-client','assets/index.html');
const url=require('url').pathToFileURL(client);
url.hash='pass='+match[1]+'-'+match[2];
(async()=>{
 fs.mkdirSync(dir,{recursive:true});
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:1920,height:1080}});
  await p.addInitScript(()=>{
   const send=WebSocket.prototype.send;
   WebSocket.prototype.send=function(data){
    if(typeof data==='string'&&window.fixture){
     const m=JSON.parse(data);
     if(m.type==='motion'){
      const {start,t0,cam,sun,weather}=fixture;
      const d=start+10*Math.max(0,performance.now()-t0)/1000;
      data=JSON.stringify({...m,d,cam,v:10,rpm:88,sun,weather,kit:'orange',height:175,weight:72,
        field:[[d+4,-.15,83],[d+7,-2.1,91],[d+11,-.75,80],[d+14,-2,84]]});
     }
    }
    return send.call(this,data);
   };
  });
  await p.goto(url.href);
  await p.waitForFunction(()=>passReady()&&!$('pcVideo').hidden&&$('pcVideo').videoWidth===1920,null,{timeout:30000});
  assert.ok(await p.evaluate(()=>!window.Bike&&!connected&&!inRide&&route.len>108000&&route.cape));
  const results=[];
  for(const [name,start,cam,sun,weather] of [['sunset',79500,1,1,0],['rider',80300,4,1,0],['cliffs',83200,0,0,0],['rain',83550,2,1,1.8]]){
   const row=await p.evaluate(async params=>{
    const video=$('pcVideo'),wait=ms=>new Promise(r=>setTimeout(r,ms));
    window.fixture={...params,t0:performance.now()};
    await wait(1800);
    const frames=[],quality=()=>video.getVideoPlaybackQuality().droppedVideoFrames;
    const n=quality();let open=true;
    const cb=t=>{if(open){frames.push(t);video.requestVideoFrameCallback(cb)}};
    video.requestVideoFrameCallback(cb);
    await wait(Math.max(0,fixture.t0+4000-performance.now()));
    const c=document.createElement('canvas');c.width=1920;c.height=1080;c.getContext('2d').drawImage(video,0,0);
    await wait(3900);open=false;
    const gaps=frames.slice(1).map((t,i)=>t-frames[i]).sort((a,b)=>a-b);
    return {count:frames.length,dropped:quality()-n,fps:+(1000*gaps.length/(frames.at(-1)-frames[0])).toFixed(2),
      p99:+gaps[Math.floor(gaps.length*.99)].toFixed(1),img:c.toDataURL('image/jpeg',.94).split(',')[1]};
   },{start,cam,sun,weather});
   assert.ok(row.count>24&&row.img.length>30000);
   fs.writeFileSync(path.join(dir,name+'.jpg'),Buffer.from(row.img,'base64'));delete row.img;
   console.log(name,row.fps,row.p99,row.dropped);
   results.push({name,start,cam,sun,weather,...row});
  }
  fs.writeFileSync(path.join(dir,'results.json'),JSON.stringify(results,null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.replace(/#pass=[^\s]+/g,'#pass=[redacted]'));process.exitCode=1});
