// A separate host, route inbox, log, companion and cooked package.
// Reuse immutable large Meridian assets via NTFS hard links where possible.
const fs=require('node:fs'),path=require('node:path')
const {out,project,save,read,edit}=require('./stage.cjs')
const runtime=path.join(out,'TarmacRuntime'),client=path.join(out,'tarmac-client/assets')
const exe='../Tarmac/Saved/Reality/Windows/Pass/Binaries/Win64/Pass.exe'
function install(){
 const old=path.join(out,'MeridianRuntime'),web=path.join(out,'meridian-client/assets')
 const saved=path.join(project,'Saved'),data=path.join(out,'Meridian/Saved')
 fs.mkdirSync(saved,{recursive:true})
 for(const f of fs.readdirSync(data)){
  const fixed=/^(athlete|peninsula|palm|pine|streets)\.bin$|^earth\.rgb$|^cape\.ways$/.test(f)
  if(!fixed&&!/^[a-f0-9]{32}\.(hgt|blocks|rgb|ways)$/.test(f))continue
  const from=path.join(data,f),to=path.join(saved,f)
  if(fs.existsSync(to))continue
  if(fixed){
   try{fs.linkSync(from,to);continue}catch{}
  }
  fs.copyFileSync(from,to,fs.constants.COPYFILE_EXCL)
 }
 for(const f of ['host.cjs','track.cjs','motion.cjs','region.py','layers.cjs','builder.cjs','survey.cjs','Launch.cmd','download.py','roads.py']){
  let s=read(['roads.py','download.py'].includes(f)?path.join(__dirname,'../meridian',f):path.join(old,f))
  if(f==='host.cjs'){
   s=edit(s,'../Apex90/Saved/Atlas/Windows/Pass/Binaries/Win64/PassMeridian.exe',exe)
   s=edit(s,'../meridian-client/','../tarmac-client/').replace('Meridian.log','Tarmac.log').replace('Apex Windows','Tarmac Windows')
  }
  if(f==='track.cjs')s=edit(s,"'../Meridian'","'../Tarmac'")
  if(f==='motion.cjs')s=edit(s,'option(m.cam,18)','option(m.cam,19)')
  if(f==='region.py')s=edit(s,'        from download import regional','        sys.path.insert(0, str(Path(__file__).resolve().parent))\n        from download import regional')
  if(f.endsWith('.py'))s=s.replaceAll('out/Meridian','out/Tarmac')
  if(f==='Launch.cmd')s=s.replaceAll('Meridian 10.0','Reality 10.1 - Tarmac').replace('MeridianRuntime','TarmacRuntime').replaceAll('\n','\r\n')
  save(path.join(runtime,f),s)
 }
 for(const f of fs.readdirSync(web)){
  let s=fs.readFileSync(path.join(web,f))
  if(['link.js','index.html','release.js'].includes(f)){
   s=s.toString().replaceAll('Meridian 10.0','Reality 10.1 · Tarmac')
   if(f==='link.js')s=edit(s,'wheel:8,finish:9','wheel:8,contact:18,finish:9').replace('MERIDIAN  /  ','TARMAC  /  ')
   if(f==='release.js'){
    s=edit(s,'<option value="wheel">Wheel</option>','<option value="wheel">Wheel</option><option value="contact">Fork camera</option>')
    s=edit(s,'modes.push("side","orbit","lead","crane","wheel")','modes.push("side","orbit","lead","crane","wheel","contact")')
   }
   if(f==='index.html')s=edit(s,'</html>','<link rel="stylesheet" href="tarmac.css"><script src="tarmac.js"></script></html>')
  }
  save(path.join(client,f),s)
 }
 for(const id of ['peak','city','stelvio']){
  const file='tarmac-'+id+'.jpg',source=path.join(__dirname,'cards',file)
  if(fs.existsSync(source))save(path.join(client,file),fs.readFileSync(source))
 }
 for(const f of ['tarmac.js','tarmac.css'])save(path.join(client,f),read(path.join(__dirname,f)))
}
if(require.main===module)install()
module.exports={install,runtime,client,exe,saved:path.join(project,'Saved')}
