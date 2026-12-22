const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const root=__dirname+'/../../out/',dir=root+'peloton-client/assets/';
const run=fs.existsSync(dir+'race.js')?test:test.skip;
const heat=require('./simulate.js');
const r={weight:75,bike:9,height:175,ftp:286,position:'Hoods',headwind:0,forgeModel:26};
const road={len:3000,heights:[0,0],coords:[[0,0],[0,.027]]};
run('same rider, same weather, team orders change results reproducibly',()=>{
 const E=require(dir+'engine.js'),R=require(dir+'race.js');
 const start=(l,off)=>heat(E,R,road,r,200,'club',l,off);
 const a=start(600,false),b=start(600,true);
 assert.deepEqual(start(600,false),a);
 assert.notEqual(a.seconds,b.seconds);
 assert.ok(a.events.some(e=>e.type==='train'));
 assert.ok(a.events.some(e=>e.type==='leadout'));
 assert.ok(!b.events.some(e=>e.type==='train'));
 const long=start(1500,false);
 assert.ok(long.events.some(e=>e.type==='relay'));
 assert.equal(long.frames.at(-1).rows.length,9);
 assert.ok(long.frames.at(-1).rows.every(b=>b.finish>0));
});
run('disabled teams reproduce prior independent race for every rival',()=>{
 const R=require(dir+'race.js'),old=require(root+'tempest-client/assets/race.js');
 const state=R.start(road,r,'club'),base=old.start(road,r,'club');
 state.pelotonOff=true;
 for(let i=0;i<1100;i++){
  assert.equal(R.step(state,.1,i*.77),old.step(base,.1,i*.77));
 }
 assert.deepEqual(state.field,base.field);
});
run('crosswind races respect lanes, reserve and timestep limits',()=>{
 const R=require(dir+'race.js'),E=require(dir+'engine.js');
 try{
  E.Breeze.set({from:0,speed:25,storm:true});
  const s=R.start(road,r,'race');
  let count=0;
  for(let i=0;i<1800;i++){
   const before=s.field.map(b=>b.lane);
   R.step(s,.1,i*.84);
   for(const b of s.field){
    if(b.echelon)count++;
    assert.ok(Math.abs(b.lane-before[b.id])<=.059001);
    assert.ok(Math.abs(b.lane+1.58)>=.73999);
    assert.ok(b.reserve>=0&&b.reserve<=b.capacity);
    assert.ok(Number.isFinite(b.v)&&b.v>=0&&b.v<=32);
    for(const p of s.field)if(p!==b&&Math.abs(b.lane-p.lane)<.73999)
     assert.ok(Math.abs(b.x-p.x)>=2.5999);
   }
  }
  assert.ok(count>0);
 }finally{E.Breeze.set(null)}
});
