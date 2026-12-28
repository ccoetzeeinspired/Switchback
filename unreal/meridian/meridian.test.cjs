const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs')
const {createHash}=require('node:crypto'),{pathToFileURL}=require('node:url'),path=require('node:path')
const stops=require('./guide.js'),{extend}=require('./survey.cjs'),field=require('../lab/field.js')
const {runtime,saved}=require('./stage.cjs')
test('a route with no region still points to the highest sample',()=>{
 const v=stops({heights:[4,12,1]})
 assert.equal(v.points[0].t,.5)
 assert.equal(v.points.length,1)
})
test('a shore in an adjacent land cell yields a reachable route stop',()=>{
 const data=new Uint16Array(100).fill(1<<13)
 data.fill(4<<13,0,30)
 const a={heights:[0,1,2],coords:[[0,0],[0,1],[0,2]]}
 const v=stops(a,{cols:10,rows:10,width:500,height:500,project:([x,y])=>[y*150+50,181],data})
 assert.equal(v.strip.length,100)
 assert.ok(v.points.some(p=>p.name==='Water nearby'&&p.t>0&&p.t<1))
})
test('terrain buffers are paired with exactly their own relief and cover grid',()=>{
 const raw=Buffer.from('0100020003000400','hex'),head=Buffer.alloc(16)
 head.writeUInt32LE(2,0);head.writeUInt32LE(2,4)
 const expected=createHash('sha256').update(head.subarray(0,8)).update(raw).digest('hex').slice(0,32)
 const a=Buffer.concat([Buffer.alloc(36),head,raw]),pack=extend(()=>a)
 assert.equal(pack(null,{z:[0,1],survey:{}}).subarray(-32).toString(),expected)
 assert.equal(pack(null,{z:[0,1]}),a)
 a[a.length-1]++
 assert.notEqual(pack(null,{z:[0,1],survey:{}}).subarray(-32).toString(),expected)
})
test('a trace separates real watts, paired heart rate, a pacing guide and virtual braking',()=>{
 const doc={format:'switchback-trace-1',config:{mode:'Terrain'},seconds:900,
  rows:Array.from({length:900},(_,i)=>[i,i*7,180,88,7,i>280?4:-3,0,i<450?130:137,0,1]),
  events:[[1,3547,'brake',24,43,24]],summary:{coach:{watts:180},roadStats:{brakes:1200,brakeSeconds:1.6}}}
 const a=field(JSON.stringify(doc))
 assert.equal(a.avg,180);assert.equal(a.review.inBand,1)
 assert.equal(a.rows.at(-1).goal,180);assert.equal(a.review.paired.delta,7)
 assert.equal(a.braking[0].at,3);assert.equal(a.dissipated,1.2)
 assert.equal(a.review.terrain.length,2)
 doc.partial=true
 assert.equal(field(JSON.stringify(doc)).review.paired,null)
 delete doc.summary
 const legacy=field(JSON.stringify(doc))
 assert.equal(legacy.goal,null);assert.equal(legacy.braked,null)
})
const home=path.resolve(runtime,'../meridian-client/assets/index.html')
const hasPack=fs.existsSync(home)&&['stelvio','tourmalet'].every(id=>fs.existsSync(path.join(saved,'../'+id+'.json')))
test('phone layout, real regional profiles, layer keys, crop, reverse and scout controls',{skip:!hasPack},async()=>{
 const b=await require('playwright-core').chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({viewport:{width:360,height:800}}),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(pathToFileURL(home).href)
  await p.evaluate(()=>tab(0))
  const encode=extend(require(path.join(runtime,'survey.cjs'))),track=require(path.join(runtime,'track.cjs'))
  for(const slug of ['odAlps','load-stelvio','load-tourmalet']){
   const data=await p.evaluate(id=>{
    $('mLibrary').open=true;$(id).click()
    const survey=odysseyProfile(route,odRegions())
    const full=route.len,len=route.fineCoords.length
    $('meridian').open=true
    $('mJumps').firstElementChild.click()
    const start=scout.pos,w=document.documentElement.scrollWidth
    const fine=route.fineCoords,stride=(fine.length-1)/(route.coords.length-1)
    const coachPart=RouteCoach.section(route,5,12)
    scout.pos=full*.63;scoutDraw();$('fromHere').click()
    const fromOK=route.len<full*.4&&route.fineCoords.length===stride*(route.coords.length-1)+1&&
      Math.abs(route.fineCoords[0][0]-route.coords[0][0])<1e-6&&
      Math.abs(route.fineCoords[0][1]-route.coords[0][1])<1e-6
    whole()
    $('begin').value='0.1';$('end').value='2';cut()
    const ok=fromOK&&route.fineCoords.length===stride*(route.coords.length-1)+1
    const end=route.fineCoords.at(-1)
    reverseRoute()
    return {survey,start,full,w,len,ok,coachOK:coachPart.fineCoords.length===7*stride+1,
      reverseOK:route.fineCoords[0]===end}
   },slug)
   assert.ok(data.start>=0&&data.start<=data.full)
   assert.equal(data.w,360);assert.ok(data.ok&&data.reverseOK&&data.coachOK)
   assert.equal(data.survey.z.length,data.len)
   const buf=encode(track.encode,data.survey),key=buf.subarray(-32).toString('ascii')
   for(const ext of ['.rgb','.ways','.hgt','.blocks'])assert.ok(fs.statSync(path.join(saved,key+ext)).size>0)
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})
