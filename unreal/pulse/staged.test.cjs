const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../out');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const motion=require('../../out/PulseRuntime/motion.cjs');
test('mapped feature records, satellite grid and palm topology are complete',()=>{
 const data=name=>fs.readFileSync(path.join(root,'Atlas62/Saved',name));
 for(const asset of ['pine.bin','palm.bin']){
 const palm=data(asset),n=palm.readUInt32LE(),k=palm.readUInt32LE(4);
 assert.ok(n>0&&k>0);
 assert.equal(palm.length,8+16*n+4*k);
 assert.equal(k%3,0);
 for(let i=8+16*n;i<palm.length;i+=4)assert.ok(palm.readUInt32LE(i)<n);
 for(let i=8+16*n;i<palm.length;i+=12)
  assert.equal(new Set([0,4,8].map(j=>palm.readUInt32LE(i+j))).size,3);
 }
 const grid=data('peninsula.bin');
 assert.equal(data('earth.rgb').length,grid.readInt32LE(0)*grid.readInt32LE(4)*3);
 const map=data('streets.bin'),counts=[0,0,0];
 let i=0;
 while(i<map.length){
  const kind=map.readUInt32LE(i),size=map.readUInt32LE(i+4);
  assert.ok([1,2].includes(kind)&&size>=2&&size<=1024);
  counts[kind]++;
  i+=12+8*size;
 }
 assert.equal(i,map.length);
 assert.ok(counts[1]>1000&&counts[2]>1000);
});
test('rider dimensions and new cameras round-trip with the original field and jersey offsets',()=>{
 for(const cam of [0,1,2,3,4,5,6,7,8,9,10,17]){
  const p=motion({seq:2,d:20,v:5,field:[[25,-1,92]],height:168,weight:63.5,cam,kit:'plum'},42);
  assert.equal(p.length,200);
  assert.deepEqual([p.readUInt32LE(16),p.readFloatLE(44),p.readUInt32LE(188),p.readFloatLE(192),p.readFloatLE(196)],[cam,25,3,168,63.5]);
 }
 assert.match(read('Atlas62/Source/Pass/CoastMode.cpp'),/sizeof\(FPacket\)==200/);
});
test('out-of-range rider inputs cannot invalidate geometry',()=>{
 const p=motion({seq:0,d:2,v:0,cam:18,height:NaN,weight:500},0);
 assert.deepEqual([p.readUInt32LE(16),p.readFloatLE(192),p.readFloatLE(196)],[0,175,220]);
});
test('PC grid matches the travel area and is shared across tiles',()=>{
 const a=fs.readFileSync(path.join(root,'Atlas62/Saved/peninsula.bin'));
 const x=a.readInt32LE(),y=a.readInt32LE(4);
 assert.equal(a.length,16+x*y*2);
 for(const cell of [a.readFloatLE(8)/x,a.readFloatLE(12)/y])assert.ok(cell>9.9&&cell<=10);
 assert.match(read('Atlas62/Source/Pass/Road.h'),/TSharedPtr<TArray<uint16>/);
});
test('Atlas host, browser and phone use the same isolated viewer port',()=>{
 const host=read('PulseRuntime/host.cjs');
 for(const p of [9897,9898,9899])assert.ok(host.includes(String(p)));
 for(const file of ['index.html','link.js'])assert.match(read('pulse-client/assets/'+file),/9899/);
 assert.match(read('pulse-client/AndroidManifest.xml'),/local.switchback.atlas62/);
});
