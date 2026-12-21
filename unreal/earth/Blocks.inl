// Project nearby map features onto the same cut terrain used by the GPX road.
const FIntPoint EarthCell=FEarthRegion::Cell(Base);
TSet<int> Nearby;
for(int BY=-3;BY<=3;BY++)for(int BX=-3;BX<=3;BX++){
 const auto* List=Earth->Bins.Find(EarthCell+FIntPoint(BX,BY));
 if(List)for(int ID:*List)Nearby.Add(ID);
}
const bool HasCity=Nearby.Num()>0;
if(HasCity){
 auto HeightOnMesh=[&](FVector2D P){
  const FVector2D Q=(P-Anchor)/8.;
  if(FMath::Max(FMath::Abs(Q.X),FMath::Abs(Q.Y))>=51.)return Ground(P);
  const int X=FMath::FloorToInt(Q.X),Y=FMath::FloorToInt(Q.Y),K=(HalfGrid+Y)*Side+HalfGrid+X;
  const double U=Q.X-X,W=Q.Y-Y;
  return .01*(Cells[K].Vertex.Z*(1.-FMath::Max(U,W))+Cells[K+Side+1].Vertex.Z*FMath::Min(U,W)+
    Cells[K+1].Vertex.Z*FMath::Max(0.,U-W)+Cells[K+Side].Vertex.Z*FMath::Max(0.,W-U));
 };
 // Index the GPX corridor locally. Leave it clear even when map dates differ.
 TMap<FIntPoint,TArray<FVector>> Stations;
 auto Key=[](FVector2D P){return FIntPoint(FMath::FloorToInt(P.X/20.),FMath::FloorToInt(P.Y/20.));};
 for(int J=FMath::Max(Start-900,0);J<=FMath::Min(Start+980,int(Length));J+=4){
  const auto XY=Center(J);
  Stations.FindOrAdd(Key(XY)).Emplace(XY.X,XY.Y,Height(J));
 }
 auto RoadNear=[&](FVector2D P,double& Z){
  const auto Index=Key(P);double Best=1600.;
  for(int Y=-1;Y<=1;Y++)for(int X=-1;X<=1;X++){
   const auto* L=Stations.Find(Index+FIntPoint(X,Y));
   if(L)for(auto B:*L){
    double D2=FVector2D::DistSquared(P,FVector2D(B.X,B.Y));
    if(D2<Best){Best=D2;Z=B.Z;}
   }
  }
  return sqrt(Best);
 };
 auto Drape=[&](FVector2D P){
  double RoadZ=0;const double Gap=RoadNear(P,RoadZ);
  return Position(P,FMath::Lerp(RoadZ-.065,HeightOnMesh(P)+.17,FMath::Clamp((Gap-5.)/15.,0.,1.)));
 };
 for(int ID:Nearby){
  const auto& B=Earth->Features[ID];
  if(B.Road){
   SetSurface(0);
   for(int K=1;K<B.Line.Num();K++){
    const FVector2D StartP=B.Line[K-1],EndP=B.Line[K];
    const auto AxisP=(EndP-StartP).GetSafeNormal();
    const FVector2D Edge(-AxisP.Y*B.Size*.5,AxisP.X*B.Size*.5);
    const int Steps=FMath::Clamp(FMath::CeilToInt((EndP-StartP).Size()/7.),1,120);
    for(int J=0;J<Steps;J++){
     const auto P=FMath::Lerp(StartP,EndP,double(J)/Steps),Q=FMath::Lerp(StartP,EndP,double(J+1)/Steps);
     if((P-Base).SizeSquared()>390.*390.)continue;
     double Height0=0;
     if(RoadNear(P,Height0)<4.3&&RoadNear(Q,Height0)<4.3)continue;
     Quad(Drape(P-Edge),Drape(Q-Edge),Drape(Q+Edge),Drape(P+Edge),0x565c61);
    }
   }
   continue;
  }
  if((B.Centre-Base).SizeSquared()>620.*620.)continue;
  double Level=HeightOnMesh(B.Centre),RoadZ=0;
  const double Gap=RoadNear(B.Centre,RoadZ);
  if(Gap<8.)continue;
  bool Clash=false;
  if(Gap<40.)for(const auto& P:B.Line)if(RoadNear(P,RoadZ)<5.8){Clash=true;break;}
  if(Clash)continue;
  if(Gap<32.){
   RoadNear(B.Centre,RoadZ);
   Level=FMath::Lerp(RoadZ,Level,FMath::Clamp((Gap-14.)/18.,0.,1.));
  }
  const double Top=Level+B.Size;
  constexpr uint32 Walls[]={0xeae4dc,0xbdb9ad,0xead5bc,0xe4e8e9,0xc4c1b2,0xeeeae1};
  constexpr uint32 Roofs[]={0x8e796c,0x936653,0x84878a,0xa59d93,0x6a737a};
  for(int J=0;J<B.Line.Num();J++){
   const auto P=B.Line[J],Q=B.Line[(J+1)%B.Line.Num()];
   const auto A=Position(P,Top),D=Position(Q,Top);
   SetSurface(10);
   Quad(Position(P,Level-10),Position(Q,Level-10),D,A,Walls[ID%6]);
   UV[UV.Num()-4].Y=UV[UV.Num()-3].Y=-10.;
   UV[UV.Num()-2].Y=UV[UV.Num()-1].Y=B.Size;
   SetSurface(0);
   auto Roof=Position(B.Centre,Top+.14);
   Quad(A,D,Roof,Roof,Roofs[ID%5]);
  }
 }
 SetSurface(0);
}
