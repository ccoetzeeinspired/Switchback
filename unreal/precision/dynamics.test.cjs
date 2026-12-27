const {test}=require('node:test'),assert=require('node:assert/strict');
const Dynamics=require('./dynamics');
const file=__dirname+'/../../out/precision-client/assets/engine.js';
const staged=require('node:fs').existsSync(file);
const engine=staged?require(file):null;
const rider={weight:75,bike:10,position:'Hoods',height:175,headwind:0,forgeModel:26,hubPower:true,dynamicRide:true};
function load(g=0,gear=12,rpm=85,wind=0,draft=0,speed=10){
 return Dynamics.load(engine.forces({...rider,headwind:wind},g,null,0),g,50,gear,rpm,speed,draft);
}
test('Shared forces distinguish wind, drafting, shelter and calm baseline',{skip:!staged},()=>{
 assert.equal(load(7).target,350);
 assert.equal(load(-3).target,-150);
 assert.equal(load().environment,0);
 assert.ok(load(0,12,85,12).target>0);
 assert.ok(load(0,12,85,-12).target<0);
 assert.equal(load(0,12,85,0,.25).target,-62);
 assert.equal(load(0,12,85,50).environment,150);
 const route={len:100,coords:[[0,0],[.001,0]]};
 engine.Breeze.set({speed:30,from:90});
 try{
  const f=engine.forces(rider,0,route,50);
  assert.ok(f.drag(10,0)>f.calm(10));
  assert.ok(Dynamics.load(f,0,50,12,80,10,0).air>0);
 }finally{engine.Breeze.set(null)}
});
test('24 gears stay ordered on climbs and descents; extreme combinations stay bounded',{skip:!staged},()=>{
 for(const g of [-20,-8,-1,0,1,6,20])for(const rpm of [0,45,80,115,200])for(const w of [-40,0,40]){
  let prev=-600;
  for(let gear=1;gear<=24;gear++){
   const f=load(g,gear,rpm,w);
   assert.ok(f.target>=prev&&f.target<=800&&Number.isInteger(f.target));
   prev=f.target;
  }
 }
 assert.ok(load(0,14,95).target>load(0,14,65).target);
 assert.throws(()=>load(NaN));
});
test('No sudden first command, command spacing, rate limits, resets and confirmation statistics',()=>{
 const d=new Dynamics(true);
 assert.equal(d.request(0,.1,12,{target:800}),60);
 assert.equal(d.request(50,0,13,{target:800}),60);
 assert.equal(d.request(250,.1,13,{target:800}),105);
 assert.equal(d.request(550,.1,13,{target:-600}),9);
 assert.equal(d.request(1650,.1,13,{target:-600}),-91);
 d.reset();assert.equal(d.request(9000,.1,1,{target:800}),60);
 for(let i=0;i<19;i++)d.accepted(52);
 d.accepted(200);d.accepted(undefined);
 assert.deepEqual(d.report(),{enabled:true,count:20,mean:59,p95:60,clipped:0,shifts:1});
});
test('Mechanical work balances kinetic energy, rolling losses, gravity and aero during acceleration',{skip:!staged},()=>{
 for(const g of [-4,0,5]){
  let v=7,work=0;
  for(let i=0;i<800;i++){
   const p=i<400?275:35;
   const next=engine.speed(v,p,g,.025,rider);
   const mid=(next+v)/2;
   const losses=(85*9.80665*(.005+g/100)/Math.hypot(1,g/100)+.6125*.34*mid**2)*mid;
   work+=(p-losses)*.025;
   v=next;
  }
  assert.ok(Math.abs(.5*86.25*(v*v-49)-work)<.02);
 }
});
test('Precision road integrates distance and speed across different frame rates',{skip:!staged},()=>{
 const track={len:2000,heights:[0,1000,2000]}
 const r={...rider,roadAir:{temp:18,rh:55}}
 const step=(v,p,g,dt,d)=>engine.roadStep(v,p,g,dt,r,0,track,d)
 // A 1 kW launch stays at the 2 m/s² acceleration limit for the first second.
 const a=step(0,1000,0,1,0)
 assert.ok(Math.abs(a.distance-1)<1e-8)
 assert.ok(step(8,200,0,1,500).rho<step(8,200,0,1,0).rho)
 assert.equal(step(0,0,8,1,0).distance,0)
 assert.ok(step(0,0,-8,1,0).distance>0)
 function simulate(dt){
  let v=7,d=0
  for(let i=0;i<Math.round(60/dt);i++){
   const next=step(v,i*dt<30?280:0,0,dt,d)
   v=next.v;d+=next.distance
  }
  return d
 }
 assert.ok(Math.abs(simulate(.1)-simulate(.01))<.1)
})
test('Coast-down, gradient equilibrium, stationarity and timestep convergence',{skip:!staged},()=>{
 for(const g of [0,3,7,12]){
  let v=0;
  for(let i=0;i<300;i++)v=engine.speed(v,200,g,1,rider);
  assert.ok(Math.abs((85*9.80665*(.005+g/100)/Math.hypot(1,g/100)+.6125*.34*v*v)*v-200)<.01);
 }
 const ride=dt=>{
  let v=10;
  for(let i=0;i<Math.round(20/dt);i++)v=engine.speed(v,0,0,dt,rider);
  return v;
 };
 assert.ok(ride(.1)<10&&ride(.1)>0);
 assert.ok(Math.abs(ride(.1)-ride(.01))<.0001);
 assert.equal(engine.speed(0,0,8,1,rider),0);
 assert.ok(engine.speed(0,0,-8,1,rider)>0);
});
