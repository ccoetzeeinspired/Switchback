const test=require('node:test'),assert=require('node:assert/strict');
const encode=require('./motion.cjs');
const sample={seq:16,d:40000,v:10,cam:1,sun:2,weather:1,rpm:95,kit:"plum",field:[[40010,-1,88],null,[40012,1.6,93]]};
test('Motion packets preserve slot identity and race telemetry',()=>{
 const p=encode(sample,123);
 assert.equal(p.length,192);
 assert.equal(p.readUInt32LE(188),3);
 assert.deepEqual([8,12,16,32,36,40].map(i=>p.readUInt32LE(i)),[123,16,1,2,1,3]);
 assert.deepEqual([0,4,28,44,48,52,56,68,76].map(i=>p.readFloatLE(i)),[40000,10,95,40010,-1,88,2000000,40012,93]);
});
test('Invalid motion values are rejected or bounded before Unreal',()=>{
 for(const bad of [{seq:-2},{d:Infinity},{v:NaN},{d:-10},{v:120}])assert.equal(encode({...sample,...bad},3),null);
 const p=encode({...sample,cam:7,field:Array(13).fill([40100,999,999]),rpm:500,yaw:Infinity},10);
 assert.equal(p.readUInt32LE(40),12);
 assert.equal(p.readUInt32LE(16),0);
 assert.equal(p.readFloatLE(24),0);
 assert.equal(p.readFloatLE(28),240);
 assert.ok(p.readFloatLE(48)<3.46);
});
