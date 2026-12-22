const test=require('node:test'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path');
test('offline replay stays small, preserves attack times and leaves ride state untouched',async()=>{
 const assets=path.resolve(__dirname,'../../out/pulse-client/assets');
 const files=Object.fromEntries(['app.js','release.js','link.js','link.css'].map(file=>[file,fs.readFileSync(path.join(assets,file),'utf8')]));
 if(!files['app.js'].includes('window.pulseStory?.capture'))require('./story.cjs')({dir:'',read:k=>files[k],save:(k,t)=>files[k]=t});
 assert.match(files['app.js'],/pulseStory\?\.capture\(raceState,dist\)/);
 assert.match(files['release.js'],/pulseStory\?\.saveStory/);
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({viewport:{width:360,height:840}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.setContent('<!doctype html><meta charset=utf-8><section></section>');
  await p.addScriptTag({content:'let inRide=false;const fmt=t=>String(t);\n'+files['link.js'].slice(files['link.js'].lastIndexOf(';(function installStory'))});
  await p.addStyleTag({content:files['link.css'].slice(files['link.css'].lastIndexOf('.sbStory{'))});
  const result=await p.evaluate(()=>{
   const story=pulseStory;
   const field=Array.from({length:8},(_,id)=>({id,name:id===5?'<b>Greg</b>':'Bot '+id,d:0}));
   const s={clock:0,field,events:[]};
   const event={id:5,seq:1,type:'attack',time:42};
   for(let i=0;i<=36000;i++){
    s.clock=i;
    if(i===42)s.events.push(event);
    if(i===50)s.events.length=0;
    for(const b of field)b.d=i*(4+b.id);
    story.capture(s,8*i);
   }
   const before=JSON.stringify(s);
   const data=JSON.parse(JSON.stringify(story.saveStory(s,8*s.clock)));
   const card=document.querySelector('section');
   story.mount(card,{race:{story:data,place:4,radio:[event]}});
   story.mount(card,{race:{story:{...data,data:'?'},place:4}});
   story.mount(card,{race:{splits:[{time:2,m:20,place:1}]}});
   story.mount(card,{});
   return [JSON.stringify(data).length,JSON.stringify(s)===before,card.querySelectorAll('details').length,data.moves];
  });
  assert.ok(result[0]<=3600);assert.deepEqual(result.slice(1),[true,2,[[420,5]]]);
  await p.locator('summary').first().click({timeout:3000});
  await p.waitForSelector('.sbActionsStory button',{timeout:3000});
  assert.equal(await p.locator('.sbActionsStory button').count(),1);
  await p.click('.sbActionsStory button');
  assert.equal(await p.locator('input').inputValue(),'42');
  assert.equal(await p.locator('select').last().inputValue(),'5');
  assert.equal(await p.locator('b').count(),0);
  assert.match(await p.locator('p').first().textContent(),/42 m ahead/);
  await p.click('.sbStoryControls button');
  await p.waitForFunction(()=>Number(document.querySelector('input').value)>43);
  await p.click('.sbStoryControls button');
  await p.locator('input').press('End');
  assert.match(await p.locator('.sbClock').textContent(),/288.00 km · P4/);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),360);
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
});
