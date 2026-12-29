// Shared vertices prevent duplicated colours or shading seams between faces.
// Encode the positive-hemisphere normal in spare fractions of the layer key.
// With unequal cell spacings use a central difference weighted by the
// opposite interval so a change in grid pitch doesn't crease the ridgeline.
auto LsRelief=[&](int Width0,int Layer0,auto LsPoint,auto LsPaint){
 const int Base0=V.Num();
 auto Slope=[](const FVector& Lo,const FVector& Mid,const FVector& Hi){
  const double A=(Mid-Lo).Size2D(),B=(Hi-Mid).Size2D();
  if(A<.01)return (Hi.Z-Mid.Z)/B;
  if(B<.01)return (Mid.Z-Lo.Z)/A;
  return ((Mid.Z-Lo.Z)*B/A+(Hi.Z-Mid.Z)*A/B)/(A+B);
 };
 for(int Row0=0;Row0<Width0;Row0++)for(int Col0=0;Col0<Width0;Col0++){
  const int Key0=Row0*Width0+Col0;
  const FVector Site0=LsPoint(Key0);
  const double Xs=Slope(LsPoint(Col0?Key0-1:Key0),Site0,LsPoint(Col0+1<Width0?Key0+1:Key0));
  const double Ys=Slope(LsPoint(Row0?Key0-Width0:Key0),Site0,LsPoint(Row0+1<Width0?Key0+Width0:Key0));
  const FVector Normal0=FVector(-Xs,-Ys,1.).GetSafeNormal();
  V.Add(Site0);
  UV.Add(FVector2D(Layer0+.41*Normal0.X,Normal0.Y));
  C.Add(LsPaint(Key0));
 }
 return Base0;
};
auto LsFace=[&](int Key0,int Width0){
 const int D0=Key0+Width0+1;
 T.Append({Key0,Key0+1,D0,Key0,D0,D0-1,D0,Key0+1,Key0,D0-1,D0,Key0});
};
