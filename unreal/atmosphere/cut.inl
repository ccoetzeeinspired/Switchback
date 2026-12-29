// Relax artificial ridges at the outer edge of a road cut. Never raise a
// vertex or move a shoreline. DEM and ride heights remain read-only.
{
 constexpr int Reach=Inner-1;
 const int Low=HalfGrid-Reach,High=HalfGrid+Reach;
 TArray<double> NextZ;
 NextZ.SetNumUninitialized((2*Reach+1)*(2*Reach+1));
 for(int Pass0=0;Pass0<2;Pass0++){
  int Slot0=0;
  for(int Y0=Low;Y0<=High;Y0++)for(int X0=Low;X0<=High;X0++){
   const int Slot=Y0*Side+X0;
   const auto& Here=Cells[Slot];
   const double SourceZ=Here.Vertex.Z;
   double Result=SourceZ;
   if(SourceZ>270.&&Here.Cover!=4&&Here.Trim<50.){
    const double CrossZ=Cells[Slot-1].Vertex.Z+Cells[Slot+1].Vertex.Z+Cells[Slot-Side].Vertex.Z+Cells[Slot+Side].Vertex.Z;
    const double CornersZ=Cells[Slot-1-Side].Vertex.Z+Cells[Slot+1-Side].Vertex.Z+Cells[Slot-1+Side].Vertex.Z+Cells[Slot+1+Side].Vertex.Z;
    const double Mean=(2.*CrossZ+CornersZ)/12.;
    const double Falloff=FMath::Clamp((50.-Here.Trim)/24.,0.,1.);
    const double Weight=Falloff*FMath::Clamp((SourceZ-270.)/340.,0.,1.);
    Result-=Weight*FMath::Clamp((SourceZ-Mean)*.74,0.,160.);
   }
   NextZ[Slot0++]=Result;
  }
  Slot0=0;
  for(int Y0=Low;Y0<=High;Y0++)for(int X0=Low;X0<=High;X0++)Cells[Y0*Side+X0].Vertex.Z=NextZ[Slot0++];
 }
}
