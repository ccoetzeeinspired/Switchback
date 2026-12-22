const {chromium}=require('playwright-core'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../out/works-review');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  page.setDefaultTimeout(7000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  for(const file of ['../works-client/assets/index.html','index.html']){
   const lab=file==='index.html';
   await page.goto(require('node:url').pathToFileURL(path.resolve(root,file)).href);
   if(!lab)await page.evaluate(()=>document.getElementById('odAlps').click());
   const count=await page.evaluate(()=>{
    const art=new Set();
    for(let i=0;i<27;i++){
     window.equipBuild(i);art.add(document.querySelector('.fgArt').innerHTML);
     if(window.forgeBuild()!==i)throw Error('Incorrect code');
    }
    return art.size;
   });
   assert.equal(count,27);
   await page.selectOption('#frameChoice','1');
   await page.selectOption('#wheelChoice','0');
   await page.selectOption('#barChoice','1');
   assert.equal(await page.evaluate(()=>window.forgeBuild()),10);
   await page.evaluate(()=>{
    document.querySelector('[data-store="1"]').click();window.equipBuild(26);
    document.querySelector('[data-recall="1"]').click();document.querySelector('#windLab').open=true;
    document.querySelector('#worksFit').open=true;
   });
   assert.equal(await page.evaluate(()=>window.forgeBuild()),10);
   await page.click('#wfScan');
   await page.waitForFunction(()=>document.querySelectorAll('#wfOutput button').length===27);
   console.log(file,await page.locator('#wfProgress').innerText());
   assert.equal(await page.locator('#windLab tbody tr').count(),4);
   await page.locator('#wfOutput button:enabled').first().click();
   assert.notEqual(await page.evaluate(()=>window.forgeBuild()),10);
   await page.waitForTimeout(200);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
   if(lab){
    await page.locator('#gpxFile').setInputFiles(path.resolve(root,'../Umbrail.gpx'));
    await page.waitForFunction(()=>document.querySelector('#courseName').textContent.includes('Umbrail'));
    assert.match(await page.locator('#profileStats').innerText(),/7.06 km/);
    await page.click('#scan');
    await page.waitForFunction(()=>document.querySelectorAll('#wfOutput button').length===27);
    await page.selectOption('#slope','8');
    assert.equal(await page.locator('#wfOutput button').count(),0);
    await page.setViewportSize({width:1380,height:1080});
    await page.evaluate(()=>{window.scrollTo(0,0);window.equipBuild(21)});
    await page.waitForTimeout(300);
    await page.screenshot({path:path.join(root,'desktop.png')});
    assert.equal(await page.locator('#sectors tr').count(),5);
    const download=page.waitForEvent('download');
    await page.click('#card');
    const card=await download;
    assert.equal(card.suggestedFilename(),'Switchback-123.png');
    await card.saveAs(path.resolve(root,'card.png'));
    await page.evaluate(()=>{
      document.querySelector('#partsCode').value='213';document.querySelector('#partsLoad').click();
    });
    assert.equal(await page.evaluate(()=>window.forgeBuild()),19);
    const demo=await page.locator('#worksDemo').getAttribute('href');
    assert.match(demo,/#build=213$/);
    const live=await browser.newPage();
    live.on('pageerror',e=>errors.push(e.message));
    await live.goto(new URL(demo,page.url()).href);
    assert.equal(await live.evaluate(()=>window.forgeBuild()),19);
    await live.close();
    if(process.argv.includes('--films'))for(const k of [21,10,5]){
     await page.evaluate(k=>{window.equipBuild(k);return document.querySelector('video').play()},k);
     await page.waitForFunction(()=>document.querySelector('video').currentTime>.2);
    }
   }
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
