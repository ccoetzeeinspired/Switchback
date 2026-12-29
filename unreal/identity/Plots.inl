// A coarse spatial index bounds the work per roadside sample. A parcel can
// suppress an invented rock outcrop but never changes route elevation or grade.
TMap<FIntPoint,TArray<FBox2D>> BuiltLots;
auto BinAt=[](FVector2D P){return FIntPoint(FMath::FloorToInt(P.X/32.),FMath::FloorToInt(P.Y/32.));};
auto AddLot=[&](FBox2D Box0){
 const auto Lo=BinAt(Box0.Min-FVector2D(16.,16.)),Hi=BinAt(Box0.Max+FVector2D(16.,16.));
 if(Hi.X-Lo.X>16||Hi.Y-Lo.Y>16)return;
 for(int A0=Lo.X;A0<=Hi.X;++A0)for(int A1=Lo.Y;A1<=Hi.Y;++A1)BuiltLots.FindOrAdd({A0,A1}).Add(Box0);
};
auto LotBlend=[&](FVector2D P){
 double Nearest2=256.;
 if(const auto* Here=BuiltLots.Find(BinAt(P))){
  for(const auto& Bounds0:*Here){
   Nearest2=FMath::Min(Nearest2,Bounds0.ComputeSquaredDistanceToPoint(P));
   if(Nearest2<25.)return 1.;
  }
 }
 return SBStreet::Ease((16.-sqrt(Nearest2))/11.);
};
TArray<FVector2D> Viewpoints;
auto VisibleSite=[&](FVector2D P){
 for(const auto& Place:Viewpoints)if((Place-P).SizeSquared()<45.*45.)return true;
 return false;
};
