// Only the 2 m cross sections need these bounds. Reuse the end as the next start.
auto RsSetbackAt=[&](int D0){
 FSetback Limits0;
 if(!Corridor||Corridor->Invalid||D0<0||D0>Length)return Limits0;
 const FVector2D Here0=FVector2D(Point(D0,0.,0.))*.01;
 const FVector2D Axis0=FVector2D(Point(D0,1.,0.))*.01-Here0;
 for(int Delta0:{-2,2}){
  const FVector2D K0=FVector2D(Point(D0+Delta0,0.,0.))*.01;
  const FVector2D Cross0=FVector2D(Point(D0+Delta0,1.,0.))*.01-K0;
  const FVector2D Forward0=FVector2D(Cross0.Y,-Cross0.X)*(Delta0*.5);
  Limits0.Intersect((K0-Here0)|Forward0,Axis0|Forward0);
 }
 const FIntPoint Lo0=Corridor->Cell(Here0-FVector2D(40.,40.)),Hi0=Corridor->Cell(Here0+FVector2D(40.,40.));
 for(int X0=Lo0.X;X0<=Hi0.X;X0++)for(int Y0=Lo0.Y;Y0<=Hi0.Y;Y0++){
  if(const auto* Bin0=Corridor->Cells.Find(FIntPoint(X0,Y0))){
   for(const auto& Other0:*Bin0){
    const FVector2D Diff0=Other0-Here0;
    Limits0.Consider(Diff0.SizeSquared(),Axis0|Diff0);
   }
  }
 }
 return Limits0;
};
auto RsGridCell=[&](double Offset0){
 int Lo0=0,Hi0=Span-1;
 while(Hi0>Lo0+1){
  const int Pivot0=(Lo0+Hi0)/2;
  if(Axis[Pivot0]<Offset0)Lo0=Pivot0;else Hi0=Pivot0;
 }
 return Lo0;
};
auto RsLandZ=[&](FVector Pos0){
 const FVector2D XY0=FVector2D(Pos0)*.01-Anchor;
 const int X0=RsGridCell(XY0.X),Y0=RsGridCell(XY0.Y);
 const double Tx0=Unit((XY0.X-Axis[X0])/(Axis[X0+1]-Axis[X0]));
 const double Ty0=Unit((XY0.Y-Axis[Y0])/(Axis[Y0+1]-Axis[Y0]));
 const int N0=Y0*Span+X0;
 const double A0=MapCells[N0].P.Z,B0=MapCells[N0+1].P.Z;
 const double C0=MapCells[N0+1+Span].P.Z,D0=MapCells[N0+Span].P.Z;
 // The same diagonal as the two triangles in the terrain quad.
 return Tx0>=Ty0?A0+(B0-A0)*Tx0+(C0-B0)*Ty0:A0+(D0-A0)*Ty0+(C0-D0)*Tx0;
};
FSetback RsEndLimits=RsSetbackAt(FMath::Max(-96,Start-192));
