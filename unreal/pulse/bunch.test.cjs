const {test}=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r/g,'');
const Engine=require('../../assets/engine');
let race;
require('./bunch.cjs')({read,dir:'assets/',save:(f,data)=>{assert.equal(f,'assets/race.js');race=data}});
const R=vm.runInNewContext(race+'\nRace',{Engine});
const rider=Object.freeze({weight:75,bike:9,position:'Hoods',ftp:200,height:179,headwind:0});
const road={len:6000,heights:[10,14,3,45,61,40,10]};

function ride(level,dt){
 const s=R.start(road,rider,level);
 let d=0,v=0;
 const events=new Set(),actions=new Set();
 for(let k=0;k<20000&&d<road.len;k++){
  const old=s.field.map(b=>[b.d,b.lane]);
  const draft=R.step(s,dt,d);
  assert.ok(draft>=0&&draft<=.29);
  v=Engine.speed(v,138,Engine.grade(road,d),dt,rider,draft);
  d=Math.min(road.len,d+v*dt);
  R.split(s,d);
  for(const b of s.field){
   const [before,lane]=old[b.id];
   assert.equal(b.name,R.roster[b.id][0]);
   assert.ok(b.d>=before&&b.d<=road.len&&b.v>=0&&b.v<=32);
   assert.ok(b.reserve>=0&&b.reserve<=b.capacity&&b.w>=0&&b.rpm>=0&&b.rpm<=120);
   assert.ok(Math.abs(b.lane-lane)<=dt*.60&&Math.abs(b.lane+1.65)>.74);
   actions.add(b.action);
   if(b.finish!==null)continue;
   for(const p of s.field){
    if(p.id>=b.id||p.finish!==null||Math.abs(p.lane-b.lane)>=.74)continue;
    assert.ok(Math.abs(p.x-b.x)>=2.5999,'same-file spacing');
   }
  }
  const peers=R.visible(s,d,.1);
  assert.equal(peers.length,new Set(peers.map(p=>p.id)).size);
  s.events.forEach(e=>events.add(e.type));
  assert.ok(s.events.length<=24);
 }
 assert.equal(d,road.len);
 for(let i=1;i<s.events.length;i++)assert.equal(s.events[i].seq,s.events[i-1].seq+1);
 return {result:R.results(s,d),events,actions};
}

test('Club tactics are deterministic, resolve escapes and keep peers clear',()=>{
 const a=ride('club',.1);
 assert.deepEqual(a,ride('club',.1));
 for(const type of ['attack','chase','breakaway','caught','sprint','finish'])
  assert.ok(a.events.has(type),type);
 assert.ok(a.actions.has('Drafting')&&a.result.draftTime>0);
 assert.equal(a.result.splits.length,6);
});
test('Repeated long ticks preserve continuous lane motion, order and relative strength',()=>{
 for(const dt of [.25,1]){
  const easy=ride('social',dt),hard=ride('elite',dt);
  assert.ok(easy.result.place<hard.result.place);
 }
});
test('Finished rivals and events are immutable across rest and long stops',()=>{
 const s=R.start({len:300,heights:[0,0]},rider,'race');
 assert.equal(R.start(road,rider,'off'),null);
 assert.equal(R.step(s,0,0),0);
 for(let i=0;i<200;i++)R.step(s,.5,0);
 const done=JSON.stringify([R.results(s,0),s.events]);
 assert.equal(s.events.filter(e=>e.type==='finish').length,8);
 for(let i=0;i<200;i++)R.step(s,.5,0);
 assert.equal(JSON.stringify([R.results(s,0),s.events]),done);
 assert.equal(R.visible(s,0).length,0);
});
