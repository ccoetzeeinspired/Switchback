// Run after prepare.cjs. Assert the contracts between the four staged components.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../out');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const motion=require('../../out/H44Runtime/motion.cjs');
test('fractional lighting leaves other fields in the same place',()=>{
 const pkt=motion({seq:7,d:300,v:12,sun:.75,weather:1.25,field:[[301,-1,65]],kit:'gold'},10);
 assert.equal(pkt.length,192);
 assert.deepEqual([pkt.readFloatLE(32),pkt.readFloatLE(36),pkt.readUInt32LE(40),pkt.readFloatLE(44),pkt.readUInt32LE(188)],[.75,1.25,1,301,4]);
 const code=read('Horizon44/Source/Pass/CoastMode.cpp');
 assert.match(code,/float Light,Climate;uint32 Count/);
 assert.match(code,/Pending->UV/);
});
test('invalid environmental data stays finite and within limits',()=>{
 for(const n of [NaN,Infinity,undefined,-3,99,'oops',null]){
  const b=motion({seq:1,d:0,v:0,sun:n,weather:n},5);
  for(const off of [32,36])assert.ok(b.readFloatLE(off)>=0&&b.readFloatLE(off)<=2);
 }
});
test('ports, companion and runtime remain separate from the preview',()=>{
 const host=read('H44Runtime/host.cjs'),app=read('h44-client/assets/link.js');
 assert.match(host,/Horizon44\/Saved/);
 for(const port of [9197,9198,9199])assert.ok(host.includes(String(port)));
 assert.match(app,/9199/);
 assert.match(app,/\.\.\.window\.horizonClock\(\)/);
 assert.match(read('h44-client/AndroidManifest.xml'),/package="local.switchback.horizon44"/);
 assert.match(read('h44-client/assets/index.html'),/9199/);
});
