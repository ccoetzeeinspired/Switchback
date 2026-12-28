const test=require('node:test'),assert=require('node:assert/strict')
const M=require('./match'),T=require('./timing')
const lat=46.55,angle=180/(Math.PI*6371000)
const point=(metres,side=0)=>[lat+angle*metres,10.4+side*angle/Math.cos(lat*Math.PI/180)]
const route={len:500,coords:Array.from({length:26},(_,i)=>point(i*20))}
const camera=(d,at,side=2,segment=1)=>{
 const [lat,lon]=point(d,side)
 return {lat,lon,at,segment}
}
function match(samples,off=0){
 const csv=M.align(route,samples,200,off)
 return T.parseCSV(csv,route.len,200)
}
test('camera GPX alignment follows variable speed and accounts for earlier video start',()=>{
 const rows=Array.from({length:31},(_,i)=>camera(100+Math.min(i,15)*5+Math.max(0,i-15)*9,500+i))
 const p=match(rows,3)
 assert.equal(p.clips,1)
 assert.equal(T.sample(p,50),null)
 assert.equal(T.sample(p,350),null)
 for(const row of rows){
  const d=(row.lat-lat)/angle
  const t=T.sample(p,Math.round(d)).t
  assert.ok(Math.abs(t-(row.at-500+3))<.36)
 }
})
test('stops, GPS outages, segment boundaries and detours create explicit cuts',()=>{
 const rows=[camera(0,0),camera(10,1),camera(20,2),camera(20,20),camera(30,21),camera(40,22),
  camera(50,23,200),camera(90,24),camera(100,25),camera(110,26),
  camera(140,27,0,2),camera(150,28,0,2),camera(160,29,0,2)]
 const p=match(rows)
 assert.equal(p.clips,4)
 assert.equal(T.sample(p,20).t,20)
 assert.equal(T.sample(p,70),null)
 assert.equal(T.sample(p,120),null)
})
test('camera starts later, timestamps before footage are excluded',()=>{
 const p=match(Array.from({length:10},(_,i)=>camera(i*10,i)), -2)
 assert.equal(T.sample(p,10),null)
 assert.equal(T.sample(p,20).t,0)
})
test('wrong direction, missing timestamps and ambiguous parallel roads never attach silently',()=>{
 const rows=Array.from({length:16},(_,i)=>camera(i*10,i))
 assert.throws(()=>match(rows.map((p,i)=>camera(190-i*10,p.at))))
 assert.throws(()=>match(rows.map((p,i)=>({...p,at:i===3?NaN:i}))))
 const loop={len:1040,coords:[...route.coords,...route.coords]}
 assert.throws(()=>M.align(loop,rows,30,0))
})
test('five hours of 1 Hz GPS covers a synthetic 108.87 km route without excessive anchors',()=>{
 const len=108868.56,lat=d=>-34+d*angle
 const road={len,coords:Array.from({length:5445},(_,i)=>[lat(len*i/5444),18.5])}
 const track=Array.from({length:18001},(_,i)=>({at:i,lat:lat(len*i/18000),lon:18.5}))
 const plan=T.parseCSV(M.align(road,track,18000),len,18000)
 assert.equal(plan.clips,1);assert.ok(plan.spans.length<600)
 assert.ok(Math.abs(T.coverage(plan).length-len)<.01)
 assert.ok(Math.abs(T.sample(plan,len/2).t-9000)<.01)
})
test('a route crossing the antimeridian remains continuous',()=>{
 const lon=d=>((180-100*angle+d*angle+180)%360)-180
 const road={len:200,coords:Array.from({length:11},(_,i)=>[0,lon(i*20)])}
 const track=road.coords.map(([lat,lon],i)=>({lat,lon,at:2*i}))
 const plan=T.parseCSV(M.align(road,track,20),200,20)
 assert.equal(T.sample(plan,100).t,10)
})
