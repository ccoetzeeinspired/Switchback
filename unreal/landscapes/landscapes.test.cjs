const test=require('node:test'),assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs'),{spawnSync}=require('node:child_process')
const {project}=require('./stage.cjs'),{client,saved,runtime,exe,scenes}=require('./runtime.cjs')
const old=require('../roadside/runtime.cjs')
const compile=process.env.CXX||(process.platform==='win32'?'cl.exe':'c++')
const msvc=/cl(\.exe)?$/i.test(compile)
const pc=fs.existsSync(path.join(runtime,'motion.cjs'))
const data=(dir,file)=>fs.readFileSync(path.join(dir,file),'utf8')
test('Nonuniform height sampling, crown clearance and parallel streets',{
 skip:spawnSync(compile,msvc?['/?']:['--version'],{windowsHide:true}).error?'Set CXX to a C++17 compiler':false
},()=>{
 const args=msvc?['/nologo','/std:c++17','/Zs']:['-std=c++17','-fsyntax-only']
 const r=spawnSync(compile,[...args,'landscape_test.cpp'],{cwd:__dirname,encoding:'utf8',windowsHide:true})
 assert.equal(r.status,0,r.stdout+r.stderr)
})
test('Every extra demo uses an existing camera and a full half kilometre on the Cape route',()=>{
 assert.equal(new Set(scenes.map(a=>a.id)).size,3)
 for(const a of scenes){
  assert.ok(['eyes','chase','verge','bank'].includes(a.lens))
  assert.ok(a.start>=0&&a.start+.5<108.869)
  assert.ok(!['custom','peak','stelvio','city'].includes(a.id))
 }
})
test('Each mesh pair has a rooted trunk, colour cutout and conservative clearance envelope',{skip:!pc},()=>{
 const models=JSON.parse(data(project,'Canopy/models.json')),maps=JSON.parse(data(project,'Canopy/index.json'))
 assert.equal(models.length,12)
 const header=data(__dirname,'Landscape.h')
 const numbers=key=>header.split(key+'[]={')[1].split('}')[0].split(',').map(Number)
 const bases=numbers('Lowest'),radii=numbers('Radius')
 for(let i=0;i<models.length;i+=2){
  const a=models[i],b=models[i+1]
  assert.equal(a.mesh,'SM_Field'+(12+i))
  assert.equal(b.mesh,'SM_Field'+(13+i))
  assert.ok(a.base<=-1&&a.height>b.base)
  assert.ok(b.triangles+a.triangles<=6300)
  assert.ok(!maps[a.name].maps.Cut&&maps[b.name].maps.Cut)
  assert.ok(b.base>=bases[i/2]&&b.radius<=radii[i/2])
 }
})
test('Motion packets, pause behaviour and trainer control stay compatible with 10.2',{skip:!pc},()=>{
 const now=require(path.join(runtime,'motion.cjs')),then=require(path.join(old.runtime,'motion.cjs'))
 for(let cam=0;cam<=20;++cam){
  const state={seq:932,d:6342,v:7.1,rpm:94,cam,sun:1,weather:2}
  assert.deepEqual(now(state,3),then(state,3))
 }
 assert.equal(data(client,'link.js').replaceAll('LANDSCAPES  /  ','ROADSIDE  /  ').replaceAll('10.3 · Living Landscapes','10.2 · Roadside'),data(old.client,'link.js'))
 assert.ok(path.resolve(runtime,exe).startsWith(saved+path.sep))
 assert.equal(path.resolve(require(path.join(runtime,'track.cjs')).project,'Saved'),saved)
 for(const f of ['host.cjs','Launch.cmd','region.py','roads.py','download.py']){
  assert.doesNotMatch(data(runtime,f),/Roadside|roadside-client/)
 }
})
