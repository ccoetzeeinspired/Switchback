// Stage after Habitat so the shoreline, terrain and roads share one origin.
module.exports=({dest,read,save,overlay})=>{
 const src='Source/Pass/',terrain=src+'Peninsula.inl',sea=src+'Coast.inl';
 const own=name=>read('unreal/summit/'+name);
 save(dest+src+'Littoral.inl',own('Littoral.inl'));
 overlay(terrain,'#include "Coast.inl"','#include "Littoral.inl"\n#include "Coast.inl"');
 overlay(terrain,'const double Z=Ground(XY,&Cover);','const double Z=Littoral(XY,&Cover);');
 overlay(terrain,'Position(XY,Z<.25?-2.:Z)','Position(XY,Z)');
 overlay(terrain,'D.Z,E.Z))<0)continue;','D.Z,E.Z))< -90.)continue;');
 // Preserve the dense inner grid used by Blocks. Spend more outer cells
 // resolving headlands visible from nearby roads and the aerial camera.
 overlay(terrain,'K<=80?416.+(K-Inner)*48.:1760.+(K-80)*384.',
  'K<=76?416.+(K-Inner)*24.:K<=88?992.+(K-76)*96.:2144.+(K-88)*552.');
 overlay(sea,'const double Ht=Ground(P);','const double Ht=Littoral(P);');
 overlay(sea,'Ht<.25?-2.:Ht,Tide+SwellAt(P),Ht>=.25?1.:0.',
  'Ht,Tide+SwellAt(P),FMath::Clamp((Ht+2.)/2.9,0.,1.)');
 // Assign each shared corner its own shallow-water weight, eliminating
 // flat square colour patches in aerial views. Glints and foam keep Y=0.
 const first=read(dest+sea);
 const region=first.slice(first.indexOf('  const double Proximity='),first.indexOf('  if(B.XY.X-A.XY.X'));
 if(!region.startsWith('  const double Proximity=')||!region.includes('Quad(SeaVertex'))throw Error('Ocean surface changed');
 overlay(sea,region,`  Quad(SeaVertex(A),SeaVertex(B),SeaVertex(D),SeaVertex(E),Deep);
  auto WaterCorner=[&](const FTidalSite& Site,int Corner){
   const double Curl=.5+.5*sin(.012*Site.XY.X+.016*Site.XY.Y+1.7*cos(.011*Site.XY.Y));
   uint32 Tint=BlendSea(Deep,Shelf,.14+.18*Curl+2.2*Site.Near);
   Tint=BlendSea(Tint,Breaker,(Site.Near-.16)*2.7);
   auto SeaChannel=[&](int Shift){
    const double Value=double((Tint>>Shift)&255)/255.;
    return uint8(255.*Value*Value+.5);
   };
   C[C.Num()-4+Corner]=FColor(SeaChannel(16),SeaChannel(8),SeaChannel(0));
   UV[UV.Num()-4+Corner].Y=Site.Near;
  };
  WaterCorner(A,0);WaterCorner(B,1);WaterCorner(D,2);WaterCorner(E,3);
`);
 overlay('ShadersAtlas/surface.hlsl',
  'extra=lerp(base,float3(.71,.848,.831),saturate(foam*(.7+.56*r2)+crest));',own('Surf.hlsl'));
};
