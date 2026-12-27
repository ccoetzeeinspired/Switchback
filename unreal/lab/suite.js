function benchmark(M,cape,count=2000){
 const tests=[]
 const record=(name,pass,value)=>tests.push({name,pass:!!pass,value})
 const ref=M.balance(77.7,0,.004,1.22601,.3,0,0,0)
 const reference=ref.force(34.83/3.6)*34.83/3.6/.98
 record('Gribble · 34.83 km/h',Math.abs(reference-200)<.1,reference.toFixed(2)+' W')
 const r=M.presets
 for(const [key,min,max]of [['flat',34,35],['gale',18,19],['climb',9.8,10.1],['descent',66,69],['sprint',36,38],['coast',12,14],['long',34,35]]){
  const s=M.ride(r[key])
  record(r[key].name,s.complete&&s.avg>min&&s.avg<max&&
   (key!=='sprint'||s.rows[15].p===1000)&&(key!=='long'||Math.abs(s.kj-4320)<.05)&&
   (key!=='descent'||s.brakes>50&&s.watts===0)&&(key!=='coast'||s.t<150),s.avg.toFixed(2)+' km/h')
 }
 if(cape){
  const s=M.ride(cape,{alt:cape.alt})
  record('Cape Town · full course',s.complete&&s.d>108000&&s.d<110000&&s.gain>1050&&s.gain<1250&&s.t>10000&&s.t<16000,Math.round(s.gain)+' m ↑')
 }
 const pack=M.bunch()
 record('100 riders · 5 min',pack.length===100&&pack.every(a=>a.w>=0&&a.w<=a.cap&&a.d>2000)&&pack[0].d>pack.at(-1).d,
  Math.round(pack[0].d-pack.at(-1).d)+' m spread')
 const s=M.trainer(r.erg),f=M.trainer(r.fault)
 record('Clean ERG trace',s.response.steps.every(x=>x.settled>0&&x.settled<5000)&&s.meter.packets===400,s.meter.mae+' W MAE')
 record('Outage recovery',f.meter.pauses===3&&f.active<100&&f.rows.at(-1).p>0,f.active+' s active')
 let passed=0,pauses=0
 for(let i=1;i<=count;i++){
  const a=M.trainer(r.erg,{seed:i,tau:.3+i%35/10,fly:1+i%10,lag:i%25*50,drop:i%31,
   noise:i%10,drift:i%11-5,ceiling:80+i%50,blackout:i%7})
  if(a.active>0&&a.active<=100&&a.meter.packets<=400&&a.rows.every(p=>Number.isFinite(p.truth)&&p.truth>=0&&p.rpm>0&&(p.paused?p.p===null:p.p>=0))&&a.logged>0)passed++
  pauses+=a.meter.pauses
 }
 record('Seeded ERG runs',passed===count,passed+' / '+count+' · '+pauses+' pauses')
 return tests
}
if(typeof module!=='undefined')module.exports=benchmark
