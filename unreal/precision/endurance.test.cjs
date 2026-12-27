const {test}=require('node:test'),assert=require('node:assert/strict')
const vm=require('node:vm'),fs=require('node:fs')
const field=require('../lab/field')
test('six hours of diagnostics at 4 Hz with HR, confirmations, checkpoints and markers',async()=>{
 const chunks=[],rows=[]
 const env={elapsed:0,performance:{now:()=>env.elapsed*1000},records:rows,
  samples:async(op,key,x)=>{if(op==='put')chunks.push(x);else return rows},
  csvRows:()=>'',chunks}
 vm.runInNewContext(fs.readFileSync(__dirname+'/capture.js','utf8')+
  '\nthis.rec=new Capture(1,{mode:"Terrain"},0);traceStore=async()=>chunks',env)
 const c=env.rec
 for(let s=0;s<21600;s++){
  for(let i=0;i<4;i++){
   env.elapsed=s+i/4;c.event('ble',13,185,86,4)
  }
  c.event('stream',60,20);c.event('aux',0,132);c.event('send',2180,12,1.8,s*8);c.event('ack',2180,65)
  c.event('state',12,.12,1.20294567890123,null,58)
  if(s%300===0)c.event('mark',s*8,12)
  if(s%30===0)c.flush()
  rows.push([s,s*8,185,86,8,1.8,30,132,null,1,null,1.8])
 }
 c.flush()
 const doc=await env.traceExport({started:1,sec:21600,complete:false,precision:{trace:c.report()}})
 const result=field(doc)
 console.log('Six-hour export',doc.length,'bytes,',chunks.length,'chunks')
 assert.equal(result.partial,false);assert.equal(result.packets,86400)
 assert.equal(result.coverage,100);assert.equal(result.marks.length,72)
 assert.equal(result.work,3996);assert.ok(doc.length<19000000)
})
