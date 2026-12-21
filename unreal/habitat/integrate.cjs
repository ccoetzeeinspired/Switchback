module.exports=ctx=>{
 require('../earth/integrate.cjs')(ctx);
 const {dest,read,save,overlay}=ctx,src='Source/Pass/';
 for(const f of ['Riders.inl','Balconies.inl'])save(dest+src+f,read('unreal/habitat/'+f));
 const r=read(dest+src+'Region.h');
 const parser=r.slice(r.indexOf('  if(FFileHelper'),r.indexOf('  At=0;'));
 overlay(src+'Region.h',' TArray<int> Tri;', ' TArray<int> Tri,PineIndices;\n TArray<FVector> Pine;\n TArray<FColor> PineColour;');
 overlay(src+'Region.h',parser,parser+'  At=0;Raw.Reset();\n'+parser.replace('palm.bin','pine.bin').replaceAll('Palm','Pine').replaceAll('Hues','PineColour').replaceAll('Tri.','PineIndices.'));
 const pine=read('unreal/earth/Palm.inl').replace(/^[^]*?if\(Urban.*?\{/,'if(Tree&&Earth->PineIndices.Num()){').replaceAll('Earth->Palm','Earth->Pine').replaceAll('Earth->Tri','Earth->PineIndices').replaceAll('Earth->Hues','Earth->PineColour').replace('810.+180.','675.+120.').replace('6.65,-.26','7.35,-.34');
 overlay(src+'Peninsula.inl','if(Tree){',pine+'else if(Tree){');
 const loop='for(int J=0;J<B.Line.Num();J++){';
 overlay(src+'Blocks.inl',loop,'double Winding=0;for(int L=0;L<B.Line.Num();L++){auto U0=B.Line[L],U1=B.Line[(L+1)%B.Line.Num()];Winding+=U0.X*U1.Y-U0.Y*U1.X;}\n  '+loop);
 overlay(src+'Blocks.inl','auto Roof=','  #include "Balconies.inl"\n   auto Roof=');
 require('./shore.cjs')(ctx);
};
