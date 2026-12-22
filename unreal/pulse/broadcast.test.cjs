const {test}=require('node:test'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core'),path=require('path'),{pathToFileURL}=require('url');
test('broadcast follows a live attack, loses missing targets and hands back for the line',async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve(__dirname,'../../out/pulse-client/assets/index.html')).href);
  await p.evaluate(()=>tab(0));
  await p.click('#hSelect');
  const result=await p.evaluate(()=>{
   if(connected||window.Bike||inRide)throw Error('Not an isolated demo');
   const r=Race.start(route,rider,'club'),d=100;
   r.clock=14;
   r.field[3].d=d+7;
   r.events=[{id:3,name:r.field[3].name,seq:1,type:'attack',time:12,metres:106}];
   const shots=[pulseShot(r,d,14),pulseShot(r,d,15)];
   r.field[3].finish=16;
   shots.push(pulseShot(r,d,16),pulseShot(r,route.len-65,50),pulseShot(r,route.len-10,60));
   const card=document.createElement('div');
   pulseLog(card,{race:{radio:r.events}});
   return {shots,call:card.textContent,len:route.len};
  });
  assert.ok(Math.abs(result.len-600)<1);
  assert.deepEqual(result.shots,['follow3','follow3','side','chase','finish']);
  assert.match(result.call,/attacks/);
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
});
