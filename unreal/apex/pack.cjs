const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dest=path.resolve(__dirname,'../../out/Apex90/Saved');
const read=n=>fs.readFileSync(path.join(dest,n+'.clip'));
const a=read('down'),b=read('up');
const offset=16+4*(a.readUInt32LE(4)+a.readUInt32LE(8));
assert.equal(a.length,b.length);
// BMesh can enumerate identical sphere faces in a different order.
for(const clip of [a,b]){
 const start=16+4*clip.readUInt32LE(4),tris=[];
 for(let i=start;i<offset;i+=12)tris.push(clip.subarray(i,i+12));
 Buffer.concat(tris.sort(Buffer.compare)).copy(clip,start);
}
assert.ok(a.subarray(0,offset).equals(b.subarray(0,offset)),'clip topology changed');
fs.writeFileSync(path.join(dest,'athlete.bin'),Buffer.concat([a,b.subarray(offset)]));
