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
function link(parent,len,bend,twist,roll){
 const [p,x,y,z]=parent;
 const rotate=(a,b,angle)=>add(mul(a,cos(angle)),mul(b,sin(angle)));
 const A=rotate(x,z,bend),C=rotate(z,x,-bend);
 const U=rotate(A,y,twist),V=rotate(y,A,-twist);
 return [add(p,mul(x,len)),U,rotate(V,C,roll),rotate(C,V,-roll)];
}
function bones(pelvis,h,pitch,sway,torsion,trim,breath){
 const lower=link([pelvis,[1,0,0],[0,1,0],[0,0,1]],0,pitch+.135,-3.15*sway,0);
 const middle=link(lower,.169*h,-.11+.3*breath,.32*torsion,.46*trim);
 const upper=link(middle,.164*h,-.175-.6*breath,.68*torsion,.54*trim+.47*torsion);
 return [lower,middle,upper];
}
const fits=rider.split('Fits[]={')[1].split('};')[0].match(/\{[^{}]+\}/g).map(s=>s.slice(1,-1).split(',').map(Number));
test('pedal cycle keeps leg and arm lengths fixed through fit, lean and posture extremes',()=>{
 const leg=lengths('Knee'),arm=lengths('Elbow');
 assert.equal(fits.length,11);
 const profiles=[...fits];
 for(const h of [.91,1.09])for(const w of [.83,1.22])profiles.push([h,w,1,0,1]);
 for(const [slot,[h,w,taper,flex,rock]] of profiles.entries())
 for(const [rise,tuck] of [[0,0],[0,1],[.5,.5],[1,0]])
 for(const spin of [0,.5,1])for(const side of [-1,1]){
  let previous,first;
  for(let step=0;step<=360;step++){
   const phase=step*PI/180,x=side*cos(phase),z=-side*sin(phase);
   const sway=(.011+.046*rise)*sin(phase)*spin*rock,bob=(.005+.018*rise)*cos(2*phase)*spin;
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
   const torsion=spin*(.041+.077*rise)*sin(phase-.6);
   for(const cycle of [-1,0,1]){
    const breath=cycle*(.004+.006*rise+.002*spin);
    const pitch=.61-.33*tuck-.20*rise+.012*spin*sin(phase+(slot<11?slot:0))+.46*breath+flex;
    const [p,xAxis,yAxis,zAxis]=bones(pelvis,h,pitch,sway,torsion,.08*sin(phase),breath)[2];
    const shoulder=add(add(p,mul(xAxis,.18*h)),add(mul(yAxis,side*.16*w*taper),mul(zAxis,.003+.513*breath)));
    const hand=[.558+.047*tuck,side*(.204+.002*tuck),.874-.083*tuck];
    const pole=[-.22,(.26+.06*(rock-1)-.065*tuck)*side,-1];
    joint(shoulder,hand,pole,arm,h);
    const relax=(1-rise)*(1-tuck);
    joint(shoulder,add(hand,mul([-.008,-.014*side,-.012],relax)),pole,arm,h);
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
test('three-link weighted skins have ordered seams and orthogonal frames',()=>{
 const kit=rails('KitCage');
 for(const [h,w,taper,flex] of fits)
 for(const trim of [-.08,.08])for(const turn of [-.118,.118]){
  const grid=[];
  for(const cycle of [-1,1]){
   const chain=bones([0,0,0],h,.41+.012*cycle+flex,.05,turn,trim,.012*cycle);
   for(const [,x,y,z] of chain){
    for(const axis of [x,y,z])assert.ok(Math.abs(norm(axis)-1)<1e-8);
    for(const d of [dot(x,y),dot(x,z),dot(z,y)])assert.ok(Math.abs(d)<1e-8);
   }
   const garment=kit.map(rail=>loop(rail.half,0,true).map(([y,z])=>{
    const weight=rail.weight*.01,lower=1-weight;
    const weights=[lower**2,2*lower*weight,weight**2];
    assert.ok(weights.every(x=>x>=0&&x<=1));
    assert.ok(Math.abs(weights.reduce((a,b)=>a+b)-1)<1e-8);
    const rest=[rail.height*.001*h,y*.001*w*(1+(taper-1)*weight)*(1+rail.inflate*cycle*.0036),
     z*.001*(.45+.55*w)*(1+rail.inflate*cycle*.007)+.012*cycle*rail.height*.001];
    return chain.reduce((sum,[p,x,y,z],i)=>{
     const v=add(add(p,mul(x,rest[0]-[0,.169,.333][i]*h)),add(mul(y,rest[1]),mul(z,rest[2])));
     return add(sum,mul(v,weights[i]));
    },[0,0,0]);
   }));
   grid.push(garment);
   garment.forEach((row,i)=>{
    if(!i)return;
    const axis=chain[1][1];
    row.forEach((v,k)=>assert.ok(dot(axis,sub(v,garment[i-1][k]))>0,'inverted jersey rail'));
   });
  }
  const girth=g=>g[18].reduce((n,p,i,row)=>n+norm(sub(p,row[(i+1)%row.length])),0);
  assert.ok(girth(grid[1])>girth(grid[0]));
 }
});
test('bib topology stays constant across roster IDs and LOD changes',()=>{
 assert.match(rider,/int Layout=Mesh.Numbered\?2:1;/);
 assert.match(rider,/Layout=Layout\*3\+\(State.X<14.\?1:2\)/);
 const keys=new Set();
 for(const numbered of [1,2])for(let riders=0;riders<=11;riders++)for(let mask=0;mask<2**riders;mask++){
  let key=numbered;
  for(let i=0;i<riders;i++)key=key*3+1+((mask>>i)&1);
  assert.ok(!keys.has(key));keys.add(key);
 }
});
