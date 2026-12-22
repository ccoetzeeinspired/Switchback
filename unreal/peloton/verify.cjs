const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path');
const folder=path.resolve(__dirname,'../../out/peloton-review');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  for(const [index,file] of ['index.html','Switchback Race Lab.html','../peloton-client/assets/index.html'].entries()){
   const page=await browser.newPage({viewport:{width:1360,height:1100}});
   page.setDefaultTimeout(6000);
   const errors=[],requests=[];
   page.on('pageerror',err=>{console.log(err.message);errors.push(err.message)});
   page.on('request',r=>requests.push(r.url()));
   await page.goto(require('node:url').pathToFileURL(path.resolve(folder,file)).href);
   if(index===2)await page.evaluate(()=>{$('odRoute').value='forest';$('odLoad').click();$('brEnabled').click()});
   if(index===2)await page.click('#tmStorm');
   assert.equal(await page.isChecked('#tmStorm'),true);
   if(index!==2){
    await page.click('#prRun');
    await page.waitForSelector('#prTable tr');
    console.log(await page.innerText('#prScores'));
    assert.equal(await page.locator('#prTable tbody tr').count(),9);
    assert.ok(!/NaN|undefined/.test(await page.innerText('#raceLab')));
    await page.selectOption('#prJump',{index:1});
    if(!index)await page.locator('#raceLab').screenshot({path:path.join(folder,'lab.png')});
    await page.selectOption('#prMode','1');
    await page.setViewportSize({width:360,height:800});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),360);
    await page.setViewportSize({width:1360,height:1100});
   }
   if(!index)await page.screenshot({path:path.join(folder,'preview.png')});
   await page.selectOption('#brFrom','90');
   if(index!==2)assert.equal(await page.isVisible('#prReplay'),false);
   await page.click('#brPlan');
   const result=await page.locator('#brResult').innerText();
   console.log(file,result.slice(0,80));
   assert.ok(result.includes('average')&&result.includes('Storm 1'));
   console.log(result.split('\n').at(-1));
   const field=await page.evaluate(()=>Breeze.get());
   assert.deepEqual(field,{speed:20,from:90,seed:1,storm:true,strength:70});
   if(!index)await page.locator('#windPlot').screenshot({path:path.join(folder,'storm.png')});
   assert.ok(await page.locator('#brResult tbody tr').count()>=5);
   if(index!==2){
    assert.equal(await page.locator('#tmBands button').count(),3);
    await page.click('#tmForecast summary');
    await page.locator('#tmBands button').nth(1).click();
    assert.ok(+await page.locator('#windPlot input').inputValue()>1000);
    await page.click('#tmForecast summary');
   }
   await page.click('#tmNext');
   assert.equal(await page.locator('#brResult').innerText(),'');
   assert.equal(await page.evaluate(()=>Breeze.get().seed),2);
   await page.fill('#tmSeed','1');await page.locator('#tmSeed').blur();
   await page.click('#brPlan');
   assert.equal(await page.locator('#brResult').innerText(),result);
   if(index===2){
    await page.reload();
    assert.deepEqual(await page.evaluate(()=>Breeze.get()),field);
    await page.evaluate(()=>{$('odRoute').value='forest';$('odLoad').click()});
    await page.click('#brPlan');
   }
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
