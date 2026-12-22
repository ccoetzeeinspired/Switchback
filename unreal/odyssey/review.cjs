const {chromium}=require('playwright-core'),path=require('node:path'),fs=require('node:fs');
const assert=require('node:assert/strict');
const folder=path.resolve(__dirname,'../../out/odyssey-review');
const url=f=>require('node:url').pathToFileURL(path.join(folder,f)).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1366,height:920}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url('start.html'));
  await page.screenshot({path:path.join(folder,'review.png')});
  for(const [i,name] of ['umbrail','summit','valley','forest'].entries()){
   const report=JSON.parse(fs.readFileSync(path.join(folder,'after',name+'.json')));
   assert.ok(report.passed);
   await page.locator('.route').nth(i).click();
   await page.click('#play');
   await page.waitForFunction(()=>document.querySelector('video').currentTime>.15,null,{timeout:6000});
   assert.equal(await page.evaluate(()=>document.querySelector('video').currentSrc),url(name+'.mp4'));
   console.log(name,report.frames.at(-1).fps);
  }
  for(const width of [390,320]){
   await page.setViewportSize({width,height:840});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  }
  await page.goto(url('../odyssey-client/assets/index.html'));
  await page.evaluate(()=>document.getElementById('odAlps').click());
  assert.ok(await page.evaluate(()=>route.len>7000&&route.len<7100&&odysseyProfile(route,odRegions()).survey.grid.length>0));
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
