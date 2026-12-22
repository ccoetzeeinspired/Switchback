const {chromium}=require('playwright-core'),path=require('node:path'),fs=require('node:fs');
const assert=require('node:assert/strict');
const out=path.resolve(__dirname,'../../out/forge-review');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  page.setDefaultTimeout(5500);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  await page.goto(require('node:url').pathToFileURL(path.resolve(out,'../forge-client/assets/index.html')).href);
  await page.evaluate(()=>{$('odAlps').click();$('windLab').open=true});
  for(const i of [0,1,2]){
   await page.locator('#forgeGarage [data-index="'+i+'"]').click();
   await page.waitForTimeout(220);
   await page.evaluate(()=>{$('wtYaw').value='0';$('wtYaw').dispatchEvent(new Event('input'))});
   const base=await page.locator('#wtPower').textContent();
   console.log(i,base);
   assert.ok(base.includes('W'));
   await page.locator('#forgeGarage').screenshot({path:path.join(out,'garage'+i+'.png')});
   await page.evaluate(()=>{$('wtSpeed').value='55';$('wtSpeed').dispatchEvent(new Event('input'))});
   assert.notEqual(await page.locator('#wtPower').textContent(),base);
   await page.evaluate(()=>{$('wtSpeed').value='40';$('wtYaw').value='15';$('wtYaw').dispatchEvent(new Event('input'))});
   assert.notEqual(await page.locator('#wtPower').textContent(),base);
  }
  await page.evaluate(()=>{$('bikeTrial').parentNode.open=true;$('bikeTrial').click()});
  console.log(await page.locator('#trialResult').innerText());
  assert.equal(await page.locator('#trialResult p').count(),4);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
