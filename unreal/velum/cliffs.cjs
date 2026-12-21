// Vélum's cutting is confined to the Chapman's Peak road corridor.
// The route may start at any station or run in reverse.
module.exports=({dest,read,save,overlay})=>{
 const src='Source/Pass/',granite=src+'Granite.inl';
 for(const f of ['Escarpment.inl','Proteas.inl'])save(dest+src+f,read('unreal/velum/'+f));
 overlay(granite,'if(Close && !Urban){',`const bool CapeCut=SeaLon>18.341&&SeaLon<18.383&&SeaLat> -34.103&&SeaLat< -34.049;
if(Close && (!Urban || CapeCut)){`);
 overlay(granite,'if(Upland){',`if(CapeCut && !Rail && Bank>.65){
  #include "Escarpment.inl"
 }else if(Upland&&!CapeCut){`);
 overlay(granite,'// Leaning pines',`if(CapeCut){
  #include "Proteas.inl"
 }
 // Leaning pines`);
 overlay(granite,'if(!Rail&&Cover!=4&&I%8==0', 'if(!CapeCut&&!Rail&&Cover!=4&&I%8==0');
 overlay('ShadersAtlas/surface.hlsl','[branch] if(layer==3){',
  read('unreal/velum/Strata.hlsl')+'\n[branch] if(layer==3){');
};
