// Install after the Atlas earth overlays, with the same GPX grid coordinates.
module.exports=({dest,read,save,overlay})=>{
 const src='Source/Pass/';
 save(dest+src+'Promenade.inl',read('unreal/habitat/Promenade.inl'));
 const marker='const bool Urban=Cover==2&&FMath::Abs(Bank)<6.;';
 overlay(src+'Peninsula.inl',marker,`const double SeaLon=18.25+.385*From.CenterCm.X*.01/Width,SeaLat=-33.83-.56*From.CenterCm.Y*.01/Depth;
  const bool Esplanade=SeaLon>18.378&&SeaLon<18.3994&&SeaLat> -33.92132&&SeaLat< -33.9056&&
   Y*(From.RightCm.X+From.RightCm.Y)<0.;
  const bool Urban=Esplanade||(Cover==2&&FMath::Abs(Bank)<6.);`);
 const seam='// Endpoints are independent of segment classification';
 overlay(src+'Peninsula.inl',seam,`if(Esplanade){
   #include "Promenade.inl"
   continue;
  }
  `+seam);
 overlay('ShadersAtlas/surface.hlsl','float cloudShade=',
  'if(layer==13)extra+=float3(1.,.65,.28)*(.09+.48*gold+1.8*blue);\nfloat cloudShade=');
};
