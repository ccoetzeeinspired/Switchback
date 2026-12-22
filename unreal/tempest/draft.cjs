// Embed the same wake model in the browser and the CommonJS race engine.
function windSlip(track,d,gap,lateral,speed){
  const base=physics.draft(gap);
  if(!base)return 0;
  const wind=physics.Breeze||(typeof Breeze!=='undefined'?Breeze:null);
  if(!track||track.blocks||!wind?.get())return slip(gap,lateral);
  const field=wind.sample(track,d);
  if(!Number.isFinite(field?.cross)||Math.abs(field.cross)<1e-8)return slip(gap,lateral);
  // Lateral separation is leader minus follower, positive to the right.
  // A breeze from the right transports shelter towards the left follower.
  // This bounded yaw approximation is for game balance, not measured CFD.
  const transverse=field.cross/3.6;
  const forward=Math.max(3,(Number.isFinite(speed)?speed:0)+(Number.isFinite(field.head)?field.head/3.6:0));
  const yaw=transverse/Math.hypot(forward,transverse);
  const offset=.62*gap*yaw;
  return slip(gap,lateral-offset)*(1-.35*yaw*yaw);
}
module.exports=function(source){
  const change=(old,next)=>{
    if(!source.includes(old))throw Error('Race wake integration changed at '+old);
    source=source.replace(old,()=>next);
  };
  change('function advance(s,dt,d){',windSlip.toString()+'\n  function advance(s,dt,d){');
  // Sample the follower's local road heading. Use the AI's speed as an
  // approximation for the player when it is following the player's wheel.
  change('slip(d-b.x,-1.58-b.lane)','windSlip(a,b.d,d-b.x,-1.58-b.lane,b.v)');
  change('slip(b.x-d,b.lane+1.58)','windSlip(a,d,b.x-d,b.lane+1.58,b.v)');
  change('slip(gap,p.lane-b.lane)','windSlip(a,b.d,gap,p.lane-b.lane,p.v)');
  change('visible, levels, roster };','visible, levels, roster, windSlip };');
  return source;
};
