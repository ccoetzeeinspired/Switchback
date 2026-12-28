// Sink the ballast into THIS terrain surface. An arbitrary deep vertical skirt
// can cross the road below it on stacked hairpins and bridges.
const double RsSpace=FMath::Min(RsBeginLimits.Limit(S),RsEndLimits.Limit(S));
const bool RsPinch=RsSpace<5.53;
auto RsToe=[&](int D0,const FSetback& Limits0){
 const double R0=FMath::Max(Limits0.Width(S)+.035,Limits0.Limit(S)-.21);
 const FVector P0=Point(D0,R0*S,0.);
 const double Z0=FMath::Clamp(RsLandZ(P0)-P0.Z-65.,-3800.,-44.);
 return FVector(P0.X,P0.Y,P0.Z+Z0);
};
const FVector RsLipA=Point(I,RsBeginLimits.Width(S)*S,-.11);
const FVector RsLipB=Point(I+2,RsEndLimits.Width(S)*S,-.11);
const FVector RsToeA=RsToe(I,RsBeginLimits),RsToeB=RsToe(I+2,RsEndLimits);
const bool RsCliff=RsLipA.Z-RsToeA.Z>425||RsLipB.Z-RsToeB.Z>425||RsPinch;
SetSurface(RsCliff?2:6);
Quad(RsLipA,RsLipB,RsToeB,RsToeA,RsCliff?0x897764:0x79814d,.85,.83);
SetSurface(0);
if(RsPinch)continue;
