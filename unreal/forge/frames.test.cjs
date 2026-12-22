const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const files={};
const read=f=>files[f]??fs.readFileSync(path.resolve(root,f),'utf8').replace(/\r/g,'');
const save=(f,s)=>files[f]=s;
const file='Source/Pass/Riders.inl';
save(file,read('unreal/pulse/Riders.inl'));
require('../odyssey/human.cjs')({overlay(f,a,b){
 const text=files[f]??read('unreal/'+f);
 assert.ok(text.includes(a));
 save(f,text.replace(a,b));
}});
const base=files[file];
require('./frames.cjs')({dest:'',read,save});
const result=files[file];
const bikes=result.match(/static constexpr FFrameSpec Catalogue\[\]=\{([\s\S]*?)\};/)[1]
 .trim().split('\n').map(row=>row.match(/\{([^}]+)\}/)[1].split(',').map(Number));
test('three styles preserve rolling radius and front rim clearance',()=>{
 assert.equal(bikes.length,3);
 const [x,z]=result.match(/DownJoint\(([^,]+),0,([^)]+)\)/).slice(1).map(Number);
 const dx=x+.055,dz=z-.282;
 const clearance=Math.abs(.605*dz-.058*dx)/Math.hypot(dx,dz)-.338;
 for(const [paint,flash,wall,bore,tyre,joint,drop,depth] of bikes){
  assert.ok(0<bore&&bore<.338-2*tyre,'tyre bead above spoke bed');
  assert.ok(drop<=joint&&joint<.85);
  assert.ok(clearance>depth*1.08+.004,'down tube intersects front tyre');
  assert.notEqual(paint,flash);
 }
 assert.ok(bikes[0][3]<bikes[2][3]&&bikes[2][3]<bikes[1][3]);
 assert.ok(bikes[2][4]>bikes[0][4]&&bikes[2][4]>bikes[1][4]);
 assert.match(result,/FVector\(Bore\*cos\(Angle\),0,Bore\*sin\(Angle\)\)/);
});
test('frame choice preserves steering, cranks and rider contact geometry',()=>{
 for(const needle of ['const V3 Back(','const V3 Pedal=','const V3 Hood=','const V3 Hand=','const V3 Hip=','GazePivot=Front;']){
  const line=base.split('\n').find(row=>row.includes(needle));
  assert.ok(line&&result.includes(line),needle);
 }
 assert.match(result,/Mesh.Series=Id\?\(Id-1\)%3:FMath::Clamp\(int\(BikeModel\),0,2\)/);
 // A profile-specific branch adding vertices would invalidate cached topology.
 assert.doesNotMatch(result,/(?:if|for|while)\s*\([^)]*\b(?:Series|Build|RimSpec)\b/);
});
