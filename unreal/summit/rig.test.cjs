const test=require('node:test'),assert=require('node:assert/strict');
const rider=require('node:fs').readFileSync(__dirname+'/Riders.inl','utf8');
const {sin,cos,hypot,sqrt,PI}=Math;
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const mul=(a,k)=>a.map(x=>x*k);
const norm=a=>hypot(...a);
const unit=a=>mul(a,1/norm(a));
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
// Independent numerical reference for the analytic limb solver in Riders.inl.
// Measure both links on every pose, so clamping a negative radicand cannot
// silently stretch either bone. Read the link lengths from the renderer.
function lengths(joint){
 const row=rider.split('\n').find(line=>line.includes(joint+'=SolveLimb'));
 const lengths=Array.from(row.matchAll(/(\.\d+)\*Tall/g),m=>Number(m[1]));
 assert.equal(lengths.length,2);
 return lengths;
}
function joint(start,end,pole,[a,b],height){
 a*=height;b*=height;
 const span=sub(end,start),d=norm(span),axis=unit(span);
 const along=(d*d+a*a-b*b)/(2*d);
 const off=unit(sub(pole,mul(axis,dot(axis,pole))));
 const pivot=add(start,add(mul(axis,along),mul(off,sqrt(a*a-along*along))));
 assert.ok(Math.abs(norm(sub(start,pivot))-a)<1e-8);
 assert.ok(Math.abs(norm(sub(end,pivot))-b)<1e-8);
 return pivot;
}
test('pedal cycle keeps leg and arm lengths fixed through fit, lean and posture extremes',()=>{
 const leg=lengths('Knee'),arm=lengths('Elbow');
 for(const h of [.91,1,1.09])for(const w of [.83,1.22])
 for(const [rise,tuck] of [[0,0],[0,1],[.5,.5],[1,0]])
 for(const spin of [0,.5,1])for(const side of [-1,1]){
  let previous,first;
  for(let step=0;step<=360;step++){
   const phase=step*PI/180,x=side*cos(phase),z=-side*sin(phase);
   const sway=(.011+.046*rise)*sin(phase)*spin,bob=(.005+.018*rise)*cos(2*phase)*spin;
   const pelvis=[-.191+.128*rise,sway,1.023+(h-1)*.69+.055*rise+bob];
   const pedal=[-.055+.17*x,side*.109,.282+.17*z];
   const toe=-.135-.097*side*cos(phase+.53)*spin-rise*.245;
   const toeClearance=pedal[2]+.098*sin(toe)+.017*cos(toe);
   assert.ok(toeClearance>.060,'toe grazes road');
   const ankle=add(pedal,[-.087*cos(toe)-.078*sin(toe),0,-.087*sin(toe)+.078*cos(toe)]);
   const hip=add(pelvis,[0,side*.087*w,0]);
   const knee=joint(hip,ankle,[1,side*.036,0],leg,h);
   if(previous)assert.ok(norm(sub(previous,knee))<.01,'knee jumped over 10 mm in one degree');
   else first=knee;
   previous=knee;
   const pitch=.61-.33*tuck-.20*rise+.012*spin*sin(phase);
   const roll=spin*side*(.007+.012*rise)*sin(phase-.6);
   const shoulder=add(pelvis,[.513*h*cos(pitch)-roll,side*.16*w-3.15*sway*.513,.513*h*sin(pitch)+roll*.46]);
   const hand=[.558+.047*tuck,side*(.204+.002*tuck),.874-.083*tuck];
   joint(shoulder,hand,[-.22,.26*side,-1],arm,h);
  }
  assert.ok(norm(sub(first,previous))<1e-9);
 }
});

test('spoke coverage declines smoothly and stays nonzero when spinning',()=>{
 const scale=speed=>.035+.965*Math.exp(-6*(speed*18/(.338*120*2*PI))**2);
 assert.equal(scale(0),1);
 for(let i=1;i<=350;i++)assert.ok(scale(i*.1)>=.035&&scale(i*.1)<=scale((i-1)*.1));
 assert.ok(scale(9)<.13);
});
test('profile rings remain ordered and taper to a positive width',()=>{
 const profiles=Array.from(rider.matchAll(/Profile\(([-.0-9]+),([-.0-9]+),([-.0-9]+),([-.0-9]+),/g),m=>m.slice(1).map(Number));
 assert.ok(profiles.length>=16);
 profiles.forEach(([z,front,rear,width],i)=>{
  assert.ok(front>rear&&width>0);
  if(i)assert.ok(profiles[i-1][0]<z);
 });
});
