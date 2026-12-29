'use strict'
const fs=require('node:fs'),path=require('node:path')
const {out,project,read,save,edit}=require('./stage.cjs')
const old=require('../streets/runtime.cjs')
const {seedTerrain}=require('../landscapes/runtime.cjs')
const runtime=path.join(out,'IdentityRuntime'),saved=path.join(project,'Saved')
const client=path.join(out,'identity-client/assets')
const exe='../Identity/Saved/Reality/Windows/Pass/Binaries/Win64/Pass.exe'
const scenes=[
 {id:'station',name:'Muizenberg station',start:26.24,light:0,lens:'eyes',caption:'False Bay · Clock tower'},
 {id:'gates',name:'Boshof gates',start:9.598,light:0,lens:'eyes',caption:'Cape Town · Heritage'},
 {id:'memorial',name:'Heerengracht',start:.054,light:0,lens:'eyes',caption:'Foreshore · Cenotaph'}
]
function install(){
 seedTerrain(old.saved,saved)
 save(path.join(runtime,'places.py'),read(path.join(__dirname,'places.py')))
 for(const f of ['host.cjs','track.cjs','motion.cjs','region.py','layers.cjs','builder.cjs','survey.cjs','Launch.cmd','download.py','roads.py','publish-track.cjs']){
  let code=read(path.join(old.runtime,f))
    .replaceAll('Reality 10.5 - Living Streets','Reality 10.6 - Geographic Identity')
    .replaceAll('StreetsRuntime','IdentityRuntime').replaceAll('Streets.log','Identity.log')
    .replaceAll('/Streets','/Identity').replaceAll('Missing Streets','Missing Identity')
    .replaceAll('streets-client','identity-client')
  if(f==='roads.py'){
   code=edit(code,'    counts=Counter()','    counts=Counter()\n    from places import classify, save_attributes\n    info=bytearray()')
   code=edit(code,'                        blocks.write(struct.pack','                        info.extend(classify(t) if roof else bytes(4))\n                        blocks.write(struct.pack')
   code=edit(code,"    else:target.with_suffix('.blocks.part').unlink()","    else:target.with_suffix('.blocks.part').unlink()\n    if pack:save_attributes(target.with_suffix('.blocks'),info)")
  }
  save(path.join(runtime,f),f==='Launch.cmd'?code.replaceAll('\n','\r\n'):code)
 }
 for(const name of fs.readdirSync(old.client)){
  let data=fs.readFileSync(path.join(old.client,name))
  if(['index.html','link.js','release.js'].includes(name)){
   data=data.toString().replaceAll('Reality 10.5 · Living Streets','Reality 10.6 · Geographic Identity')
     .replaceAll('STREETS  /  ','IDENTITY  /  ')
  }
  if(name==='tarmac.css')data=data.toString()+'\n'+read(path.join(__dirname,'identity.css'))
  if(name==='roadside.js'){
   data=edit(data.toString(),'const scenes=[','const scenes=[\n  '+scenes.map(a=>JSON.stringify(a)).join(',\n  ')+',')
  }
  save(path.join(client,name),data)
 }
 const cards=path.join(__dirname,'cards')
 if(fs.existsSync(cards))for(const f of fs.readdirSync(cards)){
  if(/^roadside-[a-z]+\.jpg$/.test(f))save(path.join(client,f),fs.readFileSync(path.join(cards,f)))
 }
}
if(require.main===module)install()
module.exports={runtime,client,saved,exe,install,scenes}
