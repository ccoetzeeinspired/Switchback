const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {sin,cos,hypot,PI}=Math;
const geometry={};
require('./human.cjs')({overlay(name,before,after){
 const f=name.endsWith('.inl')?'pulse/Riders.inl':name;
 geometry[name]??=fs.readFileSync(path.resolve(__dirname,'..',f),'utf8');
 assert.equal(geometry[name].split(before).length,2,before);
 geometry[name]=geometry[name].replace(before,after);
}});
const mesh=geometry['Source/Pass/Riders.inl'];
test('filtered cornering initializes with each rider and resets on large jumps',()=>{
 assert.match(geometry['Source/Pass/CoastMode.h'],/TArray<FVector> RiderCornering/);
 assert.match(mesh,/RiderCornering\.SetNum\(Slots\)/);
 assert.match(mesh,/Stage=State=Desired; RiderCornering\[Id\]=FVector::ZeroVector;/);
 const damping=+mesh.match(/CornerAim,FrontAngle\),1\.-exp\(-([\d.]+)\*Dt/)[1];
 for(const fps of [30,60,90,120]){
  let turn=0;
  for(let i=0;i<fps/3;i++)turn+=(.54-turn)*(1-Math.exp(-damping/fps));
  assert.ok(Math.abs(turn-.54*(1-Math.exp(-3)))<1e-10);
 }
});
test('grip stays on the lever through steering and staggered hand movement',()=>{
 assert.match(mesh,/Hood=SteerPoint.*Hook=SteerPoint/);
 assert.match(mesh,/Hand=Hood\+\(Hook-Hood\)\*DropBlend/);
 const stagger=+mesh.match(/DropBlend=Tuck\+Sign\*([\d.]+)\*/)[1];
 for(const side of [-1,1])for(const angle of [-.115,-.06,0,.06,.115]){
  const steer=([x,y,z])=>[.55+(x-.55)*cos(angle)-y*sin(angle),y*cos(angle)+(x-.55)*sin(angle),z];
  const hood=steer([.558,side*.204,.874]),drop=steer([.605,side*.206,.791]);
  let previous=-1;
  for(let step=0;step<=100;step++){
   const t=step/100,blend=t+side*stagger*t*(1-t);
   assert.ok(blend>=0&&blend<=1&&blend>previous);
   previous=blend;
   const expected=steer([.558+.047*blend,side*(.204+.002*blend),.874-.083*blend]);
   assert.ok(hypot(...expected.map((x,i)=>x-hood[i]-blend*(drop[i]-hood[i])))<1e-12);
  }
 }
});
test('standing sway and corner bank keep the outsole above the road',()=>{
 assert.match(mesh,/FrameBank=FMath::Clamp\(RiderLean\+StrokeBank,-.39,.39\)/);
 for(const side of [-1,1])for(const rise of [0,.5,1])for(const bank of [-.39,.39])
 for(let i=0;i<360;i++){
  const phase=i*PI/180,roll=Math.min(.39,Math.max(-.39,bank-(.004+.044*rise)*sin(phase)));
  const toe=-.135-.097*side*cos(phase+.53)-rise*.245;
  // Use the outer toe slice, which extends 33 mm before sole flare.
  const z=.282-.17*side*sin(phase)+.088*sin(toe)+.021*cos(toe);
  assert.ok(z*cos(roll)-side*(.109+.033*1.12)*sin(roll)>.01);
 }
});
