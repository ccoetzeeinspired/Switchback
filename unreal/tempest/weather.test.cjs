const {test}=require('node:test');
const assert=require('node:assert/strict');
const make=require('./wind.js');
const track={len:28000,coords:[[0,0],[0,.25]]};
const settings={from:359,speed:19,storm:true};
test('steady mode preserves Breeze wind and zero wet resistance',()=>{
 const b=make();
 assert.equal(b.get(),null);
 const c=b.set({speed:24,from:-270});
 assert.deepEqual(c,{speed:24,from:90,storm:false,strength:70,seed:1});
 assert.ok(Object.isFrozen(c));
 for(const field of [b.sample(track,100),b.sample(track,100,{...c,storm:true,strength:0})]){
  assert.equal(field.head,24);assert.equal(field.cross,0);
  assert.equal(field.gust+field.rain+field.wet+field.crr,0);
 }
 b.set(null);assert.equal(b.sample(track,100).speed,0);
});
test('random access, interleaved riders and isolated preview samples all agree',()=>{
 const a=make(),b=make();
 const c=a.set({...settings,seed:9999});
 b.set({speed:5,from:17});
 const ds=[0,10,50,222,410,515,1297,2225,7020,19352,27000];
 const readings=ds.map(d=>a.sample(track,d));
 for(const i of [8,5,9,2,4,6,7,0,10,1,3]){
  assert.deepEqual(readings[i],b.sample(track,ds[i],c));
  assert.deepEqual(readings[i],a.sample(track,ds[i]));
 }
 assert.equal(b.get().speed,5);
 assert.notDeepEqual(b.sample(track,10,settings),readings[1]);
 assert.deepEqual(a.sample(track,-1),readings[0]);
 assert.deepEqual(a.sample(track,1e7),a.sample(track,track.len));
});
test('showers, drying, and gusts are spatially smooth across band edges',()=>{
 const b=make();
 for(const seed of [1,42,9999]){
  b.set({...settings,seed});
  let dry=0,trail=0,prev=b.sample(track,0);
  for(let d=1;d<track.len;d++){
   const f=b.sample(track,d);
   if(d<=200)assert.ok(f.rain>.44);
   if(f.wet===0)dry++;
   if(!f.rain&&f.wet>0)trail++;
   assert.ok(f.rain>=0&&f.rain<=f.wet&&f.wet<=1&&f.crr===.0012*f.wet);
   assert.ok(f.speed===settings.speed+f.gust&&f.gust>=0&&f.speed<=60);
   assert.ok(f.from>=0&&f.from<360);
   assert.ok(Math.abs(Math.hypot(f.head,f.cross)-f.speed)<1e-9);
   assert.ok(Math.abs(f.wet-prev.wet)<.01&&Math.abs(f.rain-prev.rain)<.012);
   assert.ok(Math.abs(f.speed-prev.speed)<.5);
   assert.ok(Math.abs((f.from-prev.from+540)%360-180)<.5);
   prev=f;
  }
  assert.ok(dry>0&&trail>0);
 }
});
test('bounded gusts and valid storm inputs',()=>{
 const b=make();
 const high=b.set({...settings,speed:60,strength:100});
 assert.equal(b.sample(track,50).speed,60);
 for(const change of [{strength:-1},{strength:101},{seed:0},{seed:1.2},{seed:10000},{storm:'yes'},{strength:NaN}]){
  assert.throws(()=>b.set({...settings,...change}));
  assert.equal(b.get(),high);
 }
});
