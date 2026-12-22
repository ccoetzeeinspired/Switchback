// Build a standalone bike selector with the same solver table, artwork and garage as the companion.
const fs=require('fs'),path=require('path');
const folder=path.resolve(__dirname,'../../out/breeze-review');
fs.mkdirSync(folder,{recursive:true});
for(const key of ['forest','summit','umbrail']){
 for(const ext of ['jpg','mp4']){
  const src=path.join(folder,'../works-review',key+'.'+ext),dst=path.join(folder,key+'.'+ext);
  if(fs.existsSync(src)&&!fs.existsSync(dst))fs.linkSync(src,dst);
 }
}
const files={};
require('../works/garage.cjs')({dir:'',read:()=>'',save:(f,x)=>files[f]=x});
const read=name=>fs.readFileSync(path.join(__dirname,'../works',name),'utf8');
const routes={};
for(const track of require('../odyssey/routes.cjs').courses())routes[track.id]={name:track.name,len:track.len,coords:Array.from(track.xml.matchAll(/<trkpt lat="([^"]+)" lon="([^"]+)"/g),m=>[+m[1],+m[2]]),heights:track.samples.map(p=>+p[2].toFixed(2))};
const app=read('../../out/breeze-client/assets/app.js');
const parser=app.slice(app.indexOf('function importGPX(xml)'),app.indexOf('function workout(i)'));
if(!parser.includes('route = makeRoute('))throw Error('GPX parser changed');
const breeze=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const page=read('studio.html').replaceAll('Works 6.5','Breeze 6.6').replaceAll('works-client','breeze-client')
 .replace('Race <i>workshop.</i>','Wind <i>lab.</i>')
 .replace('<article><!--trial-->', '<article id="windStudio"></article><article><!--trial-->')
 .replace(' routeView();',' routeView();window.refreshBreeze?.();').replace('<!--trial-->',()=>read('trial.html').replace('value="forest"','value="forest" selected')).replace('/*GARAGE*/',()=>files['link.css']+read('optimizer.css')).replace('/*SCRIPTS*/',()=>[
 read('../../out/breeze-client/assets/engine.js'),read('../../out/breeze-client/assets/pacing.js'),
 files['link.js'].replaceAll('works.build.v1','works.studio.build.v1').replaceAll('forge.bike.v1','forge.studio.bike.v1'),read('tunnel.js'),read('optimizer.js'), 'window.worksRoutes='+JSON.stringify(routes)+';',parser,read('card.js').replace('WORKS    6.5','BREEZE    6.6'),read('trial.js'),breeze('plot.js'),breeze('pace.js').replaceAll('../../out/breeze-client/assets/','./'),breeze('panel.js'),"window.breezeCircuit="+JSON.stringify(require('./circuit.cjs')())+";importGPX(window.breezeCircuit);presets.circuit=imported;imported=null;by('slope').add(new Option('Compass Circuit','circuit'),0);by('slope').value='circuit';by('slope').querySelector('[value=custom]').hidden=true;statusMsg('Fictional GPX - turning circuit');preview();"
].join('\n'));
fs.writeFileSync(path.join(folder,'index.html'),page);
