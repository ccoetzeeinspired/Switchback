const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
async function check(){
 const b=await chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({viewport:{width:1350,height:940}}),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(4000)
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve(process.argv[2]||'Switchback Lab.html')).href)
  assert.deepEqual(errors,[])
  if(process.env.LAB_SCREEN)await p.screenshot({path:process.env.LAB_SCREEN})
  await p.click('#pin')
  await p.fill('#f-power','280');await p.press('#f-power','Tab')
  assert.ok(await p.evaluate(()=>run.avg>base.avg))
  for(const val of await p.locator('#course option').evaluateAll(nodes=>nodes.map(n=>n.value))){
   await p.selectOption('#course',val)
   assert.ok(await p.evaluate(()=>run.rows.length>0))
  }
  await p.selectOption('#course','example')
  await p.click('#fit')
  assert.match(await p.innerText('#fitResult'),/0.37/)
  await p.click('#applyFit')
  assert.equal(await p.inputValue('#metric'),'error')
  assert.equal(await p.inputValue('#f-cda'),'0.37')
  const csv=await p.evaluate(()=>Lab.trainer({}).csv)
  for(const [name,data] of [['erg.csv',csv],['road.csv','seconds,power_w,grade_pct,speed_mps\n0,170,0,7\n1,200,1,8'],['test.gpx','<gpx><trk><trkseg><trkpt lat="0" lon="0"><ele>1</ele></trkpt><trkpt lat=".01" lon="0"><ele>41</ele></trkpt></trkseg></trk></gpx>']]){
   await p.setInputFiles('#file',{name,mimeType:'text/plain',buffer:Buffer.from(data)})
   await p.waitForFunction(()=>document.querySelector('#file').value==='')
   assert.equal(await p.inputValue('#course'),'custom')
   console.log(await p.innerText('#title'),await p.evaluate(()=>run.t))
  }
  const download=p.waitForEvent('download');await p.click('#export');assert.equal((await download).suggestedFilename(),'switchback-custom.csv')
  await p.click('#run');await p.waitForSelector('#results div')
  console.log(await p.innerText('#results'));assert.equal(await p.locator('.fail').count(),0)
  await p.setViewportSize({width:390,height:850})
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=390))
  assert.deepEqual(errors,[])
 }finally{await b.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
