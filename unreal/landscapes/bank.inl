// Sample on the same A-D diagonal as the terrain quad. Group pockets of
// understorey, leaving bridges, tidal water and busy pavements clear.
if(Close&&L<=2&&!Mapped.Bridge()&&Cover!=4&&(!Urban||Rail||L==2)){
 const uint32 LsSeed=uint32(FMath::RoundToInt(Left.X)) * 73856093u ^
                     uint32(FMath::RoundToInt(Left.Y)) * 19349663u;
 FRandomStream LsWild(int32(LsSeed&0x7fffffffu));
 const double LsGrove=.5+.26*sin(Left.X*.0013+Left.Y*.00091)+.24*cos(Left.Y*.0031);
 const bool LsRock=Cover==3||Bank>4.;
 const int LsBushes=LsGrove>.56?3:LsGrove>.24?1:0;
 for(int LsJ=0;LsJ<LsBushes;LsJ++){
  const double LsU=LsWild.FRandRange(.05f,.95f);
  const double LsV=LsWild.FRandRange(.10f,.93f);
  if(Urban&&!Rail&&LsV<.56)continue;
  const FVector LsAt=Left*(1.-FMath::Max(LsU,LsV))+NextRight*FMath::Min(LsU,LsV)
    +Right*FMath::Max(0.,LsU-LsV)+NextLeft*FMath::Max(0.,LsV-LsU);
  if(LsAt.Z<30.)continue;
  const int LsPick=LsRock&&LsWild.FRand()<.55f?9:LsWild.FRand()<.2f?1:LsWild.FRand()<.68f?11:5;
  const double LsSize=LsWild.FRandRange(.65f,1.65f)*(.66+.52*LsGrove);
  StationPlants.Plant(Corridor.Get(),LsPick,LsAt-Lift*LsSize*.12,LsSize,LsWild.FRandRange(.72f,1.13f),LsWild.FRand()*360.);
 }
}
