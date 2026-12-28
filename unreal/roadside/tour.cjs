const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {out,read,save,edit}=require('./stage.cjs')
const dest=path.join(out,'RoadsideReview')
const source=path.join(dest,'roadside')
const entries=JSON.parse(read(path.join(source,'positions.json')))
assert.equal(entries.length,14)
const stops=entries.map(({km,height,grade},index)=>{
 assert.ok(Number.isFinite(km)&&km>=0&&km<=109&&(!index||km>entries[index-1].km))
 assert.ok(Number.isFinite(height)&&/^[-+]?[0-9.]+$/.test(grade))
 const data=fs.readFileSync(path.join(source,'km-'+km+'.jpg'))
 assert.ok(data.length>30000&&data[0]===255&&data[1]===216)
 return {km,height,grade,frame:'data:image/jpeg;base64,'+data.toString('base64')}
})
save(path.join(dest,'Cape Tour.html'),edit(read(path.join(__dirname,'tour.html')),'/*STOPS*/[]',JSON.stringify(stops)))
