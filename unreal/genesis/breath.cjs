// Package the expression shot and check the standalone viewer in Chrome.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ff=process.argv[2]||'ffmpeg';
const run=(...args)=>require('node:child_process').execFileSync(ff,['-y','-loglevel','error',...args]);
process.chdir(path.resolve(__dirname,'../../out/genesis/expression'));
const curves=JSON.parse(fs.readFileSync('curves.json','utf8'));
assert.equal(curves.length,80);
const numbers=Array.from({length:80},(_,k)=>String(k+1).padStart(4,'0'));
for(const n of numbers)assert.ok(fs.statSync('take_'+n+'.png').size>10000);
run('-framerate','24','-i','take_%04d.png','-frames:v','80','-q:v','2','web_%04d.jpg');
const frames=numbers.map(n=>'data:image/jpeg;base64,'+fs.readFileSync('web_'+n+'.jpg').toString('base64'));
const file=path.resolve('Breath.html');
fs.writeFileSync(file,fs.readFileSync(path.join(__dirname,'breath.html'),'utf8').replace('/*DATA*/',()=>JSON.stringify({curves,frames})));
run('-framerate','24','-i','take_%04d.png','-vf','loop=loop=2:size=80:start=0,setpts=N/(24*TB)','-frames:v','240','-pix_fmt','yuv420p','-c:v','libx264','-threads','6','-crf','15','-movflags','+faststart','Breath.mp4');
(async()=>{
 const browser=await require('playwright-core').chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:920}});
  page.setDefaultTimeout(6000);
  const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>requests.push(r.url()));
  await page.goto(require('node:url').pathToFileURL(file).href);
  await page.evaluate(()=>Promise.all(pics.map(p=>p.decode())));
  await page.click('#prev');assert.equal(await page.locator('#seek').inputValue(),'79');
  await page.keyboard.press('ArrowRight');assert.equal(await page.locator('#seek').inputValue(),'0');
  await page.click('#play');await page.waitForFunction(()=>playing&&index>=2);
  for(const [name,k] of [['Blink',16],['Eyes lead',43],['Glance',54],['Effort',35]]){
   await page.getByRole('button',{name,exact:true}).click();
   assert.ok(await page.evaluate(n=>!playing&&index===n&&document.querySelector('img').src===frames[n],k));
  }
  await page.screenshot({path:'Study.png',fullPage:true});
  await page.click('figure');assert.equal(await page.getAttribute('figure','aria-pressed'),'true');
  await page.click('#next');
  await page.setViewportSize({width:360,height:820});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),360);
  assert.equal(requests.filter(x=>/^https?:|^file:/.test(x)).length,1);
  assert.deepEqual(errors,[]);
  console.log('PASS offline, 80 frames, wrap, keys, playback, landmarks, zoom, 360px');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
