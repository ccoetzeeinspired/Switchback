'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict')
const C=require('./coach')
const now=Date.UTC(2026,11,28)
const sample=(power,other={})=>({mode:'KICKR',started:now-60000,sec:3600,avg:power,ftp:200,...other})

test('Uses only recent, sufficiently long trainer sessions with usable power',()=>{
 const ignore=[{mode:'Demo'},{imported:true},{sec:599},{ftp:0},{started:now+1},{started:now-43*86400000},
  {recoveredRows:true},{precision:{pauses:2}},{precision:{holds:37}},{precision:{response:{}}}]
 const rides=ignore.map(fields=>sample(300,fields))
 assert.equal(C.suggestion(rides,200,1200,now).count,0)
 assert.equal(C.suggestion(rides,200,1200,now).watts,120)
 rides.push(sample(100),sample(110),sample(130))
 const p=C.suggestion(rides,240,1200,now)
 assert.equal(p.count,3)
 assert.equal(p.watts,132)
 assert.equal(C.suggestion([sample(200),sample(250),sample(160)],200,1800,now).watts,130)
 assert.equal(C.suggestion([sample(15),sample(25),sample(40)],200,1800,now).watts,90)
 assert.throws(()=>C.suggestion([],NaN,1200,now))
})
test('FTP changes use historical percentage and median of eight newest rides',()=>{
 const rides=Array.from({length:10},(_,i)=>sample(i<4?100:60,{started:now-1000*i,ftp:i<4?200:100}))
 const p=C.suggestion(rides.reverse(),200,null,now)
 assert.equal(p.count,8)
 assert.equal(p.watts,110)
})
const track={name:'Route',len:4000,heights:[0,10,8,30,35],startKm:7,
 coords:[[0,0],[1,0],[2,0],[3,0],[4,0]],times:[0,40,70,200,300]}
const forecast={times:new Float64Array([0,100,180,360,450]),watts:120,len:4000,seconds:450}
test('Inverts nonuniform arrival times and integrates only uphill portions',()=>{
 const p=C.plan(track,forecast,270)
 assert.equal(p.distance,2500)
 assert.equal(p.up,21)
 assert.equal(p.whole,false)
 assert.deepEqual(p.section,{index:2,d:2000,t:180})
 assert.equal(p.milestones.at(-1).up,21)
 const full=C.plan(track,forecast,600)
 assert.equal(full.seconds,450)
 assert.equal(full.up,37)
 assert.equal(full.whole,true);assert.equal(full.section,null)
 assert.ok(full.hardest.up>20)
 for(let i=0;i<=450;i++)assert.ok(Math.abs(i-C.timeAt(forecast,C.distanceAt(forecast,i)))<1e-6)
 assert.equal(C.plan(track,forecast,10).section,null)
 assert.throws(()=>C.plan(track,null,10))
})
test('Route cuts preserve direction, offsets, GPS and timing arrays',()=>{
 const a=C.section(track,1,4)
 assert.equal(a.startKm,8);assert.equal(a.gain,27);assert.equal(a.len,3000)
 assert.deepEqual(a.coords,track.coords.slice(1))
 assert.deepEqual(a.times,track.times.slice(1))
 const r=C.section({...track,reverse:true},0,2)
 assert.equal(r.startKm,9)
 assert.equal(C.section(a,1,3).startKm,9)
 assert.throws(()=>C.section(track,0,1))
 assert.throws(()=>C.section(track,-1,3))
})
test('Continue from the last covered route station including section offsets, never demos',()=>{
 const rides=[{routeId:'a',mode:'KICKR',km:'1.03',started:22},{mode:'Demo',km:4,routeId:'a',started:100}]
 assert.deepEqual(C.continuation(rides,'a',track),{index:1,d:1000})
 rides.push({routeId:'other',mode:'KICKR',started:23,coach:{source:'a',offset:1000,metres:1300}})
 assert.deepEqual(C.continuation(rides,'a',track),{index:2,d:2000})
 rides.push({routeId:'a',mode:'KICKR',km:'4.00',started:24})
 assert.equal(C.continuation(rides,'a',track),null)
 assert.equal(C.continuation(rides,'b',track),null)
})
test('Different GPX geometry cannot resume an identically named flat profile',()=>{
 const a=C.identity(track,'flat')
 const b=C.identity({...track,coords:track.coords.map(([x,y])=>[x,y+.01])},'flat')
 assert.notEqual(a,b)
 const entry=sample(130,{coach:{source:a,metres:1300,offset:0}})
 assert.equal(C.continuation([entry],b,track),null)
 assert.equal(C.continuation([entry],a,track).d,1000)
 assert.equal(C.continuation([{...entry,imported:true}],a,track),null)
})
function data(seconds=900){
 return Array.from({length:seconds},(_,i)=>[i,i*7,150,85,7,1,0,i<seconds/2?120:127,null,1])
}
test('Matched HR comparisons require similar power, cadence, duration and reliable samples',()=>{
 const ride={sec:900},r=C.review(data(),ride)
 assert.equal(r.paired.delta,7);assert.equal(r.paired.pairs,5)
 assert.equal(r.coverage,1);assert.equal(r.inBand,null)
 for(const [idx,value] of [[2,200],[3,55],[7,0]]){
  const samples=data()
  for(let i=600;i<900;i++)samples[i][idx]=value
  assert.equal(C.review(samples,ride).paired,null)
 }
 assert.equal(C.review(data(600),{sec:600}).paired,null)
 assert.equal(C.review(data(),{...ride,precision:{pauses:1}}).paired,null)
 assert.equal(C.review(data(),{...ride,precision:{holds:15}}).paired,null)
 assert.equal(C.review(data(),{...ride,recoveredRows:true}).paired,null)
})
test('Terrain review classifies uphill and downhill edges, keeps coast time out of pedalling cadence',()=>{
 const a=data(4)
 a[0][5]=-2;a[1][5]=-4;a[1][3]=0;a[1][2]=0;a[2][5]=2
 const report=C.review(a,{sec:4})
 assert.deepEqual(report.terrain.map(s=>s.t),[2,1,1])
 const descent=report.terrain[0]
 assert.equal(descent.j/descent.t,75);assert.equal(descent.rev/descent.turning,85)
})
test('Preserves zeroes and fractional final seconds, shows missing heart data as missing',()=>{
 const a=data(3)
 a[0][2]=0;a[1][2]=180;a[2][9]=.5
 for(const row of a)row[7]=0
 const r=C.review(a,{sec:2.5,coach:{watts:150}})
 assert.equal(r.seconds,2.5);assert.equal(r.watts,102);assert.equal(r.opening,102)
 assert.equal(r.coverage,0);assert.equal(r.hr,null)
 assert.equal(r.inBand,.2);assert.equal(r.splits.length,1)
 assert.equal(C.review([],{sec:0}),null)
})
