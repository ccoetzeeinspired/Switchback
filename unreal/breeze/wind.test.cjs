const test=require('node:test'),assert=require('node:assert/strict');
const staged=require('node:fs').existsSync(__dirname+'/../../out/breeze-client/assets/engine.js');
const integration=staged?test:test.skip;
const E=staged&&require('../../out/breeze-client/assets/engine.js'),B=staged?E.Breeze:require('./wind.js')();
const P=staged&&require('../../out/breeze-client/assets/pacing.js');
const old=staged&&require('../../out/works-client/assets/engine.js');
const rider={weight:75,height:175,bike:9,forgeModel:26,position:'Hoods',headwind:0};
const course={len:2000,heights:[0,0,0],coords:[[0,0],[0,.009],[0,0]]};
test.afterEach(()=>B.set(null));
test('wind from east opposes outbound and assists return after the U-turn',()=>{
 B.set({speed:20,from:90});
 assert.equal(B.sample(course,500).head,20);
 assert.equal(B.sample(course,1500).head,-20);
 assert.equal(B.heading(course,1000),270);
 for(const [from,cross] of [[0,-20],[180,20]]){
  B.set({speed:20,from});
  assert.equal(B.sample(course,500).cross,cross);
  assert.equal(B.sample(course,1500).cross,-cross);
 }
});
integration('solo times reflect wind direction and lateral drag',()=>{
 const road={...course,coords:[[0,0],[0,.018]]};
 function time(from,speed=20){
  B.set({from,speed});
  return P.simulate(road,rider,200).seconds;
 }
 const calm=time(0,0);
 assert.ok(time(90)>time(0)&&time(0)>calm&&calm>time(270));
 assert.equal(time(0),time(180));
 B.set({from:270,speed:60});
 assert.ok(E.speed(1,0,0,.5,rider,0,road,0)>1);
});
integration('legacy headwind is unchanged when disabled or riding without distance data',()=>{
 const r={...rider,headwind:7};
 for(const grade of [-6,0,8]){
  const args=[9,184,grade,.5,r,.2];
  B.set(null);
  assert.equal(E.speed(...args,course,50),old.speed(...args));
  B.set({speed:30,from:270});
  assert.equal(E.speed(...args),old.speed(...args));
  assert.equal(E.speed(...args,{blocks:[]}),old.speed(...args));
 }
});
test('dateline, repeated coordinates, missing points and invalid inputs',()=>{
 const east={...course,coords:[[5,179.999],[5,-179.999]]};
 assert.equal(B.heading(east,1000),90);
 assert.equal(B.heading({...course,coords:[[1,2],[1,2]]},500),0);
 assert.equal(B.heading({},500),0);
 assert.throws(()=>B.set({speed:61,from:90}));
 assert.throws(()=>B.set({speed:1,from:NaN}));
 assert.equal(B.set({speed:20,from:-90}).from,270);
});

integration('two rivals on different legs see opposing wind at their own position',()=>{
 const race=require('../../out/breeze-client/assets/race.js');
 function roll(from){
  B.set({speed:25,from});
  const state=race.start(course,{...rider,ftp:250},'club');
  state.field.forEach((b,i)=>{b.x=b.d=i*200+100;b.v=8});
  race.step(state,.1,500);
  return state.field.map(b=>b.v);
 }
 const east=roll(90),west=roll(270);
 assert.ok(east[0]<west[0]&&east[7]>west[7]);
});
