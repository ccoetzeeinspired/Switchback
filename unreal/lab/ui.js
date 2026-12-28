'use strict'
const $=id=>document.getElementById(id)
const courses={...Lab.presets,example:Validation.example()},cape=localProfile&&Replay.profile(localProfile)
if(cape)courses.cape=cape
for(const [key,r]of Object.entries(courses))$('course').add(new Option(r.name,key))
const fields={
 'Rider':{power:['Crank power · W',50,1100],kg:['Body mass · kg',40,180],rpm:['Cadence · rpm',55,120],cp:['Critical power · W',100,500],reserve:['W′ capacity · kJ',5,40],cda:['CdA · m²',.15,.7,.01]},
 'Weather & shelter':{wind:['Wind · km/h',0,80],angle:['0° head / 180° tail',0,180],draft:['Shelter · %',0,60],alt:['Start altitude · m',-500,5000,.01],temp:['Temperature · °C',-20,50],rh:['Humidity · %',0,100]},
 'Bike & gearing':{ring:['Chainrings',['50/34','52/36','54/40','40']],cass:['Cassette',Object.keys(Lab.gears)],bike:['Bike mass · kg',5,35,.1],rot:['Rotating equiv. · kg',.2,4,.05],wheel:['Rollout · mm/rev',1800,2400],loss:['Base loss · %',0,10,.1],difficulty:['Grade scale · %',0,100]},
 'Tyres & road':{surface:['Surface factor',.7,3,.1],width:['Width · mm',23,60],psi:['Pressure · psi',25,120]},
 'Virtual trainer':{rpm:['Cadence · rpm',55,120],fly:['Inertia · kg m²',1,15,.5],lag:['Command delay · ms',0,3000,50],tau:['Response · s',.1,6,.1],ceiling:['Load at 90 rpm · W',50,500],noise:['Noise · ±W',0,20],drift:['End drift · %',-10,10,.1],drop:['Packet loss · %',0,80],blackout:['Outage · s / 30 s',0,15],seed:['Random seed',0,999999]}
}
let o,route,run,base,index=0,metric,units
const fmt=(n,d=1)=>Number.isFinite(n)?n.toFixed(d):'—'
const clock=t=>[Math.floor(t/3600),Math.floor(t/60)%60,Math.floor(t)%60].map(n=>String(n).padStart(2,'0')).join(':')
const cards=data=>data.map(([name,value])=>'<div><small>'+name+'</small><b>'+value+'</b></div>').join('')
function setup(){
 route=courses[$('course').value]
 o={...Lab.defaults,alt:route.alt??0}
 base=null;index=0;$('pin').textContent='Pin baseline'
 $('title').textContent=route.name
 $('note').textContent=route.synthetic?'Synthetic reference with known drag and speed noise. Try Test CdA below the graph.':route.trace?'Replaying recorded targets for up to 100 s.':route.erg?'Five 20 s blocks at 70 and 100 W. Sampled at 4 Hz.':route.measured?'Recorded power drives the model. Compare the dashed speed trace.':route.coast?'Freewheel with zero crank power.':route.power?'15 seconds at 1,000 W between easy efforts.':route.len?(route.len/1000).toFixed(2)+' km · Constant effort with automatic shifting.':'Six hours at a steady effort.'
 $('inputs').replaceChildren()
 $('pin').hidden=$('reset').hidden=!!route.field
 if(route.field)return reviewField()
 for(const [group,list]of Object.entries(fields)){
  if(!!route.erg!==(group==='Virtual trainer'))continue
  const el=document.createElement('details')
  el.open=!$('inputs').children.length
  el.innerHTML='<summary>'+group+'</summary>'
  for(const [key,[label,min,max,step=1]] of Object.entries(list)){
   if(key==='power'&&(route.power||route.coast)||route[key]!==undefined&&key!=='alt')continue
   const field=document.createElement('label');field.textContent=label
   const input=document.createElement(Array.isArray(min)?'select':'input')
   if(Array.isArray(min))for(const option of min)input.add(new Option(option,option))
   else Object.assign(input,{type:'number',min,max,step})
   input.value=o[key];input.id='f-'+key
   input.onchange=()=>{
    if(!input.value||!input.checkValidity()){input.value=o[key];return}
    o[key]=Array.isArray(min)?input.value:Number(input.value);calculate()
   }
   field.append(input);el.append(field)
  }
  $('inputs').append(el)
 }
 units=route.erg?{p:'Reported · W',target:'Target · W',truth:'Brake · W',torque:'Brake torque · Nm',rpm:'Cadence · rpm',paused:'Signal pause'}:
 {v:'Speed · km/h',p:'Crank · W',g:'Gradient · %',z:'Elevation · m',rpm:'Cadence · rpm',command:'Trainer grade · %',force:'Road force · N',drag:'Air drag · N',acc:'Acceleration · m/s²',torque:'Crank torque · Nm',chain:'Chain · m/s',roll:'Gear · m/rev',eta:'Efficiency · %',w:'W′ left · kJ',braking:'Brakes · N',rho:'Density · kg/m³',yaw:'Yaw · °'}
 if(route.measured||route.trace)units.error='Prediction error · '+(route.erg?'W':'km/h')
 $('metric').replaceChildren()
 for(const [key,name]of Object.entries(units))$('metric').add(new Option(name,key))
 metric=$('metric').value;calculate()
}
function reviewField(){
 const s=run=route,last=s.rows.at(-1)
 $('note').textContent='Recorded KICKR values on the active ride clock. Blank heart rate means no recent reading. Virtual speed comes from Switchback.'
 $('validation').hidden=true
 $('summary').innerHTML=cards([['Distance',fmt(last.d/1000,2)+' km'],['Active time',clock(s.t)],['Mean power',fmt(s.avg)+' W'],['Mean HR',fmt(s.hr,0)+' bpm']])
 $('details').innerHTML=cards([['HR coverage',fmt(s.coverage,0)+'%'],['Work',fmt(s.work)+' kJ'],['Ack P95',fmt(s.p95,0)+' ms'],['Power packets',s.packets],['Shifts',s.shifts]])
 units={p:'Power · W',hr:'Heart rate · bpm',rpm:'Cadence · rpm',v:'Virtual speed · km/h',g:'Road grade · %',gain:'Climbing · m',gear:'Gear',ble:'Power packets / bin',age:'Reading age · ms'}
 if(s.rows.some(r=>r.fps!=null)){units.fps='PC stream · fps';units.rtt='PC round trip · ms'}
 if(s.terrain)units.grade='Accepted grade · %'
 else units.erg='Accepted ERG · W'
 $('metric').replaceChildren()
 for(const [key,label]of Object.entries(units))$('metric').add(new Option(label,key))
 metric='p';index=s.marks[0]??0;$('time').max=s.rows.length-1
 $('audit').innerHTML='<h2>Ride notes</h2><p>'+(s.complete?'Route completed.':'Saved before the finish.')+(s.partial?' Some diagnostic events are unavailable.':'')+' '+s.marks.length+' marks · '+s.pauses.length+' pauses. Ack measures command confirmation. Load response can take longer.</p>'
 const v=s.review
 if(v){
  const info=[]
  if(s.goal)info.push('Pacing guide '+s.goal+' W · '+fmt(100*v.inBand,0)+'% of active time in range')
  if(v.paired)info.push('Late vs early heart rate '+(v.paired.delta>=0?'+':'')+fmt(v.paired.delta)+' bpm at similar power and cadence · '+v.paired.pairs+' matched minutes')
  if(s.braked!=null)info.push('Virtual braking '+fmt(s.braked)+' s · '+fmt(s.dissipated,2)+' kJ dissipated in the simulation')
  const part=v.terrain.map(o=>'<tr><td>'+o.label+'</td><td>'+clock(Math.round(o.t))+'</td><td>'+fmt(o.j/o.t,0)+' W</td><td>'+(o.turning?fmt(o.rev/o.turning,0)+' rpm':'—')+'</td></tr>').join('')
  $('audit').insertAdjacentHTML('beforeend','<h2>Effort by terrain</h2><table><tr><th>Road</th><th>Time</th><th>Power</th><th>Pedalling</th></tr>'+part+'</table>'+info.map(line=>'<p>'+line+'</p>').join(''))
 }
 const biggest=s.braking.slice().sort((a,b)=>(b.approach-b.limit)-(a.approach-a.limit)).slice(0,10).map(x=>x.at).sort((a,b)=>a-b)
 for(const [name,list] of [['Mark',s.marks],['Pause',s.pauses],['Bend',biggest]]){
  for(const i of list.slice(0,100)){
   const button=document.createElement('button')
   button.textContent=name+' '+clock(i)
   button.onclick=()=>{index=i;draw();$('chart').scrollIntoView({block:'center'})}
   $('inputs').append(button)
  }
 }
 draw()
}
function calculate(){
 run=route.erg?Lab.trainer(route,o):Lab.ride(route,o)
 const s=run
 $('summary').innerHTML=cards(route.erg?[['Samples',s.meter.packets],['Active time',fmt(s.active)+' s'],['Steady error',fmt(s.meter.mae)+' W'],['Pauses',s.meter.pauses]]:
 [['Distance',fmt(s.d/1000,2)+' km'],[s.complete?'Duration':'Incomplete',clock(s.t)],['Mean speed',fmt(s.avg)+' km/h'],['Climbing',fmt(s.gain,0)+' m']])
 const info=route.erg?[['Max gap',s.meter.maxGap+' ms'],['Brake work',fmt(s.kj,2)+' kJ'],['Logged',fmt(s.logged,2)+' kJ'],['Bias',fmt(s.meter.bias)+' W'],['Settled steps',s.response.steps.filter(x=>x.settled!=null).length+' / '+s.response.steps.length]]:
 [['Avg power',fmt(s.watts)+' W'],['Work',fmt(s.kj)+' kJ'],['Est. kcal',fmt(s.kcal,0)],['Shifts',s.changes],['Rolling Crr',fmt(s.crr,5)]]
 $('validation').hidden=!(route.trace||route.measured)
 if(route.trace||route.measured){
  Validation.errors(s,route)
  const summary=Validation.stats(s.rows)
  info[4]=['Replay MAE',fmt(summary.mae,2)+(route.erg?' W':' km/h')]
  validationPanel(summary)
 }
 $('details').innerHTML=cards(info);audit()
 $('time').max=s.rows.length-1
 index=Math.min(index||Math.floor(s.rows.length*.33),s.rows.length-1)
 draw()
}
function validationPanel(summary){
 const panel=$('validation'),unit=route.erg?'W':'km/h'
 const tableRow=(label,a)=>'<tr><td>'+label+'</td><td>'+a.n+' / '+a.total+'</td>'+
  ['bias','mae','rmse','p95'].map(k=>'<td>'+fmt(a[k],2)+'</td>').join('')+'</tr>'
 const bins=route.erg?[['Target > 80 W',r=>r.target>80],['Target ≤ 80 W',r=>r.target<=80]]:
  [['Climb',r=>r.g>2],['Level',r=>Math.abs(r.g)<=2],['Descent',r=>r.g< -2]]
 panel.innerHTML='<div class="bar"><h2>Prediction error · '+unit+'</h2>'+
  (route.measured?'<button id="fit">Test CdA →</button>':'')+'</div>'+
  '<p>Positive bias means the simulation reads high. MAE is mean absolute error. P95 covers 95% of absolute errors.</p>'+
  '<table><tr><th>Section</th><th>Matched</th><th>Bias</th><th>MAE</th><th>RMSE</th><th>P95</th></tr>'+
  tableRow('Whole trace',summary)+bins.map(([name,fn])=>tableRow(name,Validation.stats(run.rows.filter(fn)))).join('')+'</table>'+
  '<p>'+(route.erg?'Scoring uses fresh simulated packets and recorded values less than 1.5 seconds old.':
   'Starting speed excluded. Fit uses the first '+clock(Validation.split(route))+' and checks the remaining ride. Wind, braking and rolling losses can mimic drag.')+'</p><div id="fitResult"></div>'
 if(!route.measured)return
 $('fit').onclick=()=>{
  const f=Validation.fit(route,o),box=$('fitResult')
  if(f.reason){box.textContent=f.reason;return}
  box.innerHTML='<b>Candidate CdA '+fmt(f.best.cda,2)+' m² · '+(f.improved?'lower test error':'no clear improvement')+'</b>'+
   '<p>Fit MAE '+fmt(f.current.mae,2)+' → '+fmt(f.best.mae,2)+' km/h ('+f.best.n+' samples). Later MAE '+fmt(f.before.mae,2)+' → '+fmt(f.after.mae,2)+' km/h ('+f.after.n+' samples). '+
   (route.synthetic?'Synthetic data generated with CdA 0.37 m². ':'')+'This is a model comparison only.</p>'+
   (f.improved?'<button id="applyFit">Compare with current run</button>':'')
  if(f.improved)$('applyFit').onclick=()=>{
   base=run;$('pin').textContent='Clear baseline'
   o.cda=f.best.cda;$('f-cda').value=o.cda
   metric=$('metric').value='error';calculate()
   $('chart').scrollIntoView({block:'center'})
  }
 }
}
function audit(){
 const s=run
 let title,cols,rows,note
 if(route.erg){
  title='Step response'
  cols=['Target · W','Ack · ms','Settled · s','Overshoot · W','Bias · W']
  rows=s.response.steps.map(x=>[x.from+' → '+x.to,...(x.reason?[x.reason,'—','—','—']:[x.ack,x.settled==null?'Outside band':fmt(x.settled/1000,2),x.over,fmt(x.bias)])])
  note='Simulated signal. Settling requires three seconds inside the response band.'
 }else{
  title='Road load'
  cols=['Run','Time','Speed · km/h','Braking · kJ','Grade limited · s','W′ left · kJ']
  const line=(name,r)=>[name,clock(r.t),fmt(r.avg,2),fmt(r.brakes),fmt(r.control.clipped),fmt(r.reserve)]
  rows=[line('Current',s)]
  if(base)rows.push(line('Baseline',base))
  note=base?'Elapsed difference '+(s.t>=base.t?'+':'')+fmt(s.t-base.t)+' s · Mean speed difference '+fmt(s.avg-base.avg,2)+' km/h':
    'Pin a baseline, then change one parameter to compare runs. Grade limited counts time outside the trainer command range.'
 }
 $('audit').innerHTML='<h2>'+title+'</h2><table><tr>'+cols.map(c=>'<th>'+c+'</th>').join('')+'</tr>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</table><p>'+note+'</p>'
}
function draw(){
 const c=$('chart'),ctx=c.getContext('2d'),W=c.clientWidth,H=c.clientHeight,D=devicePixelRatio
 c.width=W*D;c.height=H*D;ctx.scale(D,D)
 const row=run.rows[index],end=Math.max(run.t,base?.t||0)
 $('time').value=index
 const series=[[run.rows,metric,'#ff985c']]
 if(route.field&&run.goal&&metric==='p')series.unshift([run.rows,'goal','#e8ed9c',true])
 if(base)series.unshift([base.rows,metric,'#76d5c6'])
 if(route.erg&&metric==='p')series.unshift([run.rows,'target','#e8ed9c',true])
 const actual=(route.trace&&metric==='p')||(route.measured&&metric==='v')
 if(actual)series.unshift([run.rows,'actual','#fff',true])
 $('legend').innerHTML=route.field?(run.goal&&metric==='p'?'Recorded  ·  ┄ Pacing guide':'Recorded'):'<span style="color:#ff985c">● Run</span>'+(base?'   <span style="color:#76d5c6">● Baseline</span>':'')+(route.erg&&metric==='p'?'   ┄ Target':'')+(actual?'   ┄ Recorded':'')
 let low=Infinity,high=-Infinity
 for(const [rs,k] of series)for(const r of rs)if(Number.isFinite(r[k])){low=Math.min(low,r[k]);high=Math.max(high,r[k])}
 if(!Number.isFinite(low)){low=-1;high=1}
 if(metric==='error'){high=Math.max(.1,Math.abs(low),Math.abs(high));low=-high}
 const pad=Math.max(.01,(high-low)*.1)
 low-=pad;high+=pad
 if(['v','p','w','rpm','braking'].includes(metric))low=Math.max(0,low)
 const x=t=>54+(W-78)*t/end,y=v=>20+(high-v)/(high-low)*(H-52)
 if(metric==='error'&&route.measured){
  const split=x(Validation.split(route))
  ctx.fillStyle='#76d5c616';ctx.fillRect(split,14,W-24-split,H-44)
  ctx.fillStyle='#b1ccc2';ctx.fillText('TEST',split+4,26)
 }
 ctx.font='12px Segoe UI';ctx.fillStyle='#b1ccc2'
 for(let i=0;i<=4;i++){
  const v=low+(high-low)*i/4
  ctx.strokeStyle='#28514b';ctx.beginPath();ctx.moveTo(54,y(v));ctx.lineTo(W-24,y(v));ctx.stroke()
  ctx.fillText(fmt(v,high-low<.2?3:high-low<10?1:0),0,y(v)+4)
  if(W>440||i%2===0)ctx.fillText(clock(end*i/4),x(end*i/4)-24,H-5)
 }
 for(const [rs,k,color,dash]of series){
  ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=dash?1.4:2.2;ctx.setLineDash(dash?[5,5]:[])
  let start=true
  for(const r of rs){
   if(!Number.isFinite(r[k])){start=true;continue}
   ctx[start?'moveTo':'lineTo'](x(r.t),y(r[k]));start=false
  }
  ctx.stroke()
 }
 ctx.setLineDash([]);ctx.fillStyle='#ffffff80';ctx.fillRect(x(row.t),14,1,H-44)
 if(Number.isFinite(row[metric])){ctx.fillStyle='white';ctx.beginPath();ctx.arc(x(row.t),y(row[metric]),4,0,Math.PI*2);ctx.fill()}
 const other=base?.rows[index]?.[metric]
 $('cursor').textContent=clock(row.t)+'  ·  '+fmt(row[metric],2)+(Number.isFinite(other)?'  /  '+fmt(other,2):'')
 $('readings').innerHTML=cards(route.field?[['Distance',fmt(row.d/1000,2)+' km'],['Heart rate',fmt(row.hr,0)+' bpm'],['Power',row.p+' W'],['Cadence',row.rpm+' rpm'],['Grade',fmt(row.g)+'%']]:route.erg?[['Target',row.target+' W'],['Reported',fmt(row.p,0)+' W'],['Brake',fmt(row.truth)+' W'],['Cadence',fmt(row.rpm)+' rpm'],['Signal',row.paused?'Paused':row.packet==null?'Held':'Live']]:
 [['Progress',fmt(row.d/1000,2)+' km'],['Gradient',fmt(row.g)+'%'],['Gear',row.front+' × '+row.rear],['Cadence',fmt(row.rpm,0)+' rpm'],['W′ left',fmt(row.w)+' kJ']])
}
$('course').onchange=$('reset').onclick=setup
$('pin').onclick=()=>{base=base?null:run;$('pin').textContent=base?'Clear baseline':'Pin baseline';audit();draw()}
$('metric').onchange=e=>{metric=e.target.value;draw()}
$('time').oninput=e=>{index=+e.target.value;draw()}
$('chart').onpointermove=e=>{
 const f=(e.offsetX-54)/(e.target.clientWidth-78)
 index=Math.max(0,Math.min(run.rows.length-1,Math.round(f*Math.max(run.t,base?.t||0)*(route.erg?4:1))));draw()
}
$('chart').onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){index=Math.min(run.rows.length-1,Math.max(0,index+(e.key==='ArrowLeft'?-1:1)));draw()}}
window.onresize=draw
$('upload').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 try{
  if(f.size>20e6)throw Error('Choose a file under 20 MB.')
  const text=await f.text()
  courses.custom=f.name.toLowerCase().endsWith('.json')?fieldRide(text):f.name.toLowerCase().endsWith('.gpx')?Replay.gpx(text):Replay.csv(text)
  $('course').querySelector('[value=custom]')?.remove()
  $('course').add(new Option(courses.custom.name,'custom',true,true));setup()
 }catch(err){alert(err.message)}
 e.target.value=''
}
$('export').onclick=()=>{
 const keys=Object.keys(run.rows[0])
 const csv=[keys.join(','),...run.rows.map(r=>keys.map(k=>r[k]??'').join(','))].join('\r\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='switchback-'+$('course').value+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
$('run').onclick=()=>{
 $('run').disabled=true;$('results').textContent='Running deterministic trials…'
 setTimeout(()=>{
  try{
   const tests=benchmark(Lab,cape)
   $('results').innerHTML=tests.map(a=>'<div class="'+(a.pass?'':'fail')+'"><span>'+(a.pass?'✓ ':'× ')+a.name+'</span><b>'+a.value+'</b></div>').join('')
  }finally{$('run').disabled=false}
 },30)
}
setup()
