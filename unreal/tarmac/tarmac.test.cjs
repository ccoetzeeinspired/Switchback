const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {read,project,out}=require('./stage.cjs')
const {runtime,client}=require('./runtime.cjs')
const {cuts,titles}=require('./movie.cjs')
const file=f=>read(path.join(__dirname,f))
const local=fs.existsSync(path.join(project,'ShadersAtlas/materials.py'))
const installed=fs.existsSync(path.join(runtime,'host.cjs'))

test('triangular tile origin weights sum to one on both sides of every diagonal',()=>{
 const blend=([x,y])=>{
  const a=Math.floor(x),b=Math.floor(y),p=x-a,q=y-b,k=+(p+q>=1)
  const t=[(1-p-q)**2,(p-k)**2,(q-k)**2],sum=t.reduce((u,v)=>u+v)
  assert.ok(sum>.3333333)
  return [[a+k,b+k],[a+1-k,b+k],[a+k,b+1-k]].reduce((o,p,i)=>({...o,[p]:t[i]/sum}),{})
 }
 for(const i of [-21,-12,0,1,2,103])for(const j of [-483,-1,0,32]){
  for(let m=0;m<=40;m++){
   const q=m/40
   for(const [x,y]of [[i+q,j+1-q],[i,j+q],[i+q,j]]){
    const prev=blend([x-1e-8,y-1e-8]),next=blend([x+1e-8,y+1e-8])
    assert.ok(Math.abs(Object.values(prev).reduce((v,w)=>v+w)-1)<1e-10)
    for(const v of [...Object.keys(prev),...Object.keys(next)])assert.ok(Math.abs((prev[v]||0)-(next[v]||0))<2e-7)
   }
  }
 }
 assert.match(file('surface.hlsl'),/weights\/=dot\(weights/)
})
test('overlapping generated chunks have identical coordinates, including behind the start',()=>{
 assert.match(file('Paving.inl'),/64\+\(I&1023\)/)
 const sampled=new Map()
 for(let start=0;start<109000;start+=128){
  for(let i=Math.max(-42,start-224);i<start+1120;i+=2){
   const x=64+(i&1023)
   assert.ok(x>=64&&x+2<=1088&&x%2===0)
   if(sampled.has(i))assert.equal(sampled.get(i),x)
   sampled.set(i,x)
   if(sampled.has(i-2))assert.ok(x===sampled.get(i-2)+2||x===64)
  }
 }
})
test('paint and tyres follow the crowned surface on both paths',{skip:!local},()=>{
 const src=f=>read(path.join(project,'Source/Pass',f))
 for(const pathName of ['Uplands.inl','Peninsula.inl']){
  assert.match(src(pathName),/#include "Paving.inl"/)
  assert.doesNotMatch(src(pathName),/Strip\(-3\.94,3\.94/)
 }
 assert.match(src('Road.cpp'),/\.015\*\(1\.65-FMath::Max\(\.18,FMath::Abs\(R\)\)\)/)
 assert.match(src('Riders.inl'),/Mesh\.Base=.*1\.65-FMath::Max/)
 const crown=x=>.015*(1.65-Math.max(.18,Math.abs(x)))
 for(const s of [-1,1]){
  assert.equal(crown(s*1.65),0)
  assert.ok(crown(s*3.94)>-.055)
  for(const [a,b]of [[-.063,.063],[s*3.53,s*3.66]]){
   for(let f=0;f<=1;f+=.01)assert.ok((1-f)*crown(a)+f*crown(b)+.009-crown(a*(1-f)+b*f)>.0089)
  }
 }
})
test('all nine input maps, explicit gradients, correct compression and IDs',()=>{
 const s=file('surface.hlsl'),p=file('textures.py')
 for(const type of ['Base','Relief','Finish'])for(const code of ['Pitch','Chip','Grit']){
  const key=code+type
  assert.ok(s.includes('Texture2DSampleGrad('+key+','+key+'Sampler,'))
 }
 assert.match(p,/False, u\.TextureCompressionSettings\.TC_NORMALMAP/)
 assert.match(p,/False, u\.TextureCompressionSettings\.TC_MASKS/)
 assert.match(s,/ddx\(rel.xy\)/)
 assert.doesNotMatch(s,/Seconds|Texture2DSample\(/)
})
test('local maps match advertised digests and dimensions used for the cook',{skip:!fs.existsSync(path.join(project,'Scans/maps.json'))},()=>{
 const scans=path.join(project,'Scans')
 const list=JSON.parse(read(path.join(scans,'maps.json')))
 assert.equal(Object.keys(list).length,9)
 for(const [key,item]of Object.entries(list)){
  const bytes=fs.readFileSync(path.join(scans,key+'.jpg'))
  assert.equal(bytes.length,item.size)
  assert.equal(crypto.createHash('md5').update(bytes).digest('hex'),item.md5)
  assert.match(item.url,/^https:\/\/dl\.polyhaven\.org\//)
  assert.equal(item.size_px,['ChipBase','PitchBase'].includes(key)?'4k':'2k')
 }
})
test('new camera preserves existing Android packet layout and rejects unknown ids',{skip:!installed},()=>{
 const before=require(path.join(out,'MeridianRuntime/motion.cjs')),after=require(path.join(runtime,'motion.cjs'))
 for(const cam of [...Array(18).keys(),19,255,-1,18.5,undefined]){
  const packet={cam,seq:7,d:108600.3,v:14,rpm:94}
  assert.deepEqual(after(packet,42),before(packet,42))
 }
 assert.equal(after({cam:18,seq:1,d:80,v:8},5).readUInt32LE(16),18)
 assert.equal(require(path.join(runtime,'track.cjs')).project,project)
 assert.match(read(path.join(client,'link.js')),/contact:18/)
 for(const f of ['engine.js','road.js','dynamics.js','coach.js','capture.js','response.js']){
  assert.ok(fs.readFileSync(path.join(client,f)).equals(fs.readFileSync(path.join(out,'meridian-client/assets',f))))
 }
})
test('comparison pairs are distinct from the new fork camera shots',()=>{
 assert.deepEqual(cuts.filter(c=>c[3]).map(c=>c[0]),['city','peak','stelvio','rain'])
 assert.equal(titles().match(/MERIDIAN   10.0/g).length,4)
 assert.equal(titles().match(/TARMAC   10.1/g).length,7)
})
