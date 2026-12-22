// Overlay the last packaged renderer. Keep the working 6.8 installation intact.
const fs=require('node:fs'),path=require('node:path');
process.chdir(path.resolve(__dirname,'../..'));
const root='out/Apex90/',src='out/Atlas65/';
for(const file of ['Config','Source','Pass.uproject'])fs.cpSync(src+file,root+file,{recursive:true});
const stage='Saved/Atlas/Windows';
if(!fs.existsSync(root+stage+'/Pass.exe'))fs.cpSync(src+stage,root+stage,{recursive:true});
const read=f=>fs.readFileSync(f,'utf8').replace(/\r/g,'');
function modify(file,callback){
 const f=root+'Source/Pass/'+file;
 let s=read(f);
 callback((a,b)=>{if(!s.includes(a))throw Error('Unexpected Works source near '+a);s=s.replace(a,()=>b)});
 fs.writeFileSync(f,s);
}
modify('CoastMode.h',edit=>edit(' TArray<double> CrankPhases;', ' TArray<uint8> Athlete;\n TArray<double> CrankPhases;'));
modify('CoastMode.cpp',edit=>{
 const key=' TArray<uint8> Map;';
 edit(key,read('unreal/apex/load.inl')+'\n'+key);
});
modify('Riders.inl',edit=>{
 edit('  bool Close=false','  const TArray<uint8>* Clip=nullptr;\n  bool Close=false');
 edit('   const double SeatRise=(Tall-1.)*.69;', '   const bool Hero=Slot==0&&Clip;\n   const double SeatRise=Hero?.051:(Tall-1.)*.69;');
 edit('   Rod(Stem,V3(.55,0,.859)', '   Rod(Stem,V3(.55,0,Hero?.906:.859)');
 edit('   const double HalfBar=Cockpit', '   const double HalfBar=Hero?.201:Cockpit');
 edit('HalfBar*Side*U,.859+.008*U*U','HalfBar*Side*U,(Hero?.906:.859)+.008*U*U');
 edit('   // Pedalling style is blended',read('unreal/apex/draw.inl')+'\n   // Pedalling style is blended');
 edit(' FBunchMesh Mesh;', ' FBunchMesh Mesh;\n if(!Athlete.IsEmpty())Mesh.Clip=&Athlete;');
 edit(' Mesh.Reindex=Layout!=RiderTopology;', ' if(Mesh.Clip&&Visible.Contains(0))Layout+=10000000;\n Mesh.Reindex=Layout!=RiderTopology;');
 edit('const double StrokeBank=-','const double StrokeBank=Mesh.Clip&&!Id?-.057*Blend.X*cos(CrankPhases[Id]):-');
});
