'use strict'
const Lab = (() => {
 const Dynamics = typeof require==='function'?require('../precision/dynamics.js'):RideDynamics
 const Meter = typeof require==='function'?require('../precision/meter.js').RideMeter:RideMeter
 const Check = typeof require==='function'?require('../precision/response.js'):ResponseCheck
 const defaults={kg:75,bike:9,rot:1.25,cda:.31,wind:0,angle:0,draft:0,alt:0,temp:18,rh:55,
  surface:1,width:28,psi:75,loss:2.5,ring:'50/34',cass:'11–34',wheel:2105,rpm:88,
  cp:260,reserve:18,power:200,difficulty:70,seed:7,lag:250,tau:1.3,noise:2,drop:0,
  drift:0,ceiling:350,blackout:0,fly:4}
 const gears={'11–28':[11,12,13,14,15,17,19,21,23,25,28],
  '11–34':[11,12,13,14,15,17,19,21,24,27,30,34],
  '10–36':[10,11,12,13,15,17,19,21,24,28,32,36]}
 const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
 function density(z,t,h){
  const vap=611.2*Math.exp(17.67*t/(243.5+t))*h/100
  return (101325*(1-2.25577e-5*z)**5.25588-.378*vap)/(287.05*(273.15+t))
 }
 function tyres(o){
  const load=(o.kg+o.bike)/85, q=o.psi/75*(o.width/28)**1.5/load
  return .00402*load**.12*o.surface*(.8+.2/q+.35*Math.max(0,q-1)**2*o.surface)
 }
 function ladder(o){
  const cogs=gears[o.cass],rings=o.ring.split('/').map(Number)
  return rings.flatMap((front,i)=>cogs.map((rear,j)=>{
   const line=j/(cogs.length-1)-(rings.length===1?.5:i?.75:.25)
   return {front,rear,roll:o.wheel*.001*front/rear,eta:1-o.loss/100-.01*line**2-.003*(11/rear)**2}
  })).sort((a,b)=>a.roll-b.roll)
 }
 function select(list,v,rpm,prev){
  let best,score=Infinity
  for(const g of list){
   const cost=Math.abs(v*60/g.roll-rpm)+500*(1-g.eta)+(prev&&prev.front!==g.front?4:0)+(prev&&prev!==g?2:0)
   if(cost<score){score=cost;best=g}
  }
  return best
 }
 function balance(m,g,crr,rho,cda,wind,side,draft){
  const normal=m*9.80665/Math.hypot(1,g/100)
  const gravity=normal*g/100,rolling=normal*crr
  const calm=v=>.5*rho*cda*v*v
  const drag=(v,s=draft)=>{
   const u=v+wind,air=Math.hypot(u,side)
   return .5*rho*cda*air*u*(1-s*Math.max(0,u)/Math.max(.001,air))
  }
  return {mass:m,gravity,rolling,extraRolling:rolling-normal*.004,calm,drag,
   force:v=>gravity+rolling+drag(v)}
 }
 function energy(w,p,cp,cap,dt){
  return p>=cp?Math.max(0,w-(p-cp)*dt):cap-(cap-w)*Math.exp((p-cp)*dt/cap)
 }
 function speed(v,p,m,road,h){
  let mid=v
  for(let i=0;i<3;i++){
   const coast=v-road.force(mid)*h/(2*m)
   mid=(coast+Math.sqrt(coast*coast+2*p*h/m))*.5
  }
  return Math.max(0,Math.min(v+2.5*h,2*mid-v))
 }
 const presets={
  ridge:{name:'Rolling pass',len:8000,grade:d=>4*Math.sin(d/550)+2*Math.sin(d/240),bends:[[3050,28],[6050,36]]},
  flat:{name:'40 km time trial',len:40000},
  climb:{name:'8% ascent',len:3000,grade:()=>8},
  descent:{name:'−12% switchbacks',len:5000,grade:()=>-12,bends:[[1100,26],[2400,40],[4200,22]],coast:true},
  sprint:{name:'1,000 W sprint',duration:60,power:t=>t>=10&&t<25?1000:160},
  gale:{name:'30 km/h headwind',len:5000,wind:30},
  long:{name:'Six hours',duration:21600},
  coast:{name:'Coast from 40 km/h',duration:180,coast:true,start:40},
  erg:{name:'ERG steps',erg:true},fault:{name:'Signal interruptions',erg:true,blackout:4}
 }
 function ride(route,settings={},sample=1){
  const o={...defaults,...settings},list=ladder(o),ctrl=new Dynamics(true)
  const m=o.kg+o.bike,crr=tyres(o),a=o.angle*Math.PI/180,wind=(route.wind??o.wind)/3.6
  const cap=o.reserve*1000,rows=[]
  let t=0,d=0,v=(route.start??0)/3.6,z=0,gain=0,w=cap,j=0,gear,changes=0,brakes=0,next=0,idx=0
  const duration=route.duration??86400
  while(t<duration&&d<(route.len??Infinity)){
   const g=route.grade?.(d,t)??0,rho=density(clamp(o.alt+z,-500,8500),o.temp,o.rh)
   const road=balance(m,g,crr,rho,o.cda,wind*Math.cos(a),wind*Math.sin(a),o.draft/100)
   const h=Math.min(.25,duration-t)
   const pick=select(list,v,o.rpm,gear)
   if(gear&&pick!==gear)changes++
   gear=pick
   const cadence=v*60/gear.roll
   const demand=route.coast?0:route.power?.(t)??o.power
   const p=route.measured?demand:Math.min(demand,o.cp+w/h,Math.max(0,1-(cadence-125)/35)*1400,14*Math.max(5,cadence))
   const free=speed(v,p*gear.eta,m+o.rot,road,h)
   let end=free
   const bends=route.bends
   if(bends){
    while(idx<bends.length&&d>bends[idx][0]+10)idx++
    for(let i=idx;i<bends.length&&bends[i][0]-d<500;i++){
     const [at,r]=bends[i]
     end=Math.min(end,Math.max(v-3*h,Math.sqrt(3*r+5*Math.max(0,at-d-free*h))))
    }
   }
   const vg=clamp(Math.round(12+Math.log(gear.roll/5.5)/Math.log(1.065)),1,24)
   const load=Dynamics.load(road,g,o.difficulty,vg,cadence,v,o.draft/100)
   const command=ctrl.request(t*1000,h,vg,load)/100
   const braking=(free-end)*(m+o.rot)/h
   if(t>=next){
    const rpm=p?cadence:0
    rows.push({t,d,v:v*3.6,p,rpm,g,z:z+o.alt,w:w/1000,command,force:road.force(v),
     drag:road.drag(v),acc:(end-v)/h,torque:cadence&&p?p*30/(Math.PI*cadence):0,
     chain:rpm*gear.front*.0127/60,front:gear.front,rear:gear.rear,roll:gear.roll,
     eta:gear.eta*100,rho,braking,yaw:Math.atan2(wind*Math.sin(a),v+wind*Math.cos(a))*180/Math.PI,
     actual:route.actual?.(t)})
    next+=sample
   }
   const dist=(v+end)*h/2,frac=dist?Math.min(1,((route.len??Infinity)-d)/dist):1
   const dt=h*frac,dz=dist*frac*g/Math.hypot(100,g)
   d+=dist*frac;z+=dz;gain+=Math.max(0,dz);t+=dt;j+=p*dt;brakes+=braking*dist*frac
   w=energy(w,p,o.cp,cap,dt);v=end
   if(frac<1||route===presets.coast&&v===0||route.len&&v===0&&dist===0)break
  }
  return {rows,t,d,gain,avg:d/t*3.6,watts:j/t,kj:j/1000,kcal:j/4184/.23,changes,crr,
   reserve:w/1000,brakes:brakes/1000,control:ctrl.report(),complete:!route.len||d>=route.len-.001}
 }
 function trainer(route,settings={}){
  const o={...defaults,...settings},meter=new Meter(),check=new Check(70,100,150),rows=[]
  let seed=o.seed>>>0
  const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
  let traceIndex=0,commandIndex=-1
  let omega=o.rpm*Math.PI/30
  let target=null,ack=Infinity,load=70,applied=70,last=0,paused=false,received=70,j=0,integrated=0
  meter.resume(0,70,o.rpm,0)
  for(let ms=0;ms<100000;ms+=50){
   const t=ms/1000
   if(route.trace&&t>route.trace.at(-1).t)break
   while(route.trace?.[traceIndex+1]?.t<=t)traceIndex++
   while(route.commands?.[commandIndex+1]?.t<=t)commandIndex++
   const cmd=route.commands?(route.commands[commandIndex]?.target??null):route.trace?route.trace[traceIndex].target:check.levels[Math.floor(t/20)]
   if(cmd!==target&&!paused){target=cmd;check.request(ms,cmd);ack=ms+o.lag}
   if(ms>=ack){applied=target;check.confirm(ms,target);meter.command(ms,target);ack=Infinity}
   const reference=(o.rpm+2*Math.sin(t*.8))*Math.PI/30
   const rpm=omega*30/Math.PI
   const desired=Math.min(applied,o.ceiling*rpm/90)
   load+=(desired-load)*(1-Math.exp(-.05/o.tau))
   const brake=load/(o.rpm*Math.PI/30)
   const crank=Math.max(0,applied/reference+8*(reference-omega))
   const p=brake*omega
   omega=Math.max(0,omega+.05*(crank-brake)/o.fly)
   j+=p*.05
   const lost=t%30>=11&&t%30<11+(route.blackout??o.blackout)
   if(!paused&&ms-last>2500){paused=true;meter.pauses++;check.interrupt();target=null;ack=Infinity}
   let packet=null
   if(ms%250===0&&!lost&&rand()>=o.drop/100){
    received=packet=Math.max(0,Math.round(p*(1+o.drift*t/10000)+o.noise*(2*rand()-1)))
    if(paused){meter.resume(ms,received,rpm,ms);paused=false}
    meter.maxGap=Math.max(meter.maxGap,ms-last)
    last=ms;meter.push(ms,received,rpm);check.sample(ms,received,Math.round(rpm+rand()-.5))
   }
   if(!paused)meter.advance(ms+50,(dt,p)=>integrated+=dt*p)
   if(ms%250===0)rows.push({t,actual:route.trace&&t>=route.trace[traceIndex].t&&t-route.trace[traceIndex].t<1.5?route.trace[traceIndex].p:null,p:paused?null:received,truth:p,target:cmd,rpm,packet,torque:p*30/Math.PI/rpm,paused:+paused})
  }
  const seconds=Math.round((meter.seconds+meter.duration)*1000)/1000
  const elapsed=route.trace?Math.min(100,Math.floor(route.trace.at(-1).t*20+1)/20):100
  return {rows,t:elapsed,watts:j/elapsed,kj:j/1000,logged:integrated/1000,active:seconds,
   meter:meter.report(),response:check.report(),csv:check.csv()}
 }
 // Paceline without collision dynamics. Shelter decays with gap to the next wheel.
 function bunch(count=100,seconds=300){
  const types=[['Sprinter',85,310,27,98],['Climber',61,285,15,84],['Rouleur',77,325,21,92],['Diesel',74,300,16,79]]
  const riders=Array.from({length:count},(_,i)=>{
   const [type,m,cp,cap,rpm]=types[i%4]
   return {id:i,type,m:m+9,cp,cap:cap*1000,w:cap*1000,rpm,v:9,d:-i*2.2,work:0,shelter:0}
  })
  const list=ladder(defaults)
  for(let t=0;t<seconds;t+=.5){
   riders.sort((a,b)=>b.d-a.d)
   for(let i=count-1;i>=0;i--){
    const a=riders[i],gap=i?riders[i-1].d-a.d:Infinity
    const draft=.36*Math.exp(-Math.max(0,gap-2)/4)
    const road=balance(a.m,t>100&&t<180?4:0,.004,1.2,.31,0,2,draft)
    const gear=select(list,a.v,a.rpm,a.gear)
    const request=t>=seconds-15?a.cp+a.cap/30:a.cp*(i?clamp(.7+.08*(gap-2),.5,1.2):.97)
    const p=Math.min(a.cp+2*a.w,request)
    a.gear=gear;a.shelter+=draft*.5;a.work+=p*.5
    a.w=energy(a.w,p,a.cp,a.cap,.5)
    a.v=speed(a.v,p*gear.eta,a.m+1.25,road,.5)
    a.d+=a.v*.5
   }
  }
  return riders.sort((a,b)=>b.d-a.d)
 }
 return {bunch,defaults,gears,density,tyres,ladder,select,balance,energy,speed,presets,ride,trainer}
})()
if(typeof module!=='undefined')module.exports=Lab
