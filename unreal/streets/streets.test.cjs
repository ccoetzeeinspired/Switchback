'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs'),os=require('node:os'),{spawnSync}=require('node:child_process')
const {client,saved,runtime,exe,scenes}=require('./runtime.cjs')
const old=require('../atmosphere/runtime.cjs')
const compile=process.env.CXX||(process.platform==='win32'?'cl.exe':'c++')
const msvc=/cl(\.exe)?$/i.test(compile)
const installed=fs.existsSync(path.join(runtime,'motion.cjs'))
const data=(dir,f)=>fs.readFileSync(path.join(dir,f),'utf8')
test('Distance-based gait, reversal continuity, smooth stops and full-route clearance margins',{
 skip:spawnSync(compile,msvc?['/?']:['--version'],{windowsHide:true}).error?'Set CXX to a C++17 compiler':false
},()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sb-street-'))
 const program=path.join(dir,msvc?'walk.exe':'walk')
 const source=path.join(__dirname,'street_test.cpp')
 const args=msvc?['/nologo','/std:c++17','/O2',source,'/Fewalk.exe']:['-std=c++17','-O2',source,'-o',program]
 const run=(cmd,argv)=>spawnSync(cmd,argv,{cwd:dir,encoding:'utf8',windowsHide:true})
 try{
  let result
  if(msvc&&!process.env.INCLUDE&&path.isAbsolute(compile)){
   const setup=path.join(path.dirname(compile),'../../../../../../Auxiliary/Build/vcvars64.bat')
   assert.ok(fs.existsSync(setup),'Run from the Visual Studio Developer shell')
   fs.copyFileSync(source,path.join(dir,'street_test.cpp'))
   fs.copyFileSync(path.join(__dirname,'StreetMath.h'),path.join(dir,'StreetMath.h'))
   result=run('cmd.exe',['/d','/c','call',setup,'&&','cl','/nologo','/std:c++17','/O2','street_test.cpp','/Fewalk.exe'])
  }else result=run(compile,args)
  assert.equal(result.status,0,result.stdout+result.stderr)
  const r=run(program,[])
  assert.equal(r.status,0,r.stdout+r.stderr)
  assert.match(r.stdout,/Verified gait/)
 }finally{
  for(const f of fs.readdirSync(dir))fs.unlinkSync(path.join(dir,f))
  fs.rmdirSync(dir)
 }
})
test('Street selection stays on the host and leaves the ride packet unchanged',{skip:!installed},()=>{
 assert.equal(data(runtime,'motion.cjs'),data(old.runtime,'motion.cjs'))
 assert.equal(data(runtime,'track.cjs').replaceAll('Streets','Atmosphere'),data(old.runtime,'track.cjs'))
 assert.equal(path.resolve(require(path.join(runtime,'track.cjs')).project,'Saved'),saved)
 assert.ok(path.resolve(runtime,exe).startsWith(saved+path.sep))
 assert.match(data(runtime,'Launch.cmd'),/"quiet".*--quiet/)
 assert.match(data(runtime,'host.cjs'),/--quiet.*-QuietStreets/)
 assert.match(data(client,'index.html'),/Living Streets/)
 assert.notEqual(path.resolve(saved),path.resolve(old.saved))
})
test('All street presets cover a full half kilometre and use real captured thumbnails',()=>{
 assert.equal(new Set(scenes.map(s=>s.id)).size,3)
 for(const a of scenes){
  assert.ok(a.start>=0&&a.start+.5<108.869)
  assert.ok(['eyes','chase'].includes(a.lens))
  assert.ok(a.light===0||a.light===1)
  const card='roadside-'+a.id+'.jpg'
  const bytes=fs.readFileSync(path.join(__dirname,'cards',card))
  assert.ok(bytes.length>8000&&bytes.readUInt16BE(0)===0xffd8)
  if(installed){
   assert.ok(data(client,'roadside.js').includes(JSON.stringify(a)))
   assert.ok(bytes.equals(fs.readFileSync(path.join(client,card))))
  }
 }
})
test('Only demo and presentation files change in the desktop client',{skip:!installed},()=>{
 for(const f of fs.readdirSync(old.client)){
  if(['link.js','index.html','release.js','roadside.js','tarmac.css'].includes(f)||/^roadside-[a-z]+\.jpg$/.test(f))continue
  assert.ok(fs.readFileSync(path.join(client,f)).equals(fs.readFileSync(path.join(old.client,f))),f)
 }
})
