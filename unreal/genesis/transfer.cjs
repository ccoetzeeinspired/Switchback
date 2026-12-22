const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ff=process.argv[2]||'ffmpeg';
const run=(...args)=>require('node:child_process').execFileSync(ff,['-y','-loglevel','error',...args]);
process.chdir(path.resolve(__dirname,'../../out/genesis/transfer'));
const tracks=JSON.parse(fs.readFileSync('joint_tracks.json','utf8'));
assert.deepEqual(tracks.map(a=>a.length),[80,80]);
const numbers=Array.from({length:80},(_,k)=>String(k+1).padStart(4,'0'));
for(const n of numbers)for(const prefix of ['old','new'])assert.ok(fs.statSync(prefix+'_'+n+'.png').size>10000);
run('-i','old_%04d.png','-i','new_%04d.png','-filter_complex','hstack=inputs=2,scale=1920:640','-frames:v','80','-q:v','2','pair%04d.jpg');
const frames=numbers.map(n=>'data:image/jpeg;base64,'+fs.readFileSync('pair'+n+'.jpg').toString('base64'));
const file=path.resolve('Transfer.html');
fs.writeFileSync(file,fs.readFileSync(path.join(__dirname,'transfer.html'),'utf8').replace('/*MEDIA*/',()=>JSON.stringify({frames,tracks})));
run('-framerate','24','-i','new_%04d.png','-vf','loop=loop=2:size=80:start=0,setpts=N/(24*TB)','-frames:v','240','-pix_fmt','yuv420p','-c:v','libx264','-threads','6','-crf','15','-movflags','+faststart','Transfer.mp4');
(async()=>{
 const browser=await require('playwright-core').chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:920}});
  page.setDefaultTimeout(6000);
  const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
  await page.goto(require('node:url').pathToFileURL(file).href);
  await page.evaluate(()=>Promise.all(pics.map(p=>p.decode())));
  await page.click('#prev');assert.equal(await page.locator('#seek').inputValue(),'79');
  await page.keyboard.press('ArrowRight');assert.equal(await page.locator('#seek').inputValue(),'0');
  for(const n of [0,1,2,3,4,5]){
   await page.locator('nav button').nth(n).click();
   const k=await page.locator('#seek').inputValue();
   const sample=()=>page.evaluate(()=>ctx.getImageData(200,50,800,600).data.reduce((s,v)=>s+v,0));
   const original=await sample();
   await page.click('#old');
   assert.equal(await page.locator('#height').textContent(),'0.0 mm');
   assert.notEqual(await sample(),original);
   await page.click('#new');assert.equal(await page.locator('#seek').inputValue(),k);
   assert.equal(await sample(),original);
   if(n===3){
    await page.click('#joints');assert.notEqual(await sample(),original);
    await page.screenshot({path:'Study.png',fullPage:true});await page.click('#joints');
   }
  }
  await page.click('#play');await page.waitForFunction(()=>playing&&i<15);
  await page.click('#old');assert.ok(await page.evaluate(()=>playing&&v===0));
  await page.click('#play');assert.ok(await page.evaluate(()=>!playing));
  await page.setViewportSize({width:360,height:820});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),360);
  assert.equal(requests.filter(x=>/^https?:|^file:/.test(x)).length,1);
  assert.deepEqual(errors,[]);
  console.log('PASS 80 matched pairs, offline, wrap, stages, joints, switching during playback and mobile');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
