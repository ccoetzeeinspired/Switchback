const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto(require('node:url').pathToFileURL(path.resolve(__dirname,'../../out/horizon-client/assets/index.html')).href);
  if(!await page.locator('#hSelect').isVisible())await page.getByRole('button',{name:'Ride',exact:true}).click({timeout:2500});
  for(const [width,height] of [[1366,768],[390,844],[844,390]]){
   await page.setViewportSize({width,height});
   await page.locator('#hSelect').click({timeout:3000});
   await page.waitForTimeout(550);
   const state=await page.evaluate(()=>[route.startKm,route.len,config.opposition,config.camera,document.documentElement.scrollWidth,inRide,connected]);
   console.log(width,state,errors);
   assert.ok(Math.abs(state[0]-80)<.02&&Math.abs(state[1]-1000)<20);
   assert.deepEqual(state.slice(2),['club','chase',width,false,false]);
  }
  await page.evaluate(()=>config.sound=true);
  await page.locator('#start').click({timeout:3000});
  await page.waitForTimeout(1800);
  assert.deepEqual(await page.evaluate(()=>[running,real,raceState?.field.length]),[true,false,8]);
  console.log('Showcase started with eight rivals');
 }finally{await browser.close();assert.deepEqual(errors,[])}
})().catch(e=>{console.error(e);process.exitCode=1});
