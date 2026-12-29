'use strict'
const fs=require('node:fs'),path=require('node:path')
const {out,project,read,save,edit}=require('./stage.cjs')
const old=require('../landscapes/runtime.cjs')
const runtime=path.join(out,'AtmosphereRuntime'),saved=path.join(project,'Saved')
const client=path.join(out,'atmosphere-client/assets')
const exe='../Atmosphere/Saved/Reality/Windows/Pass/Binaries/Win64/Pass.exe'
const light='<label>Light<select id="tmLight"><option value="">Scene light</option><option value="0">Daylight</option><option value="1">Golden hour</option><option value="2">Dusk</option><option value="arc">Day to dusk</option></select></label>'
// Smoothstep from day to dusk over one specific demo. The standard
// clock still supplies weather, and resumes on every subsequent start.
function dayArc(distance,length){
 const t=Math.max(0,Math.min(1,distance/length))
 return 2*t*t*(3-2*t)
}
function controls(s){
 s=edit(s,'<label>Demo weather',light+'<label>Weather')
 s=edit(s,"$('pcSun').value=String(a.light)",[
  "const light=$('tmLight').value",
  "   $('pcSun').value=light==='arc'?'0':light||String(a.light)"
 ].join('\n'))
 s=edit(s,' go.onclick=async()=>{',[
  ' let twilightStart=null',
  ' const normalClock=window.horizonClock',
  ' '+dayArc.toString(),
  ' window.horizonClock=()=>{',
  '  const sky=normalClock()',
  '  if(inRide&&!real&&!view&&!blocked()&&twilightStart!==null&&started===twilightStart)sky.sun=dayArc(dist,route.len)',
  '  return sky',
  ' }',
  ' go.onclick=async()=>{'
 ].join('\n'))
 s=edit(s,'     startRide()',[
  '     twilightStart=null',
  '     startRide()',
  "     if(inRide&&!real&&light==='arc')twilightStart=started"
 ].join('\n'))
 return edit(s,"caption:'South Africa · Golden hour'","caption:'Cape Peninsula · Cliffs'")
}
function install(){
 old.seedTerrain(old.saved,saved)
 for(const f of ['host.cjs','track.cjs','motion.cjs','region.py','layers.cjs','builder.cjs','survey.cjs','Launch.cmd','download.py','roads.py','publish-track.cjs']){
  const code=read(path.join(old.runtime,f))
    .replaceAll('Reality 10.3 - Living Landscapes','Reality 10.4 - Atmosphere')
    .replaceAll('Landscapes','Atmosphere').replaceAll('landscapes-client','atmosphere-client')
    .replace("'-NoScreenMessages','-PassHosted'", "'-NoScreenMessages','-PassHosted',...(process.env.SWITCHBACK_CAPTURE==='1'?['-FORCELOGFLUSH']:[])")
  save(path.join(runtime,f),f==='Launch.cmd'?code.replaceAll('\n','\r\n'):code)
 }
 for(const name of fs.readdirSync(old.client)){
  let data=fs.readFileSync(path.join(old.client,name))
  if(['index.html','link.js','release.js'].includes(name)){
   data=data.toString().replaceAll('Reality 10.3 · Living Landscapes','Reality 10.4 · Atmosphere')
    .replaceAll('LANDSCAPES  /  ','ATMOSPHERE  /  ')
  }
  if(name==='roadside.js'){
   // The final two gallery stops show the promenade at dusk. Make
   // its playable preset match the thumbnail when Scene light is on.
   const coast=old.scenes.find(scene=>scene.id==='promenade')
   data=edit(controls(data.toString()),JSON.stringify(coast),JSON.stringify({...coast,light:2}))
  }
  if(name==='tarmac.css'){
   data=edit(data.toString(),'grid-template-columns:1fr 1fr 1.2fr','grid-template-columns:repeat(3,minmax(0,1fr)) 1.26fr')
   data+='\n#tarmac .tmControls label,#tarmac .tmControls select{min-width:0;width:100%}\n'+
    '@media(max-width:660px){#tarmac .tmControls label:first-child{grid-column:1/-1}}\n'
  }
  save(path.join(client,name),data)
 }
 const cards=path.join(__dirname,'cards')
 if(fs.existsSync(cards))for(const f of fs.readdirSync(cards)){
  if(/^roadside-[a-z]+\.jpg$/.test(f))save(path.join(client,f),fs.readFileSync(path.join(cards,f)))
 }
}
if(require.main===module)install()
module.exports={runtime,client,saved,exe,install,controls,dayArc}
