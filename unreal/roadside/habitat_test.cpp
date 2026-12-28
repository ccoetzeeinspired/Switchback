// Standalone, no SDK headers or executable required. Compile with /Zs or -fsyntax-only.
#include "Habitat.h"
#include "Setback.h"
constexpr bool Hairpin(){
 FSetback test;
 test.Consider(12.,0.);
 test.Consider(1.e-12,-1.e-6);
 if(test.Left!=20.||test.Right!=20.)return false;
 // Opposite arm 9 m to the right. Keep the outside of the climb unchanged.
 test.Consider(81.,9.);
 if(test.Left!=20.||test.Right!=4.5||test.Width(1.)>4.5)return false;
 if(test.Offset(-5.3)!=-5.3||test.Offset(1.65)!=1.65)return false;
 if(test.Offset(5.3)>=4.5||test.Offset(3.94)<=3.)return false;
 test.Consider(25.,-5.);
 test.Intersect(1.994,.785);
 if(test.Offset(5.3)*.785>=1.994||test.Offset(3.94)>=2.3)return false;
 if(test.Offset(-5.3)<-2.51||test.Offset(-1.65)!=-1.65)return false;
 for(int i=-52;i<52;i++)if(test.Offset(i*.1)>=test.Offset((i+1)*.1))return false;
 return true;
}
static_assert(Hairpin());
constexpr auto Site(int cover, double rise=0, double end=0, double elevation=0, bool cape=false, bool historic=false, bool bridge=false, bool gravel=false, bool street=false) {
 return FShoulderSite::At(cover,rise,end,elevation,cape,false,historic,bridge,gravel,street);
}
static_assert(Site(2).Paved);
static_assert(!Site(2,0,0,0,false,false,false,true).Paved);
static_assert(Site(-1,0,0,0,false,false,false,false,true).Paved);
static_assert(Site(4).Beam);
static_assert(Site(0,-4.,-4.,0,true,true).Stone);
static_assert(!Site(0,-4.,-4.,0,true,true).Beam);
static_assert(Site(2,-4.,-4.,0,true,true,true).Beam);
static_assert(!Site(2,-4.,-4.,0,true,true,true).Stone);
static_assert(Site(0,0,10).Retain && Site(0,10,0).Retain);
static_assert(!Site(0,0,10,0,true).Retain);
static_assert(Site(0,0,0,2200).Bare && !Site(1,0,0,2200).Bare);
static_assert(Site(6).Snow && Site(3).Bare);
static_assert(Site(0,0,0,15,true).CapeScrub && !Site(1,0,0,15,true).CapeScrub);
static_assert(!Site(0,0,0,15,false).CapeScrub);
constexpr bool ConflictFree(int cover){
 for(int flags=0;flags<32;++flags)for(int slope=-6;slope<=8;slope+=2){
  auto s=Site(cover,slope,slope+2,900,flags&1,flags&2,flags&4,flags&8,flags&16);
  if(int(s.Paved)+s.Beam+s.Stone+s.Retain>1)return false;
  if(s.Bridge&&!s.Beam)return false;
  if(s.CapeScrub&&!(flags&1))return false;
 }
 return true;
}
static_assert(ConflictFree(-1)&&ConflictFree(0)&&ConflictFree(1)&&ConflictFree(2));
static_assert(ConflictFree(3)&&ConflictFree(4)&&ConflictFree(5)&&ConflictFree(6));
