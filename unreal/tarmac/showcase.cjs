const fs=require('node:fs'),path=require('node:path')
const {dest,places,roadside,pair}=require('./review.cjs')
const {client}=roadside?require('../roadside/runtime.cjs'):require('./runtime.cjs')
const {go}=require('./movie.cjs')
const {read,edit,save,root}=require('./stage.cjs')
const rows=[
 ['city','City streets','Cape Town · Daylight'],
 ['peak','Chapman’s Peak','Atlantic coast · Golden hour'],
 ['stelvio','Stelvio','Passo dello Stelvio · Daylight'],
 ['rain','Rain','Cape Town · Rain']
]
if(roadside)rows.push(['stelvio-375','Hairpin','Stelvio · 11.855 km'])
function showcase(){
 const frames=rows.map(([id,tag,desc])=>[tag,desc,...pair.map(folder=>
  'data:image/jpeg;base64,'+fs.readFileSync(path.join(dest,folder,id+(id==='stelvio-375'?'':'-still')+'.jpg')).toString('base64'))])
 let template=read(path.join(__dirname,'compare.html'))
 if(roadside)template=template.replaceAll('Tarmac 10.1','Roadside 10.2').replaceAll('Tarmac','Roadside').replaceAll('Meridian 10.0','Tarmac 10.1').replaceAll('Meridian','Tarmac')
 const doc=edit(template,'/*CAPTURES*/[]',JSON.stringify(frames))
 save(path.join(dest,'Compare.html'),doc)
 for(const [id]of places){
  const asset=pair[1]+'-'+id+'.jpg'
  const lens=roadside?({peak:'fork',city:'water',stelvio:'summit'})[id]:id
  go('-i',pair[1]+'/'+lens+'.jpg','-vf','scale=680:-2','-q:v','3',path.join(client,asset))
  save(path.join(__dirname,'..',pair[1],'cards',asset),fs.readFileSync(path.join(client,asset)))
 }
 // README shows the same composition at a fixed road station, before/after,
 // then the fork lens. Full-size images only ship in the local viewer.
 const f='[0:v]scale=720:-2[a];[1:v]scale=720:-2[b];[a][b]hstack=2[ab];[2:v]scale=1440:-2,crop=1440:536:0:188[c];[ab][c]vstack=2'
 const frame=roadside?'stelvio':'city'
 go('-i',pair[0]+'/'+frame+'-still.jpg','-i',pair[1]+'/'+frame+'-still.jpg','-i',pair[1]+'/fork.jpg',
    '-filter_complex',f,'-q:v','3',path.join(root,roadside?'docs/roadside102.jpg':'docs/tarmac101.jpg'))
}
if(require.main===module)showcase()
