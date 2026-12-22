const test=require('node:test'),assert=require('node:assert/strict');
const profile=require('./projection.js'),encode=require('../track.cjs').encode,survey=require('./survey.cjs');
const a={len:200,coords:[[46,10],[46,10.0025]],heights:[111,112,113]};
const pack={name:'Local',width:400,height:300,cols:3,rows:3,data:Uint16Array.from([2,3,4,5,65535,6,7,8,9]),contains:()=>true,project:([lat,lon])=>[(lon-10)*76000+50,120]};
test('a local map carries the entire packed grid in one revision and resets on the next route',()=>{
 const p=profile(a,[pack]),b=survey(encode,p);
 assert.equal(b.readUInt32LE(8),3);
 assert.equal(b.length,48+16+18);
 assert.equal(b.readFloatLE(56),400);
 assert.equal(b.readUInt16LE(72),65535);
 assert.deepEqual(p.xy,[50,120,145,120,240,120]);
 const plain=survey(encode,profile(a,[]));
 assert.equal(plain.readUInt32LE(8),1);
 assert.equal(plain.length,48);
 assert.equal(survey(encode,profile({...a,coords:null},[])).readUInt32LE(8),0);
});
test('Cape projection and pack coverage are distinct',()=>{
 const cape={...pack,name:'Cape Peninsula'};
 assert.equal(survey(encode,profile(a,[cape])).readUInt32LE(8),2);
 assert.equal(survey(encode,profile(a,[pack,cape])).readUInt32LE(8),3);
 assert.equal(profile(a,[{...pack,contains:([,lon])=>lon<10.001}]).survey,undefined);
});
test('bad pack dimensions, payload and conflicting Cape flag fail before writing',()=>{
 const p=profile(a,[pack]);
 for(const bad of [{cols:5000},{height:Infinity},{grid:'AAAA'},{width:0},{rows:-2}]){
  assert.throws(()=>survey(encode,{...p,survey:{...p.survey,...bad}}));
 }
 assert.throws(()=>survey(encode,{...p,cape:true}));
});
test('a date line crossing stays local to the road',()=>{
 const p=profile({...a,len:223,coords:[[0,179.999],[0,-179.999]]},[]);
 assert.deepEqual(p.xy,[0,0,111.32,0,222.64,0]);
});
test('long, differently sampled GPX streams preserve endpoints',()=>{
 const p=profile({...a,heights:Array.from({length:50001},(_,i)=>i/100)},[pack]);
 assert.equal(p.z.length,15000);assert.equal(p.z.at(-1),500);
 assert.deepEqual(p.xy.slice(-2),[240,120]);
});
