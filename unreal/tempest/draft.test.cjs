const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs');
const apply=require('./draft.cjs');
const dir=__dirname+'/../../out/breeze-client/assets/';
const staged=fs.existsSync(dir+'race.js')&&fs.existsSync(dir+'engine.js');
const run=staged?test:test.skip;
const E=staged&&require(dir+'engine.js');
const base=staged&&require(dir+'race.js');
const raw=staged&&fs.readFileSync(dir+'race.js','utf8');
const Race=staged&&new Function('module','require',apply(raw)+'\nreturn Race;')({},()=>E);
const a={len:2000,coords:[[0,0],[.009,0],[0,0]],heights:[0,0,0]};
const rider={weight:75,height:175,ftp:220,bike:8,position:'Hoods',headwind:0};
test.afterEach(()=>{if(staged)E.Breeze.set(null)});
run('no field reproduces the complete prior race simulation',()=>{
 const first=base.start(a,rider,'club'),second=Race.start(a,rider,'club');
 for(let step=0;step<100;step++){
  const d=step*.75;
  assert.equal(Race.step(second,.1,d),base.step(first,.1,d));
 }
 assert.deepEqual(first,second);
});
run('shelter changes sides around a reversal and remains bounded',()=>{
 E.Breeze.set({speed:25,from:90});
 const f=(d,y,g=3)=>Race.windSlip(a,d,g,y,10);
 assert.ok(f(100,1)>f(100,-1));
 assert.ok(f(1500,1)<f(1500,-1));
 assert.ok(Math.abs(f(100,1)-f(1500,-1))<1e-10);
 assert.ok(f(100,0)<E.draft(3));
 for(const g of [-1,0,.69,.7,1,2,4,8,12,12.01,500])for(const y of [-2,0,2]){
  assert.ok(f(100,y,g)>=0&&f(100,y,g)<=E.draft(g));
 }
});
run('player shelter, AI behind the player and AI pairs all use the local wake',()=>{
 function draw(from){
  E.Breeze.set({speed:23,from});
  const state=Race.start(a,rider,'club');
  state.field=state.field.slice(0,3);
  const [leader,near,far]=state.field;
  for(const [b,x,lane] of [[leader,103,-.77],[near,97,-2.49],[far,100,-1.52]])
   Object.assign(b,{x,d:x,lane,v:10});
  const player=Race.step(state,.05,100);
  return [player,near.cover,far.cover];
 }
 const left=draw(270),right=draw(90);
 right.forEach((cover,i)=>assert.ok(cover>left[i]));
});
run('browser Breeze fallback, blocks and direct headwind or tailwind',()=>{
 const browser=new Function('module','Engine','Breeze',apply(raw)+'\nreturn Race;')(undefined,{...E,Breeze:undefined},E.Breeze);
 const wake=track=>browser.windSlip(track,100,3,0,10);
 for(const from of [0,180]){
  E.Breeze.set({speed:40,from});
  assert.equal(wake(a),E.draft(3));
 }
 E.Breeze.set({speed:40,from:90});
 assert.equal(wake({...a,blocks:[]}),E.draft(3));
 assert.ok(wake(a)<E.draft(3));
});
test('unexpected source fails closed',()=>assert.throws(()=>apply(''),/integration changed/));
