function forces(r,g,track,d) {
    const model=r.forgeModel, spec=ForgeTunnel.spec(model);
    const field=!r.calmTest&&Breeze.get()&&track&&!track.blocks?Breeze.sample(track,d):null;
    const lateral=field?field.cross/3.6:0;
    const wind=(r.calmTest?0:field?field.head:r.headwind)/3.6;
    const mass=r.weight+r.bike+spec.mass,normal=mass*9.80665/Math.hypot(1,g/100);
    const extraRolling=normal*(spec.crr+(field?.crr||0));
    const resistance=normal*(.005+g/100)+extraRolling;
    const k=.6125*ForgeTunnel.area(r,model);
    const calm=v=>k*v*Math.abs(v);
    function drag(v,drafting=0){
      const air=v+wind;
      const f=Math.abs(lateral)>1e-8?Breeze.force(ForgeTunnel,r,model,air,lateral):calm(air);
      return f*(1-limit(drafting,0,.35));
    }
    return {mass,extraRolling,resistance,calm,drag};
  }
  function roadStep(v,p,g,dt,r,drafting,track,d) {
    const opts=r.roadAir,road=forces(r,g,track,d)
    const heights=track?.heights
    let z=0
    if(heights?.length>1&&track.len>0){
      const x=limit(d/track.len,0,1)*(heights.length-1)
      const i=Math.min(heights.length-2,Math.floor(x))
      z=heights[i]+(heights[i+1]-heights[i])*(x-i)
    }
    const rho=RoadPhysics.density(limit(Number.isFinite(z)?z:0,-500,8500),opts.temp,opts.rh)
    const load={force:u=>road.resistance+road.drag(u,drafting)*rho/1.225}
    const watts=(r.hubPower?1:.965)*Math.max(0,p)
    const n=Math.max(1,Math.ceil(dt/.05)),h=dt/n
    let distance=0
    for(let i=0;i<n;i++){
      const next=limit(RoadPhysics.speed(v,watts,road.mass+1.25,load,h,2),Math.max(0,v-4*h),32)
      distance+=(v+next)*.5*h
      v=next
    }
    return {v,distance,rho}
  }
  function dynamicSpeed(v,p,g,dt,r,drafting=0,track=null,d=0) {
    const road=forces(r,g,track,d),m=road.mass+1.25;
    const watts=(r.hubPower?1:.965)*Math.max(0,p);
    const steps=Math.max(1,Math.ceil(dt/.05)),h=dt/steps;
    for(let i=0;i<steps;i++){
      // Integrate wheel work over the step using midpoint velocity.
      // m * (next-v) * mid = h * (watts - resistance(mid) * mid).
      // The positive midpoint root remains stable through a standing start.
      let mid=v;
      for(let j=0;j<2;j++){
        const coast=v-(road.resistance+road.drag(mid,drafting))*h/(2*m);
        mid=(coast+Math.sqrt(coast*coast+2*watts*h/m))/2;
      }
      v=limit(v+limit(2*(mid-v),-4*h,2*h),0,32);
    }
    return v;
  }
