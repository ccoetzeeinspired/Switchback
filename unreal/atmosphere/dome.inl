// Radiance is evaluated per view ray. A small two-sided sphere is enough.
// Keep the legacy camera radius so distant terrain and water still win depth.
void ACoastMode::MakeSky(){
 constexpr int Sides=64,Rows=32;
 TArray<FVector> V;
 TArray<int32> T;
 for(int J=0;J<=Rows;J++){
  const double Elevation=PI*(J/double(Rows)-.5);
  for(int I=0;I<Sides;I++){
   const double Az=I*2.*PI/Sides;
   const FVector Ray(cos(Az)*cos(Elevation),sin(Az)*cos(Elevation),sin(Elevation));
   V.Add(Ray*3300000.);
   if(!J)continue;
   const int A=(J-1)*Sides+I,B=(J-1)*Sides+(I+1)%Sides;
   if(J>1)T.Append({A,B,A+Sides});
   if(J<Rows)T.Append({A+Sides,B,B+Sides});
  }
 }
 Atmosphere->CreateMeshSection(0,V,T,{},{},{},{},false);
}
