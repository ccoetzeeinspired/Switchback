// Persistent world-aligned clusters from mapped forest cells. Avoid the
// entire route corridor so hairpins cannot disappear under nearby trees.
int GroveBudget=360;
for(int GY=-36;GY<36&&GroveBudget;GY++)for(int GX=-36;GX<36&&GroveBudget;GX++){
 const int N0=(HalfGrid+GY)*Side+HalfGrid+GX;
 if(Cells[N0].Cover!=1)continue;
 const FVector G0=Cells[N0].Vertex,G1=Cells[N0+1].Vertex,G2=Cells[N0+Side+1].Vertex,G3=Cells[N0+Side].Vertex;
 const int X0=FMath::RoundToInt(G0.X/800.),Y0=FMath::RoundToInt(G0.Y/800.);
 const uint32 GeoSeed=uint32(X0)*73856093u^uint32(Y0)*19349663u;
 if(GeoSeed%3!=1||G0.Z<50||FMath::Abs(G0.Z-G2.Z)>850.)continue;
 FRandomStream GroveRandom(int32(GeoSeed&0x7fffffff));
 const double TX=GroveRandom.FRandRange(.18f,.82f),TY=GroveRandom.FRandRange(.18f,.82f);
 FVector RootPos=G0*(1.-FMath::Max(TX,TY))+G2*FMath::Min(TX,TY)+G1*FMath::Max(TX-TY,0.)+G3*FMath::Max(TY-TX,0.);
 if(Corridor&&Corridor->HouseHits(RootPos,FVector(460,0,0),FVector(0,460,0)))continue;
 --GroveBudget;
 const double TallM=GroveRandom.FRandRange(5.6f,11.3f),RadM=GroveRandom.FRandRange(1.9f,3.9f);
 constexpr uint32 TreeDyes[]={0x334b28,0x495d32,0x546937,0x455934,0x5e793e};
 const uint32 TreeDye=TreeDyes[GroveRandom.RandRange(0,4)];
 const FVector TrunkTop=RootPos+Lift*(TallM*.57)+FVector(GroveRandom.FRandRange(-62.f,62.f),0,0);
 for(int J2=0;J2<8;J2+=2){
  Quad(RootPos+Circle[J2]*19.-Lift,RootPos+Circle[J2+2]*19.-Lift,TrunkTop+Circle[J2+2]*10.,TrunkTop+Circle[J2]*10.,0x534233);
 }
 Crown(TrunkTop-Lift*(TallM*.23),RadM,TallM*.70,TreeDye,2);
 if((RootPos-Origin).SizeSquared2D()<1.e8){
  Crown(TrunkTop+Circle[GeoSeed%8]*(RadM*76.)-Lift*1.3,RadM*.72,TallM*.51,TreeDye,2);
 }
}
