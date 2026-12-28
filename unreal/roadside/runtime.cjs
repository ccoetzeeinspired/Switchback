// Derive the PC host from the tested Tarmac installation and keep its wire
// protocol. Mutable profiles, logs and survey downloads belong to this build.
const fs=require('node:fs'),path=require('node:path')
const {base,out,project,read,save,edit}=require('./stage.cjs')
const saved=path.join(project,'Saved'),runtime=path.join(out,'RoadsideRuntime')
const client=path.join(out,'roadside-client/assets')
const exe='../Roadside/Saved/Reality/Windows/Pass/Binaries/Win64/Pass.exe'
const old=require('../tarmac/runtime.cjs')
const lenses='<option value="verge">Left verge</option><option value="bank">Right verge</option>'
const contact='<option value="contact">Fork camera</option>'
function install(){
 fs.mkdirSync(saved,{recursive:true})
 const source=path.join(base,'Saved')
 for(const f of fs.readdirSync(source)){
  const fixed=/^(athlete|peninsula|palm|pine|streets)\.bin$|^earth\.rgb$|^cape\.ways$/.test(f)
  if(!fixed&&!/^[a-f0-9]{32}\.(hgt|blocks|rgb|ways)$/.test(f))continue
  const from=path.join(source,f),to=path.join(saved,f)
  if(fs.existsSync(to))continue
  if(fixed){
   try{fs.linkSync(from,to);continue}catch{}
  }
  fs.copyFileSync(from,to,fs.constants.COPYFILE_EXCL)
 }
 for(const f of ['host.cjs','track.cjs','motion.cjs','region.py','layers.cjs','builder.cjs','survey.cjs','Launch.cmd','download.py','roads.py']){
  let s=read(path.join(old.runtime,f)).replaceAll('Tarmac','Roadside').replaceAll('tarmac-client','roadside-client')
  if(f==='track.cjs')s=edit(s,"fs.writeFileSync(path.join(saved,'track.bin'),b)","require('./publish-track.cjs')(saved,b)")
  if(f==='host.cjs')s=edit(s,"catch{return s.close(4003,'Cannot load route')}",
   "catch(error){console.error('Track handoff failed',error.code||String(error.message).slice(0,80));return s.close(4003,'Cannot load route')}")
  if(f==='motion.cjs')s=edit(s,'option(m.cam,19)','option(m.cam,21)')
  if(f==='Launch.cmd')s=s.replaceAll('Reality 10.1','Reality 10.2').replaceAll('\n','\r\n')
  save(path.join(runtime,f),s)
 }
 save(path.join(runtime,'publish-track.cjs'),read(path.join(__dirname,'publish-track.cjs')))
 for(const f of fs.readdirSync(old.client)){
  if(f.startsWith('tarmac-')||f==='tarmac.js'||f==='tarmac.css')continue
  let s=fs.readFileSync(path.join(old.client,f))
  if(['link.js','release.js','index.html'].includes(f)){
   s=s.toString().replaceAll('Reality 10.1 · Tarmac','Reality 10.2 · Roadside')
   if(f==='link.js'){
    s=edit(s,'contact:18,finish:9','contact:18,verge:19,bank:20,finish:9').replace('TARMAC  /  ','ROADSIDE  /  ')
    // The host acknowledges each profile in order, including GPX routes
    // without an OSM pack. Never use the presence of map labels as an ACK.
    s=edit(s,'function drop(reason){',[
     'const queuedRoads=[];let loadedRoad=null;',
     ' window.roadsideLoaded=a=>loadedRoad===a&&profile===a&&!queuedRoads.length;',
     ' function drop(reason){',
     '   queuedRoads.length=0;loadedRoad=null;'].join('\n'))
    s=edit(s,'socket.send(JSON.stringify(payload));','queuedRoads.push(a);socket.send(JSON.stringify(payload));')
    s=edit(s,"if(m.type==='meridian'){window.Meridian", "if(m.type==='meridian'){loadedRoad=queuedRoads.shift();window.Meridian")
    // Large cold loads can starve video callbacks while the host is still
    // acknowledging packets. Grace applies ONLY to a disconnected simulator
    // in preview. Freshness, BLE and the in-ride pause are unchanged.
    s=edit(s,'let profileRegion;','let profileRegion,previewUntil=0;')
    s=edit(s,'profile=a;\n     const payload=',"profile=a;\n     previewUntil=preview&&!connected&&!window.Bike?performance.now()+12000:0;\n     const payload=")
    s=edit(s,'}else if(performance.now()>deadline)drop(',[
     '}else if(performance.now()>deadline){',
     '     if(!inRide&&!connected&&!window.Bike&&profile===route&&performance.now()<previewUntil&&performance.now()-ack<1800)return;',
     "     drop("].join('\n'))
    s=edit(s,"both devices share Wi-Fi.');","both devices share Wi-Fi.');\n   }")
   }
   if(f==='release.js'){
    s=edit(s,contact,contact+lenses)
    s=edit(s,'"wheel","contact")','"wheel","contact","verge","bank")')
   }
   if(f==='index.html')s=edit(s,'src="tarmac.js"','src="roadside.js"')
  }
  save(path.join(client,f),s)
 }
 for(const id of ['peak','city','stelvio']){
  const f='roadside-'+id+'.jpg',card=path.join(__dirname,'cards',f)
  const image=fs.existsSync(card)?card:path.join(old.client,'tarmac-'+id+'.jpg')
  save(path.join(client,f),fs.readFileSync(image))
 }
 save(path.join(client,'roadside.js'),read(path.join(__dirname,'roadside.js')))
 save(path.join(client,'tarmac.css'),read(path.join(old.client,'tarmac.css'))+'\n'+read(path.join(__dirname,'roadside.css')))
}
if(require.main===module)install()
module.exports={runtime,client,saved,install,exe}
