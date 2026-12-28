// Construct a separate project. Never edit a running installation in-place.
const fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'../..'),out=path.join(root,'out')
const project=path.join(out,'Tarmac'),shaders=path.join(project,'ShadersAtlas')
const read=f=>fs.readFileSync(f,'utf8').replaceAll('\r','')
function save(dest,content){
 if(fs.existsSync(dest)&&fs.readFileSync(dest).equals(Buffer.from(content)))return
 fs.mkdirSync(path.dirname(dest),{recursive:true})
 fs.writeFileSync(dest,content)
}
function edit(s,a,b){
 if(s.split(a).length!==2)throw Error('Unexpected base near '+a.slice(0,100))
 return s.replace(a,()=>b)
}
function stage(warm=false){
 const base=path.join(out,'Meridian'),src='Source/Pass/'
 const patch=new Map()
 for(const folder of ['Source','Config']){
  for(const f of fs.readdirSync(path.join(base,folder),{recursive:true})){
   const full=path.join(base,folder,f)
   if(fs.statSync(full).isFile())patch.set((folder+'/'+f).replaceAll('\\','/'),read(full))
  }
 }
 patch.set('Pass.uproject',read(path.join(base,'Pass.uproject')))
 for(const f of ['materials.py','noise.hlsl','sky.hlsl','surface.hlsl','wind.hlsl'])
  patch.set('ShadersAtlas/'+f,read(path.join(out,'Atlas65/ShadersAtlas',f)))
 if(!warm)apply(patch,src)
 for(const [f,text]of patch)save(path.join(project,f),text)
 fs.mkdirSync(path.join(project,'Content/Pass'),{recursive:true})
}
function apply(patch,src){
 const local=f=>read(path.join(__dirname,f))
 const update=(file,...changes)=>patch.set(file,changes.reduce((s,[a,b])=>edit(s,a,b),patch.get(file)))
 update('ShadersAtlas/materials.py',
  ['def make(name, lit=False):',local('textures.py')+'\n\ndef make(name, lit=False):'],
  ['    inputs=[]','        nodes += [(key, u.MaterialExpressionTextureObject) for key in textures]\n    inputs=[]'],
  ['        if kind==u.MaterialExpressionVectorParameter:',
   '        if kind==u.MaterialExpressionTextureObject:\n            texture,sampler=textures[key]\n            node.set_editor_property("texture",texture)\n            node.set_editor_property("sampler_type",sampler)\n        if kind==u.MaterialExpressionVectorParameter:'])
 for(const f of ['Contact.inl','Paving.inl'])patch.set(src+f,local(f))
 const camber='[](double R){return .015*(1.65-FMath::Max(.18,FMath::Abs(R)));}'
 update(src+'Road.cpp',[' auto SetSurface=', ' auto Camber='+camber+';\n auto SetSurface='])
 update(src+'Riders.inl',['Mesh.Base=Point(D,State.Y,0);','Mesh.Base=Point(D,State.Y,('+camber+')(State.Y));'])
 update(src+'View.inl',['#include "Tracking.inl"','#include "Tracking.inl"\n#include "Contact.inl"'])
 update(src+'Furniture.inl',[
  'auto WPos=[&](double X,double Y,double Z){return Point(I+X,Y,Z);};',
  'auto WPos=[&](double X,double Y,double Z){return Point(I+X,Y,Z+Camber(Y));};'])
 function deck(file,start,end,base){
  const name=src+file, s=patch.get(name)
  const i=s.indexOf(start),j=s.indexOf(end,i+1)
  if(i<0||j<i)throw Error('Missing deck in '+file)
  update(name,[s.slice(i,j),base+' #include "Paving.inl"\n'])
 }
 deck('Peninsula.inl',' const double Wear=.99',' const double GroundHere=',
  ' SetSurface(24);Strip(-5.12,5.12,-.061,-.061,0xb6a183);\n')
 deck('Uplands.inl',' SetSurface(1);Strip(-3.94',' for(int S:{-1,1})','')
 update(src+'Peninsula.inl',[
  '  SetSurface(7);Strip(3.53*Y,3.65*Y,.015,.015,0xffc15b);\n  SetSurface(5);Strip(3.94*Y,4.17*Y,.001,-.04,0x766f62);',
  '  SetSurface(24);Strip(3.94*Y,4.17*Y,Camber(3.94),-.06,0x766f62);'])
 update(src+'Uplands.inl',[
  '  SetSurface(7);Strip(3.55*S,3.67*S,.015,.015,0xfff7da);\n  SetSurface(5);Strip(3.94*S,4.4*S,0,-.055,0xa59579);',
  '  SetSurface(24);Strip(3.94*S,4.4*S,Camber(3.94),-.055,0xa59579);'])
 update('Config/DefaultEngine.ini',['r.ReflectionMethod=0','r.ReflectionMethod=2\nr.SSR.Quality=3\nr.MaxAnisotropy=8'])
 update(src+'CoastMode.cpp',[' Post.VignetteIntensity=.28f;',[
  ' Post.VignetteIntensity=.24f;',
  ' Post.bOverride_ScreenSpaceReflectionQuality=true;',
  ' Post.ScreenSpaceReflectionQuality=70.f;',
  ' Post.bOverride_ScreenSpaceReflectionMaxRoughness=true;',
  ' Post.ScreenSpaceReflectionMaxRoughness=.46f;',
  ' Post.bOverride_ScreenSpaceReflectionIntensity=true;',
  ' Post.ScreenSpaceReflectionIntensity=FParse::Param(FCommandLine::Get(),TEXT("Eco"))?0.f:92.f;'
 ].join('\n')])
 const surface='ShadersAtlas/surface.hlsl'
 const hlsl=patch.get(surface)
 const i=hlsl.indexOf('[branch] if(layer==1 || layer==5 || layer==7){')
 const j=hlsl.indexOf('[branch] if(layer==2 || layer==6){')
 if(i<0||j<i)throw Error('Missing material layers')
 update(surface,[hlsl.slice(i,j),local('surface.hlsl')+'\n'])
}
if(require.main===module)stage(process.argv.includes('--warm'))
module.exports={stage,root,out,project,shaders,read,save,edit}
