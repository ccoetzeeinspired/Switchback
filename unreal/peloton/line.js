// Embedded into Race. The caller still owns steering rate and swept collision checks.
module.exports=function line(s,b,pack,d,target,physics,windSlip){
  const player=-1.58;
  // Stay on the same side of the protected rider corridor, including during
  // overtakes. This avoids crossing the rider even if the pack brakes.
  const left=b.lane<player;
  const lo=left?-3.45:player+.74,hi=left?player-.74:.25;
  const bound=x=>Math.max(lo,Math.min(hi,x));
  const normal=bound(target);
  const last=b.follow;
  b.echelon=false;
  b.follow=null;
  if(b.passUntil>s.clock||b.surgeUntil>s.clock||b.action==='Sprint'||
     b.action==='Attack'||b.action==='Chasing'||b.action==='Recover')return normal;
  const a=s.route;
  const wind=physics.Breeze||(typeof Breeze!=='undefined'?Breeze:null);
  const cross=a&&!a.blocks&&wind?.get()?wind.sample(a,b.d).cross:0;
  const across=Number.isFinite(cross)&&Math.abs(cross)>=3;
  const assigned=b.order?.wheel;
  if(!across&&assigned==null)return normal;
  // Do not request a lateral merge through a neighbour. The final collision
  // check in advance() also handles simultaneous movement of two riders.
  let min=lo,max=hi;
  for(const p of pack){
    if(p===b||p.finish!=null||Math.abs(p.x-b.x)>3.3+.1*Math.abs(p.v-b.v))continue;
    if(p.lane<b.lane)min=Math.max(min,p.lane+.74);
    else if(p.lane>b.lane)max=Math.min(max,p.lane-.74);
  }
  if(min>max)return bound(b.lane);
  const safe=x=>Math.max(min,Math.min(max,x));
  let best=.008,result=normal;
  for(const p of pack){
    const gap=p.x-b.x;
    if(p===b||p.finish!=null||gap<2.6||gap>12)continue;
    const ordered=assigned!=null&&p.id===assigned;
    if(!ordered&&!across)continue;
    const direction=across?Math.sign(cross):0;
    // Search for shelter using the exact same wake as the speed model.
    // Small persistence and steering costs discourage swapping wheels.
    for(const offset of across?[0,.18,.36,.6,.9,1.3,1.8,2.5,3.2]:[0]){
      const lane=safe(p.lane-direction*offset);
      const shelter=windSlip(a,b.d,gap,p.lane-lane,p.v);
      if(!(shelter>.004))continue;
      const score=shelter+(ordered?1:0)+(last===p.id ? .004 : 0)-.005*Math.abs(lane-b.lane);
      if(score<=best)continue;
      best=score;
      result=lane;
      b.follow=p.id;
      b.echelon=across&&(p.lane-lane)*direction>.12;
    }
  }
  return safe(result);
};
