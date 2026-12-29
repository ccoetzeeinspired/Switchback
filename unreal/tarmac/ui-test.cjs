// Exercise the same controls as a rider. Long mode leaves all three
// simulated rides running under the actual app clock up to the finish.
const assert=require('node:assert/strict'),path=require('node:path')
module.exports=async(page,dir,long=false,roadside=false,landscapes=false)=>{
 await page.waitForFunction(()=>!$('tarmac').hidden&&!$('pcVideo').hidden)
 await page.locator('#pcPanel').screenshot({path:path.join(dir,'selector.png')})
 await page.setViewportSize({width:390,height:840})
 await page.locator('#pcPanel').screenshot({path:path.join(dir,'mobile.png')})
 assert.ok(await page.evaluate(()=>$('tarmac').scrollWidth<=$('tarmac').clientWidth+1))
 await page.setViewportSize({width:1440,height:900})
 await page.evaluate(()=>tab(1))
 assert.ok(await page.locator('#tarmac').isHidden())
 await page.evaluate(()=>tab(0))
 const shots=roadside?[['city','verge','2'],['peak','bank','0'],['stelvio','verge','0']]:[['city','eyes','2'],['peak','contact','0'],['stelvio','wheel','0']]
 if(landscapes)shots.push(['avenue','chase','0'],['promenade','eyes','0'],['valley','eyes','0'])
 const atmosphere=process.argv.includes('--atmosphere')
 const lights={city:'2',peak:'0',stelvio:'1',avenue:'arc',promenade:'',valley:'2'}
 for(const [id,camera,rain]of shots){
  await page.click('#tm-'+id)
  await page.selectOption('#tmView',camera)
  await page.selectOption('#tmSky',rain)
  if(atmosphere)await page.selectOption('#tmLight',lights[id])
  await page.click('#tmPlay')
  try{
   await page.waitForFunction(()=>running&&!real&&dist>3&&passReady()&&!$('pcVideo').hidden,null,{timeout:20000})
  }catch(e){
   console.error(await page.evaluate(()=>[$('tmNote').textContent,view,inRide,route.len,config.camera,$('pcPanel').dataset.state]))
   throw e
  }
  const a=await page.evaluate(()=>[route.name,route.len,route.startKm,config.camera,horizonClock().weather,$('pcVideo').videoWidth])
  console.log('Demo',id,a)
  assert.ok(Math.abs(a[1]-500)<22)
  assert.ok(Math.abs(a[2]-({city:.12,peak:80,stelvio:11.48,avenue:6,promenade:108,valley:20})[id])<.022)
  assert.equal(a[3],camera)
  assert.ok(Math.abs(a[4]-Number(rain))<.02)
  assert.ok(a[5]>=1280)
  if(atmosphere&&lights[id]==='arc'){
   const [sun,progress]=await page.evaluate(()=>[horizonClock().sun,dist/route.len])
   assert.ok(Math.abs(sun-2*progress**2*(3-2*progress))<1e-6)
   await page.click('#pause')
   const hold=await page.evaluate(()=>[dist,horizonClock().sun,running])
   assert.equal(hold[2],false)
   await page.waitForTimeout(650)
   assert.deepEqual(await page.evaluate(()=>[dist,horizonClock().sun,running]),hold)
   await page.click('#pause')
   await page.waitForFunction(prev=>running&&dist>prev[0]&&horizonClock().sun>prev[1],hold,{timeout:8500})
  }else if(atmosphere){
   const light=lights[id]===''?(id==='promenade'?2:0):Number(lights[id])
   assert.equal(await page.evaluate(()=>horizonClock().sun),light)
  }
  if(long||(landscapes&&id==='avenue'&&process.argv.includes('--full-avenue'))){
   const result=await page.evaluate(async arc=>{
    let lastSun=0,midpoint=false,lightingErrors=0
    const v=$('pcVideo')
    let frames=0,fail=0,from=dist,last=performance.now(),start=last,furthest=dist
    const tick=()=>{frames++;if(inRide)v.requestVideoFrameCallback(tick)}
    v.requestVideoFrameCallback(tick)
    while(inRide&&running&&dist<route.len-3&&performance.now()-start<420000){
     await new Promise(r=>setTimeout(r,150))
     if(!passReady()||v.hidden)fail++
     if(arc&&inRide){
      const sun=horizonClock().sun
      if(!Number.isFinite(sun)||sun<lastSun||sun>2)lightingErrors++
      if(Math.abs(sun-1)<.025)midpoint=true
      lastSun=sun
     }
     last=performance.now();furthest=Math.max(furthest,dist)
    }
    return {from,furthest,fps:Math.round(10000*frames/(last-start))/10,fail,...(arc?{midpoint,lastSun,lightingErrors}:{})}
   },atmosphere&&lights[id]==='arc')
   console.log('Traversal',id,result)
   if(atmosphere&&lights[id]==='arc'){
    assert.ok(result.lastSun>1.99&&result.midpoint&&result.lightingErrors===0)
   }
   assert.ok(result.furthest>a[1]-5&&result.fail===0)
  }
  await page.evaluate(()=>{if(inRide)finish(true);tab(0)})
  await page.waitForTimeout(750)
 }
}
