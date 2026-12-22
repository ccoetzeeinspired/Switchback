// Build a standalone bike selector with the same solver table, artwork and garage as the companion.
const fs=require('fs'),path=require('path');
const folder=path.resolve(__dirname,'../../out/works-review');
fs.mkdirSync(folder,{recursive:true});
const files={};
require('./garage.cjs')({dir:'',read:()=>'',save:(f,x)=>files[f]=x});
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const routes={};
for(const track of require('../odyssey/routes.cjs').courses())routes[track.id]={name:track.name,len:track.len,heights:track.samples.map(p=>+p[2].toFixed(2))};
const app=read('../../out/works-client/assets/app.js');
const parser=app.slice(app.indexOf('function importGPX(xml)'),app.indexOf('function workout(i)'));
if(!parser.includes('route = makeRoute('))throw Error('GPX parser changed');
const page=read('studio.html').replace('<!--trial-->',()=>read('trial.html')).replace('/*GARAGE*/',()=>files['link.css']+read('optimizer.css')).replace('/*SCRIPTS*/',()=>[
 read('../../out/works-client/assets/engine.js'),read('../../out/works-client/assets/pacing.js'),
 files['link.js'].replaceAll('works.build.v1','works.studio.build.v1').replaceAll('forge.bike.v1','forge.studio.bike.v1'),read('tunnel.js'),read('optimizer.js'), 'window.worksRoutes='+JSON.stringify(routes)+';',parser,read('card.js'),read('trial.js')
].join('\n'));
fs.writeFileSync(path.join(folder,'index.html'),page);
