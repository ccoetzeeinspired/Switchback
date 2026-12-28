'use strict'
// SI units throughout. All cornering, rolling and inertia coefficients are simulation assumptions.
function createRoadLab(engine,tunnel,weather,physics){
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
 const pavements={
  sealed:{name:'Asphalt',extra:0,grip:1},
  smooth:{name:'Smooth tarmac',extra:-.001,grip:1},
  coarse:{name:'Chip seal',extra:.0015,grip:.93},
  loose:{name:'Packed gravel',extra:.004,grip:.77}
 }
 function rotatingMass(build){
  // Compare the wheel alone against the reference bike. ~72% of the difference is at the rim.
  const wheel=tunnel.valid(build)?tunnel.ids(build)[1]:2
  return 1.25+.72*(tunnel.spec(20+3*wheel).mass-tunnel.spec(26).mass)
 }
 const rad=Math.PI/180
 function leg(p,q,step){
  if(!p||!q||!p.every(Number.isFinite)||!q.every(Number.isFinite))return null
  const lon=(q[1]-p[1]+540)%360-180
  const x=lon*Math.cos((q[0]+p[0])*.5*rad),y=q[0]-p[0]
  const len=Math.hypot(x,y)*111195
  // A teleport between GPX segments or a stationary GPS fix is not a hairpin.
  return len<step*.42||len>step*1.4?null:Math.atan2(x,y)
 }
 function bends(track,pavement,wind){
  const points=track.fineCoords??track.coords,n=(points?.length??1)-1,base=track.len/n
  const empty={count:0,usable:false,at:()=>null}
  if(n<2||!(base>0&&base<=40))return empty
  const stride=Math.max(1,Math.round(16/base))
  const step=stride*base,segments=Math.floor(n/stride)
  if(segments<2)return empty
  const nodes=[],decay=2*1.95*pavement.grip
  let previous=leg(points[0],points[stride],step),good=0
  for(let i=1;i<segments;i++){
   const heading=leg(points[i*stride],points[(i+1)*stride],step)
   if(previous!==null&&heading!==null){
    good++
    const turn=Math.atan2(Math.sin(heading-previous),Math.cos(heading-previous))
    const radius=step/Math.abs(turn)
    if(radius<375){
     const center=i*step
     const wet=wind?.storm?weather.sample(track,center,wind).wet:0
     const limit2=radius*3.2*pavement.grip*(1-.32*wet)
     if(limit2<32*32){
      nodes.push({center,limit2,radius,side:turn<0?'Left':'Right',
       begin:center-step/2,end:center+step/2})
     }
    }
   }
   previous=heading
  }
  // Backward sweep over v² = v_exit² + 2 a Δs. A tighter turn can govern an entire sequence.
  for(let i=nodes.length-1;i>=0;i--){
   const a=nodes[i],next=nodes[i+1]?.governing
   a.governing=next&&next.limit2+decay*(next.begin-a.begin)<a.limit2?next:a
  }
  function at(d){
   let lo=0,hi=nodes.length
   while(lo<hi){
    const mid=(lo+hi)>>1
    if(nodes[mid].end<d)lo=mid+1
    else hi=mid
   }
   const a=nodes[lo]
   if(!a)return null
   let b=a.governing
   if(a===b&&d>a.begin){
    const next=nodes[lo+1]?.governing
    if(next&&next.limit2+decay*(next.begin-d)<a.limit2)b=next
   }
   const metres=Math.max(0,b.begin-d)
   return {center:b.center,side:b.side,metres,target:Math.sqrt(b.limit2),limit:Math.sqrt(b.limit2+decay*metres)}
  }
  return {at,usable:good>0,count:nodes.length}
 }
 function elevation(track,d){
  const h=track.heights,n=h.length-1,x=clamp(d/track.len,0,1)*n
  const i=Math.min(n-1,Math.floor(x))
  return clamp(h[i]+(h[i+1]-h[i])*(x-i),-500,8500)
 }
 function model(track,options){
  if(!(track.len>0&&track.heights?.length>=2))throw Error('Choose a route with a distance and profile.')
  const pavement=pavements[options.surface]??pavements.sealed
  const turns=bends(track,pavement,weather.get())
  function step(v,p,dt,r,drafting,d,preview=false){
   const wheel=rotatingMass(r.forgeModel)
   const watts=(r.hubPower?1:.965)*Math.max(0,p)
   const loops=Math.max(1,Math.ceil(dt/(preview ? .125 : .05))),h=dt/loops
   let metres=0,rho=0,brakes=0,brakeSeconds=0,brakeTurn=null
   for(let i=0;i<loops;i++){
    const mid=clamp(d+metres+v*h/2,0,track.len)
    const g=engine.grade(track,mid)
    const road=engine.forces(r,g,track,mid),mass=road.mass+wheel
    rho=physics.density(elevation(track,mid),options.temp,options.rh)
    const rolling=pavement.extra*road.mass*9.80665/Math.hypot(1,g/100)
    const force=u=>road.resistance+rolling+road.drag(u,drafting)*rho/1.225
    const free=clamp(physics.speed(v,watts,mass,{force},h,2),Math.max(0,v-4*h),32)
    const turn=turns.at(d+metres+(v+free)*h*.5)
    const next=turn?Math.min(free,Math.max(v-4*h,turn.limit)):free
    if(next<free){
     brakeTurn=turn
     brakes+=mass*.5*(free*free-next*next)
     brakeSeconds+=h
    }
    metres+=(v+next)*h*.5
    v=next
   }
   return {v,distance:metres,rho,brakes,brakeSeconds,brakeTurn,turn:turns.at(d+metres)}
  }
  // The same forces and corner profile as live riding, sampled at 125 ms for forecasting.
  // Yield periodically so long courses and inverse power searches can be cancelled on mobile.
  function* forecast(r,watts){
   if(typeof watts!=='function'&&!(watts>=30&&watts<=650))throw Error('Choose 30–650 W.')
   const steps=Math.min(12000,Math.max(1,Math.ceil(track.len/15))),times=new Float64Array(steps+1)
   let d=0,t=0,v=0,j=1,brakes=0,brakeSeconds=0,work=0
   const turnsByDistance=new Map()
   for(let i=0;j<=steps&&t<72*3600;i++){
    if(i&&i%2000===0)yield
    const p=typeof watts==='function'?watts(engine.grade(track,d)):watts
    const h=.5,next=step(v,p,h,r,0,d,true),dx=next.distance
    if(!(dx>0))return null
    while(j<=steps&&track.len*j/steps<=d+dx){
     times[j]=t+h*(track.len*j/steps-d)/dx;j++
    }
    const f=Math.min(1,(track.len-d)/dx)
    work+=p*h*f;brakes+=next.brakes*f;brakeSeconds+=next.brakeSeconds*f
    if(next.brakeTurn){
     const {center,side,target}=next.brakeTurn
     let zone=turnsByDistance.get(center)
     if(!zone){zone={center,side,target,from:d,joules:0};turnsByDistance.set(center,zone)}
     zone.joules+=next.brakes*f
    }
    t+=h;d+=dx;v=next.v
   }
   if(j<=steps)return null
   // Adjacent same-direction samples in a sweeping bend should produce one preview.
   const arcs=[]
   for(const point of [...turnsByDistance.values()].sort((a,b)=>a.center-b.center)){
    const last=arcs.at(-1)
    if(!last||point.side!==last.side||point.center-last.end>45){
     arcs.push({...point,end:point.center});continue
    }
    last.joules+=point.joules;last.end=point.center
    if(point.target<last.target){last.target=point.target;last.center=point.center}
   }
   return {seconds:times[steps],watts:typeof watts==='number'?watts:work/times[steps],len:track.len,times,
    brakes,brakeSeconds,routePhysics:true,usable:turns.usable,surface:pavement.name,
    highlights:arcs.filter(zone=>zone.joules>100).sort((a,b)=>b.joules-a.joules)
      .slice(0,6).sort((a,b)=>a.center-b.center)}
  }
  function* solve(r,seconds){
   if(!(seconds>=1&&seconds<=72*3600))throw Error('Choose a goal under 72 hours.')
   let lo=30,hi=650,answer=null
   while(lo<=hi){
    const w=Math.floor((lo+hi)/2)
    const p=yield* forecast(r,w)
    if(!p||p.seconds>seconds)lo=w+1
    else{answer=p;hi=w-1}
   }
   return answer
  }
  return {step,forecast,solve,turns,pavement}
 }
 function complete(iterator){
  let state
  do{state=iterator.next()}while(!state.done)
  return state.value
 }
 return {model,complete,pavements,rotatingMass}
}
if(typeof module!=='undefined')module.exports=createRoadLab
