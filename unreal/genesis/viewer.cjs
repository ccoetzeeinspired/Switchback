const fs=require('fs'),path=require('path');
process.chdir(path.resolve(__dirname,'../..'));
const read=f=>fs.readFileSync('unreal/genesis/'+f,'utf8');
const bundle=require('esbuild').buildSync({entryPoints:['unreal/genesis/viewer.js'],bundle:true,minify:true,write:false}).outputFiles[0].text;
const html=read('showroom.html').replace('/*SHOWROOM*/',()=>bundle.replace('BIKE_DATA',fs.readFileSync('out/genesis/Veyra.glb').toString('base64')));
fs.writeFileSync('out/genesis/Strata.html',html+'\n<!--\n'+fs.readFileSync('node_modules/three/LICENSE','utf8')+'\n-->');
(async()=>{
 const browser=await require('playwright-core').chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1250,height:850}});
  const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  await page.goto(require('url').pathToFileURL(path.resolve('out/genesis/Strata.html')).href);
  await page.waitForSelector('#shots button',{timeout:12000});
  await page.screenshot({path:'out/genesis/showroom.png'});
  await page.click('[title="Cobalt"]');await page.click('[title="Drive"]');
  await page.screenshot({path:'out/genesis/close.png'});
  const assert=require('node:assert/strict');
  assert.equal(await page.textContent('#colour'),'Cobalt');
  await page.setViewportSize({width:360,height:780});
  await page.click('[title="Studio"]');
  assert.equal(await page.evaluate(()=>document.body.scrollWidth),360);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
