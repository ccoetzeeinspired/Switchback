const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path');
const folder=path.resolve(__dirname,'../../out/breeze-review');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  for(const [index,file] of ['index.html','Switchback Wind Lab.html','../breeze-client/assets/index.html'].entries()){
   const page=await browser.newPage({viewport:{width:1360,height:1100}});
   page.setDefaultTimeout(6000);
   const errors=[],requests=[];
   page.on('pageerror',err=>{console.log(err.message);errors.push(err.message)});
   page.on('request',r=>requests.push(r.url()));
   await page.goto(require('node:url').pathToFileURL(path.resolve(folder,file)).href);
   if(index===2)await page.evaluate(()=>{$('odRoute').value='forest';$('odLoad').click();$('brEnabled').click()});
   if(!index)await page.screenshot({path:path.join(folder,'preview.png')});
   await page.selectOption('#brFrom','90');
   await page.click('#brPlan');
   const result=await page.locator('#brResult').innerText();
   console.log(file,result.slice(0,80));
   assert.ok(result.includes('average'));
   assert.ok(await page.locator('#brResult tbody tr').count()>=5);
   await page.evaluate(()=>{const scrub=document.querySelector('#windPlot input');scrub.value=5500;scrub.dispatchEvent(new Event('input'))});
   await page.selectOption('#brFrom','270');
   assert.equal(await page.locator('#brResult').innerText(),'');
   if(index!==2){
    await page.locator('#gpxFile').setInputFiles({name:'test.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(require('../odyssey/routes.cjs').courses()[0].xml)});
    await page.waitForFunction(()=>document.getElementById('courseName').textContent==='Skylark Pass');
    await page.click('#scan');
    await page.waitForFunction(()=>document.querySelectorAll('#wfOutput button').length===27);
    await page.click('#brEnabled');
    assert.equal(await page.locator('#wfOutput button').count(),0);
    assert.equal(await page.locator('#windPlot').isVisible(),false);
    await page.click('#brEnabled');
   }
   await page.setViewportSize({width:360,height:800});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),360);
   assert.deepEqual(errors,[]);
   if(index===1)assert.equal(requests.filter(url=>url.startsWith('file:')||url.startsWith('http')).length,1);
   await page.close();
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
