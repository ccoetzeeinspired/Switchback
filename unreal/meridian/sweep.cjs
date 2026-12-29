// Exercise the renderer with the full Cape Town GPX on disk. No phone or trainer required.
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path')
const {spawn}=require('node:child_process'),{pathToFileURL}=require('node:url')
const identity=process.argv.includes('--identity')
const streets=identity||process.argv.includes('--streets')
const atmosphere=streets||process.argv.includes('--atmosphere')
const landscapes=atmosphere||process.argv.includes('--landscapes')
const target=['identity','streets','atmosphere','landscapes','roadside','tarmac'].find(k=>process.argv.includes('--'+k))||'meridian'
const build=target==='meridian'?require('./stage.cjs'):require('../'+target+'/runtime.cjs')
const {saved,runtime}=build
const out=path.resolve(runtime,'..')
const track=require(path.join(runtime,'track.cjs')),motion=require(path.join(runtime,'motion.cjs'))
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
async function sweep(){
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 let length
 try{
  const p=await b.newPage()
  await p.goto(pathToFileURL(path.join(out,target+'-client/assets/index.html')).href)
  const a=await p.evaluate(()=>odysseyProfile(route,window.odRegions?.()||Atlas.regions))
  if(!a.cape||a.len<108000)throw Error('The private Cape GPX is required for this test')
  length=a.len
  track.prepare();console.log('Profile',a.len,track.write(a))
 }finally{await b.close()}
 const audit=process.argv.includes('--audit'),port=audit?10198:10197
 const log=path.join(saved,audit?'Clearance.log':'Sweep.log')
 fs.writeFileSync(log,'')
 const executable=target!=='meridian'?path.resolve(runtime,build.exe):path.join(out,'Apex90/Saved/Atlas/Windows/Pass/Binaries/Win64/PassMeridian.exe')
 const ue=spawn(executable,[
  '-PassData='+saved,'-abslog='+log,'-unattended','-nosplash','-NoSound','-RenderOffscreen','-ForceRes',
  '-ResX=640','-ResY=360','-NoLiveCoding','-NoScreenMessages','-PassHosted',audit?'-AuditClearance':'-PassSweep','-FORCELOGFLUSH','-Eco'
 ],{windowsHide:true,stdio:'ignore'})
 const udp=require('node:dgram').createSocket('udp4')
 let seq=0
 const tick=setInterval(()=>{
  udp.send(Buffer.from([1]),port,'127.0.0.1')
  udp.send(motion({seq:++seq,d:audit?502:0,v:0},9999),port,'127.0.0.1')
 },150)
 try{
  for(let i=0;i<480;i++){
   await sleep(1000)
   const lines=fs.readFileSync(log,'utf8').split('\n')
   if(lines.some(x=>x.includes('traversal complete: '+Math.ceil(length/128)+' sections'))){
    if(identity){
     const tiles=new Map()
     for(const line of lines){
      const m=line.match(/Identity tile (\d+) homes (\d+) pitched (\d+) landmarks (\d+) gardens (\d+)/)
      if(m)tiles.set(+m[1],m.slice(2).map(Number))
     }
     for(let n=0;n<Math.ceil(length/128);n++)if(!tiles.has(n))throw Error('Missing architecture '+n)
     const totals=['homes','pitched','landmarks','gardens'].map((name,i)=>{
      const active=[...tiles.values()].filter(a=>a[i]>0)
      if(!active.length)throw Error('No '+name)
      return [name,active.length]
     })
     console.log('Tiles with architecture (overlapping windows)',JSON.stringify(Object.fromEntries(totals)))
    }
    if(streets){
     const blocks=new Map()
     for(const line of lines){
      const m=line.match(/Streets tile (\d+) walkers (\d+) parked (\d+) arms (\d+) queues (\d+) cafes (\d+) rejected (\d+)/)
      if(m)blocks.set(+m[1],m.slice(2).map(Number))
     }
     for(let n=0;n<Math.ceil(length/128);n++)if(!blocks.has(n))throw Error('Missing district '+n)
     const data=[...blocks.values()]
     const active=['walkers','parked','junctions','queues','cafes'].map((name,i)=>{
      const visible=data.filter(a=>a[i]>0)
      if(!visible.length)throw Error('No '+name+' on Cape ride')
      return [name,visible.length]
     })
     console.log('Tiles with activity (overlapping windows)',JSON.stringify(Object.fromEntries(active)))
    }
    if(landscapes||target==='roadside'){
     const counts=new Map()
     for(const line of lines){
      const m=line.match(/Roadside tile (\d+) placed (\d+) culled (\d+)/)
      if(m)counts.set(+m[1],[+m[2],+m[3]])
     }
     if(!lines.some(s=>s.includes(landscapes?'Roadside field library 24/24':'Roadside field library 12/12')))throw Error('Incomplete model library')
     for(let n=0;n<Math.ceil(length/128);n++)if(!counts.has(n))throw Error('Missing tile '+n)
     if(landscapes){
      const trees=new Map()
      for(const line of lines){
       const match=line.match(/Landscapes tile (\d+) trees (\d+)/)
       if(match)trees.set(+match[1],+match[2])
      }
      for(const [n,[count]] of counts)if(!trees.has(n)||trees.get(n)>1050||trees.get(n)*2>count)throw Error('Invalid canopy count at '+n)
      const totals=[...trees.values()]
      if(Math.max(...totals)<10)throw Error('No forest loaded')
      console.log('Canopy tiles',totals.filter(x=>x>0).length,'max trees',Math.max(...totals))
     }
     const plants=[...counts.values()].map(a=>a[0])
     console.log('Roadside tiles',counts.size,'min/max instances',Math.min(...plants),Math.max(...plants),'mean',Math.round(plants.reduce((a,b)=>a+b)/plants.length))
    }
    console.log(lines.filter(x=>/Meridian ways|traversal complete/.test(x)).join('\n'))
    return
   }
   if(audit&&ue.exitCode===0){
    require('node:child_process').execFileSync('python',[path.join(__dirname,'verify.py'),'--'+target],{stdio:'inherit'})
    return
   }
   if(ue.exitCode!==null)throw Error('Renderer exited with '+ue.exitCode)
  }
  throw Error('Renderer timed out')
 }finally{
  clearInterval(tick);udp.close()
  if(ue.exitCode===null)ue.kill()
 }
}
sweep().catch(e=>{console.error(e);process.exitCode=1})
