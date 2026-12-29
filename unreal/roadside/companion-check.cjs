// Use the previous unmodified web companion on a loopback stream. There is
// no Android bridge, BLE access or hardware feedback in this fixture.
const {withHost,location,scrub}=require('../meridian/review.cjs')
const identity=process.argv.includes('--identity')
const streets=identity||process.argv.includes('--streets')
const quiet=streets&&process.argv.includes('--quiet')
const atmosphere=streets||process.argv.includes('--atmosphere')
const landscapes=atmosphere||process.argv.includes('--landscapes')
const {runtime,saved}=require(identity?'../identity/runtime.cjs':streets?'../streets/runtime.cjs':atmosphere?'../atmosphere/runtime.cjs':landscapes?'../landscapes/runtime.cjs':'./runtime.cjs')
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs')
async function verify(page){
 await page.waitForFunction(()=>$('pcStatus').textContent.includes('ready to ride'),null,{timeout:40000})
 await page.evaluate(()=>tab(0))
 await page.waitForTimeout(1100)
 await location(page,streets?31379:80000,1,'chase',0)
 await page.waitForTimeout(1800)
 await page.evaluate(()=>{
  if(window.Bike||connected||!passReady()||$('pcVideo').hidden)throw Error('Desktop simulation required')
  $('fromHere').click()
  startRide()
 })
 await page.waitForFunction(()=>inRide&&running&&!real&&passReady()&&dist>10&&!$('pcVideo').hidden,null,{timeout:30000})
 const result=await page.evaluate(()=>[$('pcVideo').videoWidth,$('pcVideo').videoHeight,dist,real,config.camera])
 assert.deepEqual(result.slice(0,2),[1280,720])
 assert.equal(result[4],'chase')
 console.log('Meridian viewer 720p',result)
 await page.evaluate(()=>finish(true))
}
async function run(){
 await withHost(verify,runtime,path.resolve(runtime,'../meridian-client/assets/index.html'),quiet?['--eco','--quiet']:'--eco')
 const log=fs.readFileSync(path.join(saved,identity?'Identity.log':streets?'Streets.log':atmosphere?'Atmosphere.log':landscapes?'Landscapes.log':'Roadside.log'),'utf8')
 assert.match(log,landscapes?/Roadside field library 24\/24/:/Roadside field library 12\/12/)
 assert.match(log,streets?/Roadside tile 245 placed [1-9]/:/Roadside tile 625 placed [1-9]/)
 if(streets){
  assert.match(log,quiet?/Streets tile 245 walkers 0 parked 0 arms 0 queues 0 cafes 0/:/Streets tile 245 walkers [1-9]/)
  console.log('Street activity',quiet?'off':'on')
 }
 assert.doesNotMatch(log,/Default Material will be used|missing usage flag|Fatal error|Failed to compile Material/i)
}
run().catch(e=>{console.error(scrub(e.stack));process.exitCode=1})
