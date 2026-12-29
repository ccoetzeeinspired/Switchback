// Preserve the tested phone wire protocol and keep all mutable ride files local.
const fs=require('node:fs'),path=require('node:path')
const {out,project,read,save,edit}=require('./stage.cjs')
const old=require('../roadside/runtime.cjs')
const runtime=path.join(out,'LandscapesRuntime'),saved=path.join(project,'Saved')
const client=path.join(out,'landscapes-client/assets')
const exe='../Landscapes/Saved/Reality/Windows/Pass/Binaries/Win64/Pass.exe'
const scenes=[
 {id:'avenue',name:'Under the pines',start:6,light:0,lens:'chase',caption:'Cape Town · Woodland'},
 {id:'promenade',name:'Atlantic coast',start:108,light:0,lens:'eyes',caption:'Cape Town · Promenade'},
 {id:'valley',name:'Open country',start:20,light:0,lens:'eyes',caption:'Cape Peninsula · Hills'}
]
function seedTerrain(source,dest){
 fs.mkdirSync(dest,{recursive:true})
 for(const name of fs.readdirSync(source)){
  const fixed=/^(athlete|peninsula|palm|pine|streets)\.bin$|^earth\.rgb$|^cape\.ways$/.test(name)
  if(!fixed&&!/^[a-f0-9]{32}\.(hgt|blocks|rgb|ways)$/.test(name))continue
  const from=path.join(source,name),to=path.join(dest,name)
  if(fs.existsSync(to))continue
  if(fixed){try{fs.linkSync(from,to);continue}catch{}}
  fs.copyFileSync(from,to,fs.constants.COPYFILE_EXCL)
 }
}
function install(){
 seedTerrain(old.saved,saved)
 for(const f of ['host.cjs','track.cjs','motion.cjs','region.py','layers.cjs','builder.cjs','survey.cjs','Launch.cmd','download.py','roads.py','publish-track.cjs']){
  let code=read(path.join(old.runtime,f)).replaceAll('Roadside','Landscapes').replaceAll('roadside-client','landscapes-client')
  if(f==='Launch.cmd')code=code.replaceAll('Reality 10.2 - Landscapes','Reality 10.3 - Living Landscapes').replaceAll('\n','\r\n')
  save(path.join(runtime,f),code)
 }
 for(const name of fs.readdirSync(old.client)){
  let data=fs.readFileSync(path.join(old.client,name))
  if(['index.html','link.js','release.js'].includes(name)){
   data=data.toString().replaceAll('Reality 10.2 · Roadside','Reality 10.3 · Living Landscapes')
    .replace('ROADSIDE  /  ','LANDSCAPES  /  ')
  }
  if(name==='roadside.js'){
   data=edit(data.toString(),'const scenes=[','const scenes=[\n  '+scenes.map(s=>JSON.stringify(s)).join(',\n  ')+',')
    .replace("start:.12,light:0,lens:'verge'","start:.12,light:0,lens:'eyes'")
    .replace("start:11.48,light:0,lens:'verge'","start:11.48,light:0,lens:'eyes'")
  }
  save(path.join(client,name),data)
 }
 const cards=path.join(__dirname,'cards')
 if(fs.existsSync(cards))for(const file of fs.readdirSync(cards)){
  if(/^roadside-[a-z]+\.jpg$/.test(file))save(path.join(client,file),fs.readFileSync(path.join(cards,file)))
 }
}
if(require.main===module)install()
module.exports={runtime,client,saved,exe,install,scenes,seedTerrain}
