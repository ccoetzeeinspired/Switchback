#include "StreetMath.h"
#include <cassert>
#include <cstdio>
using namespace SBStreet;
int main(){
 double S;
 assert(Arm(0.,0.,0.,20.,S)&&S==0.);
 assert(Arm(1.,15.,-.3,2.,S)&&std::abs(S-.1)<1.e-8);
 assert(!Arm(-10.,2.,10.,2.,S)); // parallel
 assert(!Arm(-7.,0.,7.,14.,S)); // skew
 assert(!Arm(0.,1.,0.,6.98,S)); // never reaches the sidewalk
 assert(!Arm(6.,1.,6.,15.,S)); // other position
 assert(!Separated(4.65*4.65+1.,.67));
 assert(Separated(5.2*5.2,.67));
 assert(!Separated(5.2*5.2,1.2));
 assert(Seed(430,-1)!=Seed(430,1));
 assert(Seed(430,-1)==Seed(430,-1));
 for(int I=0;I<17;I++){
  const double Range=I*.9125,Speed=std::sqrt(2.6*Range);
  double Last=Range,Speed0=Speed;
  for(int J=0;J<1500;J++){
   const double D=Approach(Range,J*.01,Speed);
   const double Delta=(Last-D)*100.;
   assert(D>=0.&&D<=Last+1.e-8&&Delta<=Speed+1.e-8);
   if(J>1)assert(Delta<=Speed0+1.e-7);
   Speed0=Delta;Last=D;
  }
  assert(Last==0.);
 }
 for(int I=4;I<=30;I+=2)for(int K=0;K<2;K++){
  const double Rate=K?3.17:1.12;
  auto Last=Patrol(I,Rate,0.);
  for(int J=1;J<=60000;J++){
   auto P=Patrol(I,Rate,.01*J);
   assert(P.Along>=-1.e-8&&P.Along<=I+1.e-8&&P.Speed>=0.&&P.Speed<=1.);
   const double Delta=P.Distance-Last.Distance;
   assert(Delta>=-1.e-8&&Delta<=Rate*.01+1.e-8);
   assert(std::abs(std::abs(P.Along-Last.Along)-Delta)<1.e-7);
   assert(std::cos(P.Turn-Last.Turn)>.9985);
   Last=P;
  }
 }
 std::puts("Verified gait, stops, approach geometry and swept clearance");
}
