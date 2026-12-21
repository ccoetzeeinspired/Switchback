const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto(require('node:url').pathToFileURL(path.resolve(__dirname,'../../out/habitat-client/assets/index.html')).href);
  if(!await page.locator('#hSelect').isVisible())await page.getByRole('button',{name:'Ride',exact:true}).click({timeout:2500});
  for(const [width,height] of [[1366,768],[390,844],[844,390]]){
   await page.setViewportSize({width,height});
   await page.locator('#hSelect').click({timeout:3000});
   await page.waitForTimeout(550);
   const state=await page.evaluate(()=>[route.startKm,route.len,config.opposition,config.camera,document.documentElement.scrollWidth,inRide,connected]);
   console.log(width,state,errors);
   assert.ok(Math.abs(state[0]-105.6)<.02&&Math.abs(state[1]-1000)<20);
   assert.deepEqual(state.slice(2),['club','chase',width,false,false]);
  }
  await page.evaluate(()=>config.sound=true);
  await page.locator('#start').click({timeout:3000});
  assert.equal(await page.evaluate(()=>inRide),false);
  assert.match(await page.locator('#start').innerText(),/Connect to PC/);
  await page.locator('#hLocal').click({timeout:3000});
  assert.match(await page.locator('#start').innerText(),/standalone/);
  await page.locator('#start').click({timeout:3000});
  await page.waitForTimeout(1800);
  assert.deepEqual(await page.evaluate(()=>[running,real,raceState?.field.length]),[true,false,8]);
  console.log('Showcase started with eight rivals');
  // An isolated video source exercises the viewer without occupying a real trainer or PC host.
  await page.addInitScript(()=>{
   window.WebSocket=class{
    constructor(){this.readyState=1;setTimeout(()=>this.onopen(),20)}
    send(raw){
     const m=JSON.parse(raw);
     if(m.type==='motion')this.onmessage({data:JSON.stringify({type:'ack',seq:m.seq})});
    }
    close(){this.readyState=3}
   };
   window.RTCPeerConnection=class{
    set ontrack(cb){
     const c=document.createElement('canvas'),ctx=c.getContext('2d');
     setInterval(()=>ctx.fillRect(0,0,30,30),40);
     this.track=c.captureStream(24).getVideoTracks()[0];
     setTimeout(()=>cb({track:this.track}),200);
    }
    close(){this.track.stop()}
   };
  });
  await page.reload();
  await page.evaluate(()=>tab(0));
  await page.click('#hSelect');
  await page.fill('#pcHost','127.0.0.1');
  await page.fill('#pcPin','12345678');
  await page.click('#pcConnect');
  await page.waitForFunction(()=>$('start').textContent.includes('Start Unreal demo'),null,{timeout:5000});
  await page.click('#start');
  await page.waitForFunction(()=>running&&!$('pcVideo').hidden&&$('gl').hidden,null,{timeout:4000});
  console.log('Showcase uses the video stream after pairing');
 }finally{await browser.close();assert.deepEqual(errors,[])}
})().catch(e=>{console.error(e);process.exitCode=1});
