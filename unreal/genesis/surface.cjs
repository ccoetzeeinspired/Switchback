// Pair each frame before encoding so a paused comparison always shares one pose.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ff=process.argv[2]||'ffmpeg';
const run=(...args)=>require('node:child_process').execFileSync(ff,['-y','-loglevel','error',...args]);
process.chdir(path.resolve(__dirname,'../../out/genesis/texture'));
const stills=['Temple','Knit','Shoulder','Skin','Nape'];
for(const name of stills)
 run('-i','before'+name+'.png','-i',name+'.png','-filter_complex','hstack=inputs=2','-frames:v','1','-q:v','2',name+'.jpg');
const proof=process.argv.includes('--proof');
const numbers=Array.from({length:80},(_,k)=>String(k+1).padStart(4,'0'));
if(!proof){
 for(const name of numbers)for(const dir of ['.','../expression'])
  assert.ok(fs.statSync(dir+'/take_'+name+'.png').size>10000);
 run('-i','../expression/take_%04d.png','-i','take_%04d.png','-filter_complex','hstack=inputs=2,scale=1728:576','-frames:v','80','-q:v','2','pair%04d.jpg');
 run('-framerate','24','-i','take_%04d.png','-vf','loop=loop=2:size=80:start=0,setpts=N/(24*TB)','-frames:v','240','-pix_fmt','yuv420p','-c:v','libx264','-threads','6','-crf','15','-movflags','+faststart','Surface.mp4');
}
const frames=[...stills,...(proof?[]:numbers.map(n=>'pair'+n))].map(n=>'data:image/jpeg;base64,'+fs.readFileSync(n+'.jpg').toString('base64'));
const file=path.resolve(proof?'Preview.html':'Surface.html');
fs.writeFileSync(file,fs.readFileSync(path.join(__dirname,'surface.html'),'utf8').replace('/*FRAMES*/',()=>JSON.stringify(frames)));
(async()=>{
 const browser=await require('playwright-core').chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:930}});
  page.setDefaultTimeout(6500);
  const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>requests.push(r.url()));
  await page.goto(require('node:url').pathToFileURL(file).href);
  await page.evaluate(()=>Promise.all(images.map(p=>p.decode())));
  const box=await page.locator('figure').boundingBox();
  await page.mouse.move(box.x+box.width*.22,box.y+100);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width*.72,box.y+100);
  await page.mouse.up();
  assert.ok(await page.evaluate(()=>Math.abs(split-.72)<.01));
  await page.getByRole('button',{name:'Temple',exact:true}).click();
  await page.screenshot({path:'Study.png',fullPage:true});
  for(const name of ['Temple','Jersey','Shoulder','Skin','Nape']){
   await page.getByRole('button',{name,exact:true}).click();
   await page.click('#old');
   const signature=()=>page.evaluate(()=>ctx.getImageData(320,400,300,200).data.reduce((s,v)=>s+v,0));
   const original=await signature();
   await page.click('#new');assert.notEqual(await signature(),original);
   await page.click('#zoom');assert.equal(await page.getAttribute('#zoom','aria-pressed'),'true');
   await page.click('#split');assert.equal(await page.locator('#wipe').inputValue(),'50');
  }
  if(!proof){
   await page.getByRole('button',{name:'Motion',exact:true}).click();
   await page.click('#prev');assert.equal(await page.locator('#seek').inputValue(),'79');
   await page.click('#next');await page.click('#play');await page.waitForFunction(()=>play&&index>=3);
   await page.click('#play');assert.ok(await page.evaluate(()=>!play));
   await page.click('#old');
   const left=await page.evaluate(()=>ctx.getImageData(0,0,1200,600).data.reduce((s,v)=>s+v,0));
   await page.click('#new');
   assert.notEqual(await page.evaluate(()=>ctx.getImageData(0,0,1200,600).data.reduce((s,v)=>s+v,0)),left);
  }
  await page.setViewportSize({width:360,height:820});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),360);
  assert.equal(requests.filter(x=>/^https?:|^file:/.test(x)).length,1);
  assert.deepEqual(errors,[]);
  console.log('PASS offline, comparisons, zoom, mobile, pairs:',frames.length);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
