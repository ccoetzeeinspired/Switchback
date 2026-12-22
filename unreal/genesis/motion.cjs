const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../../out/genesis'),file=path.join(root,'motion','Motion study.html');
const clips=[
 ['Shoe cam','motion/shoe',30,'Seated · 90 rpm','The camera follows the right spindle. Scrub through one revolution to check the ankle, heel and cleat. Positive pitch means toe down.'],
 ['Seated','motion/side',30,'Seated · 90 rpm','Watch the knee bend as the pedal rises. Switch to Shoe cam at any point to inspect the same crank angle.'],
 ['Standing','climb/front',24,'Standing · 72 rpm','The rider lifts off the saddle and the bicycle rocks about the tyre contact line. The values below describe the animation rig.'],
 ['Compare','motion/',0,'','Toggle the original and revised ankles at the same crank angle in the Blender viewport.']
].filter(([,,,label])=>label||fs.existsSync(path.join(root,'motion/before.png'))).map(([name,prefix,fps,label,note])=>{
 const base=path.join(root,prefix);
 const args=fps?['-i',base+'_%04d.png','-frames:v','20','-vf','scale=1280:800','-q:v','2',base+'_%04d.jpg']:[];
 if(fps)execFileSync(process.argv[2]||'ffmpeg',['-v','error','-y',...args]);
 const frames=Array.from({length:fps?20:2},(_,i)=>{
  const f=fps?base+'_'+String(i+1).padStart(4,'0')+'.jpg':path.join(base,i?'after.png':'before.png');
  return 'data:image/'+(fps?'jpeg':'png')+';base64,'+fs.readFileSync(f).toString('base64');
 });
 return {name,fps,label,note,frames};
});
fs.writeFileSync(file,fs.readFileSync(path.join(__dirname,'motion.html'),'utf8').replace('/*DATA*/',()=>JSON.stringify(clips)));
const assert=require('node:assert/strict');
(async()=>{
 const browser=await require('playwright-core').chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1360,height:850}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(require('node:url').pathToFileURL(file).href);
  assert.equal(await page.evaluate(async()=>{await Promise.all(all.flat().map(i=>i.decode()));return all.flat().length}),clips.length===4?62:60);
  await page.screenshot({path:path.join(root,'motion','studio.png')});
  for(const name of [...clips.slice(1),clips[0]].map(c=>c.name)){
   await page.getByRole('button',{name,exact:true}).click();
   await page.click('#play');
   if(name==='Compare')assert.equal(await page.textContent('#frame'),'Original');
   else {
    await page.waitForFunction(()=>playing&&index>=2,null,{timeout:3000});
    await page.click('#play');
   }
  }
  await page.setViewportSize({width:360,height:800});
  assert.equal(await page.evaluate(()=>document.body.scrollWidth),360);
  assert.deepEqual(errors,[]);
  console.log('Verified all images, playback and 360px layout');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
