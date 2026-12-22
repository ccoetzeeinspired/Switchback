// Run after recording and transcoding both Atlas previews. Chrome decodes local H.264.
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1240,height:820}});
  const url=f=>pathToFileURL(path.resolve(__dirname,'../../out/pulse-review',f)).href;
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.goto(url('cinema.html'));
  for(const id of ['west','cape','sea']){
   await page.click('#'+id);
   await page.waitForFunction(()=>document.querySelector('video')?.readyState>=2,null,{timeout:12000});
   const chapter=page.locator('#chapters button').nth(1);
   await chapter.click();
   await page.waitForFunction(()=>{const el=document.querySelector('video');return el.currentTime>4&&!el.seeking&&el.readyState>=2});
   await page.evaluate(()=>document.querySelector('video').pause());
  }
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
  await page.click('a[href="lab.html"]');
  for(const name of ['Cliffs','Rain','Rider','Sunset']){
   await page.getByRole('button',{name,exact:true}).click();
   await page.evaluate(()=>Promise.all(Array.from(document.images,x=>x.decode())));
   assert.equal(await page.locator('#rows tr').count(),4);
  }
  await page.locator('#drag').press('End');
  assert.equal(await page.locator('#frame').evaluate(el=>el.style.getPropertyValue('--cut')),'100%');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
  await page.setViewportSize({width:1240,height:820});
  console.log('Three films, chapter seeks, four benchmark pairs and phone layout passed.');
  await page.goto(url('index.html'));
  for(let i=0;i<10;i++){
   await page.selectOption('#stops',String(i));
   for(const m of ['road','air']){
    await page.click('#'+m);
    await page.evaluate(()=>Promise.all(Array.from(document.images,x=>x.decode())));
    assert.equal(await page.locator('#'+m).getAttribute('aria-pressed'),'true');
   }
  }
  await page.locator('#handle').press('End');
  assert.equal(await page.locator('#compare').evaluate(el=>el.style.getPropertyValue('--cut')),'100%');
  await page.click('a[href="motion.html"]');
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('video')).length===2&&
   Array.from(document.querySelectorAll('video')).every(v=>v.readyState>=2&&v.currentTime===8));
  await page.click('#zoom');
  await page.click('#next');
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('video')).every(v=>
   !v.seeking&&Math.abs(v.currentTime-8-1/60)<.001));
  await page.click('#play');
  await page.waitForFunction(()=>document.getElementById('now').currentTime>8.4);
  await page.click('#play');
  const times=await page.evaluate(()=>Array.from(document.querySelectorAll('video'),v=>v.paused&&v.currentTime));
  assert.ok(times.every(t=>t>8.2)&&Math.abs(times[0]-times[1])<.12);
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
  assert.deepEqual(errors,[]);
  console.log('All 20 comparison positions, single-frame seeking and synchronized playback passed.');
 }finally{await browser.close()}
})();
