const fs=require('node:fs'),path=require('node:path')
function stage(dir){
 const root=path.join(dir,'assets'),outputs=new Map()
 const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8').replaceAll('\r','')
 function patch(name,fn){
  const file=path.join(root,name)
  let s=fs.readFileSync(file,'utf8').replaceAll('\r','')
  const edit=(a,b)=>{
   if(s.split(a).length!==2)throw Error('Unexpected '+name+' near '+a.slice(0,80))
   s=s.replace(a,()=>b)
  }
  const between=(a,b,replacement)=>{
   const start=s.indexOf(a),end=s.indexOf(b,start)
   if(start<0||end<=start)throw Error('Missing '+name+' region '+a)
   edit(s.slice(start,end),replacement)
  }
  fn(edit,between)
  outputs.set(file,s)
 }
 for(const name of ['timing.js','match.js','footage.js','editor.css'])outputs.set(path.join(root,'film-'+name),read(name))
 patch('index.html',(edit,between)=>{
  between('Use a continuous video of this route,','          </p>',
   'Attach a local video after choosing a route or section. Match the whole route using GPX timing or mark the stretches you filmed. Unfilmed stretches show the usual scenery, including Unreal when linked. Your file stays on this device.\n')
  edit('          <div class="row">\n            <label>In · sec','          <div class="row" id="filmEnds">\n            <label>In · sec')
  edit('id="inTime" type="number"','id="inTime" type="number" step="any"')
  edit('id="outTime" type="number"','id="outTime" type="number" step="any"')
  edit('<button onclick="detach()">Clear</button>\n          </div>\n          <p id="videoState"></p>',
       '          </div>\n          <p id="videoState"></p>\n'+read('editor.html')+'\n          <button onclick="detach()">Clear video</button>')
  edit('<canvas width="800" height="100" id="profile"', '          <span id="filmSource" hidden></span><canvas width="800" height="100" id="profile"')
  edit('</html>','<link rel="stylesheet" href="film-editor.css"><script src="film-timing.js"></script><script src="film-match.js"></script><script src="film-footage.js"></script></html>')
 })
 patch('studio.js',(edit,between)=>{
  edit('function detach() {','function detach() {\n  window.Footage?.reset();')
  edit('if (!file) return;\n  if (movieURL) URL.revokeObjectURL(movieURL);',
       'if (!file) return;\n  window.Footage?.reset();\n  if (movieURL) URL.revokeObjectURL(movieURL);')
  edit('if (!Number.isFinite(v.duration)) return detach();', 'if (!(v.duration>0&&Number.isFinite(v.duration))){detach();$("videoState").textContent="This file has no finite duration. Choose a seekable MP4.";return;}')
  edit('fmt(v.duration) + " · ready";','fmt(v.duration) + " · ready";\n    window.Footage.ready();')
  between('function showScene(a, d, grade) {','    try {\n      engine ??=',[
   'function showScene(a, d, grade) {',
   '  const pc=window.passScene?.(a);',
   '  if(window.Footage?.follow(a,d,pc)||pc)return;',
   '  const gl = rider.graphics !== "lite" && !rendererError && !!window.SwitchWorld;',
   '  $("video").hidden = true;',
   '  $("road").hidden = gl;',
   '  $("gl").hidden = !gl;',
   '  if (gl) {',
   ''
  ].join('\n'))
 })
 patch('link.js',edit=>{
  edit("$('video').hidden=$('road').hidden=$('gl').hidden=true;", "if(!$('video').classList.contains('filmOverlay'))$('video').hidden=true; $('road').hidden=$('gl').hidden=true;")
 })
 patch('app.js',(edit,between)=>{
  between('  if (\n    !view &&\n    !testRoute &&\n    movieURL &&','  if (real && free() && !native?.slope)',[
   '  if (!view && !testRoute && movieURL) {',
   '    if (!$("video").readyState) return statusMsg("Wait for the video to load or clear it.");',
   '    if (!window.Footage.begin())return;',
   '  }',''
  ].join('\n'))
 })
 for(const [file,content] of outputs)fs.writeFileSync(file,content)
}
module.exports=stage
if(require.main===module)stage(process.argv[2])
