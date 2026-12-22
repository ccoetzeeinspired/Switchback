const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ff=process.argv[2]||'ffmpeg';
const run=(...args)=>require('node:child_process').execFileSync(ff,['-y','-loglevel','error',...args]);
const root=path.resolve(__dirname,'../../out/genesis/human');
process.chdir(root);
const shots=['Eyes','Face','Grip','Jersey','Pockets','Chase'];
const previous=shots.slice(1).map(s=>'old'+s);
if(!previous.every(n=>fs.existsSync(n+'.png')))previous.length=0;
const fit=['beforeEyes','beforeJersey'];
if(!fit.every(n=>fs.existsSync(n+'.png')))fit.length=0;
for(const name of [...shots,...previous,...fit])run('-i',name+'.png','-q:v','2',name+'.jpg');
run('-framerate','24','-i','effort_%04d.png','-frames:v','80','-vf','scale=1080:-2','-q:v','3','roll_%04d.jpg');
const files=[...shots,...Array.from({length:80},(_,i)=>'roll_'+String(i+1).padStart(4,'0')),...previous,...fit];
const media=files.map(n=>'data:image/jpeg;base64,'+fs.readFileSync(n+'.jpg').toString('base64'));
const file=path.resolve('Athlete.html');
fs.writeFileSync(file,fs.readFileSync(path.join(__dirname,'athlete.html'),'utf8').replace('/*MEDIA*/',()=>JSON.stringify({media,files})));
run('-framerate','24','-i','effort_%04d.png','-vf','loop=loop=2:size=80:start=0,setpts=N/(24*TB)','-frames:v','240','-pix_fmt','yuv420p','-c:v','libx264','-threads','6','-crf','16','-movflags','+faststart','Ride.mp4');
(async()=>{
 const browser=await require('playwright-core').chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1300,height:890}});
  page.setDefaultTimeout(5500);
  const requests=[],errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>requests.push(r.url()));
  await page.goto(require('node:url').pathToFileURL(file).href);
  assert.equal(await page.evaluate(async()=>{await Promise.all(images.map(i=>i.decode()));return images.length}),86+previous.length+fit.length);
  await page.screenshot({path:'Study.png'});
  for(const name of ['Grip','Jersey','Pockets','Visor','Chase','Portrait']){
   await page.getByRole('button',{name,exact:true}).click();
   if(fit.length&&['Portrait','Jersey'].includes(name)){
    const original=await page.evaluate(()=>img.src);
    await page.click('#fit');
    assert.ok(await page.evaluate(()=>img.src===images[images.length-(photo===0?2:1)].src));
    await page.click('#fit');
    assert.ok(await page.evaluate(src=>img.src===src,original));
   }
   if(previous.length&&name!=='Portrait'){
    const original=await page.evaluate(()=>img.src.length);
    await page.click('#swap');assert.notEqual(await page.evaluate(()=>img.src.length),original);
    await page.click('#swap');assert.equal(await page.evaluate(()=>img.src.length),original);
   }
   await page.click('#shot');assert.equal(await page.getAttribute('#shot','class'),'close');
  }
  await page.click('#motion');await page.waitForFunction(()=>playing&&frame>=2);
  await page.getByText('Standing',{exact:true}).last().click();
  assert.equal(await page.locator('#time').inputValue(),'30');
  await page.click('#inspect');
  await page.setViewportSize({width:360,height:820});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),360);
  assert.equal(requests.filter(x=>/^https?:|^file:/.test(x)).length,1);
  assert.deepEqual(errors,[]);
  console.log('PASS gallery, zoom, playback, stage selection, all images, 360 px layout, offline');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
