// Called after the Vélum overlays. The same route-local seed survives chunk rebuilds.
module.exports=({dest,read,save,overlay})=>{
 const src='Source/Pass/',terrain=src+'Peninsula.inl';
 const file=name=>read('unreal/pulse/'+name);
 save(dest+src+'Spectators.inl',file('Spectators.inl'));
 overlay(terrain,'  if(Esplanade){','  #include "Spectators.inl"\n  if(Esplanade){');
 // Keep the geologic cutting. Reserve just the planted strip around crowd feet.
 const helper=read(dest+src+'Granite.inl').match(/auto BendTips=\[&\][^]*?\n \};/);
 if(!helper)throw Error('Missing vegetation helper');
 overlay(src+'Granite.inl',helper[0],'');
 overlay(src+'Granite.inl','if(Upland||Botany.FRand()<.22f){',helper[0]+'\n if(!CrowdStation){\n if(Upland||Botany.FRand()<.22f){');
 overlay(src+'Granite.inl','// Leaning pines','}\n // Leaning pines');
 overlay('ShadersAtlas/wind.hlsl','return float3(0,0,0);',file('Cheers.hlsl')+'\nreturn float3(0,0,0);');
};
