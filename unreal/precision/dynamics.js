// Road forces in newtons. The flywheel's own calm-air load is left in place.
// Only the *difference* for wind, shelter and surface is translated to grade.
class RideDynamics {
 constructor(enabled=false){
  this.enabled=enabled;
  this.ackBins=new Uint32Array(501);
  this.count=0;
  this.sum=0;
  this.clipped=0;
  this.shifts=0;
  this.reset();
 }
 reset(){
  this.sent=null;this.at=-Infinity;this.lastGear=null;this.current=null;
 }
 accepted(ms){
  if(!Number.isFinite(ms)||ms<0||ms>5000)return;
  this.count++;this.sum+=ms;
  this.ackBins[Math.min(500,Math.ceil(ms/10))]++;
 }
 report(){
  let n=0,p95=null;
  for(let i=0;this.count&&i<this.ackBins.length;i++){
   n+=this.ackBins[i];
   if(n>=this.count*.95){p95=i*10;break}
  }
  return {enabled:this.enabled,count:this.count,mean:this.count?Math.round(this.sum/this.count):null,
   p95,clipped:+this.clipped.toFixed(1),shifts:this.shifts};
 }
 static load(road,grade,difficulty,gear,cadence,speed,drafting){
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const hill=grade*clamp(difficulty,0,100);
  const ratio=1.065**(clamp(gear,1,24)-12);
  // 5.5 m per turn at neutral. Approximate crank torque relative to gear 12.
  // At fixed cadence the rolling/climbing term scales with gear ratio and
  // the calm aerodynamic torque scales with its cube. Never reverse shifts.
  const rpm=clamp(cadence,0,115);
  const nominal=5.5*rpm/60;
  const scale=10000/(road.mass*9.80665);
  const aero=scale*road.calm(nominal);
  const shift=(ratio-1)*(50+Math.max(0,hill))+(ratio**3-1)*aero;
  // Soft compression keeps successive high gears distinct at normal cadence.
  const gearOffset=600*Math.tanh(shift/600);
  const air=road.drag(speed,drafting)-road.calm(speed);
  const surface=road.extraRolling;
  const environment=clamp(scale*(air+surface),-150,150);
  const raw=hill+gearOffset+environment;
  if(!Number.isFinite(raw))throw Error('Invalid road force');
  return {target:clamp(Math.round(raw),-600,800),limited:raw < -600 || raw > 800,
   ratio,hill,gearOffset,environment,air,surface};
 }
 request(now,dt,gear,force){
  if(this.lastGear!==null&&gear!==this.lastGear)this.shifts+=Math.abs(gear-this.lastGear);
  this.lastGear=gear;
  this.current=force;
  if(force.limited)this.clipped+=dt;
  // Always start near level. No catch-up jumps after a delayed frame.
  const age=now-this.at;
  if(this.sent!==null&&age<250)return this.sent;
  const up=Math.min(60,Math.floor(.18*age)),down=Math.min(100,Math.floor(.32*age));
  const prev=this.sent??0;
  const next=Math.max(prev-down,Math.min(prev+up,force.target));
  if(this.sent===null||Math.abs(next-prev)>=3||age>=1000){
   this.at=now;this.sent=next;
  }
  return this.sent;
 }
}
if(typeof module!=='undefined')module.exports=RideDynamics;
