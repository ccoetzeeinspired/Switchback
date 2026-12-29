'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {uniqueFrames}=require('./frames.cjs')
const first=Buffer.from('00000001093000000001419a2210df937e1a95dee75c758d2b','hex')
const picture=first.subarray(6)
const next=Buffer.from('00000001419bdc10cf79ba97972f132a6fd1ba73cb637f1163','hex')
test('a repeated H.264 picture with or without AUD keeps its original RTP time through rollover',()=>{
 for(const a of [first,picture])for(const b of [first,picture]){
  const input=[[4294967000,a.length],[4294967000,b.length],[1100,next.length],[2500,next.length]]
  const out=uniqueFrames(input,Buffer.concat([a,b,next,next]))
  assert.deepEqual(out.times,[input[0],input[2],input[3]])
  assert.deepEqual(out.data,Buffer.concat([a,next,next]))
 }
})
test('conflicting pictures and truncated or trailing bytes fail closed',()=>{
 assert.throws(()=>uniqueFrames([[1,first.length],[1,next.length]],Buffer.concat([first,next])),/Different video pictures/)
 assert.throws(()=>uniqueFrames([[1,first.length+1]],first),/Incomplete/)
 assert.throws(()=>uniqueFrames([[1,first.length-1]],first),/Unexpected/)
})
