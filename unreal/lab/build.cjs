const fs=require('node:fs'),path=require('node:path')
const read=name=>fs.readFileSync(path.resolve(__dirname,name),'utf8')
async function profile(){
 const browser=await require('playwright-core').chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage()
  await page.goto(require('node:url').pathToFileURL(path.resolve(__dirname,'../../out/precision-client/assets/index.html')).href)
  const result=await page.evaluate(()=>{
   const t=book.find(a=>a.cape&&a.len>100000&&!a.reverse)
   return {len:t.len,heights:Array.from(t.heights,x=>Math.round(x*100)/100)}
  })
  if(!(result.len>108000&&result.len<110000&&result.heights.length>100&&result.heights.every(Number.isFinite)))throw Error('Missing Cape Tour')
  return result
 }finally{await browser.close()}
}
async function build(){
 const cape=process.argv.includes('--cape')?await profile():null
 const scripts=['../precision/dynamics.js','../precision/meter.js','../precision/response.js','../precision/physics.js','model.js','replay.js','../coach/coach.js','field.js','validation.js','suite.js','ui.js']
 const template=read('index.html')
 const html=(process.argv.includes('--meridian')?template.replace('Precision Lab 7.3','Meridian Lab 10.0').replace('PRECISION LAB &nbsp; / &nbsp; 7.3','MERIDIAN LAB &nbsp; / &nbsp; 10.0'):template).replace('/*STYLE*/',()=>read('style.css')).replace('/*SCRIPT*/',()=>
  'const localProfile='+JSON.stringify(cape)+';\n'+scripts.map(read).join('\n;\n'))
 const dest=path.resolve(process.argv[2]==='--output'?process.argv[3]:'Switchback Lab.html')
 fs.writeFileSync(dest,html)
 console.log(dest,Buffer.byteLength(html),'bytes',cape?.len??'public')
}
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1})
module.exports=profile
