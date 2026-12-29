#pragma once
// Aligned with the immutable slot pairs in models.py. Keep the math free of
// Unreal types so the same decisions are executable in the native unit suite.
struct FLandscape {
 static constexpr double CapeAxis(int K){
  return K<=52?K*8.:K<=82?416.+(K-52)*16.:K<=110?896.+(K-82)*32.:
         K<=134?1792.+(K-110)*48.:K<=158?2944.+(K-134)*96.:5248.+(K-158)*288.;
 }
 static constexpr double InlandAxis(int K){
  return K<=64?K*4.:K<=84?256.+(K-64)*8.:K<=104?416.+(K-84)*16.:
         K<=124?736.+(K-104)*32.:K<=138?1376.+(K-124)*64.:2272.+(K-138)*320.;
 }
 static constexpr bool DrawStreet(double StartM,double EndM,double SpanM,double LengthM){
  // Retain junctions, discard parallel ribbons infringing on the riding
  // surface, the verge or the first row of street trees.
  if(StartM<4.3&&EndM<4.3)return false;
  const double Edge=9.+SpanM*.5;
  return (StartM>=Edge&&EndM>=Edge)||StartM-EndM>LengthM*.58||EndM-StartM>LengthM*.58;
 }
 static constexpr double CrownRadius(int Wood,double Vertical,double Horizontal){
  constexpr double Lowest[]={4.10,5.07,4.15,1.,4.15,3.81};
  constexpr double Radius[]={5.47,6.98,4.,3.60,6.48,6.62};
  const int Pair=(Wood-12)/2;
  return (Lowest[Pair]*Vertical<3.15?Radius[Pair]:(Wood==16?.98:1.82))*Horizontal;
 }
};
