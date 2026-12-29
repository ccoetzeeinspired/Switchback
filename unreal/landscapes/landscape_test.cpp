#include "Landscape.h"

constexpr bool CheckGrid(bool Cape,int Half,int Core,int Step){
 double Previous=0.;
 for(int K=1;K<=Half;++K){
  const double P=Cape?FLandscape::CapeAxis(K):FLandscape::InlandAxis(K);
  if(P<=Previous||P-Previous<Step)return false;
  if(K<=Core&&P!=Step*K)return false;
  Previous=P;
 }
 return Previous==(Cape?10720.:7392.);
}
static_assert(CheckGrid(true,177,52,8));
static_assert(CheckGrid(false,154,64,4));
static_assert(FLandscape::CapeAxis(134)==2944.);
static_assert(FLandscape::InlandAxis(124)==1376.);
// Two lanes running in parallel inside the planted verge, in either direction.
static_assert(!FLandscape::DrawStreet(7.,8.,6.,5.));
static_assert(!FLandscape::DrawStreet(8.,7.,6.,5.));
static_assert(!FLandscape::DrawStreet(.1,3.9,3.,4.));
static_assert(FLandscape::DrawStreet(4.,10.,6.,6.));
static_assert(FLandscape::DrawStreet(18.,18.,6.,6.));
// Low fronds and branches need their full radius. Upper canopies overhang.
static_assert(FLandscape::CrownRadius(18,1.,1.)>=3.59);
static_assert(FLandscape::CrownRadius(16,.65,1.)>=3.99);
static_assert(FLandscape::CrownRadius(16,1.,1.)<1.);
static_assert(FLandscape::CrownRadius(14,.5,1.)>=6.97);
static_assert(FLandscape::CrownRadius(12,1.,1.)>1.8);
