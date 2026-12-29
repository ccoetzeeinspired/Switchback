'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs'),os=require('node:os'),{spawnSync}=require('node:child_process')
const {client,saved,runtime,exe,scenes}=require('./runtime.cjs')
const old=require('../streets/runtime.cjs')
const compile=process.env.CXX||(process.platform==='win32'?'cl.exe':'c++')
const msvc=/cl(\.exe)?$/i.test(compile)
const installed=fs.existsSync(path.join(runtime,'motion.cjs'))
const data=(dir,f)=>fs.readFileSync(path.join(dir,f),'utf8')
test('Geography, stable variation and roof selection',{
 skip:spawnSync(compile,msvc?['/?']:['--version'],{windowsHide:true}).error?'Set CXX to a C++17 compiler':false
},()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sb-place-'))
 const program=path.join(dir,msvc?'district.exe':'district')
 const source=path.join(__dirname,'district_test.cpp')
 const args=msvc?['/nologo','/std:c++17','/O2',source,'/Fedistrict.exe']:['-std=c++17','-O2',source,'-o',program]
 const run=(cmd,argv)=>spawnSync(cmd,argv,{cwd:dir,encoding:'utf8',windowsHide:true})
 try{
  let result
  if(msvc&&!process.env.INCLUDE&&path.isAbsolute(compile)){
   const setup=path.join(path.dirname(compile),'../../../../../../Auxiliary/Build/vcvars64.bat')
   assert.ok(fs.existsSync(setup),'Run from the Visual Studio Developer shell')
   fs.copyFileSync(source,path.join(dir,'district_test.cpp'))
   fs.copyFileSync(path.join(__dirname,'DistrictStyle.h'),path.join(dir,'DistrictStyle.h'))
   result=run('cmd.exe',['/d','/c','call',setup,'&&','cl','/nologo','/std:c++17','/O2','district_test.cpp','/Fedistrict.exe'])
  }else result=run(compile,args)
  assert.equal(result.status,0,result.stdout+result.stderr)
  const r=run(program,[])
  assert.equal(r.status,0,r.stdout+r.stderr)
  assert.match(r.stdout,/Verified districts/)
 }finally{
  for(const f of fs.readdirSync(dir))fs.unlinkSync(path.join(dir,f))
  fs.rmdirSync(dir)
 }
})
test('Existing phone packets, controls and map geometry remain unchanged',{skip:!installed},()=>{
 for(const f of ['motion.cjs','survey.cjs','layers.cjs']){
  assert.equal(data(runtime,f),data(old.runtime,f))
 }
 const host=data(runtime,'host.cjs')
 assert.ok(host.includes('-QuietStreets'))
 assert.ok(!host.includes('Streets/Saved'))
 assert.ok(fs.existsSync(path.resolve(runtime,exe)))
 const files=['peninsula.bin','streets.bin','cape.ways']
 for(const f of files)assert.deepEqual(fs.readFileSync(path.join(saved,f)),fs.readFileSync(path.join(old.saved,f)))
})
test('Three new places and the nine legacy demos can coexist',{skip:!installed},()=>{
 const ui=data(client,'roadside.js')
 assert.equal((ui.slice(ui.indexOf('const scenes=['),ui.indexOf('].filter(')).match(/(?:id:|"id":)/g)||[]).length,12)
 assert.equal(scenes.length,3)
 const ids=new Set()
 for(const s of [...scenes,...old.scenes]){
  assert.ok(ui.includes(JSON.stringify(s)))
  ids.add(s.id)
  assert.ok(s.start>0&&s.start+.5<108.87)
 }
 assert.equal(ids.size,6)
 assert.ok(data(client,'index.html').includes('Reality 10.6'))
})
test('Regional importer and metadata format',()=>{
 const run=spawnSync(process.platform==='win32'?'python':'python3',['-B',path.join(__dirname,'test_places.py')],{encoding:'utf8',windowsHide:true})
 assert.equal(run.status,0,run.stderr)
})
