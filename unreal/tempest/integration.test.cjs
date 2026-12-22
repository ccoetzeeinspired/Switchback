const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const dir=__dirname+'/../../out/tempest-client/assets/';
const staged=fs.existsSync(dir+'engine.js');
const run=staged?test:test.skip;
const E=staged&&require(dir+'engine.js'),B=staged?E.Breeze:require('./wind.js')();
const config={speed:20,from:90,storm:true,strength:70,seed:1};
const track={len:5287,coords:[[0,0],[0,.05]],heights:[0,0]};
const r={weight:75,bike:9,position:'Hoods',height:175,forgeModel:26,headwind:0};
test.afterEach(()=>B.set(null));
test('rain, drying gap, next shower and manual sky overrides',()=>{
 const sky=fs.readFileSync(__dirname+'/sky.js','utf8');
 const sample=new Function('window','Breeze','route','inRide','view','testRoute',sky+'\nreturn window.tempestSky;');
 const live=sample({},B,track,true,false,false);
 assert.equal(live(0),null);
 B.set(config);
 assert.equal(live(0),2);
 assert.equal(live(800),0);
 const wet=Array.from({length:801},(_,d)=>B.sample(track,d));
 assert.ok(wet.some(x=>x.rain===0&&x.wet>0));
 assert.ok(Array.from({length:101},(_,i)=>live(1400+10*i)).includes(2));
 for(const flags of [[false,false,false],[true,true,false],[true,false,true]])
  assert.equal(sample({},B,track,...flags)(0),null);
 B.set({...config,strength:0});
 assert.equal(live(0),0);
});
run('wet surface alone slows a rider at identical wind and power',()=>{
 B.set(config);
 const v=B.sample(track,0);
 const step=()=>E.speed(8,200,0,.5,r,0,track,0);
 const wet=step();
 B.set({speed:v.speed,from:v.from});
 assert.ok(step()>wet);
});
run('replay after another storm and equality with Breeze when intensity is zero',()=>{
 const simulate=require(dir+'pacing.js').simulate;
 const old=require('../../out/breeze-client/assets/engine.js');
 const baseline=require('../../out/breeze-client/assets/pacing.js').simulate;
 B.set(config);
 const a=simulate(track,r,200).seconds;
 B.set({...config,seed:2});
 assert.notEqual(simulate(track,r,200).seconds,a);
 B.set(config);
 assert.equal(simulate(track,r,200).seconds,a);
 B.set({...config,strength:0});
 old.Breeze.set({from:90,speed:20});
 assert.equal(simulate(track,r,200).seconds,baseline(track,r,200).seconds);
});
