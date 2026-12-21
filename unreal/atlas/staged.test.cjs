const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../out');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const motion=require('../../out/AtlasRuntime/motion.cjs');
test('rider dimensions and new cameras round-trip with the original field and jersey offsets',()=>{
 for(const cam of [0,1,2,3,4,5]){
  const p=motion({seq:2,d:20,v:5,field:[[25,-1,92]],height:168,weight:63.5,cam,kit:'plum'},42);
  assert.equal(p.length,200);
  assert.deepEqual([p.readUInt32LE(16),p.readFloatLE(44),p.readUInt32LE(188),p.readFloatLE(192),p.readFloatLE(196)],[cam,25,3,168,63.5]);
 }
 assert.match(read('Atlas51/Source/Pass/CoastMode.cpp'),/sizeof\(FPacket\)==200/);
});
test('out-of-range rider inputs cannot invalidate geometry',()=>{
 const p=motion({seq:0,d:2,v:0,cam:7,height:NaN,weight:500},0);
 assert.deepEqual([p.readUInt32LE(16),p.readFloatLE(192),p.readFloatLE(196)],[0,175,220]);
});
test('PC grid matches the travel area and is shared across tiles',()=>{
 const a=fs.readFileSync(path.join(root,'Atlas51/Saved/peninsula.bin'));
 const x=a.readInt32LE(),y=a.readInt32LE(4);
 assert.equal(a.length,16+x*y*2);
 for(const cell of [a.readFloatLE(8)/x,a.readFloatLE(12)/y])assert.ok(cell>9.9&&cell<=10);
 assert.match(read('Atlas51/Source/Pass/Road.h'),/TSharedPtr<TArray<uint16>/);
});
test('Atlas host, browser and phone use the same isolated viewer port',()=>{
 const host=read('AtlasRuntime/host.cjs');
 for(const p of [9397,9398,9399])assert.ok(host.includes(String(p)));
 for(const file of ['index.html','link.js'])assert.match(read('atlas-client/assets/'+file),/9399/);
 assert.match(read('atlas-client/AndroidManifest.xml'),/local.switchback.atlas51/);
});
