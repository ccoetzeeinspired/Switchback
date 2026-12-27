const test=require('node:test'),assert=require('node:assert/strict')
const M=require('./model'),R=require('./replay'),r=M.presets
test('road and ERG regression programme',()=>{
 assert.deepEqual(require('./suite')(M,null).filter(x=>!x.pass),[])
})
test('density decreases with altitude, humidity and heat',()=>{
 const d=M.density(0,15,0)
 assert.ok(Math.abs(d-1.225)<.001)
 for(const args of [[1000,15,0],[0,15,100],[0,25,0]])assert.ok(M.density(...args)<d)
})
test('tailwind pushes, crosswind reduces shelter benefit',()=>{
 const f=(u,v)=>M.balance(85,0,.004,1.2,.3,u,v,.4)
 assert.ok(f(-12,0).drag(10)<0)
 assert.ok(f(0,12).drag(10)/f(0,12).drag(10,0)>.6)
})
test('kinetic energy on a lossless flat',()=>{
 const road=M.balance(80,0,0,0,0,0,0,0)
 let v=5
 for(let i=0;i<400;i++)v=M.speed(v,200,80,road,.25)
 assert.ok(Math.abs(40*(v*v-25)-20000)<1e-6)
})
test('crank work budget and recovery are bounded',()=>{
 assert.equal(M.energy(18000,1000,250,18000,24),0)
 const recovered=M.energy(0,50,250,18000,90)
 assert.ok(Math.abs(recovered-18000*(1-Math.exp(-1)))<1e-6)
 const s=M.ride({duration:60},{power:1000})
 assert.ok(s.kj<=18+60*.26+1e-6)
})
test('single ring rollout and mechanical ratios',()=>{
 const list=M.ladder({...M.defaults,ring:'40',cass:'10–36'})
 assert.equal(list.length,12);assert.equal(list.at(-1).roll,8.42)
 assert.ok(list.every((g,i)=>!i||g.roll>list[i-1].roll))
})
test('wind, tyre load, mass and inertia affect road speeds',()=>{
 const ride=o=>M.ride({duration:60},o).avg
 for(const opts of [{wind:15},{kg:100},{rot:3},{surface:2},{loss:7}])assert.ok(ride(opts)<ride({}))
 assert.ok(ride({draft:30})>ride({}))
})
test('grade scale changes trainer preview independently of speed',()=>{
 const a=M.ride(r.climb),b=M.ride(r.climb,{difficulty:0})
 assert.equal(a.t,b.t);assert.ok(a.rows[50].command>b.rows[50].command)
})
test('a delayed signal cannot produce an accepted response',()=>{
 const a=M.trainer(r.erg,{lag:3000})
 assert.ok(a.response.steps.every(x=>x.reason))
 assert.deepEqual(M.trainer(r.fault).rows,M.trainer(r.fault).rows)
 assert.ok(M.trainer(r.fault).meter.maxGap>=4000)
})
test('response trace round trip preserves watts and timestamps',()=>{
 const a=M.trainer(r.erg),b=R.csv(a.csv)
 assert.equal(b.trace.length,400)
 assert.equal(b.trace[80].target,100)
 assert.equal(M.trainer(b).rows[80].actual,a.rows[80].p)
})
test('road replay uses measured power, rejects holes and invalid watts',()=>{
 const header='seconds,power_w,grade_pct,speed_mps\n0,120,2,10\n'
 const s=M.ride(R.csv(header+'1,200,3,10'))
 assert.equal(s.watts,160);assert.equal(s.rows[1].g,3)
 for(const line of ['1,,0,10','4,150,0,10','1,Infinity,0,10','0,120,0,10'])assert.throws(()=>R.csv(header+line))
})
