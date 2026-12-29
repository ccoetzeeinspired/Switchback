// Both sides can terminate independently at a T junction. Work in the
// route's local tangent frame to support reversed and cut road profiles.
if(Row.Type>0&&Row.Type<5&&!(Row.Flags&10)){
 const FVector2D Lateral(-Tangent.Y,Tangent.X);
 for(int Hand=0;Hand<2;Hand++){
  const double Sign0=Hand?1.:-1.;
  const FVector2D End0(Row.ToX,Row.ToY);
  double Slope0=0.;
  if(!SBStreet::Arm((A-P)|Tangent,((A-P)|Lateral)*Sign0,(End0-P)|Tangent,((End0-P)|Lateral)*Sign0,Slope0))continue;
  const double Extent=FMath::Max(((A-P)|Lateral)*Sign0,((End0-P)|Lateral)*Sign0);
  const int Reach=FMath::Clamp(int(Extent),8,32);
  if(Reach>Item.Reach[Hand]){
   Item.Reach[Hand]=uint8(Reach);
   Item.Skew[Hand]=int8(FMath::RoundToInt(100.*Slope0));
   Item.Entry[Hand]=!(Row.Flags&4)||((End0-A)|Lateral)*Sign0<0.;
  }
 }
}
