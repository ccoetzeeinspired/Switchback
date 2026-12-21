// Instance the imported canopy on Atlantic pavements. Scale by street station.
if(Urban&&Close&&GeoAtlantic&&I%24==0&&Earth->Tri.Num()){
 const FVector Foot=Local(0,6.65,-.26);
 const double Angle=I*.817+S;
 const double R=cos(Angle),Q=sin(Angle),Scale=810.+180.*sin(I*.043);
 const int First=V.Num();
 for(int J=0;J<Earth->Palm.Num();J++){
  const FVector M=Earth->Palm[J];
  V.Add(Foot+FVector(R*M.X-Q*M.Y,Q*M.X+R*M.Y,M.Z)*Scale);
  UV.Add(FVector2D(3,FMath::Square(M.Z)*1.4));
  const FColor P=Earth->Hues[J];
  C.Add(FColor(P.R*P.R/255,P.G*P.G/255,P.B*P.B/255));
 }
 for(int J=0;J<Earth->Tri.Num();J+=3){
  int A=First+Earth->Tri[J],B=First+Earth->Tri[J+1],D=First+Earth->Tri[J+2];
  T.Append({A,B,D,D,B,A});
 }
}
