const test=require('node:test'),assert=require('node:assert/strict');
const {drag,catalogue,shapes}=require('./solve.cjs');
const table=require('./sections.json'),lab=require('./aero.cjs')(table);
const r={height:175,weight:75,position:'Hoods',headwind:0,bike:9};
test('reference garage entry preserves base CdA and tunnel speed laws',()=>{
 assert.equal(lab.area(r,2),.34);
 for(let i=0;i<3;i++){
  const x=lab.test(i,20,0,r),y=lab.test(i,40,0,r);
  assert.equal(y.force,x.force*4);
  assert.equal(y.watts,x.watts*8);
  assert.ok(Math.abs(.29+x.frame+x.wheels-x.area)<1e-9);
  assert.equal(lab.test(i,40,-5,r).area,y.area);
  assert.equal(lab.test(i,40,25,r).area,lab.test(i,40,20,r).area);
 }
});
test('precomputed sections match the renderer and solver',()=>{
 assert.equal(catalogue.length,3);
 assert.equal(drag(shapes(catalogue[0])[0],0),table[0][0][0]);
 assert.ok(table.flat(2).every(v=>Number.isFinite(v)&&v>0));
});
test('bounds reject inverted regions, invalid coordinates and large requests',()=>{
 const {valid}=require('./builder.cjs');
 for(const bad of [null,[],[1,2,1,3],[-181,0,-180,1],[1,1,5,6],[1,2,3,4],[0,0,NaN,2],[0,0,1,'x']])assert.equal(valid(bad),false);
 assert.equal(valid([10.34,46.1,10.45,46.2]),true);
});
test('live bike setup is consistent with tunnel, forecasts and the Unreal field',()=>{
 const f='../../out/forge-client/assets/';
 const E=require(f+'engine.js'),P=require(f+'pacing.js'),motion=require('../../out/ForgeRuntime/motion.cjs');
 for(let i=0;i<3;i++){
  const profile={...r,forgeModel:i};
  const packet=motion({d:0,v:1,seq:0,bike:i,kit:'cyan'},1);
  assert.equal(packet.length,200);assert.equal(packet.readUInt32LE(188),256*i+1);
  const v=40/3.6,m=r.weight+r.bike+[.65,-1,0][i];
  const needed=(lab.test(i,40,0,r).watts+m*9.80665*(i===2?.005:.0051)*v)/.965;
  assert.ok(Math.abs(E.speed(v,needed,0,.5,profile)-v)<1e-8);
  for(const grade of [0,8]){
   const path={len:10000,heights:[0,grade*100]};
   const run=P.simulate(path,profile,200);
   assert.ok(run.seconds>0);
   console.log(i,grade,run.seconds.toFixed(2));
  }
 }
});
