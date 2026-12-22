// Run explicitly after generating the desktop films and portable edition.
const test=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../../out/works-review');
test('single file stays local and supports GPX import, build codes, modelling and card export',{
 skip:!fs.existsSync(path.join(root,'Switchback Workshop.html'))
},async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const page=await b.newPage({viewport:{width:360,height:800}});
  page.setDefaultTimeout(5500);
  const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>requests.push(r.url()));
  await page.goto(require('node:url').pathToFileURL(path.join(root,'Switchback Workshop.html')).href);
  await page.evaluate(async()=>document.getElementById('still').decode());
  await page.locator('#gpxFile').setInputFiles({name:'road.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(require('../odyssey/routes.cjs').courses()[0].xml)});
  await page.waitForFunction(()=>document.querySelector('#courseName').textContent==='Skylark Pass');
  await page.click('#scan');
  await page.waitForFunction(()=>document.querySelectorAll('#wfOutput button').length===27);
  assert.equal(await page.locator('#sectors tr').count(),5);
  await page.evaluate(()=>window.equipBuild(5));
  await page.evaluate(async()=>document.getElementById('still').decode());
  assert.match(await page.locator('#worksCode').innerText(),/321/);
  const download=page.waitForEvent('download');
  await page.click('#card');
  assert.equal((await download).suggestedFilename(),'Switchback-321.png');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),360);
  assert.deepEqual(errors,[]);
  assert.equal(requests.filter(x=>!x.startsWith('data:')&&!x.startsWith('blob:')).length,1);
 }finally{await b.close()}
});
