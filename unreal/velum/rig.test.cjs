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
   const roll=spin*side*(.007+.012*rise)*sin(phase-.6);
   for(const cycle of [-1,0,1]){
    const breath=cycle*(.004+.006*rise+.002*spin);
    const pitch=.61-.33*tuck-.20*rise+.012*spin*sin(phase)+.46*breath;
    const zOffset=.003*(.45+.55*w)+.513*breath;
    const shoulder=add(pelvis,[.513*h*cos(pitch)-roll-zOffset*sin(pitch),side*.16*w-3.15*sway*.513,.513*h*sin(pitch)+roll*.46+zOffset*cos(pitch)]);
    const hand=[.558+.047*tuck,side*(.204+.002*tuck),.874-.083*tuck];
    joint(shoulder,hand,[-.22,.26*side,-1],arm,h);
    const relax=(1-rise)*(1-tuck);
    joint(shoulder,add(hand,mul([-.008,-.014*side,-.012],relax)),[-.22,.26*side,-1],arm,h);
   }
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
function rails(name){
 const body=rider.split(name+'[]={')[1].split('};')[0];
 return body.trim().split('\n').map(line=>{
  const nums=Array.from(line.matchAll(/-?\d+/g),m=>+m[0]);
  const fields=name==='Cranium'?1:3;
  const xy=nums.slice(fields);
  assert.equal(xy.length,name==='Cranium'?14:18);
  const half=[];
  for(let k=0;k<xy.length;k+=2)half.push([xy[k],xy[k+1]]);
  return {height:nums[0],weight:nums[1],inflate:nums[2],half};
 });
}
function loop(half,lateral,fine){
 const points=half.concat(half.slice(1,-1).reverse().map(p=>p.map((x,i)=>i===lateral?-x:x)));
 const get=i=>points[(i+points.length)%points.length];
 return fine?points.flatMap((p,i)=>[p,mul(sub(mul(add(p,get(i+1)),9),add(get(i-1),get(i+2))),1/16)]):points;
}
for(const [name,lateral,count] of [['Cranium',1,19],['KitCage',0,26]])test(name+' has ordered rails, consistent winding and closed seams at both detail levels',()=>{
 const cage=rails(name);
 assert.equal(cage.length,count);
 for(const fine of [false,true]){
  for(let i=0;i<cage.length;i++){
   const rail=cage[i];
   if(i)assert.ok(cage[i-1].height<rail.height);
   assert.equal(rail.half[0][lateral],0);
   assert.equal(rail.half.at(-1)[lateral],0);
   const ring=loop(rail.half,lateral,fine);
   assert.ok(ring.slice(1,ring.length/2).every(p=>p[lateral]>0));
   assert.ok(ring.slice(ring.length/2+1).every(p=>p[lateral]<0));
   const area=ring.reduce((a,[x,y],k)=>{
    const [u,v]=ring[(k+1)%ring.length];
    assert.ok(hypot(x-u,y-v)>.1);
    return a+x*v-y*u;
   },0);
   assert.ok(lateral===1?area>0:area<0);
  }
 }
});
test('chest expands while hip anchors remain fixed and shoulder weights remain normalized',()=>{
 const kit=rails('KitCage');
 const deform=(rail,breath,roll)=>loop(rail.half,0,true).map(([y,z])=>{
  const width=y*(1+rail.inflate*breath*.0036);
  const twist=roll*width/160*rail.weight/100;
  return [rail.height-twist,width,z*(1+rail.inflate*breath*.007)+twist*.46];
 });
 assert.deepEqual(deform(kit[2],1,19),deform(kit[2],-1,-19));
 assert.ok(deform(kit[18],1,0)[0][2]>deform(kit[18],-1,0)[0][2]+12);
 for(const breath of [-1,0,1])for(const turn of [-19,0,19]){
  let prev;
  kit.forEach(rail=>{
   assert.ok(rail.weight>=0&&rail.weight<=100);
   const vertices=deform(rail,breath,turn);
   if(prev)vertices.forEach(([x],k)=>assert.ok(x>prev[k][0]));
   prev=vertices;
  });
 }
});
