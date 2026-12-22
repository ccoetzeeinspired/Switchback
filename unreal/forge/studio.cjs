// Build a standalone bike selector with the same solver table, artwork and garage as the companion.
const fs=require('fs'),path=require('path');
const folder=path.resolve(__dirname,'../../out/forge-review');
fs.mkdirSync(folder,{recursive:true});
const files={};
require('./garage.cjs')({dir:'',read:()=>'',save:(f,x)=>files[f]=x});
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const page=read('studio.html').replace('/*GARAGE*/',()=>files['link.css']).replace('/*SCRIPTS*/',()=>[
 read('../../out/forge-client/assets/engine.js'),read('../../out/forge-client/assets/pacing.js'),
 files['link.js'].replaceAll('forge.bike.v1','forge.studio.bike.v1'),read('tunnel.js')
].join('\n'));
fs.writeFileSync(path.join(folder,'index.html'),page);
