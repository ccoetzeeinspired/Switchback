#include "DistrictStyle.h"
#include <cstdio>
#include <cassert>
int main(){
 using S=FLocalStyle;
 using D=S::Area;
 assert(S::Locate(true,18.46,-34.11,12)==D::FalseBay);
 assert(S::Locate(true,18.43,-33.91,4)==D::City);
 assert(S::Locate(true,18.39,-33.91,40)==D::Atlantic);
 assert(S::Locate(true,18.49,-33.97,220)==D::Garden);
 assert(S::Locate(false,18.39,-33.91,40)==D::Ordinary);
 assert(S::Locate(false,10.4,46.5,1520)==D::Mountain);
 assert(S::Key(1632.,-123.05)==S::Key(1632.01,-123.01));
 int Different=0;
 for(int I=0;I<12000;I++){
  const auto H=S::Key(I*.19-3200.,882.);
  const auto A=S::Choose(D::Mountain,H,105,6,10,0,0,0,0);
  assert(A.Home&&!A.Shop&&A.Cover==3&&A.Form==2&&A.Tree==18&&A.Rise>3.9);
  const auto B=S::Choose(D::Atlantic,H,210,6,10,1,1,0,0);
  assert(B.Home&&!B.Shop&&B.Form==1&&B.Rise==0);
  auto C=S::Choose(D::City,H,240,8,100,1,3,4,1);
  assert(C.Form==3&&C.Cover==4&&C.Rise<=3.1&&C.Home&&!C.Shop&&C.Wall==0xa56850);
  auto E=S::Choose(D::Ordinary,H,94,6,9,3,4,2,3);
  assert(E.Shop&&!E.Home&&E.Form==4&&E.Cover==2&&E.Glazing==3);
  auto F=S::Choose(D::FalseBay,H,140,6,8,4,0,0,0);
  assert(F.Workshop&&!F.Home&&!F.Shop);
  Different+=A.Wall!=B.Wall||A.Roof!=B.Roof;
 }
 assert(Different>10000);
 std::puts("Verified districts, roof proportions and 60000 tag combinations");
}
