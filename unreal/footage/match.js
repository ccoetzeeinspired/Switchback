// Local alignment from a camera GPS file to an independent route. Chord projection
// keeps the spatial index continuous at the date line. Reject ambiguous matches.
const FilmMatch=(()=>{
 const R=6371000,rad=Math.PI/180
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
 function point(lat,lon){
  if(!(Math.abs(lat)<=90&&Math.abs(lon)<=180))throw Error('Invalid camera or route coordinates.')
  const z=lat*rad,l=lon*rad
  return [R*Math.cos(z)*Math.cos(l),R*Math.cos(z)*Math.sin(l),R*Math.sin(z)]
 }
 function index(route){
  const points=route.coords?.map(([a,b])=>point(a,b))
  if(!points||points.length<2)throw Error('Choose a route with GPS coordinates.')
  const bins=new Map(),step=route.len/(points.length-1)
  const cell=x=>Math.floor(x/64)
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],u=sub(b,a),len2=dot(u,u)
   // The client resamples at ~20 m intervals. Never connect remote GPS segments.
   if(len2<.01||len2>70**2)continue
   const key=a.map(cell).join('/')
   if(!bins.has(key))bins.set(key,[])
   bins.get(key).push({a,u,len2,d:(i-1)*step})
  }
  return (p,heading)=>{
   const [x,y,z]=p.map(cell),candidate=[]
   for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++)for(let k=z-1;k<=z+1;k++){
    const items=bins.get(i+'/'+j+'/'+k)
    if(!items||items.length>200)continue
    for(const {a,u,len2,d} of items){
     if(heading&&dot(u,heading)<.45*Math.sqrt(len2*dot(heading,heading)))continue
     const v=sub(p,a),t=Math.min(1,Math.max(0,dot(v,u)/len2))
     const miss=Math.sqrt(Math.max(0,dot(v,v)-2*t*dot(v,u)+t*t*len2))
     if(miss<=22)candidate.push({d:d+t*step,miss})
    }
   }
   candidate.sort((a,b)=>a.miss-b.miss)
   const best=candidate[0]
   if(!best||candidate.some(c=>Math.abs(c.d-best.d)>65&&c.miss<=best.miss+5))return null
   return best.d
  }
 }
 // Emit the previous point when a new endpoint would miss any earlier timestamp
 // by more than 350 ms. Keep individual spans under ~200 m on variable routes.
 function compress(points){
  const out=[points[0]]
  let low=0,high=Infinity
  for(let i=1;i<points.length;i++){
   const p=points[i]
   let d=p.d-out.at(-1).d,t=p.t-out.at(-1).t
   if(t/d<low||t/d>high||d>200&&i>1){
    out.push(points[i-1]);low=0;high=Infinity
    d=p.d-out.at(-1).d;t=p.t-out.at(-1).t
   }
   low=Math.max(low,(t-.35)/d);high=Math.min(high,(t+.35)/d)
  }
  out.push(points.at(-1))
  return out
 }
 function align(route,samples,duration,offset=0){
  if(!Number.isFinite(offset)||!Number.isFinite(duration)||duration<=0)throw Error('Check the video and clock offset.')
  if(samples.length<3||samples.length>80000)throw Error('Use 3–80,000 camera GPS points.')
  const locate=index(route),positions=samples.map(r=>point(r.lat,r.lon))
  const segments=[]
  let part=[],end=-Infinity
  function finish(){
   if(part.length>=3&&part.at(-1).d-part[0].d>=19.999){
    segments.push(compress(part))
    end=part.at(-1).d
   }
   part=[]
  }
  for(let i=0;i<samples.length;i++){
   const s=samples[i],t=s.at-samples[0].at+offset
   if(!Number.isFinite(t)||i&&s.at<=samples[i-1].at)throw Error('Use increasing timestamps on every camera track point.')
   if(t<0||t>duration){finish();continue}
   if(i&&s.segment!==samples[i-1].segment)finish()
   const p=positions[i]
   const neighbour=j=>samples[j]&&samples[j].segment===s.segment&&dist(positions[j],p)<=120&&Math.abs(samples[j].at-s.at)<=12?positions[j]:p
   const a=neighbour(i-1),b=neighbour(i+1)
   const d=locate(p,dist(a,b)>3?sub(b,a):null)
   if(d==null||d<end){finish();continue}
   const prev=part.at(-1)
   if(prev){
    const dt=t-prev.t,delta=d-prev.d
    if(dt>12||delta< -5||delta>120||delta>dt*36+5||dt>3&&delta<dt)finish()
    else if(delta<1)continue
   }
   if(d>=end)part.push({d,t})
  }
  finish()
  if(!segments.length)throw Error('No forward overlap found. Check direction, offset or use manual landmarks.')
  return ['distance_m,video_s,clip',...segments.flatMap((pts,i)=>pts.map(p=>[+p.d.toFixed(3),+p.t.toFixed(3),i+1].join(',')))].join('\n')
 }
 function gpx(text,route,duration,offset){
  if(text.length>8000000||/<!DOCTYPE/i.test(text))throw Error('Choose an ordinary GPX track under 8 MB.')
  const xml=new DOMParser().parseFromString(text,'application/xml')
  if(xml.querySelector('parsererror'))throw Error('Unable to read the GPX track.')
  const nodes=xml.getElementsByTagNameNS('*','trkpt')
  if(nodes.length>80000)throw Error('Use up to 80,000 GPS points.')
  const rows=Array.from(nodes,n=>({
   lat:parseFloat(n.getAttribute('lat')),lon:parseFloat(n.getAttribute('lon')),
   at:Date.parse(n.getElementsByTagNameNS('*','time')[0]?.textContent)/1000,segment:n.parentNode
  }))
  return align(route,rows,duration,offset)
 }
 return {align,gpx}
})()
if(typeof module!=='undefined')module.exports=FilmMatch
