const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {spawnSync}=require('node:child_process')
const {client,saved,runtime,exe}=require('./runtime.cjs')
const publish=require('./publish-track.cjs')
function temp(t){
 const p=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'roadside-check-'))
 t.after(()=>{fs.unlinkSync(path.join(p,'track.bin'));fs.rmdirSync(p)})
 return p
}
test('Busy route swaps retain the complete previous file until a successful rename',t=>{
 const p=temp(t)
 publish(p,Buffer.from('initial'))
 const delays=[]
 const io={...fs,renameSync(from,to){
  assert.equal(fs.readFileSync(to,'utf8'),'initial')
  assert.equal(fs.readFileSync(from,'utf8'),'next')
  if(delays.length<2)throw Object.assign(Error(),{code:'EBUSY'})
  fs.renameSync(from,to)
 }}
 publish(p,Buffer.from('next'),io,n=>delays.push(n))
 assert.deepEqual(delays,[5,10])
 assert.deepEqual(fs.readdirSync(p),['track.bin'])
 assert.equal(fs.readFileSync(path.join(p,'track.bin'),'utf8'),'next')
})
test('Persistent sharing failures are bounded, removed and preserve the last published bytes',t=>{
 const p=temp(t),delays=[]
 publish(p,Buffer.from('still good'))
 const io={...fs,renameSync(){throw Object.assign(Error('sharing'),{code:'EPERM'})}}
 assert.throws(()=>publish(p,Buffer.from('blocked'),io,n=>delays.push(n)),/sharing/)
 assert.deepEqual(delays,[5,10,20,40,80])
 assert.deepEqual(fs.readdirSync(p),['track.bin'])
 assert.equal(fs.readFileSync(path.join(p,'track.bin'),'utf8'),'still good')
})
const pc=fs.existsSync(path.join(runtime,'motion.cjs'))
const compiler=process.env.CXX || (process.platform==='win32'?'cl.exe':'c++')
const msvc=/cl(\.exe)?$/i.test(compiler)
test('Roadside habitat rules and mutually exclusive structures',{
 skip:spawnSync(compiler,msvc?['/?']:['--version'],{windowsHide:true}).error?'Set CXX to a C++17 compiler':false
},()=>{
 const args=msvc?['/nologo','/std:c++17','/Zs']:['-std=c++17','-fsyntax-only']
 const r=spawnSync(compiler,[...args,'habitat_test.cpp'],{cwd:__dirname,encoding:'utf8',windowsHide:true})
 assert.equal(r.status,0,r.stdout+r.stderr)
})
test('Roadside packets extend the camera range without changing the other bytes',{skip:!pc},()=>{
 const camera=require(path.join(runtime,'motion.cjs'))
 const tarmac=require(path.resolve(runtime,'../TarmacRuntime/motion.cjs'))
 const frame={d:80061,v:7,rpm:91,seq:1234,sun:1,weather:2}
 for(let i=0;i<19;i++)assert.deepEqual(camera({...frame,cam:i},4),tarmac({...frame,cam:i},4))
 for(const i of [19,20,-1,1.2,21,Infinity,NaN,undefined]){
  const p=camera({...frame,cam:i},4)
  assert.equal(p.readUInt32LE(16),i===19||i===20?i:0)
  p.writeUInt32LE(0,16)
  assert.deepEqual(p,tarmac(frame,4))
 }
})
test('Roadside host never writes into the previous edition',{skip:!pc},()=>{
 const track=require(path.join(runtime,'track.cjs'))
 assert.equal(path.resolve(track.project,'Saved'),saved)
 assert.ok(path.resolve(runtime,exe).startsWith(saved+path.sep))
 for(const name of ['roads.py','download.py','region.py','host.cjs','Launch.cmd']){
  assert.doesNotMatch(fs.readFileSync(path.join(runtime,name),'utf8'),/Tarmac|MeridianRuntime/)
 }
 const view=fs.readFileSync(path.join(client,'link.js'),'utf8')
 assert.match(view,/verge:19,bank:20/)
 assert.match(view,/!inRide&&!connected&&!window.Bike&&profile===route/)
 assert.match(view,/if\(interrupted\)pauseRide\("stream"\)/)
})
test('Roadside mesh inventory uses metre scale and bounded triangle counts',{skip:!pc},()=>{
 const models=JSON.parse(fs.readFileSync(path.resolve(saved,'../Field/models.json')))
 assert.equal(models.length,12)
 for(const [i,m] of models.entries()){
  assert.equal(m.mesh,'SM_Field'+String(i).padStart(2,'0'))
  assert.ok(m.triangles>0&&m.triangles<=2600)
 }
})
