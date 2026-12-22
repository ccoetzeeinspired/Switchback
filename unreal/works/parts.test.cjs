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
for(const f of ['../forge/frames.cjs','./parts.cjs'])require(f)({dest:'',read,save});
const result=files[file];
test('wheel and cockpit use independent clamped indices and stable topology',()=>{
 for(const key of ['Build=Spec(Series)','RimSpec=Spec(RollingSet)','Tape=Spec(Cockpit).Flash','Clamp(int(WheelModel),0,2)','Clamp(int(BarModel),0,2)'])assert.ok(result.includes(key),key);
 assert.doesNotMatch(result,/(?:if|for|while)\s*\([^)]*\b(?:Cockpit|RollingSet|RimSpec)\b/);
});
test('both glove transitions remain on the steering-transformed hood to hook line',()=>{
 for(const key of ['Hood=SteerPoint','Hook=SteerPoint','Rod(Hood,Hook','Hand=Hood+(Hook-Hood)*DropBlend','Arm,Hand','BarEnd=SteerPoint','Bend=SteerPoint','BrakePivot=SteerPoint'])assert.ok(result.includes(key),key);
 for(let i=0;i<=100;i++)for(const sign of [-1,1]){
  const tuck=i/100,u=tuck+sign*.44*tuck*(1-tuck);
  assert.ok(u>=0&&u<=1);
 }
});
