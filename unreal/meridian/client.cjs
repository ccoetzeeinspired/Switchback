// Stage a new companion from the local 7.3 base. No change to the old APK.
const {change}=require('./stage.cjs')
const fs=require('node:fs'),path=require('node:path')
process.chdir(path.resolve(__dirname,'../..'))
const dir='out/meridian-client/',source='out/precision-client/'
fs.mkdirSync(dir,{recursive:true})
fs.cpSync(source+'assets',dir+'assets',{recursive:true})
for(const f of ['AndroidManifest.xml','Ride.java','apk.ps1'])fs.copyFileSync(source+f,dir+f)
for(const feature of ['roadlab','coach','footage'])require('../'+feature+'/stage.cjs')(dir)
change(dir+'AndroidManifest.xml',edit=>{
 edit('Switchback Peloton 6.8','Switchback Meridian 10.0')
 edit('versionCode="73"','versionCode="100"')
 edit('7.3.0-precision','10.0.0-meridian')
})
change(dir+'assets/index.html',edit=>{
 edit('Precision 7.3','Meridian 10.0')
 edit('</html>','<script src="meridian.js"></script></html>')
})
change(dir+'assets/capture.js',edit=>edit("version:'7.3'","version:'10.0'"))
change(dir+'assets/app.js',edit=>{
 // Keep the standard 20 m grade and timing profiles intact. Preserve extra
 // plan-view samples on tight bends when a detailed GPX is available.
 edit('    route.coords = coords;',[
  '    route.coords = coords;',
  '    const stride=Math.min(4,Math.floor(14999/n),Math.floor((arr.length-1)/n));',
  '    if(stride>=2){',
  '      let k=1;',
  '      route.fineCoords=Array.from({length:n*stride+1},(_,i)=>{',
  '        const x=len*i/(n*stride);',
  '        while(k<arr.length-1&&arr[k][0]<x)k++;',
  '        const [l,,a,b]=arr[k-1],[r,,c,d]=arr[k],u=(x-l)/(r-l||1);',
  '        return [num(a+u*(c-a),7),num(b+u*(d-b),7)];',
  '      });',
  '    }'
 ].join('\n'))
})
change(dir+'assets/studio.js',edit=>{
 edit('    coords: a.coords ? [...a.coords].reverse() : null,','    coords: a.coords ? [...a.coords].reverse() : null,\n    fineCoords:a.fineCoords?.slice().reverse(),')
 edit('    coords: a.coords?.slice(i, j + 1),','    coords: a.coords?.slice(i, j + 1),\n    fineCoords:a.fineCoords?.slice(i*((a.fineCoords.length-1)/n),j*((a.fineCoords.length-1)/n)+1),')
})
change(dir+'assets/link.js',edit=>{
 edit('function odysseyProfile(a,regions){','function odysseyProfile(a,regions){\n if(a.fineCoords?.length>a.coords?.length)a={...a,coords:a.fineCoords};')
 edit(' const n=Math.min(15000,a.heights.length);',' const n=Math.min(15000,Math.max(a.heights.length,a.fineCoords?.length||0));')
 edit('Switchback Peloton 6.8','Switchback Meridian 10.0')
 edit("badge.textContent='PRECISION  /","badge.textContent='MERIDIAN  /")
 edit("if(m.type==='regionResult')","if(m.type==='meridian'){window.Meridian?.layers(m);return}\n     if(m.type==='regionResult')")
 edit("socket.send(JSON.stringify(payload));","window.Meridian?.layers(null);socket.send(JSON.stringify(payload));")
 edit("state('off');status(reason);","window.Meridian?.layers(null);state('off');status(reason);")
 edit("$('horizon')?.lastElementChild;","$('horizon')?.lastElementChild || $('pcPanel')?.lastElementChild;")
 edit('<button type="button" id="buildArea">','<label style="display:flex;align-items:center;gap:9px"><input type="checkbox" id="includeMap" style="width:auto"> Include mapped streets and buildings</label><p style="font-size:12px">Small areas only. Requests the region bounds from OpenStreetMap via Overpass. Your track stays local.</p><button type="button" id="buildArea">')
 edit("{type:'buildRegion',bounds}","{type:'buildRegion',bounds,streets:$('includeMap').checked}")
 edit(" grid. The road still follows the GPX profile.'"," grid'+(m.colour?' · Satellite colour ready on PC.':' · Relief and land cover ready.')+(m.streets?' Streets ready.':$('includeMap').checked?' Street map unavailable. Try a smaller area or a local extract.':'')")
})
change(dir+'assets/expedition.js',edit=>{
 edit('    coords: a.coords?.slice(i),','    coords: a.coords?.slice(i),\n    fineCoords:a.fineCoords?.slice(i*((a.fineCoords.length-1)/n)),')
 edit('  survey();\n}', '  survey();window.Meridian?.update();\n}')
})
const passes=['stelvio','tourmalet'].map(slug=>'out/Meridian/'+slug+'.json').filter(file=>fs.existsSync(file)).map(file=>JSON.parse(fs.readFileSync(file,'utf8')))
fs.writeFileSync(dir+'assets/meridian.js',fs.readFileSync('unreal/meridian/passes.js','utf8')+'\nmeridianPasses('+JSON.stringify(passes)+')\n'+fs.readFileSync('unreal/meridian/guide.js','utf8'))
const ps=fs.readFileSync(dir+'apk.ps1','utf8')
fs.writeFileSync(dir+'apk.ps1',ps.replaceAll('precision-client','meridian-client').replaceAll('Switchback-Precision','Switchback-Meridian'))
