const {test}=require('node:test')
const assert=require('node:assert/strict')
const physics=require('../precision/physics')
const create=require('./model')
const tunnel={
 valid:k=>Number.isInteger(k)&&k>=0&&k<=26,
 ids:k=>[k%3,Math.floor(k/3)%3,Math.floor(k/9)],
 spec:k=>({mass:[.24,-.29,0][Math.floor(k/3)%3]})
}
const options={temp:15,rh:0,surface:'sealed'}
const reference={forgeModel:26,hubPower:true}
function setup(wet=false){
 const wind={get:()=>({storm:wet}),sample:()=>({wet:+wet})}
 const engine={
  grade:(a,d)=>a.g?.(d)??0,
  forces:(_,g)=>({mass:85,resistance:85*9.80665*(.005+.0012*wet+g/100)/Math.hypot(1,g/100),
                  drag:(v,draft)=>.6125*.34*v*v*(1-draft)})
 }
 return create(engine,tunnel,wind,physics)
}
const track={len:1000,heights:[0,0]}
function turn(side=1){
 return {...track,coords:Array.from({length:51},(_,i)=>[Math.min(i,25)*20/111195,side*Math.max(i-25,0)*20/111195])}
}
test('straight, disconnected and coarse tracks cannot fabricate turns',()=>{
 const lab=setup()
 for(const coords of [undefined,[[0,0],[0,1],[1,1]],Array.from({length:51},(_,i)=>[0,i<25?i*20/111195:80]),
  Array.from({length:51},(_,i)=>[0,(180+179.997+i*20/111195)%360-180])]){
  const t=lab.model({...track,coords},options)
  assert.equal(t.turns.count,0)
  assert.equal(t.turns.at(250),null)
  assert.equal(lab.complete(t.forecast(reference,250)).brakes,0)
 }
})
test('90° bend has symmetric speed limits and reversed direction follows the track',()=>{
 const lab=setup(),a=turn(),b=turn(-1),rev={...a,coords:[...a.coords].reverse()}
 const p=lab.model(a,options).turns,q=lab.model(b,options).turns,u=lab.model(rev,options).turns
 assert.equal(p.count,1)
 assert.equal(p.at(400).side,'Right');assert.equal(q.at(400).side,'Left');assert.equal(u.at(400).side,'Left')
 assert.ok(Math.abs(p.at(400).limit-q.at(400).limit)<1e-7)
 assert.ok(Math.abs(p.at(500).target-Math.sqrt(3.2*20/(Math.PI/2)))<1e-5)
 assert.ok(p.at(420).limit>p.at(460).limit)
 assert.equal(p.at(511),null)
})
test('braking anticipates the apex, dissipates energy and releases after exit',()=>{
 const m=setup().model(turn(),options)
 let d=399,v=18,work=0,sawBrake=false,slowest=Infinity
 while(d<700){
  const n=m.step(v,340,.05,reference,0,d)
  assert.ok(n.v>=v-.2-1e-8&&n.v<=v+.1+1e-8)
  if(n.brakes>0){sawBrake||=d<470;work+=n.brakes}
  if(d>=490&&d<510)assert.ok(v<=m.turns.at(d).target+.01)
  slowest=Math.min(n.v,slowest)
  d+=n.distance;v=n.v
 }
 assert.ok(sawBrake&&work>5000&&v>slowest+4)
})
test('wet surface and gravel reduce speed, shelter improves speed, wheel inertia changes only by wheel',()=>{
 const model=setup(),dry=model.model(turn(),options),wet=setup(true).model(turn(),options)
 const rough=model.model(turn(),{...options,surface:'loose'})
 const estimate=m=>model.complete(m.forecast(reference,200))
 assert.ok(wet.turns.at(500).target<dry.turns.at(500).target)
 assert.ok(rough.turns.at(500).target<dry.turns.at(500).target)
 assert.ok(estimate(dry).seconds<estimate(wet).seconds)
 assert.ok(estimate(dry).seconds<estimate(rough).seconds)
 assert.ok(dry.step(10,200,1,reference,.3,100).v>dry.step(10,200,1,reference,0,100).v)
 assert.ok(model.rotatingMass(0)>model.rotatingMass(26))
 assert.ok(model.rotatingMass(4)<model.rotatingMass(26))
 assert.equal(model.rotatingMass(0),model.rotatingMass(20))
})
test('matched lossless power integrates work and distance across arbitrary substeps',()=>{
 const lab=create({grade:()=>0,forces:()=>({mass:85,resistance:0,drag:()=>0})},tunnel,{get:()=>null},physics)
 const m=lab.model(track,options)
 let v=8,d=0
 for(let i=0;i<400;i++){
  const x=m.step(v,220,.083,reference,0,d)
  d+=x.distance;v=x.v
 }
 assert.ok(Math.abs(.5*86.25*(v*v-64)-220*.083*400)<1e-6)
 assert.ok(Math.abs(d-(v**3-512)*86.25/(3*220))<.01)
})
test('ride solver agrees with steady preview including short gradients and mixed coasting',()=>{
 const lab=setup(),m=lab.model({...turn(),g:d=>12*Math.sin(d/45)},options)
 const a=lab.complete(m.forecast(reference,225))
 assert.equal(a.times.at(-1),a.seconds)
 for(let i=1;i<a.times.length;i++)assert.ok(a.times[i]>a.times[i-1])
 let d=0,t=0,v=0
 while(d<track.len&&t<2000){
  const x=m.step(v,225,.1,reference,0,d)
  d+=x.distance;t+=.1;v=x.v
 }
 assert.ok(Math.abs(t-a.seconds)<.25,String([t,a.seconds]))
 assert.equal(lab.complete(m.solve(reference,a.seconds+.001)).watts,225)
 assert.ok(m.step(9,0,1,reference,0,90).v<9)
 assert.ok(m.step(9,0,1,reference,0,210).v>9)
})
test('invalid requests fail without long iterations',()=>{
 const lab=setup(),m=lab.model(track,options)
 assert.throws(()=>lab.model({len:0},options))
 assert.throws(()=>lab.complete(m.forecast(reference,0)))
 assert.throws(()=>lab.complete(m.solve(reference,Infinity)))
 assert.equal(lab.complete(m.solve(reference,1)),null)
})
