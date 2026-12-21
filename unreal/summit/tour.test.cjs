const test=require('node:test'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core'),path=require('path'),{pathToFileURL}=require('url');
test('Tour coverage and load-next use saved distances, log mode and direction',async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve(__dirname,'../../out/summit-client/assets/index.html')).href);
  await p.evaluate(()=>tab(0));
  await p.click('#sbTour summary');
  const values=await p.evaluate(()=>{
   const a=book.find(r=>r.cape&&r.len>100000);
   const r=parseBundle(JSON.stringify({format:'switchback-ride-2',started:1,name:'Tour',mode:'KICKR',
    style:'Terrain',sec:300,ftp:220,course:a,rows:[[299,2000,150,88,6,0,15]]})).record;
   historyList=[r,{tourSpan:[1500,3600],mode:'KICKR'},{tourSpan:[0,9800],mode:'Demo'}];
   $('sbKind').onchange();
   const total=$('sbTotal').textContent;
   historyList.shift();$('sbKind').onchange();
   const removed=$('sbTotal').textContent;
   historyList.unshift(r);$('sbContinue').click();
   const pos=route.startKm,end=pos*1000+route.len;
   reverseRoute();
   const backwards=summitSpan(route,250);
   const alien=summitSpan({...route,coords:[[0,0],[1,1]]},250);
   $('sbKind').value='Demo';$('sbKind').onchange();
   return {total,removed,pos,end,backwards,alien,demo:$('sbTotal').textContent,inRide,scroll:document.documentElement.scrollWidth}
  });
  assert.match(values.total,/^3.60 /);assert.match(values.removed,/^2.10 /);assert.match(values.demo,/^9.80 /);
  assert.ok(Math.abs(values.pos-3.6)<.021);assert.equal(values.alien,null);
  assert.ok(Math.abs(values.backwards[0]-values.end+250)<.01);
  assert.equal(values.inRide,false);assert.equal(values.scroll,390);
  assert.deepEqual(await p.evaluate(()=>{
   const n=book.find(a=>a.cape&&a.len>100000).len;
   historyList=[{mode:'Demo',tourSpan:[0,n-3]}];$('sbContinue').click();
   const len=route.len;
   historyList.push({mode:'Demo',tourSpan:[n-4,n]});$('sbKind').onchange();
   return [len>39&&len<41,$('sbContinue').hidden,inRide]
  }),[true,true,false]);
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
});
