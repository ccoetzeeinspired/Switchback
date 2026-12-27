const {test}=require('node:test'),assert=require('node:assert/strict');
const Response=require('./response');
function simulate(modify=()=>{},period=250){
 const check=new Response(70,100,150);
 for(let i=0;i<5;i++){
  const w=check.levels[i],at=i*20000;
  check.request(at,w);check.confirm(at+90,w);
  for(let j=0;j<20000;j+=period){
   const sample={w:i&&j<1500?check.levels[i-1]:w,c:85};
   modify(sample,i,j,check);
   if(!sample.skip)check.sample(at+j,sample.w,sample.c);
  }
 }
 return check;
}
test('Four transitions measured independently of the control acknowledgement',()=>{
 const c=simulate(),report=c.report();
 assert.equal(report.steps.length,4);
 for(const s of report.steps){
  assert.equal(s.ack,90);assert.equal(s.settled,1500);assert.equal(s.bias,0);
 }
 assert.equal(c.csv().split('\r\n').length,401);
 assert.equal(simulate(()=>{},1000).result(1).settled,2000);
});
test('False crossing, transient overshoot and persistent mismatch',()=>{
 const c=simulate((p,i,t)=>{
  if(i===1&&t===2500)p.w=114;
  if(i===2&&t>=1500&&t<16000)p.w=60;
 });
 assert.equal(c.result(1).settled,2750);
 assert.equal(c.result(1).over,14);
 assert.equal(c.result(2).settled,null);
 assert.equal(c.result(2).bias,-10);
});
test('Declines disrupted, missing or unstable evidence',()=>{
 assert.match(simulate((p,i,t)=>{if(i===1&&t===2000)p.c=0}).result(1).reason,/Cadence/);
 assert.match(simulate((p,i,t)=>{if(i===1&&t<2300)p.skip=true}).result(1).reason,/signal/);
 assert.match(simulate((p,i,t)=>{if(i===0)p.w=100}).result(1).reason,/unstable/);
 const m=simulate();m.steps[1].ack=null;assert.match(m.result(1).reason,/confirmation/);
 m.steps[2].epoch++;assert.match(m.result(2).reason,/Interrupted/);
});
test('Step validation honours user cap and small increments',()=>{
 for(const pair of [[70,100,95],[0,30,150],[50,95,180],[100,110,180],[125,155,200],[60,NaN,200]])
  assert.throws(()=>new Response(...pair));
});
