const fs=require('node:fs'),path=require('node:path')
const {client}=require('./runtime.cjs')
const {dest,places}=require('./review.cjs')
const {go}=require('./movie.cjs')
const {read,edit,save,root}=require('./stage.cjs')
const rows=[
 ['city','City streets','Cape Town · Daylight'],
 ['peak','Chapman’s Peak','Atlantic coast · Golden hour'],
 ['stelvio','Stelvio','Passo dello Stelvio · Daylight'],
 ['rain','Rain','Cape Town · Rain']
]
function showcase(){
 const frames=rows.map(([id,tag,desc])=>[tag,desc,...['meridian','tarmac'].map(folder=>
  'data:image/jpeg;base64,'+fs.readFileSync(path.join(dest,folder,id+'-still.jpg')).toString('base64'))])
 const doc=edit(read(path.join(__dirname,'compare.html')),'/*CAPTURES*/[]',JSON.stringify(frames))
 save(path.join(dest,'Compare.html'),doc)
 for(const [id]of places){
  const asset='tarmac-'+id+'.jpg'
  go('-i','tarmac/'+id+'.jpg','-vf','scale=680:-2','-q:v','3',path.join(client,asset))
  save(path.join(__dirname,'cards',asset),fs.readFileSync(path.join(client,asset)))
 }
 // README shows the same composition at a fixed road station, before/after,
 // then the fork lens. Full-size images only ship in the local viewer.
 const f='[0:v]scale=720:-2[a];[1:v]scale=720:-2[b];[a][b]hstack=2[ab];[2:v]scale=1440:-2,crop=1440:536:0:188[c];[ab][c]vstack=2'
 go('-i','meridian/city-still.jpg','-i','tarmac/city-still.jpg','-i','tarmac/fork.jpg',
    '-filter_complex',f,'-q:v','3',path.join(root,'docs/tarmac101.jpg'))
}
if(require.main===module)showcase()
