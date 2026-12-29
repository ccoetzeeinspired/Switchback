'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {generate,inner,side,width,height,cols,slices}=require('./volume.cjs')
const {controls,dayArc}=require('./runtime.cjs')
const {read}=require('./stage.cjs')
let atlas
function build(){return atlas??=generate()}
// BGRA on disk. Address the exact texels either side of a tile boundary.
function address(x,y,z){
 return 18+4*((Math.floor(z/cols)*side+y)*width+z%cols*side+x)
}
test('atmospheric density is linear RGBA, has variation and fills the declared atlas',()=>{
 const {tga,mean,sd}=build()
 assert.equal(tga.length,18+2048*1024*4)
 assert.equal(tga.readUInt16LE(12),width)
 assert.equal(tga.readUInt16LE(14),height)
 assert.deepEqual([tga[2],tga[16],tga[17]],[2,32,40])
 assert.ok(mean>.48&&mean<.52&&sd>.13&&sd<.2)
 const src=read(path.join(__dirname,'air.hlsl'))
 assert.ok(src.includes('frac(q.xy)*'+inner+'.'))
 assert.ok(src.includes('float2('+width+'.,'+height+'.)'))
 assert.ok(src.includes('lerp(s.rb,s.ga,frac(z))'))
})
test('the density and erosion fields wrap at all 128 slice boundaries and all eight corner neighbours',()=>{
 const {tga}=build()
 const px=(x,y,z)=>tga.readUInt32LE(address(x,y,z))
 for(let z=0;z<slices;z++){
  for(let i=0;i<side;i++){
   assert.equal(px(0,i,z),px(inner,i,z))
   assert.equal(px(side-1,i,z),px(1,i,z))
   assert.equal(px(i,0,z),px(i,inner,z))
   assert.equal(px(i,side-1,z),px(i,1,z))
  }
  for(let y=1;y<=inner;y+=7)for(let x=1;x<=inner;x+=5){
   const a=address(x,y,z),b=address(x,y,(z+1)%slices)
   assert.equal(tga[a+1],tga[b+2])
   assert.equal(tga[a+3],tga[b])
  }
 }
})
test('long waves have the same phase in the moving mesh and the shading normals',()=>{
 const readFile=f=>read(path.join(__dirname,f+'.hlsl'))
 const parts=src=>[...src.matchAll(/float [ab]=dot\(\w+,float2\(([^,]+),([^)]+)\)\)-([\d.]+)\*Seconds;/g)].map(m=>m.slice(1).map(Number))
 const waves=parts(readFile('swell'))
 assert.equal(waves.length,2)
 assert.deepEqual(waves,parts(readFile('water')))
 for(const [x,y,w] of waves)assert.ok(Math.abs(w-Math.sqrt(9.81*Math.hypot(x,y)))<.002)
 for(const source of ['swell','water'])assert.ok(readFile(source).includes('smoothstep(.01,.31,Surface.y)'))
})
test('light overrides include zero and leave the preset and custom fallbacks intact',()=>{
 const str=controls('<label>Demo weather'+"\n$('pcSun').value=String(a.light)\ncaption:'South Africa · Golden hour'\n go.onclick=async()=>{\n     startRide()")
 const code=str.split('\n').slice(1,3).join('\n')
 const choose=(val,light)=>{
  const elements={pcSun:{},tmLight:{value:val}}
  require('node:vm').runInNewContext(code,{$:i=>elements[i],a:{light}})
  return elements.pcSun.value
 }
 for(const level of [0,1,2]){
  assert.equal(choose('',level),String(level))
  for(const override of ['0','1','2'])assert.equal(choose(override,level),override)
 }
})
test('day to dusk follows distance, stays continuous and clamps both ends',()=>{
 for(const len of [478,500,522]){
  assert.deepEqual([-1,0,len/2,len,len+1].map(d=>dayArc(d,len)),[0,0,1,2,2])
  for(let i=1;i<=len;i++){
   const delta=dayArc(i,len)-dayArc(i-1,len)
   assert.ok(delta>0&&delta<=3/len)
  }
 }
})
test('a desktop install preserves the 10.3 motion message and ride calculations',t=>{
 const {client,runtime}=require('./runtime.cjs'),old=require('../landscapes/runtime.cjs')
 if(!fs.existsSync(path.join(runtime,'motion.cjs'))||!fs.existsSync(path.join(old.runtime,'motion.cjs')))return t.skip('local build required')
 const same=(a,b,name)=>assert.ok(fs.readFileSync(path.join(a,name)).equals(fs.readFileSync(path.join(b,name))),name)
 same(runtime,old.runtime,'motion.cjs')
 for(const name of ['engine.js','pacing.js','race.js'])same(client,old.client,name)
})

test('the ray budget covers the entire visible volume even at high passes',()=>{
 const shader=read(path.join(__dirname,'sky.hlsl'))
 const limit=Number(/j<(\d+);/.exec(shader)[1])
 const steps=/logStep=Climate.z>.5\?([.\d]+):([.\d]+)/.exec(shader).slice(1).map(Number)
 for(const step of steps)for(const base of [260,480,1060,1150])for(const e of [.01,.028,.05,.12,.25,.58,1]){
  const start=base/e,end=Math.min(32000,(base+1080)/e)
  if(end<=start)continue
  let next=Math.exp(Math.floor(Math.log(start)/step)*step),length=0
  for(let j=0;j<limit&&next<end;++j){
   const left=Math.max(next,start)
   next*=Math.exp(step)
   const span=Math.min(next,end)-left
   assert.ok(span>0)
   length+=span
  }
  assert.ok(Math.abs(length-(end-start))<1e-6)
 }
})
