const test=require('node:test');
const assert=require('node:assert/strict');
const {encode}=require('./track.cjs');
const base={len:100,z:[10,15,9]};
test('Synthetic routes preserve every grade change',()=>{
 const buf=encode(base);
 assert.equal(buf.readFloatLE(),100);
 assert.equal(buf.readUInt32LE(4),3);
 assert.equal(buf.readUInt32LE(8),0);
 assert.deepEqual([12,24,36].map(x=>buf.readFloatLE(x)),base.z);
});
test('Mapped routes carry positions in course order, including reverse sections',()=>{
 const xy=[40,60,40,10,80,-20];
 const body=encode({...base,xy,cape:true});
 assert.equal(body.readUInt32LE(8),2);
 assert.deepEqual([16,20,28,32,40,44].map(x=>body.readFloatLE(x)),xy);
 assert.equal(encode({...base,xy}).readUInt32LE(8),1);
});
test('Malformed, oversized and discontinuous profiles fail closed',()=>{
 for(const bad of [{len:0},{len:Infinity},{z:[3]},{xy:[1,2]},{xy:[1,2,3,4,5,NaN]},
   {xy:[1,2,3,4,5000,6]},{z:Array(16001).fill(0)}])assert.throws(()=>encode({...base,...bad}));
});
