const test=require('node:test');
const assert=require('node:assert/strict');
const {courses}=require('./routes.cjs');
const {encode}=require('../track.cjs');

test('Fictional GPX tracks project into continuous non-Cape Unreal profiles',()=>{
 const tracks=courses();
 assert.deepEqual(tracks.map(t=>t.id),['summit','valley','forest']);
 for(const t of tracks){
  const pts=Array.from(t.xml.matchAll(/<trkpt lat="([^"]+)" lon="([^"]+)"><ele>([^<]+)<\/ele><\/trkpt>/g),
   m=>m.slice(1).map(Number));
  assert.equal(pts.length,1+t.len/5);
  const [lat,lon]=pts[0];
  assert.ok(lat>0);
  const xy=[],z=[];
  let climb=0,drop=0;
  for(const [i,[a,b,h]] of pts.entries()){
   const x=(b-lon)*111320*Math.cos(lat*Math.PI/180),y=(lat-a)*111120;
   if(i){
    const d=Math.hypot(x-xy.at(-2),y-xy.at(-1));
    assert.ok(d>4.9&&d<5.1);
    const delta=h-z.at(-1);
    assert.ok(Math.abs(delta/d)<.12);
    climb+=Math.max(delta,0);
    drop+=Math.max(-delta,0);
   }
   xy.push(x,y);z.push(h);
  }
  assert.ok(Math.abs(climb-t.up)<1&&Math.abs(drop-t.down)<1);
  assert.equal(encode({xy,z,len:t.len,cape:false}).readUInt32LE(8),1);
 }
});

test('Five hairpins, rolling valley and downhill forest exercise different profiles',()=>{
 const [pass,valley,woods]=courses();
 const points=pass.samples;
 let sign=1,turns=0;
 for(let i=1;i<points.length;i++){
  const dx=points[i][0]-points[i-1][0];
  if(Math.abs(dx)>1&&Math.sign(dx)!==sign){sign*=-1;turns++}
 }
 assert.equal(turns,5);
 assert.ok(pass.up>150&&pass.down===0);
 assert.ok(valley.up>25&&valley.down>25);
 assert.ok(woods.down>100&&woods.up<5);
});
