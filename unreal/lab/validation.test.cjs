const test=require('node:test'),assert=require('node:assert/strict')
const M=require('./model'),R=require('./replay'),V=require('./validation')
test('error statistics retain sign, reject missing pairs and use nearest-rank P95',()=>{
 const s=V.stats([null,-2,0,4].map(error=>({error})))
 assert.equal(s.n,3);assert.equal(s.bias,2/3);assert.equal(s.mae,2)
 assert.equal(s.rmse,Math.sqrt(20/3));assert.equal(s.p95,4)
 assert.deepEqual(V.stats([]),{n:0,total:0})
})
test('initial recorded speed and missing observations never count as predictions',()=>{
 const route=R.csv('seconds,power_w,grade_pct,speed_mps\n1,180,0,9\n3,180,0,8')
 const s=V.errors(M.ride(route),route)
 assert.equal(s.t,3);assert.equal(s.rows[0].error,null);assert.equal(s.rows[1].actual,null)
 assert.equal(V.stats(s.rows).n,1)
})
test('ERG requests lead measurements without backfilling the first sample',()=>{
 const head='elapsed_ms,ble_w,target_w,request_ms\n'
 const route=R.csv(head+'500,71,70,0\n1750,74,100,1000')
 const s=V.errors(M.trainer(route),route)
 assert.equal(s.rows[0].actual,null)
 assert.equal(s.rows[4].target,100)
 assert.equal(s.rows[4].actual,71)
 assert.equal(s.rows[7].actual,74)
 assert.throws(()=>R.csv(head+'500,70,70,501\n750,75,70,0'))
})
test('paused and held ERG readings are not fresh predictions',()=>{
 const s=V.errors({rows:[{actual:70,p:70,packet:null},{actual:70,p:0,packet:0}]},{erg:true})
 assert.equal(s.rows[0].error,null);assert.equal(s.rows[1].error,-70)
})
test('drag search recovers a planted value and keeps later speeds out of fitting',()=>{
 const r=V.example(),a=V.fit(r,M.defaults)
 assert.equal(a.best.cda,.37);assert.ok(a.improved)
 const changed={...r}
 const alt=M.ride(r).rows
 changed.actual=t=>t<a.cut?r.actual(t):alt[t].v
 const b=V.fit(changed,M.defaults)
 assert.deepEqual(b.best,a.best);assert.ok(!b.improved)
})
test('short and low-speed traces cannot produce a drag estimate',()=>{
 assert.ok(V.fit({...V.example(),duration:90},M.defaults).reason)
 assert.ok(V.fit({...V.example(),actual:()=>10},M.defaults).reason)
})
