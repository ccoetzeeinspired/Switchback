const test=require('node:test'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const fs=require('fs'),path=require('path');
test('optional director respects manual overrides, camera timing, route cues and saved settings',async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const base=path.resolve(__dirname,'../../out');
  const file=path.join(base,'velum-client/assets/link.js');
  const staged=fs.existsSync(file)&&fs.readFileSync(file,'utf8').includes('atlasCut');
  const asset=path.join(base,staged?'velum-client':'habitat-client','assets');
  if(staged)assert.ok(fs.readFileSync(file,'utf8').includes('window.summitCamera?.()'),'Missing director packet hook');
  const open=async()=>{
   await page.goto(pathToFileURL(path.join(asset,'index.html')).href);
   if(!staged){
    await page.addStyleTag({path:path.join(__dirname,'director.css')});
    await page.addScriptTag({path:path.join(__dirname,'director.js')});
   }
   if(!await page.locator('#hSelect').isVisible())await page.getByRole('button',{name:'Ride',exact:true}).click();
  };
  await open();
  assert.equal(await page.locator('#sbDirector').inputValue(),'manual');
  await page.selectOption('#sbDirector','tour');
  await page.selectOption('#sbTerrain','on');
  await open();
  assert.equal(await page.locator('#sbDirector').inputValue(),'tour');
  assert.equal(await page.locator('#sbTerrain').inputValue(),'on');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
  const result=await page.evaluate(()=>{
   inRide=true;view=false;testRoute=null;running=true;config.camera='high';
   $('pcVideo').hidden=false;
   const timed=[0,18,31,49,67,86].map(t=>{elapsed=t;return summitCamera()});
   elapsed=20;
   const before=config.camera;
   const original=route;
   route={len:1000,heights:[5,4,3,2,1,0,10,20,30,40,50]};
   dist=200;
   cycleCamera();
   const approach=$('sbAhead').textContent;
   dist=700;
   const override=summitCamera();
   $('sbShot').click();
   const crest=$('sbAhead').textContent;
   route=original;
   dist=0;
   const resumed=summitCamera();
   $('sbDirector').value='race';
   elapsed=24;
   const race=summitCamera();
   $('sbDirector').value='sunset';
   const sunset=[0,11,20,29,42,51,62,71,79,90].map(t=>{elapsed=t;return summitCamera()});
   $('pcVideo').hidden=true;
   const local=summitCamera();
   inRide=running=false;
   return {sunset,timed,before,override,resumed,race,local,approach,crest};
  });
  assert.deepEqual(result.sunset,['chase','side','lead','crane','wheel','eyes','side','lead','chase','chase']);
  assert.deepEqual(result.timed,['chase','side','orbit','high','eyes','chase']);
  assert.equal(result.before,'high');
  assert.equal(result.override,'orbit');
  assert.equal(result.resumed,'side');
  assert.equal(result.race,'eyes');
  assert.equal(result.local,'orbit');
  assert.match(result.approach,/Climb in 300 m/);
  assert.match(result.crest,/Crest in 300 m.*10.0%/);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
});
