// Use the same fixed route stations for both columns. All images come
// from the decoded stream, including the six playable demo thumbnails.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {read,save,edit,root}=require('./stage.cjs')
const {dest,pair,landscapes,atmosphere}=require('../tarmac/review.cjs')
const {client}=require(atmosphere?'../atmosphere/runtime.cjs':'./runtime.cjs')
const edition=atmosphere?'atmosphere':'landscapes'
const {go}=require('../tarmac/movie.cjs')
assert.ok(landscapes,'Pass --landscapes to select the matching capture library.')
const rows=[
 ['promenade','Promenade','Cape Town · 108 km'],
 ['avenue','Woodland','Cape Town · 6 km'],
 ['city','City streets','Cape Town · 122 m'],
 ['valley','Open country','Cape Peninsula · 20 km'],
 ['stelvio','Stelvio','Passo dello Stelvio · 11.48 km']
]
if(atmosphere)rows.splice(0,rows.length,
 ['city','Chapman’s Peak','80.062 km · Golden hour'],
 ['avenue','Bay road','30 km · Daylight'],
 ['promenade','Promenade','108 km · Dusk'],
 ['valley','Open country','20 km · Golden hour'],
 ['stelvio','Stelvio','11.48 km · Daylight'])
const frames=rows.map(([id,title,caption])=>[title,caption,...pair.map(name=>{
 const data=fs.readFileSync(path.join(dest,name,id+'-still.jpg'))
 assert.ok(data.length>30000&&data[0]===255&&data[1]===216)
 return 'data:image/jpeg;base64,'+data.toString('base64')
})])
let template=read(path.join(__dirname,'../tarmac/compare.html'))
 .replaceAll('Tarmac 10.1','Landscapes 10.3').replaceAll('Tarmac','Living Landscapes')
 .replaceAll('Meridian 10.0','Roadside 10.2').replaceAll('Meridian','Roadside')
if(atmosphere)template=template.replaceAll('Living Landscapes','Atmosphere').replaceAll('Landscapes 10.3','Atmosphere 10.4')
 .replaceAll('Roadside 10.2','Landscapes 10.3').replaceAll('Roadside','Landscapes')
save(path.join(dest,'Compare.html'),edit(template,'/*CAPTURES*/[]',JSON.stringify(frames)))
for(const id of [...rows.map(r=>r[0]),'peak']){
 const asset='roadside-'+id+'.jpg'
 const source=atmosphere?({peak:'km-80',avenue:'km-6',valley:'km-20',promenade:'km-108',city:'km-0.12',stelvio:'stelvio-still'})[id]:id==='peak'?'fork-still':id==='avenue'?'avenue':id+'-still'
 go('-i',edition+'/'+source+'.jpg','-vf','scale=680:-2','-q:v','3',path.join(client,asset))
 save(path.join(__dirname,'..',edition,'cards',asset),fs.readFileSync(path.join(client,asset)))
}
const custom=path.join(dest,'landscapes/custom.jpg')
if(!atmosphere&&fs.existsSync(custom))go('-i',custom,'-vf','scale=1120:-2','-q:v','4',path.join(root,'docs/landscapes-gpx.jpg'))
const crop='[0:v]scale=720:-2[a];[1:v]scale=720:-2[b];[a][b]hstack=2[ab];[2:v]scale=1440:-2,crop=1440:555:0:113[c];[ab][c]vstack=2'
if(atmosphere)go('-i','landscapes/city-still.jpg','-i','atmosphere/city-still.jpg','-i','atmosphere/avenue.jpg',
   '-filter_complex',crop,'-q:v','3',path.join(root,'docs/atmosphere104.jpg'))
else go('-i','roadside/promenade-still.jpg','-i','landscapes/promenade-still.jpg','-i','landscapes/avenue.jpg',
   '-filter_complex',crop,'-q:v','3',path.join(root,'docs/landscapes103.jpg'))
