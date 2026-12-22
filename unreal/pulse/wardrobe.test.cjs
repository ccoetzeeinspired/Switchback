const test=require('node:test'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path');
test('peloton groups stay local, preserve athlete parameters and reject unsafe names',async()=>{
 const assets=path.resolve(__dirname,'../../out/pulse-client/assets');
 const readAsset=name=>fs.readFileSync(path.join(assets,name),'utf8');
 const files={'link.js':'','link.css':''};
 require('./wardrobe.cjs')({dir:'',read:k=>files[k],save:(k,t)=>files[k]=t});
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({viewport:{width:360,height:880}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://pulse.test/**',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><section id=horizon></section>'}));
  const load=async()=>{
   await p.goto('https://pulse.test/');
   for(const name of ['engine.js','race.js'])await p.addScriptTag({content:readAsset(name)});
   await p.addScriptTag({content:'let inRide=false;window.fresh=()=>Race.start({len:1200},{weight:73,ftp:215,headwind:0},"club").field;window.first=fresh();window.names=JSON.stringify(Race.roster);'+files['link.js']});
   await p.addStyleTag({content:files['link.css']});
   await p.click('summary',{timeout:2500});
  };
  await load();
  assert.equal(await p.locator('.sbPair').count(),8);
  await p.fill('label input','My crew');
  await p.fill('.sbPair input','<script>hi');
  await p.click('button:first-child');
  assert.equal(await p.evaluate(()=>fresh()[0].name),'Luca');
  await p.fill('.sbPair input','João');
  await p.selectOption('.sbPair select','Climber');
  await p.click('button:first-child');
  assert.ok(await p.evaluate(()=>JSON.stringify(fresh())===JSON.stringify(first.map((r,i)=>i?r:{...r,name:'João',role:'Climber'}))&&names===JSON.stringify(Race.roster)));
  await load();
  assert.equal(await p.evaluate(()=>fresh()[0].name),'João');
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),360);
  await p.click('button:last-child');
  assert.deepEqual(await p.evaluate(()=>fresh()),await p.evaluate(()=>first));
  await p.selectOption('label select','1');
  assert.equal(await p.evaluate(()=>fresh()[0].role),'Climber');
  await p.evaluate(()=>localStorage.setItem('pulse.groups.v1','bad json'));
  await load();
  assert.equal(await p.evaluate(()=>fresh()[0].name),'Luca');
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
});
