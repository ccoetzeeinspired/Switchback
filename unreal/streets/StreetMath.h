#pragma once
#include <cmath>
#include <cstdint>

// All inputs in metres or seconds. No frame counters or trainer feedback.
namespace SBStreet {
constexpr double Pi=3.14159265358979323846;
inline double Clamp(double X,double A=0.,double B=1.){return X<A?A:X>B?B:X;}
inline double Ease(double T){T=Clamp(T);return T*T*(3.-2.*T);}
inline uint32_t Seed(int D,int Side){
 uint32_t N=uint32_t(D)*0x9e3779b1u+(Side>0?0x773dea19u:0xc738ad13u);
 N=(N^(N>>16))*0x7feb352du;N=(N^(N>>15))*0x846ca68bu;
 return N^(N>>16);
}
// A cyclist's course is closed. Cross traffic never goes past the hold line.
// The first half of the approach cruises, the second brakes to a standstill.
inline double Approach(double Range,double Age,double Cruise){
 if(Range<=0.||Cruise<=0.)return 0.;
 const double U=Clamp(Age*Cruise/(1.5*Range));
 return Range*(U<=1./3.?1.-1.5*U:1.125*(1.-U)*(1.-U));
}
struct Step {double Along,Turn,Speed,Distance;};
inline Step Patrol(double Length,double Velocity,double T){
 // Round both reversals with a cosine ramp. The walked distance drives gait,
 // including the parts of each stride spent decelerating into a turn.
 const double Ramp=.72,Travel=Length/Velocity+Ramp,Period=Travel+.92;
 // Derive phase and accumulated distance from one cycle index. fmod
 // and floor can round opposite ways on an exact boundary.
 const double Loops=std::floor(T/(2.*Period));
 const double Time=T-Loops*(2.*Period);
 const bool Back=Time>=Period;
 const double P=Back?Time-Period:Time;
 const double Out=Clamp(P,0.,Travel),R=Out>Travel*.5?Travel-Out:Out;
 const double S=R<Ramp?.5*(R-Ramp*std::sin(Pi*R/Ramp)/Pi):R-.5*Ramp;
 const double M=Out>Travel*.5?Length-S*Velocity:S*Velocity;
 const double Blend=.5-.5*std::cos(Pi*Clamp(R/Ramp));
 return {Back?Length-M:M,Pi*((Back?1.:0.)+Ease((P-Travel)/.92)),Blend,M+(Back?Length:0.)+Loops*2.*Length};
}
// Local intersection of one mapped arm with the route's 7 m side line.
// Lane metadata and bearings are illustrative. Reject skew and parallel roads.
inline bool Arm(double X,double Y,double X1,double Y1,double& Slope){
 if(Y>Y1){double A=X;X=X1;X1=A;A=Y;Y=Y1;Y1=A;}
 if(Y>7.||Y1<7.||Y1-Y<.75)return false;
 Slope=(X1-X)/(Y1-Y);
 return std::abs(Slope)<.48&&std::abs(X+(7.-Y)*Slope)<=1.16;
}
inline bool Separated(double GapSquared,double Radius){
 // The corridor samples are at most 2 m apart. Inflate the squared
 // radius by 1 m² to cover the midpoint between two samples.
 return GapSquared>(3.99+Radius)*(3.99+Radius)+1.;
}
}
