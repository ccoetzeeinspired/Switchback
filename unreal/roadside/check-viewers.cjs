const path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core')
const identity=process.argv.includes('--identity')
const streets=identity||process.argv.includes('--streets')
const atmosphere=streets||process.argv.includes('--atmosphere')
const landscapes=process.argv.includes('--landscapes')
const base=process.argv.slice(2).find(a=>!a.startsWith('--'))||path.resolve(__dirname,identity?'../../out/IdentityReview':streets?'../../out/StreetsReview':atmosphere?'../../out/AtmosphereReview':landscapes?'../../out/LandscapesReview':'../../out/RoadsideReview')
async function check(){
 const b=await chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({viewport:{width:1440,height:900}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.context().setOffline(true)
  for(const [filename,count] of [['Compare.html',5],['Cape Tour.html',14]]){
   await p.goto(pathToFileURL(path.resolve(base,filename)).href)
   const buttons=p.locator('nav button')
   assert.equal(await buttons.count(),count)
   for(let i=0;i<count;i++){
    await buttons.nth(i).click()
    if(atmosphere&&count===14){
     const km=[.12,6,12,20,30,40,50,60,70,80,88,95,102,108][i]
     assert.equal(await p.textContent('#dist'),km+' km')
     if(identity)assert.ok((await p.textContent('#slope')).startsWith(require('../identity/shots.cjs').localities[i]))
     assert.ok((await p.textContent('#slope')).endsWith(km>=102?'Dusk':km>=70?'Golden hour':'Daylight'))
    }
    const sizes=await p.evaluate(()=>Promise.all([...document.querySelectorAll('figure img')].map(async im=>{
     await im.decode()
     return [im.naturalWidth,im.naturalHeight]
    })))
    for(const s of sizes)assert.deepEqual(s,[1920,1080])
    assert.equal(await buttons.nth(i).getAttribute('aria-pressed'),'true')
   }
   if(count===5){
    const slider=p.locator('input[type=range]')
    await slider.press('Home')
    assert.equal(await p.locator('#old').isHidden(),true)
    await slider.press('End')
    assert.equal(await p.locator('#new').isHidden(),true)
    assert.deepEqual(await p.locator('figure b').allTextContents(),identity?['Living Streets 10.5','Geographic Identity 10.6']:streets?['Atmosphere 10.4','Living Streets 10.5']:atmosphere?['Landscapes 10.3','Atmosphere 10.4']:landscapes?['Roadside 10.2','Landscapes 10.3']:['Tarmac 10.1','Roadside 10.2'])
   }else{
    await p.keyboard.press('ArrowRight')
    assert.equal(await p.textContent('#dist'),'0.12 km')
    await p.keyboard.press('ArrowLeft')
    assert.equal(await p.textContent('#dist'),'108 km')
   }
   for(const width of [390,1440]){
    await p.setViewportSize({width,height:900})
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   }
   console.log(filename,count,'full HD stops verified offline')
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
