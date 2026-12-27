const Validation=(()=>{
 const model=typeof require==='function'?require('./model'):Lab
 function errors(run,route){
  const field=route.erg?'p':'v'
  for(const r of run.rows){
   // Initial road speed is supplied by the recording. Exclude the seeded match.
   const usable=route.erg?r.packet!=null:r.t>0
   r.error=usable&&Number.isFinite(r.actual)&&Number.isFinite(r[field])?r[field]-r.actual:null
  }
  return run
 }
 function stats(rows){
  const values=rows.map(x=>x.error).filter(Number.isFinite)
  const n=values.length
  if(!n)return {n,total:rows.length}
  const abs=values.map(Math.abs).sort((a,b)=>a-b)
  const mean=f=>values.reduce((s,x)=>s+f(x),0)/n
  return {n,total:rows.length,mae:mean(Math.abs),bias:mean(x=>x),
   rmse:Math.sqrt(mean(x=>x*x)),p95:abs[Math.ceil(.95*n)-1]}
 }
 function split(route){return Math.min(600,Math.floor(route.duration*.6))}
 function fit(route,settings){
  if(!route.measured||route.duration<180)return {reason:'Use a road trace of at least three minutes.'}
  const cut=split(route),train={...route,duration:cut}
  const eligible=r=>r.t>=10&&r.actual>=20&&r.p>=60&&Math.abs(r.g)<=3
  // Only evaluate the opening segment. The final selection never sees the test data.
  function score(cda){
   const s=errors(model.ride(train,{...settings,cda}),train)
   return stats(s.rows.filter(eligible))
  }
  const current=score(settings.cda)
  if(current.n<60)return {reason:'Need 60 qualifying seconds in the opening segment at ≥20 km/h, ≥60 W and within ±3% grade.'}
  let best={cda:settings.cda,...current}
  for(let i=15;i<=70;i++){
   const cda=i/100,result=score(cda)
   if(result.mae<best.mae)best={cda,...result}
  }
  if(best.cda===.15||best.cda===.7)return {reason:'Best result lies at the search boundary. Check wind, power units and rider mass.'}
  const test=cda=>stats(errors(model.ride(route,{...settings,cda}),route).rows.filter(r=>r.t>=cut))
  const before=test(settings.cda),after=test(best.cda)
  if(before.n<60)return {reason:'Too few recorded samples after the split.'}
  return {cut,before,after,best,current,improved:after.mae<before.mae-.01}
 }
 function example(){
  const route={duration:480,start:29,measured:true,name:'Drag test · synthetic',
   grade:(_,t)=>1.8*Math.sin(t/52),power:t=>180+60*Math.floor(t/40)%130}
  const ref=model.ride(route,{cda:.37})
  route.actual=t=>ref.rows[Math.floor(t)].v+.15*Math.sin(t*.6)
  route.synthetic=true
  return route
 }
 return {errors,stats,split,fit,example}
})()
if(typeof module!=='undefined')module.exports=Validation
