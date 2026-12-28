#pragma once
// The perpendicular bisector is the last place on a road normal that is
// closer to this station than the neighbouring arm of a bend. Work in metres.
struct FSetback {
 double Left=20.,Right=20.;
 constexpr void Consider(double Squared,double Lateral){
  if(Squared<1.||Squared>1600.)return;
  if(Lateral>0.&&Squared<2.*Right*Lateral)Right=Squared/(2.*Lateral);
  if(Lateral<0.&&Squared< -2.*Left*Lateral)Left=-Squared/(2.*Lateral);
 }
 // Adjacent cross sections must both advance. A centreline sample alone
 // cannot detect the intersection of two normals inside a sharp apex.
 constexpr void Intersect(double Along,double Turn){
  if(Turn>0.&&Along>0.&&.88*Along<Right*Turn)Right=.88*Along/Turn;
  if(Turn<0.&&Along>0.&&.88*Along< -Left*Turn)Left=-.88*Along/Turn;
 }
 constexpr double Limit(double Sign0)const{return Sign0<0.?Left:Right;}
 constexpr double Width(double Side0)const{
  const double Clear0=Limit(Side0)-.17;
  return Clear0<2.12?2.12:Clear0>5.30?5.30:Clear0;
 }
 constexpr double Offset(double R0)const{
  const double Abs0=R0<0.?-R0:R0;
  // Keep the centre and rider tracks intact. Only compress the inside
  // edge past 1.73 m when the shoulder would fold through another branch.
  if(Abs0<=1.73)return R0;
  const double W0=Width(R0);
  const double Scale0=(W0-1.73)/(5.30-1.73);
  return (R0<0.?-1.:1.)*(1.73+(Abs0-1.73)*Scale0);
 }
};
