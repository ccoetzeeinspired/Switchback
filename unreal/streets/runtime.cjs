'use strict'
const fs=require('node:fs'),path=require('node:path')
const {out,project,read,save,edit}=require('./stage.cjs')
const old=require('../atmosphere/runtime.cjs')
const {seedTerrain}=require('../landscapes/runtime.cjs')
const runtime=path.join(out,'StreetsRuntime'),saved=path.join(project,'Saved')
const client=path.join(out,'streets-client/assets')
const exe='../Streets/Saved/Reality/Windows/Pass/Binaries/Win64/Pass.exe'
const scenes=[
 {id:'market',name:'Living streets',start:30.778,light:0,lens:'eyes',caption:'Cape Peninsula · Junctions'},
 {id:'terrace',name:'Café strip',start:25.716,light:0,lens:'eyes',caption:'Cape Peninsula · Sidewalks'},
 {id:'evening',name:'Sunset ride',start:72.612,light:1,lens:'chase',caption:'Cape Peninsula · Golden hour'}
]
function install(){
 seedTerrain(old.saved,saved)
 for(const f of ['host.cjs','track.cjs','motion.cjs','region.py','layers.cjs','builder.cjs','survey.cjs','Launch.cmd','download.py','roads.py','publish-track.cjs']){
  let code=read(path.join(old.runtime,f))
    .replaceAll('Reality 10.4 - Atmosphere','Reality 10.5 - Living Streets')
    .replaceAll('Atmosphere','Streets').replaceAll('atmosphere-client','streets-client')
  if(f==='host.cjs')code=edit(code,"'-NoScreenMessages','-PassHosted'", "'-NoScreenMessages','-PassHosted',...(process.argv.includes('--quiet')?['-QuietStreets']:[])")
  if(f==='Launch.cmd')code=edit(code,':start\nnode ',':start\nif /I "%~2"=="quiet" set "FLAGS=%FLAGS% --quiet"\nnode ')
  save(path.join(runtime,f),f==='Launch.cmd'?code.replaceAll('\n','\r\n'):code)
 }
 for(const name of fs.readdirSync(old.client)){
  let data=fs.readFileSync(path.join(old.client,name))
  if(['index.html','link.js','release.js'].includes(name)){
   data=data.toString().replaceAll('Reality 10.4 · Atmosphere','Reality 10.5 · Living Streets')
     .replaceAll('ATMOSPHERE  /  ','STREETS  /  ')
  }
  if(name==='tarmac.css')data=data.toString()+'\n'+read(path.join(__dirname,'streets.css'))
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
