#pragma once

// Packed land cover: open, woodland, built, bare, water, crops, snow.
// Keep this independent of Unreal so the same rules can be tested offline.
struct FShoulderSite {
 bool Paved,Beam,Stone,Retain,Bare,Wood,CapeScrub,Bridge,Snow;
 static constexpr FShoulderSite At(int Cover,double Rise,double NextRise,double Elevation,
    bool IsCape,bool Seafront,bool Historic,bool OnBridge,bool Gravel,bool Street){
  const bool Guard=OnBridge||Cover==4||Rise<(IsCape?-3.:-4.4);
  const bool SeaWall=Guard&&Historic&&!OnBridge;
  const bool Pave=!Guard&&!Gravel&&(Seafront||((Cover==2||(Cover<0&&Street))&&Rise<6.&&Rise> -6.));
  const bool Retaining=!IsCape&&!Pave&&!Guard&&(Rise>4.8||NextRise>4.8);
  const bool Snow=Cover==6;
  const bool Wood=Cover==1;
  const bool Sparse=Snow||Cover==3||(!Wood&&Elevation>2050.);
  return {Pave,Guard&&!SeaWall,SeaWall,Retaining,Sparse,Wood,IsCape&&!Wood&&!Pave,OnBridge,Snow};
 }
};
