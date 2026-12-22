const assert=require('node:assert/strict'),test=require('node:test');
const api=require('./aero.cjs')({sections:require('../forge/sections.json'),bars:require('./bars.json')});
const motion=require('../../out/WorksRuntime/motion.cjs'),engine=require('../../out/works-client/assets/engine.js'),pacing=require('../../out/works-client/assets/pacing.js');
const rider={bike:9,weight:75,height:175,position:'Hoods',headwind:0};
test('All builds round-trip, preserve jersey, and reproduce aerodynamic power in the ride engine',()=>{
 const distinct=new Set();
 for(const k of api.codes){
  const [frame,wheel,bar]=api.ids(k);
  assert.equal(frame+wheel*3+bar*9,k);
  const packet=motion({seq:1,v:2,d:1,bike:k,kit:'gold'},4);
  assert.equal(packet.length,200);assert.equal(packet.readUInt32LE(188),256*k+4);
  const spec=api.spec(k);
  const model={...rider,forgeModel:k};
  distinct.add(api.label(k));
  for(const v of [6,10,15]){
   const t=api.test(k,3.6*v,0,model);
   const watts=(t.watts+(84+spec.mass)*9.80665*(.005+spec.crr)*v)/.965;
   assert.ok(Math.abs(engine.speed(v,watts,0,.4,model)-v)<1e-7);
   assert.ok(Math.abs(t.area-(.34+spec.delta))<1e-8);
   for(const yaw of [0,1,5,12,17,20])assert.ok(api.test(k,3.6*v,yaw,model).watts>0);
  }
 }
 assert.equal(distinct.size,27);
 assert.equal(motion({seq:1,v:2,d:1,bike:512},4).readUInt32LE(188)>>8,26);
 assert.equal(api.spec(26).mass,0);assert.equal(api.spec(26).delta,0);
});
test('An isolated part swap changes only its aerodynamic component',()=>{
 for(const k of api.codes){
  const parts=api.test(k,40,12,rider);
  for(const [index,name] of ['frame','wheels','bar'].entries()){
   const id=api.ids(k)[index];
   assert.equal(parts[name],api.test(id*13,40,12,rider)[name]);
  }
 }
});
test('Ranks actual combination times for three profiles',()=>{
 for(const grade of [0,8,-4]){
  const a={len:10000,heights:[0,grade*100]};
  const runs=api.codes.map(k=>[k,pacing.simulate(a,{...rider,forgeModel:k},200).seconds]).sort((a,b)=>a[1]-b[1]);
  assert.ok(runs.every(r=>r[1]>0&&Number.isFinite(r[1])));
  console.log(grade,api.label(runs[0][0]),runs[0][1].toFixed(2),runs.at(-1)[1].toFixed(2));
 }
});
