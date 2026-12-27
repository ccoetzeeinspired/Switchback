const Replay=(()=>{
 function profile({len,heights},name='Cape Town Cycle Tour'){
  const dx=len/(heights.length-1)
  const height=d=>{
   const x=Math.max(0,Math.min(heights.length-1,d/dx)),i=Math.min(heights.length-2,Math.floor(x))
   return heights[i]+(x-i)*(heights[i+1]-heights[i])
  }
  return {name,len,alt:heights[0],grade:d=>{
   const l=Math.max(0,d-15),r=Math.min(len,d+15)
   return Math.max(-30,Math.min(30,100*(height(r)-height(l))/(r-l)))
  }}
 }
 function gpx(text){
  const doc=new DOMParser().parseFromString(text,'application/xml')
  if(doc.querySelector('parsererror')||doc.getElementsByTagNameNS('*','trkseg').length!==1)throw Error('Use a GPX with a single continuous track segment.')
  let last,len=0,heights=[],bends=[],heading
  for(const node of doc.getElementsByTagNameNS('*','trkpt')){
   const raw=[node.getAttribute('lat'),node.getAttribute('lon'),node.getElementsByTagNameNS('*','ele')[0]?.textContent]
   const [lat,lon,z]=raw.map(Number)
   if(raw.some(x=>!x?.trim()||!Number.isFinite(+x))||Math.abs(lat)>90||Math.abs(lon)>180||z>8500||z< -500)throw Error('Invalid coordinates or missing elevation.')
   if(!last){last={lat,lon,z};heights.push(z);continue}
   const dx=111195*(lon-last.lon)*Math.cos(lat*Math.PI/180),dy=111195*(lat-last.lat)
   const step=Math.hypot(dx,dy)
   if(step<2)continue
   if(step>2000||len+step>500000)throw Error('Track gap over 2 km or route over 500 km.')
   const angle=Math.atan2(dy,dx),delta=Math.acos(Math.cos(angle-(heading??angle)))
   if(delta>.25)bends.push([len,Math.max(8,step/delta)])
   heading=angle
   while(heights.length*10<=len+step)heights.push(last.z+(z-last.z)*(heights.length*10-len)/step)
   len+=step;last={lat,lon,z}
  }
  if(len<100)throw Error('Track must be at least 100 m.')
  return {...profile({len:10*(heights.length-1),heights},'Imported GPX'),bends}
 }
 function csv(text){
  const [head,...lines]=text.trim().split(/\r?\n/),keys=head.split(',')
  const erg=keys.includes('elapsed_ms')
  const fields=erg?['elapsed_ms','ble_w','target_w']:['seconds','power_w','grade_pct','speed_mps']
  if(!fields.every(x=>keys.includes(x)))throw Error('Use a Switchback response CSV or seconds,power_w,grade_pct,speed_mps.')
  const table=[],commands=[]
  const hasRequest=erg&&keys.includes('request_ms')
  for(const line of lines){
   const cells=line.split(','),nums=fields.map(k=>cells[keys.indexOf(k)]?.trim())
   const [raw,p,g,s]=nums.map(Number),t=raw/(erg?1000:1),prev=table.at(-1)
   if(nums.some(x=>!x||!Number.isFinite(+x))||p<0||p>3000||t<0||t>43200||
    (erg?g<0||g>500:Math.abs(g)>50||s<0||s>60)||prev&&(t<=prev.t||!erg&&t-prev.t>2.5))
    throw Error('Check timestamps, gaps and numeric fields. Maximum 12 hours.')
   if(erg){
    const rawRequest=cells[keys.indexOf('request_ms')]?.trim()
    const request=hasRequest?Number(rawRequest)/1000:t
    if(hasRequest&&(!rawRequest||!Number.isFinite(request)||request<0||request>t||request<commands.at(-1)?.t))
     throw Error('Invalid ERG request time.')
    if(!prev||prev.g!==g)commands.push({t:request,target:g})
   }
   table.push({t,p,g,s})
  }
  if(table.length<2||table[0].t>(erg?5:1))throw Error('Trace must start near zero and contain multiple samples.')
  if(erg)return {name:'Recorded ERG',erg:true,commands,trace:table.map(({t,p,g})=>({t,p,target:g}))}
  // Start the replay at the first observation. Never credit an earlier sample.
  const offset=table[0].t
  for(const row of table)row.t-=offset
  const at=t=>{
   let i=0,j=table.length
   while(i+1<j){const k=(i+j)>>1;if(table[k].t<=t)i=k;else j=k}
   return table[i]
  }
  return {name:'Recorded ride',measured:true,start:table[0].s*3.6,duration:table.at(-1).t+1,
   power:t=>at(t).p,grade:(_,t)=>at(t).g,actual:t=>t-at(t).t<1?at(t).s*3.6:null}
 }
 return {profile,gpx,csv}
})()
if(typeof module!=='undefined')module.exports=Replay
